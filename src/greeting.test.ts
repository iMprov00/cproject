import { describe, expect, it } from "vitest";
import { formatGreeting, getDayPart } from "./greeting";

describe("greeting", () => {
  it("uses morning greeting around 09:00 in MSK+4", () => {
    // 2026-07-20 02:00 UTC = 09:00 Asia/Krasnoyarsk (UTC+7)
    const date = new Date("2026-07-20T02:00:00.000Z");
    expect(getDayPart(date)).toBe("morning");
    expect(formatGreeting("Максим", date)).toBe("Доброе утро, Максим!");
  });

  it("uses evening greeting around 20:00 in MSK+4", () => {
    // 2026-07-20 13:00 UTC = 20:00 Asia/Krasnoyarsk
    const date = new Date("2026-07-20T13:00:00.000Z");
    expect(getDayPart(date)).toBe("evening");
    expect(formatGreeting("Иван", date)).toBe("Добрый вечер, Иван!");
  });
});
