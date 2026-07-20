import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsPoint } from "../analytics";
import { formatMinutes } from "../utils";

interface WeeklyActivityChartProps {
  points: AnalyticsPoint[];
  currentKey?: string;
  focusMinutes: number;
  completedTotal: number;
  title?: string;
  regularity?: number;
  pausedDays?: number;
}

export const WeeklyActivityChart = ({
  points,
  currentKey,
  focusMinutes,
  completedTotal,
  title = "Статистика недели",
  regularity: regularityOverride,
  pausedDays = 0,
}: WeeklyActivityChartProps) => {
  const countablePoints = points.filter((point) => !point.isPaused);
  const regularity =
    regularityOverride ??
    Math.round(
      (countablePoints.filter((point) => point.completedActions > 0).length /
        Math.max(countablePoints.length, 1)) *
        100,
    );

  const barFill = (entry: AnalyticsPoint) => {
    if (entry.isPaused) return "var(--border)";
    if (entry.key === currentKey) return "var(--accent)";
    return "var(--accent-soft-strong)";
  };

  return (
    <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
      <h3 className="text-xl font-semibold text-[var(--text)]">{title}</h3>
      <div className="mt-4 h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={points}>
            <CartesianGrid
              stroke="var(--border)"
              strokeDasharray="2 3"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              stroke="var(--muted)"
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              allowDecimals={false}
              stroke="var(--muted)"
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: "var(--accent-soft)" }}
              contentStyle={{
                background: "var(--elevated)",
                border: "1px solid var(--border)",
                borderRadius: 12,
                color: "var(--text)",
              }}
              formatter={(value, _name, item) => {
                const point = item?.payload as AnalyticsPoint | undefined;
                if (point?.isPaused) return ["пауза", "Статус"];
                return [value, "Действия"];
              }}
            />
            <Bar dataKey="completedActions" radius={10} fill="var(--accent)">
              {points.map((entry) => (
                <Cell key={entry.key} fill={barFill(entry)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="sr-only">
        Текстовая версия графика:{" "}
        {points
          .map((point) =>
            point.isPaused
              ? `${point.label} — пауза`
              : `${point.label} — ${point.completedActions}`,
          )
          .join(", ")}
      </p>
      <div className="mt-3 grid gap-2 text-sm text-[var(--muted)] md:grid-cols-2">
        <p>Регулярность: {regularity}%</p>
        <p>Время в фокусе: {formatMinutes(focusMinutes)}</p>
      </div>
      {pausedDays > 0 ? (
        <p className="mt-2 text-sm text-[var(--muted)]">
          Паузы: {pausedDays}{" "}
          {pausedDays === 1 ? "день" : pausedDays < 5 ? "дня" : "дней"} — не
          входят в расчёт регулярности.
        </p>
      ) : null}
      <p className="mt-3 text-sm text-[var(--muted)]">
        {regularity >= 70
          ? "Ритм устойчивый: активность распределена по большей части выбранного периода."
          : "Активность сосредоточена в отдельных днях — следующий план лучше сделать ровнее."}
      </p>
      <p className="mt-1 text-xs text-[var(--muted)]">
        Всего выполнено действий: {completedTotal}
      </p>
    </section>
  );
};
