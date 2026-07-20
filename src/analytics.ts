import {
  eachDayOfInterval,
  eachMonthOfInterval,
  endOfDay,
  format,
  isWithinInterval,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
  subMonths,
} from "date-fns";
import { ru } from "date-fns/locale";
import type { ActivityRecord, ProfileId, ProgressPause } from "./types";

export type AnalyticsPeriod = "7d" | "30d" | "12m" | "custom";

export interface DateRange {
  start: Date;
  end: Date;
}

export interface AnalyticsPoint {
  key: string;
  label: string;
  completedActions: number;
  focusMinutes: number;
  plannedMinutes: number;
  isPaused?: boolean;
}

export const isDateInPauses = (
  dateKey: string,
  pauses: ProgressPause[],
  profileId: ProfileId,
): boolean =>
  pauses.some(
    (pause) =>
      pause.profileId === profileId &&
      dateKey >= pause.startDate &&
      dateKey <= pause.endDate,
  );

export const collectPausedDays = (
  range: DateRange,
  pauses: ProgressPause[],
  profileId: ProfileId,
): Set<string> => {
  const days = new Set<string>();
  eachDayOfInterval(range).forEach((date) => {
    const key = format(date, "yyyy-MM-dd");
    if (isDateInPauses(key, pauses, profileId)) {
      days.add(key);
    }
  });
  return days;
};

export const listRangeDayKeys = (range: DateRange): string[] =>
  eachDayOfInterval(range).map((date) => format(date, "yyyy-MM-dd"));

export const getAnalyticsRange = (
  period: AnalyticsPeriod,
  now: Date,
  customStart?: string,
  customEnd?: string,
): DateRange => {
  const end = endOfDay(
    period === "custom" && customEnd ? parseISO(customEnd) : now,
  );
  if (period === "custom" && customStart) {
    return { start: startOfDay(parseISO(customStart)), end };
  }
  if (period === "12m") {
    return { start: startOfMonth(subMonths(now, 11)), end };
  }
  return {
    start: startOfDay(subDays(now, period === "30d" ? 29 : 6)),
    end,
  };
};

export const filterActivity = (
  records: ActivityRecord[],
  profileId: ProfileId,
  range: DateRange,
  direction: string,
): ActivityRecord[] =>
  records.filter((record) => {
    const date = parseISO(record.date);
    return (
      record.profileId === profileId &&
      isWithinInterval(date, range) &&
      (direction === "all" || record.direction === direction)
    );
  });

export const aggregateActivity = (
  records: ActivityRecord[],
  range: DateRange,
  period: AnalyticsPeriod,
  pausedDays: Set<string> = new Set(),
): AnalyticsPoint[] => {
  if (period === "12m") {
    return eachMonthOfInterval(range).map((date) => {
      const key = format(date, "yyyy-MM");
      const matching = records.filter((record) => record.date.startsWith(key));
      const monthDays = eachDayOfInterval({
        start: startOfMonth(date),
        end: endOfDay(
          new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59),
        ),
      }).filter((day) => isWithinInterval(day, range));
      const pausedInMonth = monthDays.filter((day) =>
        pausedDays.has(format(day, "yyyy-MM-dd")),
      ).length;
      return {
        key,
        label: format(date, "LLL", { locale: ru }).replace(".", ""),
        completedActions: matching.reduce(
          (sum, record) => sum + record.completedActions,
          0,
        ),
        focusMinutes: matching.reduce(
          (sum, record) => sum + record.focusMinutes,
          0,
        ),
        plannedMinutes: matching.reduce(
          (sum, record) => sum + record.plannedMinutes,
          0,
        ),
        isPaused: pausedInMonth > 0 && pausedInMonth === monthDays.length,
      };
    });
  }

  return eachDayOfInterval(range).map((date) => {
    const key = format(date, "yyyy-MM-dd");
    const matching = records.filter((record) => record.date === key);
    return {
      key,
      label:
        period === "7d"
          ? format(date, "EEEEEE", { locale: ru })
          : format(date, "d MMM", { locale: ru }),
      completedActions: matching.reduce(
        (sum, record) => sum + record.completedActions,
        0,
      ),
      focusMinutes: matching.reduce(
        (sum, record) => sum + record.focusMinutes,
        0,
      ),
      plannedMinutes: matching.reduce(
        (sum, record) => sum + record.plannedMinutes,
        0,
      ),
      isPaused: pausedDays.has(key),
    };
  });
};

export const summarizeActivity = (
  records: ActivityRecord[],
  pausedDays: Set<string> = new Set(),
  rangeDays?: string[],
  dailyGoalMinutes = 1,
) => {
  const dayKeys =
    rangeDays ??
    [...new Set(records.map((record) => record.date))].sort();
  const countableDays = dayKeys.filter((day) => !pausedDays.has(day));
  const minutesByDay = new Map<string, number>();
  records.forEach((record) => {
    if (pausedDays.has(record.date)) return;
    minutesByDay.set(
      record.date,
      (minutesByDay.get(record.date) ?? 0) + record.focusMinutes,
    );
  });
  const activeDays = [...minutesByDay.entries()].filter(
    ([, minutes]) => minutes >= dailyGoalMinutes,
  ).length;
  const completedActions = records.reduce(
    (sum, record) => sum + record.completedActions,
    0,
  );
  const focusMinutes = records.reduce(
    (sum, record) => sum + record.focusMinutes,
    0,
  );
  const plannedMinutes = records.reduce(
    (sum, record) => sum + record.plannedMinutes,
    0,
  );

  return {
    activeDays,
    completedActions,
    focusMinutes,
    plannedMinutes,
    pausedDays: pausedDays.size,
    countableDays: countableDays.length,
    regularity: countableDays.length
      ? Math.round((activeDays / countableDays.length) * 100)
      : 0,
  };
};
