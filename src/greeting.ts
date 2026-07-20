/** App clock: Moscow (UTC+3) + 4 hours = UTC+7 (Asia/Krasnoyarsk). */
export const APP_TIME_ZONE = "Asia/Krasnoyarsk";

export type DayPart = "morning" | "day" | "evening" | "night";

export const getHourInAppZone = (date = new Date()): number => {
  const hourPart = new Intl.DateTimeFormat("en-GB", {
    timeZone: APP_TIME_ZONE,
    hour: "numeric",
    hourCycle: "h23",
  })
    .formatToParts(date)
    .find((part) => part.type === "hour")?.value;
  return Number(hourPart ?? "0");
};

export const getDayPart = (date = new Date()): DayPart => {
  const hour = getHourInAppZone(date);
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "day";
  if (hour >= 17 && hour < 23) return "evening";
  return "night";
};

export const formatGreeting = (name: string, date = new Date()): string => {
  const part = getDayPart(date);
  const phrase =
    part === "morning"
      ? "Доброе утро"
      : part === "day"
        ? "Добрый день"
        : part === "evening"
          ? "Добрый вечер"
          : "Доброй ночи";
  return `${phrase}, ${name}!`;
};
