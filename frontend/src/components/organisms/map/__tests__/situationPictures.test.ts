import { describe, expect, it } from "vitest";

import {
  describeSituation,
  situationPictureFor,
} from "@/components/organisms/map/situationPictures";
import type { LearningSituationSummary } from "@/interfaces/map";
import { situationIds } from "@/constants/locationIds";

function situation(id: string, name = "某情境"): LearningSituationSummary {
  return {
    id,
    name,
    learningGoal: "測試目標",
    title: name,
    status: "published",
    locationId: "00000000-0000-5000-8000-000000000001",
    revision: 1,
    formatVersion: "1",
    senderId: null,
    representativePropId: null,
    invitationText: "",
  };
}

describe("situation picture registry", () => {
  it("gives the known situations dedicated pictures by UUID", () => {
    expect(situationPictureFor(situation(situationIds.eggTartTransformation))).toBe(
      "snack",
    );
    expect(situationPictureFor(situation(situationIds.lookThenAsk))).toBe("park");
  });

  it("keeps an unregistered situation visible with the generic picture", () => {
    expect(
      situationPictureFor(situation("00000000-0000-5000-8000-000000000099")),
    ).toBe("generic");
  });

  it("speaks the situation name as the voice preview", () => {
    expect(describeSituation(situation(situationIds.lookThenAsk, "先看一看，再問一問"))).toBe(
      "先看一看，再問一問",
    );
  });
});
