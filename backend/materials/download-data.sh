#!/bin/sh
# Download the platform data files pinned by data-manifest.json from the
# Hugging Face dataset into backend/materials/data/, verifying the sha256
# of every file against the manifest before it is copied into place.
#
# Usage:
#   HF_TOKEN=<token> backend/materials/download-data.sh [dataset_id] [revision]
#
# dataset_id and revision default to the values pinned in
# data-manifest.json (next to this script); pass the arguments to override
# them without editing any file. The token is read from the HF_TOKEN
# environment variable only and is never stored in the repo.
#
# The download itself is one snapshot_download call (huggingface_hub),
# which fetches the whole dataset snapshot at the pinned revision in
# parallel. huggingface_hub is a maintenance-only dependency: install it
# from backend/requirements-maintenance.txt, not the platform
# requirements.txt.
set -eu

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
MANIFEST="$SCRIPT_DIR/data-manifest.json"
DATA_DIR="$SCRIPT_DIR/data"

if [ ! -f "$MANIFEST" ]; then
  echo "error: manifest not found: $MANIFEST" >&2
  exit 1
fi

if [ -z "${HF_TOKEN:-}" ]; then
  echo "error: HF_TOKEN is not set; a Hugging Face token with read access to the dataset is required" >&2
  exit 1
fi

if ! python3 -c 'import huggingface_hub' 2>/dev/null; then
  echo "error: huggingface_hub is not installed; install the maintenance requirements: pip install -r backend/requirements-maintenance.txt" >&2
  exit 1
fi

# Read the pinned dataset/revision from the JSON manifest with python3
# (available in every environment that runs this Django repo), so the
# script needs no extra JSON tooling.
read -r MANIFEST_DATASET MANIFEST_REVISION <<EOF
$(python3 -c 'import json,sys; m=json.load(open(sys.argv[1])); print(m["dataset"], m["revision"])' "$MANIFEST")
EOF
DATASET=${1:-$MANIFEST_DATASET}
REVISION=${2:-$MANIFEST_REVISION}

SNAP_DIR=$(mktemp -d)
trap 'rm -rf "$SNAP_DIR"' EXIT

# One batch download of the full snapshot at the pinned revision.
# HF_TOKEN is read from the environment by huggingface_hub itself.
if ! python3 -c 'import sys; from huggingface_hub import snapshot_download; snapshot_download(repo_id=sys.argv[1], repo_type="dataset", revision=sys.argv[2], local_dir=sys.argv[3])' "$DATASET" "$REVISION" "$SNAP_DIR"; then
  echo "error: snapshot download failed: $DATASET@$REVISION" >&2
  exit 1
fi

# Verify every manifest file against the snapshot, then copy it into
# place. Files already in place with a matching sha256 are skipped.
FILE_LIST=$(mktemp)
trap 'rm -rf "$SNAP_DIR" "$FILE_LIST"' EXIT
python3 -c 'import json,sys; m=json.load(open(sys.argv[1])); [print(f["sha256"], f["path"]) for f in m["files"]]' "$MANIFEST" > "$FILE_LIST"
TOTAL=$(wc -l < "$FILE_LIST" | tr -d ' ')

copied=0
skipped=0
while read -r EXPECTED_SHA REL_PATH; do
  TARGET="$DATA_DIR/$REL_PATH"
  if [ -f "$TARGET" ] && [ "$(sha256sum "$TARGET" | cut -d ' ' -f 1)" = "$EXPECTED_SHA" ]; then
    skipped=$((skipped + 1))
    continue
  fi
  SRC="$SNAP_DIR/$REL_PATH"
  if [ ! -f "$SRC" ]; then
    echo "error: file missing from downloaded snapshot: $REL_PATH" >&2
    exit 1
  fi
  ACTUAL_SHA=$(sha256sum "$SRC" | cut -d ' ' -f 1)
  if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
    echo "error: sha256 mismatch: $REL_PATH (expected $EXPECTED_SHA, got $ACTUAL_SHA)" >&2
    exit 1
  fi
  mkdir -p "$(dirname "$TARGET")"
  cp "$SRC" "$TARGET"
  copied=$((copied + 1))
done < "$FILE_LIST"

echo "done: $copied copied, $skipped already up to date, $TOTAL total"
