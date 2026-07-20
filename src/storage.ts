import { defaultDashboardState } from "./seed-state";
import { normalizeNotificationSettings } from "./notification-defaults";
import type {
  DashboardState,
  ProfileData,
  ProfileId,
  RoadmapDocument,
  RoadmapStatus,
  WorkSession,
} from "./types";
import { idleWorkSession } from "./work-session";

const STORAGE_KEY = "vector-dashboard-v7";
const V6_STORAGE_KEY = "vector-dashboard-v6";
const V5_STORAGE_KEY = "vector-dashboard-v5";
const V4_STORAGE_KEY = "vector-dashboard-v4";
const V3_STORAGE_KEY = "vector-dashboard-v3";
const V2_STORAGE_KEY = "vector-dashboard-v2";
const V1_STORAGE_KEY = "vector-dashboard-v1";

const cloneDefaultState = (): DashboardState =>
  structuredClone(defaultDashboardState);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const remapProfileId = (value: unknown): ProfileId => {
  if (value === "maxim") return "maxim";
  if (value === "ivan" || value === "vanya") return "ivan";
  return "maxim";
};

const normalizeWorkSession = (value: unknown): WorkSession => {
  if (!isRecord(value)) return idleWorkSession();
  const status =
    value.status === "active" || value.status === "paused" || value.status === "idle"
      ? value.status
      : "idle";
  return {
    status,
    startedAt: typeof value.startedAt === "string" ? value.startedAt : null,
    accumulatedMs:
      typeof value.accumulatedMs === "number" && value.accumulatedMs >= 0
        ? value.accumulatedMs
        : 0,
    date: typeof value.date === "string" ? value.date : null,
  };
};

const withProfileDefaults = (profile: ProfileData): ProfileData => ({
  ...profile,
  avatarUrl: profile.avatarUrl ?? null,
  dailyGoalMinutes:
    typeof profile.dailyGoalMinutes === "number" && profile.dailyGoalMinutes > 0
      ? Math.min(480, Math.round(profile.dailyGoalMinutes))
      : 60,
  workSession: normalizeWorkSession(profile.workSession),
  notifications: normalizeNotificationSettings(profile.notifications),
});

const normalizeState = (value: DashboardState): DashboardState => ({
  ...value,
  schemaVersion: 7,
  pauses: Array.isArray(value.pauses) ? value.pauses : [],
  profiles: {
    maxim: withProfileDefaults(value.profiles.maxim),
    ivan: withProfileDefaults(value.profiles.ivan),
  },
});

const isCurrentState = (value: unknown): value is DashboardState =>
  isRecord(value) &&
  value.schemaVersion === 7 &&
  isRecord(value.profiles) &&
  isRecord(value.profiles.maxim) &&
  isRecord(value.profiles.ivan) &&
  Array.isArray(value.roadmaps) &&
  Array.isArray(value.callProposals) &&
  Array.isArray(value.actions) &&
  Array.isArray(value.activity) &&
  Array.isArray(value.messages) &&
  Array.isArray(value.weeklyReviews);

const professionalDirections = new Set([
  "DevOps",
  "Linux",
  "Сети",
  "Docker",
  "GameDev",
  "C#",
  "Unity",
  "Playtest",
  "Практика",
]);

const migrateProfileIdsInState = (value: unknown): DashboardState => {
  const next = cloneDefaultState();
  if (!isRecord(value)) return next;

  next.activeProfileId = remapProfileId(value.activeProfileId);
  if (value.theme === "dark" || value.theme === "light") next.theme = value.theme;

  if (isRecord(value.profiles)) {
    const maximRaw = value.profiles.maxim;
    const ivanRaw = value.profiles.ivan ?? value.profiles.vanya;
    if (isRecord(maximRaw)) {
      next.profiles.maxim = {
        ...next.profiles.maxim,
        ...(typeof maximRaw.name === "string" ? { name: maximRaw.name } : {}),
        ...(typeof maximRaw.direction === "string"
          ? { direction: maximRaw.direction }
          : {}),
        ...(typeof maximRaw.weeklyResult === "string"
          ? { weeklyResult: maximRaw.weeklyResult }
          : {}),
        ...(typeof maximRaw.plannedMinutes === "number"
          ? { plannedMinutes: maximRaw.plannedMinutes }
          : {}),
        ...(typeof maximRaw.motivation === "string"
          ? { motivation: maximRaw.motivation }
          : {}),
        avatarUrl:
          typeof maximRaw.avatarUrl === "string" ? maximRaw.avatarUrl : null,
        notifications: normalizeNotificationSettings(maximRaw.notifications),
      };
    }
    if (isRecord(ivanRaw)) {
      next.profiles.ivan = {
        ...next.profiles.ivan,
        id: "ivan",
        name:
          typeof ivanRaw.name === "string" && ivanRaw.name !== "Ваня"
            ? ivanRaw.name
            : "Иван",
        ...(typeof ivanRaw.direction === "string"
          ? { direction: ivanRaw.direction }
          : {}),
        ...(typeof ivanRaw.weeklyResult === "string"
          ? { weeklyResult: ivanRaw.weeklyResult }
          : {}),
        ...(typeof ivanRaw.plannedMinutes === "number"
          ? { plannedMinutes: ivanRaw.plannedMinutes }
          : {}),
        ...(typeof ivanRaw.motivation === "string"
          ? { motivation: ivanRaw.motivation }
          : {}),
        avatarUrl:
          typeof ivanRaw.avatarUrl === "string" ? ivanRaw.avatarUrl : null,
        notifications: normalizeNotificationSettings(ivanRaw.notifications),
      };
    }
  }

  // Старые демо-roadmaps и фейковая активность не переносим.
  next.roadmaps = cloneDefaultState().roadmaps;
  next.callProposals = [];
  next.pauses = [];
  next.commitments = cloneDefaultState().commitments;
  next.actions = [];
  next.activity = [];
  next.messages = [];
  next.weeklyReviews = [];
  return normalizeState(next);
};

const migrateLegacyRoadmap = (
  profileId: ProfileId,
  rawProfile: unknown,
): RoadmapDocument | null => {
  if (!isRecord(rawProfile) || !Array.isArray(rawProfile.roadmap)) return null;
  const stages = rawProfile.roadmap
    .filter(isRecord)
    .map((item, index) => ({
      id: typeof item.id === "string" ? item.id : `${profileId}-stage-${index}`,
      title: typeof item.title === "string" ? item.title : `Этап ${index + 1}`,
      goal: typeof item.result === "string" ? item.result : "Уточнить цель этапа.",
      completionCriteria:
        typeof item.completionCriteria === "string"
          ? item.completionCriteria
          : "Определить проверяемый результат.",
      status:
        item.status === "done" ||
        item.status === "current" ||
        item.status === "next" ||
        item.status === "planned"
          ? (item.status as RoadmapStatus)
          : ("planned" as const),
      order: index,
      minimumMinutes: 0,
      actions: Array.isArray(item.tasks)
        ? item.tasks
            .filter((task): task is string => typeof task === "string")
            .map((task, taskIndex) => ({
              id: `${profileId}-stage-${index}-action-${taskIndex}`,
              title: task,
              description: "",
              minimumMinutes: 0,
              completed: item.status === "done",
            }))
        : [],
    }));
  if (!stages.length) return null;
  const stamp = new Date().toISOString();
  return {
    schemaVersion: 1,
    id: `migrated-${profileId}-${Date.now()}`,
    ownerId: profileId,
    title: `Roadmap: ${typeof rawProfile.direction === "string" ? rawProfile.direction : profileId}`,
    profession:
      typeof rawProfile.direction === "string"
        ? rawProfile.direction
        : profileId === "maxim"
          ? "DevOps"
          : "GameDev",
    description: "Roadmap перенесён из предыдущей версии CProject.",
    status: "active",
    createdAt: stamp,
    updatedAt: stamp,
    stages,
  };
};

export const migrateV2State = (value: unknown): DashboardState => {
  const next = cloneDefaultState();
  if (!isRecord(value)) return next;
  next.activeProfileId = remapProfileId(value.activeProfileId);
  if (value.theme === "dark" || value.theme === "light") next.theme = value.theme;
  if (Array.isArray(value.messages)) {
    next.messages = (value.messages as DashboardState["messages"]).map(
      (item) => ({
        ...item,
        senderId: remapProfileId(item.senderId),
        recipientId: remapProfileId(item.recipientId),
      }),
    );
  }
  if (Array.isArray(value.weeklyReviews)) {
    next.weeklyReviews = (
      value.weeklyReviews as DashboardState["weeklyReviews"]
    ).map((item) => ({
      ...item,
      profileId: remapProfileId(item.profileId),
    }));
  }
  if (Array.isArray(value.commitments)) {
    next.commitments = (
      value.commitments as DashboardState["commitments"]
    ).map((item) => ({
      ...item,
      profileId: remapProfileId(item.profileId),
    }));
  }
  if (Array.isArray(value.actions)) {
    next.actions = (value.actions as DashboardState["actions"])
      .filter((action) => professionalDirections.has(action.direction))
      .map((item) => ({
        ...item,
        profileId: remapProfileId(item.profileId),
      }));
  }
  if (Array.isArray(value.activity)) {
    next.activity = (value.activity as DashboardState["activity"])
      .filter((record) => professionalDirections.has(record.direction))
      .map((item) => ({
        ...item,
        profileId: remapProfileId(item.profileId),
      }));
  }
  if (isRecord(value.profiles)) {
    const legacyProfiles = value.profiles as Record<string, unknown>;
    const migrated = (["maxim", "ivan"] as const)
      .map((profileId) => {
        const raw =
          profileId === "ivan"
            ? legacyProfiles.ivan ?? legacyProfiles.vanya
            : legacyProfiles[profileId];
        return migrateLegacyRoadmap(profileId, raw);
      })
      .filter((item): item is RoadmapDocument => item !== null);
    if (migrated.length === 2) next.roadmaps = migrated;
  }
  next.callProposals = [];
  next.pauses = [];
  return normalizeState(next);
};

/** v6 → v7: keep content, add dailyGoalMinutes + workSession. */
const migratePreserveContent = (value: unknown): DashboardState => {
  const next = cloneDefaultState();
  if (!isRecord(value)) return next;

  next.activeProfileId = remapProfileId(value.activeProfileId);
  if (value.theme === "dark" || value.theme === "light") next.theme = value.theme;

  if (isRecord(value.profiles)) {
    for (const profileId of ["maxim", "ivan"] as const) {
      const raw = value.profiles[profileId];
      if (!isRecord(raw)) continue;
      next.profiles[profileId] = withProfileDefaults({
        ...next.profiles[profileId],
        ...(typeof raw.name === "string" ? { name: raw.name } : {}),
        ...(typeof raw.direction === "string" ? { direction: raw.direction } : {}),
        ...(typeof raw.weeklyResult === "string"
          ? { weeklyResult: raw.weeklyResult }
          : {}),
        ...(typeof raw.plannedMinutes === "number"
          ? { plannedMinutes: raw.plannedMinutes }
          : {}),
        ...(typeof raw.dailyGoalMinutes === "number"
          ? { dailyGoalMinutes: raw.dailyGoalMinutes }
          : {}),
        ...(typeof raw.motivation === "string" ? { motivation: raw.motivation } : {}),
        avatarUrl: typeof raw.avatarUrl === "string" ? raw.avatarUrl : null,
        notifications: normalizeNotificationSettings(raw.notifications),
        workSession: normalizeWorkSession(raw.workSession),
      });
    }
  }

  if (Array.isArray(value.roadmaps)) {
    next.roadmaps = value.roadmaps as DashboardState["roadmaps"];
  }
  if (Array.isArray(value.commitments)) {
    next.commitments = value.commitments as DashboardState["commitments"];
  }
  if (Array.isArray(value.actions)) {
    next.actions = value.actions as DashboardState["actions"];
  }
  if (Array.isArray(value.activity)) {
    next.activity = value.activity as DashboardState["activity"];
  }
  if (Array.isArray(value.messages)) {
    next.messages = value.messages as DashboardState["messages"];
  }
  if (Array.isArray(value.weeklyReviews)) {
    next.weeklyReviews = value.weeklyReviews as DashboardState["weeklyReviews"];
  }
  if (Array.isArray(value.pauses)) {
    next.pauses = value.pauses as DashboardState["pauses"];
  }
  if (Array.isArray(value.callProposals)) {
    next.callProposals = value.callProposals as DashboardState["callProposals"];
  }

  return normalizeState(next);
};

const canUseStorage = () => typeof window !== "undefined" && !!window.localStorage;

const getSystemTheme = (): DashboardState["theme"] =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";

export const loadState = (): DashboardState => {
  if (!canUseStorage()) {
    return cloneDefaultState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      return isCurrentState(parsed)
        ? normalizeState(parsed)
        : { ...cloneDefaultState(), theme: getSystemTheme() };
    }

    const v6Raw = window.localStorage.getItem(V6_STORAGE_KEY);
    if (v6Raw) {
      return migratePreserveContent(JSON.parse(v6Raw) as unknown);
    }
    const v5Raw = window.localStorage.getItem(V5_STORAGE_KEY);
    if (v5Raw) {
      return migrateProfileIdsInState(JSON.parse(v5Raw) as unknown);
    }
    const v4Raw = window.localStorage.getItem(V4_STORAGE_KEY);
    if (v4Raw) {
      return migrateProfileIdsInState(JSON.parse(v4Raw) as unknown);
    }
    const v3Raw = window.localStorage.getItem(V3_STORAGE_KEY);
    if (v3Raw) {
      return migrateProfileIdsInState(JSON.parse(v3Raw) as unknown);
    }
    const v2Raw = window.localStorage.getItem(V2_STORAGE_KEY);
    if (v2Raw) {
      return migrateV2State(JSON.parse(v2Raw) as unknown);
    }
    return { ...cloneDefaultState(), theme: getSystemTheme() };
  } catch {
    return { ...cloneDefaultState(), theme: getSystemTheme() };
  }
};

export const saveState = (state: DashboardState): void => {
  if (!canUseStorage()) {
    return;
  }

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // We silently ignore storage write failures.
  }
};

export const resetState = (): DashboardState => {
  if (!canUseStorage()) {
    return cloneDefaultState();
  }
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(V6_STORAGE_KEY);
    window.localStorage.removeItem(V5_STORAGE_KEY);
    window.localStorage.removeItem(V4_STORAGE_KEY);
    window.localStorage.removeItem(V3_STORAGE_KEY);
    window.localStorage.removeItem(V2_STORAGE_KEY);
    window.localStorage.removeItem(V1_STORAGE_KEY);
  } catch {
    // We silently ignore storage reset failures.
  }
  return { ...cloneDefaultState(), theme: getSystemTheme() };
};
