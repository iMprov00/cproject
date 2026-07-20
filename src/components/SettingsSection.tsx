import { Database, ImagePlus, LogOut, MoonStar, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { NotificationSettings, ThemeMode } from "../types";
import { readAvatarFile } from "../utils";
import { Avatar } from "./Avatar";
import { NotificationSettingsCard } from "./NotificationSettingsCard";

interface SettingsSectionProps {
  theme: ThemeMode;
  profileName: string;
  avatarUrl: string | null;
  notifications: NotificationSettings;
  previewBody: string;
  onToggleTheme: () => void;
  onSetAvatar: (avatarUrl: string | null) => void;
  onUpdateNotifications: (patch: Partial<NotificationSettings>) => void;
  onLogout: () => void;
  onResetDemo: () => void;
}

export const SettingsSection = ({
  theme,
  profileName,
  avatarUrl,
  notifications,
  previewBody,
  onToggleTheme,
  onSetAvatar,
  onUpdateNotifications,
  onLogout,
  onResetDemo,
}: SettingsSectionProps) => (
  <section
    id="settings-section"
    className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]"
  >
    <h3 className="text-xl font-semibold text-[var(--text)]">Настройки</h3>
    <p className="mt-2 text-sm text-[var(--muted)]">
      Тема, аватар, уведомления и сессия. Импорт JSON — на странице Roadmap.
    </p>

    <div className="mt-4 grid gap-3 lg:grid-cols-2">
      <NotificationSettingsCard
        settings={notifications}
        onChange={onUpdateNotifications}
        previewBody={previewBody}
      />

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          <ImagePlus size={14} />
          Аватар
        </p>
        <div className="mt-3 flex items-center gap-3">
          <Avatar name={profileName} avatarUrl={avatarUrl} size="lg" />
          <div>
            <p className="text-sm text-[var(--text)]">{profileName}</p>
            <p className="mt-1 text-xs text-[var(--muted)]">До 5 МБ</p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] transition hover:bg-[var(--elevated)]">
            Загрузить
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  const dataUrl = await readAvatarFile(file);
                  onSetAvatar(dataUrl);
                  toast.success("Аватар обновлён");
                } catch (error) {
                  toast.error(
                    error instanceof Error
                      ? error.message
                      : "Не удалось загрузить аватар",
                  );
                }
              }}
            />
          </label>
          {avatarUrl ? (
            <button
              type="button"
              onClick={() => {
                onSetAvatar(null);
                toast("Аватар удалён");
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
            >
              <Trash2 size={14} /> Убрать
            </button>
          ) : null}
        </div>
      </article>

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          <MoonStar size={14} />
          Тема
        </p>
        <p className="mt-2 text-sm text-[var(--text)]">
          Сейчас: {theme === "dark" ? "Тёмная" : "Светлая"}
        </p>
        <button
          type="button"
          onClick={onToggleTheme}
          className="mt-3 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] transition hover:bg-[var(--elevated)]"
        >
          Переключить тему
        </button>
      </article>

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          <LogOut size={14} />
          Сессия
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Выйти и войти под другим именем.
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="mt-3 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
        >
          Выйти
        </button>
      </article>

      <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
        <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          <Database size={14} />
          Демо-данные
        </p>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Локальное состояние хранится в браузере. Можно установить CProject как
          приложение (PWA) из меню браузера.
        </p>
        <button
          type="button"
          onClick={onResetDemo}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)] transition hover:bg-[var(--elevated)]"
        >
          Сбросить демо-данные
        </button>
      </article>
    </div>
  </section>
);
