import { format, subDays } from "date-fns";
import { BarChart3, CheckCircle2, Clock3, PauseCircle, Repeat2 } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  aggregateActivity,
  type AnalyticsPeriod,
  collectPausedDays,
  filterActivity,
  getAnalyticsRange,
  listRangeDayKeys,
  summarizeActivity,
} from "../analytics";
import { Avatar } from "../components/Avatar";
import { TopBar } from "../components/TopBar";
import { WeeklyActivityChart } from "../components/WeeklyActivityChart";
import { useDashboard } from "../state/DashboardContext";
import { formatMinutes } from "../utils";

const periodOptions: Array<{ value: AnalyticsPeriod; label: string }> = [
  { value: "7d", label: "7 дней" },
  { value: "30d", label: "30 дней" },
  { value: "12m", label: "12 месяцев" },
  { value: "custom", label: "Свой период" },
];

export const AnalyticsPage = () => {
  const { state, activeProfileId, partnerId } = useDashboard();
  const [params, setParams] = useSearchParams();
  const viewPartner = params.get("who") === "partner";
  const viewProfileId = viewPartner ? partnerId : activeProfileId;
  const viewProfile = state.profiles[viewProfileId];
  const rawPeriod = params.get("period");
  const period: AnalyticsPeriod = periodOptions.some(
    (option) => option.value === rawPeriod,
  )
    ? (rawPeriod as AnalyticsPeriod)
    : "30d";
  const direction = params.get("direction") ?? "all";
  const customStart =
    params.get("from") ?? format(subDays(new Date(), 29), "yyyy-MM-dd");
  const customEnd = params.get("to") ?? format(new Date(), "yyyy-MM-dd");
  const range = getAnalyticsRange(period, new Date(), customStart, customEnd);
  const records = filterActivity(
    state.activity,
    viewProfileId,
    range,
    direction,
  );
  const pausedDays = collectPausedDays(range, state.pauses, viewProfileId);
  const points = aggregateActivity(records, range, period, pausedDays);
  const summary = summarizeActivity(
    records,
    pausedDays,
    listRangeDayKeys(range),
    viewProfile.dailyGoalMinutes,
  );
  const commitments = state.commitments.filter(
    (item) => item.profileId === viewProfileId,
  );
  const commitmentPercent = commitments.length
    ? Math.round(
        (commitments.filter((item) => item.completed).length /
          commitments.length) *
          100,
      )
    : 0;
  const directions = [
    ...new Set(
      state.activity
        .filter((record) => record.profileId === viewProfileId)
        .map((record) => record.direction),
    ),
  ];

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value === "" || (key === "who" && value === "me")) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setParams(next, { replace: true });
  };

  return (
    <div className="space-y-4">
      <TopBar
        title="Статистика"
        description={
          viewPartner
            ? `Просмотр прогресса ${viewProfile.name}. Данные только для чтения.`
            : "Факты о нагрузке и регулярности. Это данные для корректировки плана, а не оценка человека."
        }
      />

      <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-4">
        <div
          className="mb-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Чью статистику показать"
        >
          <button
            type="button"
            onClick={() => updateParam("who", "me")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm transition ${
              !viewPartner
                ? "bg-[var(--accent)] font-medium text-[#06231d]"
                : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Avatar
              name={state.profiles[activeProfileId].name}
              avatarUrl={state.profiles[activeProfileId].avatarUrl}
              size="sm"
              className="!size-7 !rounded-lg"
            />
            Моя
          </button>
          <button
            type="button"
            onClick={() => updateParam("who", "partner")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm transition ${
              viewPartner
                ? "bg-[var(--accent)] font-medium text-[#06231d]"
                : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
            }`}
          >
            <Avatar
              name={state.profiles[partnerId].name}
              avatarUrl={state.profiles[partnerId].avatarUrl}
              size="sm"
              className="!size-7 !rounded-lg"
            />
            {state.profiles[partnerId].name}
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {periodOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => updateParam("period", option.value)}
              className={`min-h-11 rounded-xl px-4 text-sm transition ${
                period === option.value
                  ? "bg-[var(--accent)] font-medium text-[#06231d]"
                  : "border border-[var(--border)] text-[var(--muted)] hover:text-[var(--text)]"
              }`}
            >
              {option.label}
            </button>
          ))}
          <select
            value={direction}
            onChange={(event) => updateParam("direction", event.target.value)}
            aria-label="Фильтр направления"
            className="min-h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"
          >
            <option value="all">Все направления</option>
            {directions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        {period === "custom" ? (
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="text-xs text-[var(--muted)]">
              С
              <input
                type="date"
                value={customStart}
                max={customEnd}
                onChange={(event) => updateParam("from", event.target.value)}
                className="ml-2 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"
              />
            </label>
            <label className="text-xs text-[var(--muted)]">
              По
              <input
                type="date"
                value={customEnd}
                min={customStart}
                onChange={(event) => updateParam("to", event.target.value)}
                className="ml-2 min-h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]"
              />
            </label>
          </div>
        ) : null}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {[
          {
            label: "Действия",
            value: summary.completedActions.toString(),
            detail: "выполнено за период",
            icon: CheckCircle2,
          },
          {
            label: "Фокус",
            value: formatMinutes(summary.focusMinutes),
            detail: `план ${formatMinutes(summary.plannedMinutes)}`,
            icon: Clock3,
          },
          {
            label: "Регулярность",
            value: `${summary.regularity}%`,
            detail: `${summary.activeDays} из ${summary.countableDays} рабочих дней`,
            icon: Repeat2,
          },
          {
            label: "Паузы",
            value: summary.pausedDays.toString(),
            detail:
              summary.pausedDays > 0
                ? "дней вне регулярности"
                : "в периоде нет пауз",
            icon: PauseCircle,
          },
          {
            label: "Обязательства",
            value: `${commitmentPercent}%`,
            detail: "текущая неделя",
            icon: BarChart3,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <article
              key={item.label}
              className="rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <p className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                <Icon size={14} /> {item.label}
              </p>
              <p className="mt-3 text-xl font-semibold text-[var(--text)]">
                {item.value}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">{item.detail}</p>
            </article>
          );
        })}
      </section>

      {summary.pausedDays > 0 && !viewPartner ? (
        <p className="text-sm text-[var(--muted)]">
          Паузы отмечены на графике и не снижают регулярность.{" "}
          <Link
            to="/pauses"
            className="text-[var(--text)] underline-offset-2 hover:underline"
          >
            Управлять паузами
          </Link>
        </p>
      ) : null}

      {summary.pausedDays > 0 && viewPartner ? (
        <p className="text-sm text-[var(--muted)]">
          У {viewProfile.name} в периоде есть паузы — они не снижают регулярность.
        </p>
      ) : null}

      {records.length || summary.pausedDays > 0 ? (
        <WeeklyActivityChart
          points={points}
          focusMinutes={summary.focusMinutes}
          completedTotal={summary.completedActions}
          regularity={summary.regularity}
          pausedDays={summary.pausedDays}
          title={
            viewPartner
              ? `Динамика · ${viewProfile.name}`
              : "Динамика выбранного периода"
          }
        />
      ) : (
        <section className="rounded-[24px] border border-dashed border-[var(--border)] p-8 text-center">
          <h2 className="text-lg font-semibold text-[var(--text)]">
            В этом периоде пока нет данных
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Измените период или направление — существующие записи останутся на месте.
          </p>
        </section>
      )}
    </div>
  );
};
