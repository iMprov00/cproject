import { describe, expect, it } from "vitest";
import { defaultNotificationSettings } from "./notification-defaults";
import {
  buildNotificationBody,
  dueReminderKeys,
  type AppClock,
} from "./notifications";
import type { TodayAction, NotificationSettings } from "./types";

const clock = (totalMinutes: number, weekday = 1): AppClock => ({
  dateKey: "2026-07-20",
  weekday: weekday as AppClock["weekday"],
  hour: Math.floor(totalMinutes / 60),
  minute: totalMinutes % 60,
  totalMinutes,
});

describe("notifications", () => {
  it("builds task summary and simple reminder", () => {
    const settings = defaultNotificationSettings();
    const actions: TodayAction[] = [
      {
        id: "1",
        profileId: "maxim",
        title: "A",
        direction: "DevOps",
        estimateMinutes: 30,
        date: "2026-07-20",
        completed: true,
      },
      {
        id: "2",
        profileId: "maxim",
        title: "B",
        direction: "DevOps",
        estimateMinutes: 30,
        date: "2026-07-20",
        completed: false,
      },
    ];
    expect(buildNotificationBody(settings, actions)).toBe(
      "Задач сегодня 2, выполнено 1. Проверь задачи\nНе забудь выполнить задачи",
    );
  });

  it("fires repeats after the base time", () => {
    const settings = {
      ...defaultNotificationSettings(),
      enabled: true,
      days: [1] as NotificationSettings["days"],
      times: ["09:00"],
      repeats: 3,
      repeatIntervalMinutes: 30,
    };
    expect(dueReminderKeys(settings, clock(9 * 60))).toEqual([
      "2026-07-20|09:00|0",
    ]);
    expect(dueReminderKeys(settings, clock(9 * 60 + 30))).toEqual([
      "2026-07-20|09:00|1",
    ]);
    expect(dueReminderKeys(settings, clock(10 * 60))).toEqual([
      "2026-07-20|09:00|2",
    ]);
    expect(dueReminderKeys(settings, clock(9 * 60, 6))).toEqual([]);
  });
});
