import { format, startOfWeek } from "date-fns";
import { ArrowRight, PauseCircle, Quote } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  aggregateActivity,
  collectPausedDays,
  filterActivity,
  getAnalyticsRange,
  isDateInPauses,
  listRangeDayKeys,
  summarizeActivity,
} from "../analytics";
import { PartnerCard } from "../components/PartnerCard";
import { PauseWorkDialog } from "../components/PauseWorkDialog";
import { TodayActions } from "../components/TodayActions";
import { TopBar } from "../components/TopBar";
import { WeeklyActivityChart } from "../components/WeeklyActivityChart";
import { WeeklyFocusCard } from "../components/WeeklyFocusCard";
import { useDashboard } from "../state/DashboardContext";

export const TodayPage = () => {
  const {
    state,
    activeProfileId,
    startWork,
    pauseWorkSession,
    resumeWork,
    pauseWorkDay,
    completeAction,
    uncompleteAction,
  } = useDashboard();
  const profile = state.profiles[activeProfileId];
  const [pauseOpen, setPauseOpen] = useState(false);
  const activeRoadmap = state.roadmaps.find(
    (roadmap) =>
      roadmap.ownerId === activeProfileId && roadmap.status === "active",
  );
  const todayKey = format(new Date(), "yyyy-MM-dd");
  const weekStart = format(
    startOfWeek(new Date(), { weekStartsOn: 1 }),
    "yyyy-MM-dd",
  );
  const actions = state.actions.filter(
    (action) =>
      action.profileId === activeProfileId && action.date === todayKey,
  );
  const commitments = state.commitments.filter(
    (commitment) =>
      commitment.profileId === activeProfileId &&
      commitment.weekStart === weekStart,
  );
  const range = getAnalyticsRange("7d", new Date());
  const weekActivity = filterActivity(
    state.activity,
    activeProfileId,
    range,
    "all",
  );
  const pausedDays = collectPausedDays(range, state.pauses, activeProfileId);
  const points = aggregateActivity(weekActivity, range, "7d", pausedDays);
  const summary = summarizeActivity(
    weekActivity,
    pausedDays,
    listRangeDayKeys(range),
    profile.dailyGoalMinutes,
  );
  const todayPaused = isDateInPauses(todayKey, state.pauses, activeProfileId);
  const session = profile.workSession;

  return (
    <div className="space-y-4">
      <TopBar greet />

      {todayPaused ? (
        <section className="rounded-[24px] border border-[var(--accent-soft-strong)] bg-[var(--accent-soft)] p-5">
          <div className="flex items-start gap-3">
            <PauseCircle className="mt-1 text-[var(--accent)]" size={20} />
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                Пауза
              </p>
              <h2 className="mt-2 text-lg font-semibold text-[var(--text)]">
                Сегодня день без давления на регулярность
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Можете ничего не делать — статистика это учтёт как паузу, а не
                пропуск.{" "}
                <Link
                  to="/pauses"
                  className="text-[var(--text)] underline-offset-2 hover:underline"
                >
                  Управление паузами
                </Link>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="relative overflow-hidden rounded-[24px] border border-[var(--accent-soft-strong)] bg-[var(--accent-soft)] p-5">
        <Quote size={18} className="text-[var(--accent)]" aria-hidden />
        <p className="mt-3 text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
          Зачем я это делаю
        </p>
        <p className="mt-2 max-w-4xl text-lg font-medium leading-relaxed text-[var(--text)]">
          {profile.motivation}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <WeeklyFocusCard
            direction={profile.direction}
            weeklyResult={profile.weeklyResult}
            completedCommitments={
              commitments.filter((commitment) => commitment.completed).length
            }
            totalCommitments={commitments.length}
            plannedMinutes={profile.plannedMinutes}
            actualMinutes={summary.focusMinutes}
            dailyGoalMinutes={profile.dailyGoalMinutes}
            workSession={session}
            onStartWork={() => {
              const { createdActions } = startWork();
              toast.success("Работа началась", {
                description:
                  createdActions > 0
                    ? `Добавлено задач с текущего этапа: ${createdActions}`
                    : "Таймер запущен. Задачи на сегодня уже были.",
              });
              document
                .getElementById("today-actions")
                ?.scrollIntoView({ behavior: "smooth", block: "center" });
            }}
            onOpenPause={() => setPauseOpen(true)}
            onResumeWork={() => {
              resumeWork();
              toast.message("Сессия продолжена");
            }}
          />
        </div>
        <div className="lg:col-span-4">
          <PartnerCard />
        </div>
        <div id="today-actions" className="lg:col-span-7">
          <TodayActions
            actions={actions}
            workActive={session.status === "active"}
            onComplete={(actionId, evidence) => {
              const ok = completeAction(actionId, evidence);
              if (ok) toast.success("Задача завершена с подтверждением");
              else toast.error("Нужен комментарий или скриншот");
            }}
            onUncomplete={(actionId) => {
              uncompleteAction(actionId);
              toast("Отметка снята");
            }}
          />
        </div>
        <div className="lg:col-span-5">
          <WeeklyActivityChart
            points={points}
            currentKey={todayKey}
            focusMinutes={summary.focusMinutes}
            completedTotal={summary.completedActions}
            regularity={summary.regularity}
            pausedDays={summary.pausedDays}
            title="Ритм последних 7 дней"
          />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
            Текущий этап
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[var(--text)]">
            {activeRoadmap?.stages.find((item) => item.status === "current")
              ?.title ?? "Активный этап не выбран"}
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            {activeRoadmap?.stages.find((item) => item.status === "current")
              ?.goal ?? "Откройте roadmap и выберите текущий этап."}
          </p>
          <Link
            to="/roadmap"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--text)]"
          >
            Открыть весь roadmap <ArrowRight size={15} />
          </Link>
        </section>
        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
            Недельный ритуал
          </p>
          <h2 className="mt-2 text-xl font-semibold text-[var(--text)]">
            Зафиксировать вывод, а не только цифры
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Отметьте достижение, препятствие и одно изменение для следующей недели.
          </p>
          <Link
            to="/weekly-review"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-[var(--text)]"
          >
            Перейти к итогам <ArrowRight size={15} />
          </Link>
        </section>
      </div>

      <PauseWorkDialog
        open={pauseOpen}
        onOpenChange={setPauseOpen}
        onPauseSession={() => {
          pauseWorkSession();
          toast.message("Сессия на паузе", {
            description: "Минуты до паузы учтены в фокусе дня.",
          });
        }}
        onPauseDay={(reason) => {
          pauseWorkDay(reason);
          toast.success("Пауза на сегодня", {
            description: "День не снизит регулярность.",
          });
        }}
      />
    </div>
  );
};
