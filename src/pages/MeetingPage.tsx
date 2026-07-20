import { addDays, format } from "date-fns";
import { ru } from "date-fns/locale";
import { CalendarClock, Check, Clock3, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { TopBar } from "../components/TopBar";
import { useDashboard } from "../state/DashboardContext";

const statusText = {
  pending: "Ожидает ответа",
  accepted: "Согласовано",
  declined: "Отклонено",
  superseded: "Заменено",
} as const;

const defaultDateTime = () => {
  const date = addDays(new Date(), 1);
  date.setHours(19, 30, 0, 0);
  return format(date, "yyyy-MM-dd'T'HH:mm");
};

export const MeetingPage = () => {
  const {
    state,
    activeProfileId,
    proposeCall,
    respondToCall,
  } = useDashboard();
  const [startsAt, setStartsAt] = useState(defaultDateTime);
  const [note, setNote] = useState("");
  const [currentTime] = useState(() => Date.now());
  const accepted = [...state.callProposals]
    .filter(
      (proposal) =>
        proposal.status === "accepted" &&
        new Date(proposal.startsAt).getTime() > currentTime,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const pending = [...state.callProposals]
    .filter((proposal) => proposal.status === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const submit = () => {
    const date = new Date(startsAt);
    if (Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
      toast.error("Выберите время в будущем");
      return;
    }
    proposeCall(date.toISOString(), note);
    setNote("");
    toast.success("Предложение отправлено партнёру");
  };

  return (
    <div className="space-y-4">
      <TopBar
        title="Следующий созвон"
        description="Предложите удобное время. Оно появится как следующий созвон только после подтверждения партнёром."
      />

      {accepted ? (
        <section className="rounded-[24px] border border-[var(--accent-soft-strong)] bg-[var(--accent-soft)] p-5">
          <div className="flex items-start gap-3">
            <CalendarClock className="mt-1 text-[var(--accent)]" size={20} />
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                Согласованный созвон
              </p>
              <h2 className="mt-2 text-2xl font-semibold text-[var(--text)]">
                {format(new Date(accepted.startsAt), "d MMMM, EEEE · HH:mm", {
                  locale: ru,
                })}
              </h2>
              {accepted.note ? (
                <p className="mt-2 text-sm text-[var(--muted)]">{accepted.note}</p>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-xl font-semibold text-[var(--text)]">
            Предложить время
          </h2>
          <label className="mt-5 block text-sm text-[var(--text)]">
            Дата и время
            <input
              type="datetime-local"
              value={startsAt}
              min={format(new Date(), "yyyy-MM-dd'T'HH:mm")}
              onChange={(event) => setStartsAt(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-[var(--text)]"
            />
          </label>
          <label className="mt-4 block text-sm text-[var(--text)]">
            Что обсудить
            <textarea
              value={note}
              maxLength={300}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Например: прогресс недели и обязательства следующего цикла"
              className="mt-2 min-h-28 w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
            />
          </label>
          <button
            type="button"
            onClick={submit}
            className="mt-4 min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
          >
            Отправить предложение
          </button>
          <p className="mt-3 text-xs text-[var(--muted)]">
            Новое предложение заменит ваше предыдущее неподтверждённое время.
          </p>
        </section>

        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-xl font-semibold text-[var(--text)]">
            Ожидают решения
          </h2>
          <div className="mt-4 space-y-3">
            {pending.length ? (
              pending.map((proposal) => {
                const own = proposal.proposedBy === activeProfileId;
                const author = state.profiles[proposal.proposedBy];
                return (
                  <article
                    key={proposal.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4"
                  >
                    <p className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
                      <Clock3 size={15} />
                      {format(
                        new Date(proposal.startsAt),
                        "d MMMM, EEEE · HH:mm",
                        { locale: ru },
                      )}
                    </p>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                      Предложил: {author.name}
                      {proposal.note ? ` · ${proposal.note}` : ""}
                    </p>
                    {own ? (
                      <p className="mt-3 text-xs text-[var(--muted)]">
                        Ожидаем ответа партнёра
                      </p>
                    ) : (
                      <div className="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            respondToCall(proposal.id, true);
                            toast.success("Время созвона согласовано");
                          }}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
                        >
                          <Check size={15} /> Принять
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            respondToCall(proposal.id, false);
                            toast("Предложение отклонено");
                          }}
                          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)]"
                        >
                          <X size={15} /> Отклонить
                        </button>
                      </div>
                    )}
                  </article>
                );
              })
            ) : (
              <p className="text-sm text-[var(--muted)]">
                Нет предложений, ожидающих ответа.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <h2 className="text-lg font-semibold text-[var(--text)]">История</h2>
        <div className="mt-3 divide-y divide-[var(--border)]">
          {[...state.callProposals]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, 8)
            .map((proposal) => (
              <div
                key={proposal.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <span className="text-[var(--text)]">
                  {format(new Date(proposal.startsAt), "d MMM, HH:mm", {
                    locale: ru,
                  })}
                </span>
                <span className="text-[var(--muted)]">
                  {state.profiles[proposal.proposedBy].name} ·{" "}
                  {statusText[proposal.status]}
                </span>
              </div>
            ))}
        </div>
      </section>
    </div>
  );
};
