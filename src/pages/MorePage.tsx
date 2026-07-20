import {
  CalendarCheck,
  CalendarClock,
  ChevronRight,
  PauseCircle,
  Settings,
} from "lucide-react";
import { Link } from "react-router-dom";
import { TopBar } from "../components/TopBar";

const links = [
  {
    to: "/meeting",
    title: "Следующий созвон",
    description: "Предложить время или ответить на предложение партнёра.",
    icon: CalendarClock,
  },
  {
    to: "/pauses",
    title: "Паузы",
    description: "Отпуск или день в дороге — без порчи регулярности.",
    icon: PauseCircle,
  },
  {
    to: "/weekly-review",
    title: "Итоги недели",
    description: "Зафиксировать достижение, препятствие и следующий шаг.",
    icon: CalendarCheck,
  },
  {
    to: "/settings",
    title: "Настройки",
    description: "Тема, демо-профиль и сброс локальных данных.",
    icon: Settings,
  },
];

export const MorePage = () => (
  <div className="space-y-4">
    <TopBar title="Ещё" description="Дополнительные разделы CProject." />
    <section className="space-y-3">
      {links.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className="flex min-h-20 items-center gap-4 rounded-[20px] border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-[var(--accent-soft)]">
              <Icon size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <strong className="text-[var(--text)]">{item.title}</strong>
              <span className="mt-1 block text-sm text-[var(--muted)]">
                {item.description}
              </span>
            </span>
            <ChevronRight size={17} className="text-[var(--muted)]" />
          </Link>
        );
      })}
    </section>
  </div>
);
