import { APP_TIME_ZONE } from "./greeting";
import type {
  NotificationSettings,
  ProfileId,
  TodayAction,
  Weekday,
} from "./types";

const LOG_KEY = "vector-notif-log-v1";

export interface AppClock {
  dateKey: string;
  weekday: Weekday;
  hour: number;
  minute: number;
  totalMinutes: number;
}

export const getAppClock = (date = new Date()): AppClock => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  }).formatToParts(date);

  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "0";

  const weekdayMap: Record<string, Weekday> = {
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
    Sun: 7,
  };

  const hour = Number(read("hour"));
  const minute = Number(read("minute"));
  return {
    dateKey: `${read("year")}-${read("month")}-${read("day")}`,
    weekday: weekdayMap[read("weekday")] ?? 1,
    hour,
    minute,
    totalMinutes: hour * 60 + minute,
  };
};

const parseTimeToMinutes = (time: string): number => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

export const buildNotificationBody = (
  settings: NotificationSettings,
  todayActions: TodayAction[],
): string => {
  const parts: string[] = [];
  if (settings.includeTaskSummary) {
    const total = todayActions.length;
    const done = todayActions.filter((action) => action.completed).length;
    parts.push(`Задач сегодня ${total}, выполнено ${done}. Проверь задачи`);
  }
  if (settings.includeSimpleReminder) {
    parts.push("Не забудь выполнить задачи");
  }
  return parts.join("\n") || "Напоминание CProject";
};

const loadLog = (): Set<string> => {
  try {
    const raw = window.localStorage.getItem(LOG_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? new Set(parsed.filter((item): item is string => typeof item === "string"))
      : new Set();
  } catch {
    return new Set();
  }
};

const saveLog = (log: Set<string>) => {
  try {
    // Keep last ~200 keys to avoid unbounded growth.
    window.localStorage.setItem(LOG_KEY, JSON.stringify([...log].slice(-200)));
  } catch {
    // Ignore storage failures.
  }
};

export const requestNotificationPermission =
  async (): Promise<NotificationPermission> => {
    if (typeof Notification === "undefined") return "denied";
    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";
    return Notification.requestPermission();
  };

export const showAppNotification = async (
  title: string,
  body: string,
): Promise<void> => {
  if (typeof Notification === "undefined") return;
  if (Notification.permission !== "granted") return;

  const options: NotificationOptions = {
    body,
    icon: "/pwa-192.png",
    badge: "/pwa-192.png",
    tag: `vector-reminder-${Date.now()}`,
  };

  try {
    const registration = await navigator.serviceWorker?.ready;
    if (registration?.showNotification) {
      await registration.showNotification(title, options);
      return;
    }
  } catch {
    // Fall through to page Notification.
  }

  new Notification(title, options);
};

export const dueReminderKeys = (
  settings: NotificationSettings,
  clock: AppClock,
): string[] => {
  if (!settings.enabled) return [];
  if (!settings.days.includes(clock.weekday)) return [];

  const keys: string[] = [];
  const repeats = Math.max(1, settings.repeats);
  const interval = Math.max(15, settings.repeatIntervalMinutes);

  for (const time of settings.times) {
    const base = parseTimeToMinutes(time);
    for (let index = 0; index < repeats; index += 1) {
      const target = base + index * interval;
      if (target === clock.totalMinutes) {
        keys.push(`${clock.dateKey}|${time}|${index}`);
      }
    }
  }
  return keys;
};

export const runNotificationTick = async (input: {
  profileId: ProfileId;
  profileName: string;
  settings: NotificationSettings;
  todayActions: TodayAction[];
}): Promise<number> => {
  if (!input.settings.enabled) return 0;
  if (typeof Notification === "undefined") return 0;
  if (Notification.permission !== "granted") return 0;

  const clock = getAppClock();
  const due = dueReminderKeys(input.settings, clock);
  if (!due.length) return 0;

  const log = loadLog();
  let fired = 0;
  const body = buildNotificationBody(input.settings, input.todayActions);

  for (const key of due) {
    const fullKey = `${input.profileId}|${key}`;
    if (log.has(fullKey)) continue;
    await showAppNotification(`CProject · ${input.profileName}`, body);
    log.add(fullKey);
    fired += 1;
  }

  if (fired > 0) saveLog(log);
  return fired;
};
