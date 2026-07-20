import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import type { TodayAction } from "../types";

interface TodayActionsProps {
  actions: TodayAction[];
  onToggle: (actionId: string) => void;
}

export const TodayActions = ({ actions, onToggle }: TodayActionsProps) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
      <h3 className="text-xl font-semibold text-[var(--text)]">Сегодня</h3>
      <ul className="mt-4 space-y-3">
        <AnimatePresence initial={false}>
          {actions.map((action) => (
            <motion.li
              key={action.id}
              layout
              transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.22 }}
              className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
            >
              <label className="flex cursor-pointer items-center gap-3">
                <button
                  type="button"
                  onClick={() => onToggle(action.id)}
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
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
};
