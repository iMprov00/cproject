import { format, parseISO } from "date-fns";
import { ru } from "date-fns/locale";
import { PauseCircle, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { isDateInPauses } from "../analytics";
import { TopBar } from "../components/TopBar";
import { useDashboard } from "../state/DashboardContext";

const todayKey = () => format(new Date(), "yyyy-MM-dd");

const formatRange = (startDate: string, endDate: string) => {
  const start = format(parseISO(startDate), "d MMMM yyyy", { locale: ru });
  if (startDate === endDate) return start;
  const end = format(parseISO(endDate), "d MMMM yyyy", { locale: ru });
  return `${start} — ${end}`;
};

export const PausesPage = () => {
  const { state, activeProfileId, addPause, removePause } = useDashboard();
  const [startDate, setStartDate] = useState(todayKey);
  const [endDate, setEndDate] = useState(todayKey);
  const [reason, setReason] = useState("");
  const pauses = [...state.pauses]
    .filter((pause) => pause.profileId === activeProfileId)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const todayPaused = isDateInPauses(todayKey(), state.pauses, activeProfileId);

  const submit = () => {
    if (!startDate || !endDate) {
      toast.error("Укажите даты паузы");
      return;
    }
    if (endDate < startDate) {
      toast.error("Дата окончания не может быть раньше начала");
      return;
    }
    const trimmed = reason.trim();
    if (!trimmed) {
      toast.error("Кратко напишите причину паузы");
      return;
    }
    addPause({ startDate, endDate, reason: trimmed });
    setReason("");
    toast.success("Пауза добавлена", {
      description: "Эти дни не снижают регулярность в статистике.",
    });
  };

  return (
    <div className="space-y-4">
      <TopBar
        title="Паузы"
        description="Отпуск, дорога или другой день без работы над целями. Пауза видна в статистике, но не портит регулярность."
      />

      {todayPaused ? (
        <section className="rounded-[24px] border border-[var(--accent-soft-strong)] bg-[var(--accent-soft)] p-5">
          <div className="flex items-start gap-3">
            <PauseCircle className="mt-1 text-[var(--accent)]" size={20} />
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                Сейчас
              </p>
              <h2 className="mt-2 text-xl font-semibold text-[var(--text)]">
                Сегодня у вас пауза
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                День не считается пропуском в регулярности. Паузу видите только вы —
                партнёр её не выставляет за вас.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-xl font-semibold text-[var(--text)]">
            Добавить паузу
          </h2>
          <label className="mt-5 block text-sm text-[var(--text)]">
            С
            <input
              type="date"
              value={startDate}
              onChange={(event) => {
                const next = event.target.value;
                setStartDate(next);
                if (endDate < next) setEndDate(next);
              }}
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text)]"
            />
          </label>
          <label className="mt-4 block text-sm text-[var(--text)]">
            По
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text)]"
            />
          </label>
          <label className="mt-4 block text-sm text-[var(--text)]">
            Причина
            <textarea
              value={reason}
              maxLength={200}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Например: отпуск, день в дороге"
              className="mt-2 min-h-28 w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
            />
          </label>
          <button
            type="button"
            onClick={submit}
            className="mt-4 min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
          >
            Сохранить паузу
          </button>
        </section>

        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-xl font-semibold text-[var(--text)]">
            Ваши паузы
          </h2>
          {pauses.length === 0 ? (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Пока нет ни одной паузы. Добавьте период, когда не планируете
              работать над целями.
            </p>
          ) : (
            <ul className="mt-4 space-y-3">
              {pauses.map((pause) => (
                <li
                  key={pause.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4"
                >
                  <div>
                    <p className="font-medium text-[var(--text)]">
                      {formatRange(pause.startDate, pause.endDate)}
                    </p>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {pause.reason}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      removePause(pause.id);
                      toast("Пауза удалена");
                    }}
                    aria-label={`Удалить паузу: ${pause.reason}`}
                    className="grid size-10 shrink-0 place-items-center rounded-xl text-[var(--muted)] hover:text-[var(--danger)]"
                  >
                    <Trash2 size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
