import { describe, expect, it } from "vitest";
import {
  aggregateActivity,
  collectPausedDays,
  filterActivity,
  getAnalyticsRange,
  isDateInPauses,
  listRangeDayKeys,
  summarizeActivity,
} from "./analytics";
import type { ActivityRecord, ProgressPause } from "./types";

const records: ActivityRecord[] = [
  {
    id: "1",
    profileId: "maxim",
    date: "2026-07-14",
    direction: "DevOps",
    completedActions: 2,
    focusMinutes: 80,
    plannedMinutes: 90,
  },
  {
    id: "2",
    profileId: "maxim",
    date: "2026-07-20",
    direction: "Docker",
    completedActions: 1,
    focusMinutes: 45,
    plannedMinutes: 60,
  },
  {
    id: "3",
    profileId: "ivan",
    date: "2026-07-20",
    direction: "GameDev",
    completedActions: 3,
    focusMinutes: 120,
    plannedMinutes: 120,
  },
];

const pauses: ProgressPause[] = [
  {
    id: "pause-1",
    profileId: "maxim",
    startDate: "2026-07-16",
    endDate: "2026-07-18",
    reason: "Поездка",
    createdAt: "2026-07-15T10:00:00.000Z",
  },
];

describe("analytics filters", () => {
  it("includes both boundaries of a seven day range", () => {
    const range = getAnalyticsRange("7d", new Date(2026, 6, 20, 12));
    const result = filterActivity(records, "maxim", range, "all");
    expect(result.map((record) => record.id)).toEqual(["1", "2"]);
  });

  it("filters by profile and direction", () => {
    const range = getAnalyticsRange("30d", new Date(2026, 6, 20, 12));
    expect(filterActivity(records, "maxim", range, "Docker")).toEqual([
      records[1],
    ]);
  });

  it("returns zero summary for an empty period", () => {
    expect(summarizeActivity([])).toEqual({
      activeDays: 0,
      completedActions: 0,
      focusMinutes: 0,
      plannedMinutes: 0,
      pausedDays: 0,
      countableDays: 0,
      regularity: 0,
    });
  });

  it("builds one point for every day in the selected range", () => {
    const range = getAnalyticsRange("7d", new Date(2026, 6, 20, 12));
    const filtered = filterActivity(records, "maxim", range, "all");
    const points = aggregateActivity(filtered, range, "7d");
    expect(points).toHaveLength(7);
    expect(points.at(-1)?.completedActions).toBe(1);
  });
});

describe("progress pauses", () => {
  it("detects dates inside a pause window", () => {
    expect(isDateInPauses("2026-07-17", pauses, "maxim")).toBe(true);
    expect(isDateInPauses("2026-07-15", pauses, "maxim")).toBe(false);
    expect(isDateInPauses("2026-07-17", pauses, "ivan")).toBe(false);
  });

  it("excludes paused days from regularity without hiding them", () => {
    const range = getAnalyticsRange("7d", new Date(2026, 6, 20, 12));
    const filtered = filterActivity(records, "maxim", range, "all");
    const pausedDays = collectPausedDays(range, pauses, "maxim");
    const points = aggregateActivity(filtered, range, "7d", pausedDays);
    const summary = summarizeActivity(
      filtered,
      pausedDays,
      listRangeDayKeys(range),
    );

    expect(pausedDays.size).toBe(3);
    expect(points.filter((point) => point.isPaused)).toHaveLength(3);
    expect(summary.countableDays).toBe(4);
    expect(summary.pausedDays).toBe(3);
    expect(summary.activeDays).toBe(2);
    expect(summary.regularity).toBe(50);
  });

  it("counts a day only when focus minutes reach the daily goal", () => {
    const summary = summarizeActivity(
      [
        {
          id: "short",
          profileId: "maxim",
          date: "2026-07-20",
          direction: "DevOps",
          completedActions: 1,
          focusMinutes: 30,
          plannedMinutes: 60,
        },
      ],
      new Set(),
      ["2026-07-20"],
      60,
    );
    expect(summary.activeDays).toBe(0);
    expect(summary.regularity).toBe(0);
  });
});
