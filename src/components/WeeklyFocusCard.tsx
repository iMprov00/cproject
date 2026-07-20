import { motion, useReducedMotion } from "motion/react";
import { Gauge, Timer } from "lucide-react";
import { clamp, formatMinutes } from "../utils";

interface WeeklyFocusCardProps {
  direction: string;
  weeklyResult: string;
  completedCommitments: number;
  totalCommitments: number;
  plannedMinutes: number;
  actualMinutes: number;
  onContinue?: () => void;
}

export const WeeklyFocusCard = ({
  direction,
  weeklyResult,
  completedCommitments,
  totalCommitments,
  plannedMinutes,
  actualMinutes,
  onContinue,
}: WeeklyFocusCardProps) => {
  const shouldReduceMotion = useReducedMotion();
  const progress = clamp(completedCommitments / totalCommitments, 0, 1);
  const circleLength = 2 * Math.PI * 42;
  const paceLabel =
    actualMinutes <= plannedMinutes
      ? "В темпе недели"
      : "Нужна корректировка нагрузки";

  return (
    <section className="relative overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-[var(--card-shadow)]">
      <div className="pointer-events-none absolute -right-14 -top-14 size-48 rounded-full bg-[var(--accent-soft)] blur-3xl" />
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
        Фокус недели
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-[var(--text)]">{direction}</h2>
      <p className="mt-2 max-w-xl text-sm text-[var(--muted)]">{weeklyResult}</p>
      <div className="mt-6 flex flex-wrap items-center gap-6">
        <svg viewBox="0 0 120 120" className="size-28" aria-hidden>
          <circle
            cx="60"
            cy="60"
            r="42"
            stroke="var(--border)"
            strokeWidth="10"
            fill="none"
          />
          <motion.circle
            cx="60"
            cy="60"
            r="42"
            stroke="var(--accent)"
            strokeWidth="10"
            fill="none"
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
            initial={{ strokeDashoffset: circleLength }}
            animate={{ strokeDashoffset: circleLength * (1 - progress) }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 80, damping: 20 }
            }
            strokeDasharray={circleLength}
          />
        </svg>
        <div className="space-y-2">
          <p className="font-medium text-[var(--text)]">
            {completedCommitments} из {totalCommitments} обязательств
          </p>
          <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Timer size={15} />
            План: {formatMinutes(plannedMinutes)} · Факт: {formatMinutes(actualMinutes)}
          </p>
          <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Gauge size={15} />
            {paceLabel}
          </p>
        </div>
      </div>
      <motion.button
        type="button"
        onClick={onContinue}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.985, y: 1 }}
        className="mt-6 min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d] shadow-lg shadow-[var(--accent-soft)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
      >
        Продолжить работу
      </motion.button>
    </section>
  );
};
