import { Bell, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { WEEKDAY_OPTIONS } from "../notification-defaults";
import {
  requestNotificationPermission,
  showAppNotification,
} from "../notifications";
import type { NotificationSettings, Weekday } from "../types";

interface NotificationSettingsCardProps {
  settings: NotificationSettings;
  onChange: (patch: Partial<NotificationSettings>) => void;
  previewBody: string;
}

export const NotificationSettingsCard = ({
  settings,
  onChange,
  previewBody,
}: NotificationSettingsCardProps) => {
  const [draftTime, setDraftTime] = useState("09:00");
  const [permission, setPermission] = useState<
    NotificationPermission | "unsupported"
  >(() =>
    typeof Notification === "undefined" ? "unsupported" : Notification.permission,
  );

  const refreshPermission = () => {
    setPermission(
      typeof Notification === "undefined"
        ? "unsupported"
        : Notification.permission,
    );
  };

  const toggleDay = (day: Weekday) => {
    const has = settings.days.includes(day);
    onChange({
      days: has
        ? settings.days.filter((item) => item !== day)
        : [...settings.days, day].sort((a, b) => a - b),
    });
  };

  const enable = async () => {
    if (typeof Notification === "undefined") {
      toast.error("Уведомления в этом браузере недоступны");
      return;
    }
    if (Notification.permission === "denied") {
      toast.error("Уведомления запрещены в браузере");
      onChange({ enabled: false });
      refreshPermission();
      return;
    }
    const result = await requestNotificationPermission();
    refreshPermission();
    if (result !== "granted") {
      toast.error("Нужно разрешить уведомления в окне браузера");
      onChange({ enabled: false });
      return;
    }
    onChange({ enabled: true });
    toast.success("Уведомления включены");
  };

  return (
    <article className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 lg:col-span-2">
      <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
        <Bell size={14} />
        Уведомления
      </p>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Разрешение:{" "}
        {permission === "unsupported"
          ? "нет поддержки"
          : permission === "granted"
            ? "есть"
            : permission === "denied"
              ? "запрещено"
              : "ещё не спрашивали"}
      </p>

      {permission === "default" ? (
        <button
          type="button"
          onClick={() => void enable()}
          className="mt-3 min-h-12 w-full rounded-xl bg-[var(--accent)] px-4 text-sm font-semibold text-[#06231d] sm:w-auto"
        >
          Разрешить уведомления
        </button>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (settings.enabled) onChange({ enabled: false });
            else void enable();
          }}
          className={`min-h-11 rounded-xl px-4 text-sm font-medium ${
            settings.enabled
              ? "bg-[var(--accent)] text-[#06231d]"
              : "border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]"
          }`}
        >
          {settings.enabled ? "Включены" : "Выключены"}
        </button>
        <button
          type="button"
          onClick={async () => {
            const result = await requestNotificationPermission();
            refreshPermission();
            if (result !== "granted") {
              toast.error("Нет разрешения на уведомления");
              return;
            }
            await showAppNotification("CProject", previewBody);
            toast.success("Тестовое уведомление отправлено");
          }}
          className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm text-[var(--text)]"
        >
          Отправить тест
        </button>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-[var(--text)]">Дни</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {WEEKDAY_OPTIONS.map((day) => {
            const active = settings.days.includes(day.value);
            return (
              <button
                key={day.value}
                type="button"
                onClick={() => toggleDay(day.value)}
                className={`min-h-10 min-w-10 rounded-xl px-3 text-sm ${
                  active
                    ? "bg-[var(--accent)] font-medium text-[#06231d]"
                    : "border border-[var(--border)] text-[var(--muted)]"
                }`}
              >
                {day.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-[var(--text)]">Время</p>
        <ul className="mt-2 space-y-2">
          {settings.times.map((time) => (
            <li
              key={time}
              className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2"
            >
              <span className="text-sm text-[var(--text)]">{time}</span>
              <button
                type="button"
                aria-label={`Удалить время ${time}`}
                onClick={() =>
                  onChange({
                    times: settings.times.filter((item) => item !== time),
                  })
                }
                className="grid size-9 place-items-center rounded-lg text-[var(--muted)] hover:text-[var(--danger)]"
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex flex-wrap gap-2">
          <input
            type="time"
            value={draftTime}
            onChange={(event) => setDraftTime(event.target.value)}
            className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
          />
          <button
            type="button"
            onClick={() => {
              if (!draftTime) return;
              if (settings.times.includes(draftTime)) {
                toast("Это время уже добавлено");
                return;
              }
              onChange({
                times: [...settings.times, draftTime].sort(),
              });
            }}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
          >
            <Plus size={14} /> Добавить
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm text-[var(--text)]">
          Повторов на каждое время
          <input
            type="number"
            min={1}
            max={5}
            value={settings.repeats}
            onChange={(event) =>
              onChange({ repeats: Number(event.target.value) || 1 })
            }
            className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3"
          />
        </label>
        <label className="text-sm text-[var(--text)]">
          Интервал повторов, минут
          <input
            type="number"
            min={15}
            max={180}
            step={15}
            value={settings.repeatIntervalMinutes}
            onChange={(event) =>
              onChange({
                repeatIntervalMinutes: Number(event.target.value) || 60,
              })
            }
            className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3"
          />
        </label>
      </div>

      <div className="mt-5 space-y-3">
        <label className="flex items-start gap-3 text-sm text-[var(--text)]">
          <input
            type="checkbox"
            checked={settings.includeTaskSummary}
            onChange={(event) =>
              onChange({ includeTaskSummary: event.target.checked })
            }
            className="mt-1 size-4"
          />
          <span>
            Сводка задач
            <span className="mt-1 block text-[var(--muted)]">
              «Задач сегодня N, выполнено M. Проверь задачи»
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-[var(--text)]">
          <input
            type="checkbox"
            checked={settings.includeSimpleReminder}
            onChange={(event) =>
              onChange({ includeSimpleReminder: event.target.checked })
            }
            className="mt-1 size-4"
          />
          <span>
            Простое напоминание
            <span className="mt-1 block text-[var(--muted)]">
              «Не забудь выполнить задачи»
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm text-[var(--text)]">
          <input
            type="checkbox"
            checked={settings.notifyOnMessages}
            onChange={(event) =>
              onChange({ notifyOnMessages: event.target.checked })
            }
            className="mt-1 size-4"
          />
          <span>
            Сообщения от партнёра
            <span className="mt-1 block text-[var(--muted)]">
              Уведомление, когда приходит новое сообщение
            </span>
          </span>
        </label>
      </div>

      <div className="mt-5 rounded-xl border border-dashed border-[var(--border)] p-3">
        <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
          Превью
        </p>
        <p className="mt-2 whitespace-pre-wrap text-sm text-[var(--text)]">
          {previewBody}
        </p>
      </div>
    </article>
  );
};
