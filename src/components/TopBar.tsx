import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { LogOut, Settings } from "lucide-react";
import { Link } from "react-router-dom";
import { formatGreeting } from "../greeting";
import { useDashboard } from "../state/DashboardContext";
import { Avatar } from "./Avatar";
import { ThemeToggle } from "./ThemeToggle";

interface TopBarProps {
  title?: string;
  description?: string;
  /** When true, show time-of-day greeting instead of page title. */
  greet?: boolean;
}

export const TopBar = ({ title, description, greet = false }: TopBarProps) => {
  const { state, activeProfileId, toggleTheme, logout } = useDashboard();
  const profile = state.profiles[activeProfileId];
  const heading = greet ? formatGreeting(profile.name) : title;

  return (
    <header className="flex flex-col gap-4 rounded-3xl border border-[var(--border)] bg-[var(--surface)]/80 p-4 backdrop-blur lg:flex-row lg:items-center lg:justify-between lg:p-5">
      <div className="flex min-w-0 items-start gap-3">
        <Avatar name={profile.name} avatarUrl={profile.avatarUrl} size="lg" />
        <div className="min-w-0">
          <p className="text-sm text-[var(--muted)]">
            {format(new Date(), "d MMMM, EEEE", { locale: ru })}
          </p>
          {heading ? (
            <h1 className="text-3xl font-semibold text-[var(--text)] lg:text-4xl">
              {heading}
            </h1>
          ) : null}
          {description && !greet ? (
            <p className="mt-1 max-w-2xl text-sm text-[var(--muted)]">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <ThemeToggle theme={state.theme} onToggle={toggleTheme} />
        <Link
          to="/settings"
          aria-label="Открыть настройки"
          className="grid size-11 place-items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          <Settings size={17} />
        </Link>
        <button
          type="button"
          onClick={logout}
          aria-label="Выйти"
          className="grid size-11 place-items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] transition hover:text-[var(--text)]"
        >
          <LogOut size={17} />
        </button>
      </div>
    </header>
  );
};
