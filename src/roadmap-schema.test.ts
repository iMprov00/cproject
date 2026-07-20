import { describe, expect, it } from "vitest";
import { defaultDashboardState } from "./seed-state";
import {
  activateRoadmap,
  parseRoadmapJson,
  serializeRoadmap,
  validateRoadmap,
} from "./roadmap-schema";
import { migrateV2State } from "./storage";

const source = defaultDashboardState.roadmaps[0];

describe("roadmap JSON contract", () => {
  it("round-trips a valid roadmap", () => {
    const result = parseRoadmapJson(serializeRoadmap(source), "maxim", false);
    expect(result.ok).toBe(true);
    expect(result.value?.title).toBe(source.title);
    expect(result.value?.stages).toHaveLength(source.stages.length);
  });

  it("reports a concrete path for invalid stages", () => {
    const invalid = {
      ...source,
      stages: [{ ...source.stages[0], minimumMinutes: -1 }],
    };
    const result = validateRoadmap(invalid);
    expect(result.ok).toBe(false);
    expect(result.errors.join(" ")).toContain("stages[0].minimumMinutes");
  });

  it("requires explicit reassignment for another owner", () => {
    const result = parseRoadmapJson(
      serializeRoadmap(source),
      "ivan",
      false,
    );
    expect(result.ok).toBe(false);
    expect(result.errors[0]).toContain("ownerId");
  });

  it("keeps only one active roadmap per owner on restore", () => {
    const archived = {
      ...source,
      id: "archived",
      status: "archived" as const,
    };
    const result = activateRoadmap([source, archived], archived.id);
    expect(
      result.filter(
        (roadmap) =>
          roadmap.ownerId === "maxim" && roadmap.status === "active",
      ),
    ).toHaveLength(1);
    expect(result.find((roadmap) => roadmap.id === archived.id)?.status).toBe(
      "active",
    );
  });
});

describe("V2 migration", () => {
  it("removes non-professional activity and creates V4 state", () => {
    const result = migrateV2State({
      schemaVersion: 2,
      activeProfileId: "maxim",
      theme: "dark",
      profiles: {},
      actions: [
        { direction: "DevOps" },
        { direction: "Здоровье" },
      ],
      activity: [
        { direction: "DevOps" },
        { direction: "Психология" },
      ],
      messages: [],
      weeklyReviews: [],
      commitments: [],
    });
    expect(result.schemaVersion).toBe(7);
    expect(result.profiles.ivan.name).toBe("Иван");
    expect(result.actions.map((item) => item.direction)).toEqual(["DevOps"]);
    expect(result.activity.map((item) => item.direction)).toEqual(["DevOps"]);
    expect(result.callProposals).toEqual([]);
  });
});
