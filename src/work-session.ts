import type { WorkSession } from "./types";

export const idleWorkSession = (): WorkSession => ({
  status: "idle",
  startedAt: null,
  accumulatedMs: 0,
  date: null,
});

export const sessionElapsedMs = (
  session: WorkSession,
  nowMs: number = Date.now(),
): number => {
  const running =
    session.status === "active" && session.startedAt
      ? Math.max(0, nowMs - new Date(session.startedAt).getTime())
      : 0;
  return session.accumulatedMs + running;
};

export const formatSessionClock = (elapsedMs: number): string => {
  const totalSeconds = Math.floor(elapsedMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds
    .toString()
    .padStart(2, "0")}`;
};
