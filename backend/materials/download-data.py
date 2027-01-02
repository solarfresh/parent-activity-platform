#!/usr/bin/env python3
"""Download the platform data files pinned by data-manifest.json.

Downloads the Hugging Face dataset snapshot at the revision pinned in
data-manifest.json (next to this script) in one snapshot_download call,
verifies the sha256 of every manifest file against the snapshot, and
copies the verified files into backend/materials/data/ at their original
relative paths. Files already in place with a matching sha256 are
skipped, so re-runs are fast and idempotent.

Usage:
    HF_TOKEN=<token> python3 backend/materials/download-data.py \
        [dataset_id] [revision]

dataset_id and revision default to the values pinned in
data-manifest.json; pass the arguments to override them without editing
any file. The token is read from the HF_TOKEN environment variable only
and is never stored in the repo.

huggingface_hub is a maintenance-only dependency: install it from
backend/requirements-maintenance.txt, not the platform requirements.txt.
"""

import hashlib
import json
import os
import shutil
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
MANIFEST_PATH = os.path.join(SCRIPT_DIR, "data-manifest.json")
DATA_DIR = os.path.join(SCRIPT_DIR, "data")


def fail(message):
    print(f"error: {message}", file=sys.stderr)
    sys.exit(1)


def sha256_of(path):
    digest = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main():
    if not os.path.isfile(MANIFEST_PATH):
        fail(f"manifest not found: {MANIFEST_PATH}")

    if not os.environ.get("HF_TOKEN"):
        fail(
            "HF_TOKEN is not set; a Hugging Face token with read access "
            "to the dataset is required"
        )

    try:
        from huggingface_hub import snapshot_download
    except ImportError:
        fail(
            "huggingface_hub is not installed; install the maintenance "
            "requirements: pip install -r "
            "backend/requirements-maintenance.txt"
        )

    with open(MANIFEST_PATH, encoding="utf-8") as f:
        manifest = json.load(f)
    dataset = sys.argv[1] if len(sys.argv) > 1 else manifest["dataset"]
    revision = sys.argv[2] if len(sys.argv) > 2 else manifest["revision"]
    files = manifest["files"]

    # One batch download of the full snapshot at the pinned revision.
    # HF_TOKEN is read from the environment by huggingface_hub itself.
    snap_dir = tempfile.mkdtemp(prefix="buzto-data-")
    try:
        try:
            snapshot_download(
                repo_id=dataset,
                repo_type="dataset",
                revision=revision,
                local_dir=snap_dir,
            )
        except Exception as exc:
            fail(f"snapshot download failed: {dataset}@{revision}: {exc}")

        copied = 0
        skipped = 0
        for entry in files:
            rel_path = entry["path"]
            expected = entry["sha256"]
            target = os.path.join(DATA_DIR, rel_path)
            if os.path.isfile(target) and sha256_of(target) == expected:
                skipped += 1
                continue
            source = os.path.join(snap_dir, rel_path)
            if not os.path.isfile(source):
                fail(f"file missing from downloaded snapshot: {rel_path}")
            actual = sha256_of(source)
            if actual != expected:
                fail(
                    f"sha256 mismatch: {rel_path} "
                    f"(expected {expected}, got {actual})"
                )
            os.makedirs(os.path.dirname(target), exist_ok=True)
            shutil.copyfile(source, target)
            copied += 1
    finally:
        shutil.rmtree(snap_dir, ignore_errors=True)

    print(
        f"done: {copied} copied, {skipped} already up to date, "
        f"{len(files)} total"
    )


if __name__ == "__main__":
    main()
