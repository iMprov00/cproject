import type { ProfileId } from "./types";

export const AUTH_PASSWORD = "123456";

export const AUTH_USERS: Array<{ login: string; profileId: ProfileId }> = [
  { login: "Максим", profileId: "maxim" },
  { login: "Иван", profileId: "ivan" },
];

const SESSION_KEY = "vector-session";

export interface AuthSession {
  profileId: ProfileId;
}

export const resolveLogin = (login: string): ProfileId | null => {
  const normalized = login.trim().toLocaleLowerCase("ru-RU");
  const match = AUTH_USERS.find(
    (user) => user.login.toLocaleLowerCase("ru-RU") === normalized,
  );
  return match?.profileId ?? null;
};

export const authenticate = (
  login: string,
  password: string,
): AuthSession | null => {
  if (password !== AUTH_PASSWORD) return null;
  const profileId = resolveLogin(login);
  return profileId ? { profileId } : null;
};

const canUseStorage = () =>
  typeof window !== "undefined" && !!window.localStorage;

export const loadSession = (): AuthSession | null => {
  if (!canUseStorage()) return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "profileId" in parsed &&
      ((parsed as AuthSession).profileId === "maxim" ||
        (parsed as AuthSession).profileId === "ivan")
    ) {
      return { profileId: (parsed as AuthSession).profileId };
    }
    // Legacy: vanya in old sessions
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "profileId" in parsed &&
      (parsed as { profileId: string }).profileId === "vanya"
    ) {
      return { profileId: "ivan" };
    }
    return null;
  } catch {
    return null;
  }
};

export const saveSession = (session: AuthSession | null): void => {
  if (!canUseStorage()) return;
  try {
    if (!session) {
      window.localStorage.removeItem(SESSION_KEY);
      return;
    }
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage write failures.
  }
};
