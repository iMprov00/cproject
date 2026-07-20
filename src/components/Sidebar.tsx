import {
  BarChart3,
  CalendarCheck,
  Compass,
  Home,
  MessageCircle,
  MoreHorizontal,
  Settings,
} from "lucide-react";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useDashboard } from "../state/DashboardContext";

const items = [
  { to: "/today", label: "Сегодня", icon: Home },
  { to: "/roadmap", label: "Roadmap", icon: Compass },
  { to: "/analytics", label: "Статистика", icon: BarChart3 },
  { to: "/weekly-review", label: "Итоги недели", icon: CalendarCheck },
  { to: "/messages", label: "Сообщения", icon: MessageCircle },
  { to: "/settings", label: "Настройки", icon: Settings },
];

const mobileItems = [
  ...items.slice(0, 3),
  items[4],
  { to: "/more", label: "Ещё", icon: MoreHorizontal },
];

export const Sidebar = () => {
  const { state, activeProfileId } = useDashboard();
  const [currentTime] = useState(() => Date.now());
  const unreadCount = state.messages.filter(
    (message) =>
      message.recipientId === activeProfileId && message.readAt === null,
  ).length;
  const acceptedCall = [...state.callProposals]
    .filter(
      (proposal) =>
        proposal.status === "accepted" &&
        new Date(proposal.startsAt).getTime() > currentTime,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const pendingCall = [...state.callProposals]
    .filter((proposal) => proposal.status === "pending")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const callText = acceptedCall
    ? format(new Date(acceptedCall.startsAt), "d MMMM, HH:mm", { locale: ru })
    : pendingCall
      ? pendingCall.proposedBy === activeProfileId
        ? "Предложение отправлено"
        : "Нужно ответить на предложение"
      : "Время не согласовано";

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)]/85 p-5 backdrop-blur md:flex">
        <div>
          <div className="mb-8 flex items-center gap-3">
            <div className="size-10 overflow-hidden rounded-2xl">
              <img
                src="/favicon.svg"
                alt=""
                className="size-full object-cover"
              />
            </div>
            <div>
              <p className="text-sm uppercase tracking-[0.14em] text-[var(--muted)]">
                Совместный прогресс
              </p>
              <p className="text-lg font-semibold text-[var(--text)]">CProject</p>
            </div>
          </div>
          <nav aria-label="Главная навигация" className="space-y-2">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm transition ${
                      isActive
                        ? "bg-[var(--accent-soft)] text-[var(--text)]"
                        : "text-[var(--muted)] hover:bg-[var(--elevated)] hover:text-[var(--text)]"
                    }`
                  }
                >
                  <Icon size={16} />
                  {item.label}
                  {item.to === "/messages" && unreadCount > 0 ? (
                    <span className="ml-auto rounded-full bg-[var(--accent)] px-2 py-0.5 text-xs font-semibold text-[#06231d]">
                      {unreadCount}
                    </span>
                  ) : null}
                </NavLink>
              );
            })}
          </nav>
        </div>
        <NavLink
          to="/meeting"
          className="block rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 transition hover:bg-[var(--elevated)]"
        >
          <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
            Следующий созвон
          </p>
          <p className="mt-2 text-sm text-[var(--text)]">{callText}</p>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Открыть согласование →
          </p>
        </NavLink>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[var(--border)] bg-[var(--surface)]/95 p-2 backdrop-blur md:hidden">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `relative flex min-h-11 flex-col items-center justify-center rounded-xl text-[10px] ${
                  isActive ? "text-[var(--text)]" : "text-[var(--muted)]"
                }`
              }
            >
              <Icon size={15} />
              {item.label}
              {item.to === "/messages" && unreadCount > 0 ? (
                <span className="absolute right-2 top-0 size-2 rounded-full bg-[var(--accent)]" />
              ) : null}
            </NavLink>
          );
        })}
      </nav>
    </>
  );
};
