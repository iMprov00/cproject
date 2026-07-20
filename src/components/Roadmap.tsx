import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import type { RoadmapStage, RoadmapStatus } from "../types";
import { formatMinutes } from "../utils";

interface RoadmapProps {
  items: RoadmapStage[];
}

const statusText: Record<RoadmapStatus, string> = {
  done: "Завершён",
  current: "Текущий",
  next: "Следующий",
  planned: "Запланирован",
};

const statusClass: Record<RoadmapStatus, string> = {
  done: "bg-[var(--surface)] text-[var(--muted)]",
  current: "bg-[var(--accent-soft)] text-[var(--text)]",
  next: "bg-[var(--elevated)] text-[var(--text)]",
  planned: "bg-[var(--surface)] text-[var(--muted)]",
};

export const Roadmap = ({ items }: RoadmapProps) => {
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const selected = useMemo(
    () => items.find((item) => item.id === selectedId) ?? items[0] ?? null,
    [items, selectedId],
  );

  return (
    <section
      id="roadmap-section"
      className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xl font-semibold text-[var(--text)]">Roadmap</h3>
        <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs text-[var(--muted)]">
          {items.length} этапов
        </span>
      </div>
      <p className="mt-2 text-sm text-[var(--muted)]">
        Откройте этап, чтобы увидеть ожидаемый результат, критерий завершения и
        связанные задачи.
      </p>

      <div className="mt-4 overflow-x-auto pb-2">
        <div className="flex min-w-max items-center gap-3">
          {items.map((item, index) => (
            <div key={item.id} className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedId(item.id);
                  setOpen(true);
                }}
                className={`min-h-11 rounded-2xl border border-[var(--border)] px-4 py-3 text-left text-sm transition hover:-translate-y-0.5 ${
                  item.status === "current"
                    ? "bg-[var(--accent-soft)] text-[var(--text)]"
                    : "bg-[var(--bg)] text-[var(--muted)]"
                }`}
              >
                <p className="font-medium">{item.title}</p>
                <p className="text-xs">{statusText[item.status]}</p>
              </button>
              {index < items.length - 1 ? (
                <span className="h-px w-10 bg-[var(--border)]" aria-hidden />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <AnimatePresence>
            {open ? (
              <>
                <Dialog.Overlay asChild forceMount>
                  <motion.div
                    className="fixed inset-0 z-50 bg-black/50"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  />
                </Dialog.Overlay>
                <Dialog.Content asChild forceMount>
                  <motion.div
                    className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 text-[var(--text)] shadow-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {selected ? (
                      <>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Dialog.Title className="text-xl font-semibold">
                              {selected.title}
                            </Dialog.Title>
                            <p
                              className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs ${statusClass[selected.status]}`}
                            >
                              {statusText[selected.status]}
                            </p>
                          </div>
                          <Dialog.Close
                            className="rounded-lg p-2 text-[var(--muted)] transition hover:bg-[var(--elevated)]"
                            aria-label="Закрыть детали этапа"
                          >
                            <X size={16} />
                          </Dialog.Close>
                        </div>
                        <p className="mt-4 text-sm text-[var(--muted)]">
                          {selected.goal}
                        </p>
                        <p className="mt-4 text-sm">
                          <span className="text-[var(--muted)]">
                            Критерий завершения:
                          </span>{" "}
                          {selected.completionCriteria}
                        </p>
                        <p className="mt-3 text-sm">
                          <span className="text-[var(--muted)]">
                            Минимальное время:
                          </span>{" "}
                          {formatMinutes(selected.minimumMinutes)}
                        </p>
                        <ul className="mt-4 space-y-2 text-sm text-[var(--muted)]">
                          {selected.actions.map((action) => (
                            <li
                              key={action.id}
                              className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
                            >
                              <span className="text-[var(--text)]">{action.title}</span>
                              {action.description ? (
                                <span className="mt-1 block text-xs leading-relaxed">
                                  {action.description}
                                </span>
                              ) : null}
                              <span className="mt-1 block text-xs">
                                Минимум: {formatMinutes(action.minimumMinutes)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : null}
                  </motion.div>
                </Dialog.Content>
              </>
            ) : null}
          </AnimatePresence>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
};
