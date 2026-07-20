import { useEffect } from "react";
import { getAppClock, runNotificationTick } from "../notifications";
import { useDashboard } from "../state/DashboardContext";

/** Checks reminder schedule about once a minute while the app is open. */
export const useNotificationScheduler = () => {
  const { state, session, activeProfileId } = useDashboard();

  useEffect(() => {
    if (!session) return;

    const tick = () => {
      const profile = state.profiles[activeProfileId];
      if (!profile.notifications.enabled) return;
      const todayKey = getAppClock().dateKey;
      const todayActions = state.actions.filter(
        (action) =>
          action.profileId === activeProfileId && action.date === todayKey,
      );
      void runNotificationTick({
        profileId: activeProfileId,
        profileName: profile.name,
        settings: profile.notifications,
        todayActions,
      });
    };

    tick();
    const id = window.setInterval(tick, 30_000);
    const onFocus = () => tick();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);

    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [activeProfileId, session, state.actions, state.profiles]);
};
