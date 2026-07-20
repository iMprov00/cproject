import { format, startOfWeek } from "date-fns";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  collectPausedDays,
  filterActivity,
  getAnalyticsRange,
  listRangeDayKeys,
  summarizeActivity,
} from "../analytics";
import { TopBar } from "../components/TopBar";
import { useDashboard } from "../state/DashboardContext";
import type { ProfileId, WeeklyReviewStatus } from "../types";
import { formatMinutes } from "../utils";

interface ReviewForm {
  achievement: string;
  obstacle: string;
  lesson: string;
  adjustment: string;
  nextCommitments: string;
}

const emptyForm: ReviewForm = {
  achievement: "",
  obstacle: "",
  lesson: "",
  adjustment: "",
  nextCommitments: "",
};

export const WeeklyReviewPage = () => {
  const {
    state,
    activeProfileId,
    partnerId,
    saveWeeklyReview,
  } = useDashboard();
  const weekStart = format(
    startOfWeek(new Date(), { weekStartsOn: 1 }),
    "yyyy-MM-dd",
  );
  const currentReview = state.weeklyReviews.find(
    (item) =>
      item.profileId === activeProfileId && item.weekStart === weekStart,
  );
  const [forms, setForms] = useState<Record<ProfileId, ReviewForm>>(() => ({
    maxim:
      state.weeklyReviews.find(
        (item) => item.profileId === "maxim" && item.weekStart === weekStart,
      ) ?? { ...emptyForm },
    ivan:
      state.weeklyReviews.find(
        (item) => item.profileId === "ivan" && item.weekStart === weekStart,
      ) ?? { ...emptyForm },
  }));
  const form = forms[activeProfileId] ?? currentReview ?? emptyForm;

  const range = getAnalyticsRange("7d", new Date());
  const pausedDays = collectPausedDays(range, state.pauses, activeProfileId);
  const summary = summarizeActivity(
    filterActivity(state.activity, activeProfileId, range, "all"),
    pausedDays,
    listRangeDayKeys(range),
    state.profiles[activeProfileId].dailyGoalMinutes,
  );
  const commitments = state.commitments.filter(
    (item) => item.profileId === activeProfileId,
  );
  const partnerReview = useMemo(
    () =>
      [...state.weeklyReviews]
        .filter(
          (item) =>
            item.profileId === partnerId && item.status === "published",
        )
        .sort((a, b) => b.weekStart.localeCompare(a.weekStart))[0],
    [partnerId, state.weeklyReviews],
  );

  const save = (status: WeeklyReviewStatus) => {
    saveWeeklyReview({ ...form, status });
    toast.success(
      status === "published" ? "Итоги опубликованы" : "Черновик сохранён",
    );
  };

  return (
    <div className="space-y-4">
      <TopBar
        title="Итоги недели"
        description="Отделяем факты от выводов: что произошло, чему это научило и как изменить следующий цикл."
      />

      <section className="grid gap-3 sm:grid-cols-3">
        <article className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Обязательства</p>
          <p className="mt-2 text-xl font-semibold text-[var(--text)]">
            {commitments.filter((item) => item.completed).length} из{" "}
            {commitments.length}
          </p>
        </article>
        <article className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Фокус</p>
          <p className="mt-2 text-xl font-semibold text-[var(--text)]">
            {formatMinutes(summary.focusMinutes)}
          </p>
        </article>
        <article className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-xs uppercase text-[var(--muted)]">Регулярность</p>
          <p className="mt-2 text-xl font-semibold text-[var(--text)]">
            {summary.regularity}%
          </p>
          {summary.pausedDays > 0 ? (
            <p className="mt-1 text-xs text-[var(--muted)]">
              без {summary.pausedDays}{" "}
              {summary.pausedDays === 1 ? "дня" : "дней"} паузы
            </p>
          ) : null}
        </article>
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.5fr_0.8fr]">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            save("published");
          }}
          className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div className="grid gap-5">
            {[
              ["achievement", "Главное достижение", "Что конкретно получилось?"],
              ["obstacle", "Главное препятствие", "Что мешало или забирало силы?"],
              ["lesson", "Вывод недели", "Что вы теперь понимаете лучше?"],
              ["adjustment", "Корректировка", "Что изменить в следующем цикле?"],
              [
                "nextCommitments",
                "Обязательства следующей недели",
                "До трёх конкретных результатов",
              ],
            ].map(([key, label, placeholder]) => (
              <label key={key} className="text-sm text-[var(--text)]">
                {label}
                <textarea
                  value={form[key as keyof ReviewForm]}
                  onChange={(event) =>
                    setForms((previous) => ({
                      ...previous,
                      [activeProfileId]: {
                        ...previous[activeProfileId],
                        [key]: event.target.value,
                      },
                    }))
                  }
                  placeholder={placeholder}
                  className="mt-2 min-h-24 w-full resize-y rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
                />
              </label>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => save("draft")}
              className="min-h-11 rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)]"
            >
              Сохранить черновик
            </button>
            <button
              type="submit"
              disabled={!form.achievement.trim() || !form.lesson.trim()}
              className="min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d] disabled:opacity-40"
            >
              Опубликовать для партнёра
            </button>
          </div>
        </form>

        <aside className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
            Последние итоги партнёра
          </p>
          {partnerReview ? (
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="text-[var(--muted)]">Достижение</p>
                <p className="mt-1 text-[var(--text)]">
                  {partnerReview.achievement}
                </p>
              </div>
              <div>
                <p className="text-[var(--muted)]">Вывод</p>
                <p className="mt-1 text-[var(--text)]">{partnerReview.lesson}</p>
              </div>
              <div>
                <p className="text-[var(--muted)]">Следующий цикл</p>
                <p className="mt-1 text-[var(--text)]">
                  {partnerReview.nextCommitments}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-[var(--muted)]">
              Партнёр ещё не публиковал итоги.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
};
