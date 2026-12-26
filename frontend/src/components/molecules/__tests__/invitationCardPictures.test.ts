import { describe, expect, it } from "vitest";

import {
  propPictureFor,
  senderPictureFor,
} from "@/components/molecules/invitationCardPictures";
import { characterIds, propIds } from "@/__tests__/seedCatalog";

describe("invitation card picture helper (US-079 T06)", () => {
  it("gives the sender and prop their catalog pictures by UUID", () => {
    expect(senderPictureFor(characterIds.cat)).toBeTruthy();
    expect(propPictureFor(propIds.symbolCardBox)).toBeTruthy();
  });

  it("leaves the layer out for unknown or missing ids", () => {
    expect(senderPictureFor("00000000-0000-5000-8000-000000000099")).toBeNull();
    expect(propPictureFor("00000000-0000-5000-8000-000000000099")).toBeNull();
    expect(senderPictureFor(null)).toBeNull();
    expect(propPictureFor(null)).toBeNull();
  });
});
