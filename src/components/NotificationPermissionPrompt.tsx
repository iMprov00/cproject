import { Bell, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { requestNotificationPermission } from "../notifications";
import { useDashboard } from "../state/DashboardContext";

const DISMISS_KEY = "cproject-notif-prompt-dismissed";

const readDismissed = () => {
  try {
    return window.localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

const writeDismissed = () => {
  try {
    window.localStorage.setItem(DISMISS_KEY, "1");
  } catch {
    // Ignore.
  }
};

const getPermission = () => {
  if (typeof Notification === "undefined") return "unsupported" as const;
  return Notification.permission;
};

export const NotificationPermissionPrompt = () => {
  const { session, updateNotifications } = useDashboard();
  const [dismissed, setDismissed] = useState(readDismissed);
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState(getPermission);

  if (!session || dismissed) return null;
  if (permission === "unsupported" || permission === "granted") return null;
  if (permission === "denied") return null;

  const allow = async () => {
    setBusy(true);
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === "granted") {
        updateNotifications({ enabled: true });
        writeDismissed();
        setDismissed(true);
        toast.success("Уведомления разрешены");
        return;
      }
      if (result === "denied") {
        toast.error("Уведомления запрещены");
        return;
      }
      toast.message("Окно закрыли без выбора");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mb-4 rounded-[24px] border border-[var(--accent-soft-strong)] bg-[var(--accent-soft)] p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl bg-[var(--surface)] text-[var(--accent)]">
          <Bell size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text)]">
                Включить уведомления?
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Напоминания о задачах и сообщениях от партнёра.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                writeDismissed();
                setDismissed(true);
              }}
              aria-label="Скрыть"
              className="grid size-9 shrink-0 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface)]"
            >
              <X size={16} />
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void allow()}
            className="mt-4 min-h-12 rounded-xl bg-[var(--accent)] px-5 text-sm font-semibold text-[#06231d] disabled:opacity-60"
          >
            {busy ? "…" : "Разрешить"}
          </button>
        </div>
      </div>
    </section>
  );
};
