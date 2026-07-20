import { toast } from "sonner";
import { SettingsSection } from "../components/SettingsSection";
import { TopBar } from "../components/TopBar";
import { getAppClock, buildNotificationBody } from "../notifications";
import { useDashboard } from "../state/DashboardContext";

export const SettingsPage = () => {
  const {
    state,
    activeProfileId,
    toggleTheme,
    setAvatar,
    updateNotifications,
    updateDailyGoalMinutes,
    logout,
    resetDemo,
  } = useDashboard();
  const profile = state.profiles[activeProfileId];
  const todayKey = getAppClock().dateKey;
  const todayActions = state.actions.filter(
    (action) =>
      action.profileId === activeProfileId && action.date === todayKey,
  );
  const previewBody = buildNotificationBody(
    profile.notifications,
    todayActions,
  );

  return (
    <div className="space-y-4">
      <TopBar
        title="Настройки"
        description="Аватар, порог дня, уведомления, тема и локальные данные CProject."
      />
      <SettingsSection
        theme={state.theme}
        profileName={profile.name}
        avatarUrl={profile.avatarUrl}
        notifications={profile.notifications}
        previewBody={previewBody}
        dailyGoalMinutes={profile.dailyGoalMinutes}
        onToggleTheme={toggleTheme}
        onSetAvatar={setAvatar}
        onUpdateNotifications={updateNotifications}
        onUpdateDailyGoalMinutes={updateDailyGoalMinutes}
        onLogout={logout}
        onResetDemo={() => {
          resetDemo();
          toast.success("Начальное состояние восстановлено");
        }}
      />
    </div>
  );
};
