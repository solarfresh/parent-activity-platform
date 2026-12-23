import { describe, expect, it } from "vitest";

import {
  propPictureFor,
  senderPictureFor,
} from "@/components/organisms/map/invitationCardPictures";
import { characterIds, propIds } from "@/__tests__/seedCatalog";

describe("invitation card picture registry", () => {
  it("gives the registered sender and prop their pictures by UUID", () => {
    expect(senderPictureFor(characterIds.cat)).toBeTruthy();
    expect(propPictureFor(propIds.symbolCardBox)).toBeTruthy();
  });

  it("leaves the layer out for unregistered or missing ids", () => {
    expect(senderPictureFor("00000000-0000-5000-8000-000000000099")).toBeNull();
    expect(propPictureFor("00000000-0000-5000-8000-000000000099")).toBeNull();
    expect(senderPictureFor(null)).toBeNull();
    expect(propPictureFor(null)).toBeNull();
  });
});
