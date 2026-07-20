import type { NotificationSettings, Weekday } from "./types";

export const defaultNotificationSettings = (): NotificationSettings => ({
  enabled: false,
  days: [1, 2, 3, 4, 5],
  times: ["09:00"],
  repeats: 1,
  repeatIntervalMinutes: 60,
  includeTaskSummary: true,
  includeSimpleReminder: true,
  notifyOnMessages: true,
});

export const WEEKDAY_OPTIONS: Array<{ value: Weekday; label: string }> = [
  { value: 1, label: "Пн" },
  { value: 2, label: "Вт" },
  { value: 3, label: "Ср" },
  { value: 4, label: "Чт" },
  { value: 5, label: "Пт" },
  { value: 6, label: "Сб" },
  { value: 7, label: "Вс" },
];

export const normalizeNotificationSettings = (
  value: unknown,
): NotificationSettings => {
  const defaults = defaultNotificationSettings();
  if (!value || typeof value !== "object") return defaults;
  const raw = value as Partial<NotificationSettings>;
  const days = Array.isArray(raw.days)
    ? raw.days.filter((day): day is Weekday =>
        [1, 2, 3, 4, 5, 6, 7].includes(Number(day)),
      )
    : defaults.days;
  const times = Array.isArray(raw.times)
    ? raw.times.filter(
        (time): time is string =>
          typeof time === "string" && /^\d{2}:\d{2}$/.test(time),
      )
    : defaults.times;
  return {
    enabled: Boolean(raw.enabled),
    days: days.length ? days : defaults.days,
    times: times.length ? times : defaults.times,
    repeats: Math.min(5, Math.max(1, Number(raw.repeats) || 1)),
    repeatIntervalMinutes: Math.min(
      180,
      Math.max(15, Number(raw.repeatIntervalMinutes) || 60),
    ),
    includeTaskSummary:
      raw.includeTaskSummary === undefined
        ? defaults.includeTaskSummary
        : Boolean(raw.includeTaskSummary),
    includeSimpleReminder:
      raw.includeSimpleReminder === undefined
        ? defaults.includeSimpleReminder
        : Boolean(raw.includeSimpleReminder),
    notifyOnMessages:
      raw.notifyOnMessages === undefined
        ? defaults.notifyOnMessages
        : Boolean(raw.notifyOnMessages),
  };
};
