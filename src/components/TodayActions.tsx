import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { useState } from "react";
import type { TodayAction } from "../types";
import { CompleteTaskDialog } from "./CompleteTaskDialog";

interface TodayActionsProps {
  actions: TodayAction[];
  workActive: boolean;
  onComplete: (
    actionId: string,
    evidence: { comment: string; screenshotDataUrl: string | null },
  ) => void;
  onUncomplete: (actionId: string) => void;
}

export const TodayActions = ({
  actions,
  workActive,
  onComplete,
  onUncomplete,
}: TodayActionsProps) => {
  const shouldReduceMotion = useReducedMotion();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const pending = actions.find((item) => item.id === pendingId) ?? null;

  return (
    <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
      <h3 className="text-xl font-semibold text-[var(--text)]">Сегодня</h3>
      {!workActive && actions.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--muted)]">
          Нажмите «Начать работу» — подтянутся задачи текущего этапа roadmap и
          запустится таймер.
        </p>
      ) : null}
      <ul className="mt-4 space-y-3">
        <AnimatePresence initial={false}>
          {actions.map((action) => (
            <motion.li
              key={action.id}
              layout
              transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22 }}
              className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
            >
              <div className="flex min-h-14 items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (action.completed) onUncomplete(action.id);
                      else setPendingId(action.id);
                    }}
                    aria-pressed={action.completed}
                    aria-label={`Отметить действие: ${action.title}`}
                    className={`grid size-7 place-items-center rounded-full border transition ${
                      action.completed
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[#06231d]"
                        : "border-[var(--border)] bg-[var(--surface)] text-transparent"
                    }`}
                  >
                    <Check size={14} />
                  </button>
                  <div>
                    <p
                      className={`text-sm ${
                        action.completed
                          ? "text-[var(--muted)] line-through"
                          : "text-[var(--text)]"
                      }`}
                    >
                      {action.title}
                    </p>
                    <p className="text-xs text-[var(--muted)]">
                      {action.direction} · {action.estimateMinutes} минут
                    </p>
                  </div>
                </label>
              </div>
              {action.completed && action.evidence ? (
                <div className="mt-2 space-y-2 border-t border-[var(--border)] pt-2 text-xs text-[var(--muted)]">
                  {action.evidence.comment ? (
                    <p className="whitespace-pre-wrap text-[var(--text)]">
                      {action.evidence.comment}
                    </p>
                  ) : null}
                  {action.evidence.screenshotDataUrl ? (
                    <img
                      src={action.evidence.screenshotDataUrl}
                      alt="Доказательство"
                      className="max-h-32 rounded-lg border border-[var(--border)] object-contain"
                    />
                  ) : null}
                </div>
              ) : null}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      <CompleteTaskDialog
        open={Boolean(pending)}
        title={pending?.title ?? ""}
        onOpenChange={(open) => {
          if (!open) setPendingId(null);
        }}
        onSubmit={(evidence) => {
          if (!pendingId) return;
          onComplete(pendingId, evidence);
          setPendingId(null);
        }}
      />
    </section>
  );
};
