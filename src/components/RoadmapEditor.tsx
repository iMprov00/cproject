import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Plus,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { normalizeStage, validateRoadmap } from "../roadmap-schema";
import type {
  RoadmapAction,
  RoadmapDocument,
  RoadmapStage,
} from "../types";

interface RoadmapEditorProps {
  roadmap: RoadmapDocument;
  onSave: (roadmap: RoadmapDocument) => void;
  onCancel: () => void;
}

const statusLabel: Record<RoadmapStage["status"], string> = {
  done: "Завершён",
  current: "Текущий",
  next: "Следующий",
  planned: "Запланирован",
};

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

const newAction = (): RoadmapAction => ({
  id: makeId("action"),
  title: "Новое действие",
  description: "",
  minimumMinutes: 30,
  completed: false,
});

const newStage = (order: number): RoadmapStage => ({
  id: makeId("stage"),
  title: "Новый этап",
  goal: "Опишите практический результат этапа.",
  completionCriteria: "Укажите проверяемый критерий завершения.",
  status: "planned",
  order,
  minimumMinutes: 60,
  actions: [newAction()],
});

const stageMatches = (stage: RoadmapStage, query: string) => {
  const haystack = [
    stage.title,
    stage.goal,
    stage.completionCriteria,
    statusLabel[stage.status],
    ...stage.actions.flatMap((action) => [
      action.title,
      action.description ?? "",
    ]),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(query);
};

export const RoadmapEditor = ({
  roadmap,
  onSave,
  onCancel,
}: RoadmapEditorProps) => {
  const [draft, setDraft] = useState<RoadmapDocument>(() =>
    structuredClone(roadmap),
  );
  const [stageQuery, setStageQuery] = useState("");
  const [selectedStageId, setSelectedStageId] = useState<string | null>(null);

  const selectedStage = draft.stages.find(
    (stage) => stage.id === selectedStageId,
  );
  const selectedIndex = selectedStage
    ? draft.stages.findIndex((stage) => stage.id === selectedStage.id)
    : -1;

  const filteredStages = useMemo(() => {
    const query = stageQuery.trim().toLowerCase();
    if (!query) return draft.stages;
    return draft.stages.filter((stage) => stageMatches(stage, query));
  }, [draft.stages, stageQuery]);

  const updateStage = (
    stageId: string,
    updater: (stage: RoadmapStage) => RoadmapStage,
  ) =>
    setDraft((previous) => ({
      ...previous,
      stages: previous.stages.map((stage) =>
        stage.id === stageId ? updater(stage) : stage,
      ),
    }));

  const updateAction = (
    stageId: string,
    actionId: string,
    patch: Partial<RoadmapAction>,
  ) =>
    updateStage(stageId, (stage) => ({
      ...stage,
      actions: stage.actions.map((action) =>
        action.id === actionId ? { ...action, ...patch } : action,
      ),
    }));

  const moveStage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= draft.stages.length) return;
    setDraft((previous) => {
      const stages = [...previous.stages];
      [stages[index], stages[target]] = [stages[target], stages[index]];
      return {
        ...previous,
        stages: stages.map((stage, order) => normalizeStage(stage, order)),
      };
    });
  };

  const save = () => {
    const normalized = {
      ...draft,
      updatedAt: new Date().toISOString(),
      stages: draft.stages.map((stage, order) =>
        normalizeStage(stage, order),
      ),
    };
    const validation = validateRoadmap(normalized);
    if (!validation.ok || !validation.value) {
      toast.error("Roadmap не сохранён", {
        description: validation.errors[0],
      });
      return;
    }
    onSave(validation.value);
  };

  const addStage = () => {
    const stage = newStage(draft.stages.length);
    setDraft((previous) => ({
      ...previous,
      stages: [...previous.stages, stage],
    }));
    setStageQuery("");
    setSelectedStageId(stage.id);
  };

  return (
    <section className="space-y-4">
      <div className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
              Редактор roadmap
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--text)]">
              Основные данные
            </h2>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)]"
            >
              <X size={15} /> Отмена
            </button>
            <button
              type="button"
              onClick={save}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
            >
              <Save size={15} /> Сохранить
            </button>
          </div>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <label className="text-sm text-[var(--text)]">
            Название
            <input
              value={draft.title}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  title: event.target.value,
                }))
              }
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
            />
          </label>
          <label className="text-sm text-[var(--text)]">
            Профессия
            <input
              value={draft.profession}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  profession: event.target.value,
                }))
              }
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
            />
          </label>
          <label className="text-sm text-[var(--text)] md:col-span-2">
            Описание
            <textarea
              value={draft.description}
              onChange={(event) =>
                setDraft((previous) => ({
                  ...previous,
                  description: event.target.value,
                }))
              }
              className="mt-2 min-h-24 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
            />
          </label>
        </div>
      </div>

      {selectedStage && selectedIndex >= 0 ? (
        <article className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedStageId(null)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)]"
            >
              <ArrowLeft size={15} /> К списку этапов
            </button>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={selectedIndex === 0}
                onClick={() => moveStage(selectedIndex, -1)}
                aria-label="Переместить этап выше"
                className="grid size-10 place-items-center rounded-xl border border-[var(--border)] disabled:opacity-30"
              >
                <ArrowUp size={15} />
              </button>
              <button
                type="button"
                disabled={selectedIndex === draft.stages.length - 1}
                onClick={() => moveStage(selectedIndex, 1)}
                aria-label="Переместить этап ниже"
                className="grid size-10 place-items-center rounded-xl border border-[var(--border)] disabled:opacity-30"
              >
                <ArrowDown size={15} />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Удалить этап «${selectedStage.title}» со всеми действиями?`,
                    )
                  ) {
                    setDraft((previous) => ({
                      ...previous,
                      stages: previous.stages
                        .filter((item) => item.id !== selectedStage.id)
                        .map((item, order) => normalizeStage(item, order)),
                    }));
                    setSelectedStageId(null);
                  }
                }}
                aria-label="Удалить этап"
                className="grid size-10 place-items-center rounded-xl border border-[var(--border)] text-[var(--muted)] hover:text-[var(--danger)]"
              >
                <Trash2 size={15} />
              </button>
            </div>
          </div>

          <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
            Этап {selectedIndex + 1} из {draft.stages.length}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <label className="text-sm text-[var(--text)]">
              Название этапа
              <input
                value={selectedStage.title}
                onChange={(event) =>
                  updateStage(selectedStage.id, (item) => ({
                    ...item,
                    title: event.target.value,
                  }))
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
            </label>
            <label className="text-sm text-[var(--text)]">
              Статус
              <select
                value={selectedStage.status}
                onChange={(event) =>
                  updateStage(selectedStage.id, (item) => ({
                    ...item,
                    status: event.target.value as RoadmapStage["status"],
                  }))
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              >
                <option value="done">Завершён</option>
                <option value="current">Текущий</option>
                <option value="next">Следующий</option>
                <option value="planned">Запланирован</option>
              </select>
            </label>
            <label className="text-sm text-[var(--text)] md:col-span-2">
              Цель этапа
              <textarea
                value={selectedStage.goal}
                onChange={(event) =>
                  updateStage(selectedStage.id, (item) => ({
                    ...item,
                    goal: event.target.value,
                  }))
                }
                className="mt-2 min-h-20 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
              />
            </label>
            <label className="text-sm text-[var(--text)]">
              Критерий завершения
              <textarea
                value={selectedStage.completionCriteria}
                onChange={(event) =>
                  updateStage(selectedStage.id, (item) => ({
                    ...item,
                    completionCriteria: event.target.value,
                  }))
                }
                className="mt-2 min-h-24 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3"
              />
            </label>
            <label className="text-sm text-[var(--text)]">
              Минимальное время, минут
              <input
                type="number"
                min={0}
                value={selectedStage.minimumMinutes}
                onChange={(event) =>
                  updateStage(selectedStage.id, (item) => ({
                    ...item,
                    minimumMinutes: Number(event.target.value),
                  }))
                }
                className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
              />
            </label>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-semibold text-[var(--text)]">Действия этапа</h3>
              <button
                type="button"
                onClick={() =>
                  updateStage(selectedStage.id, (item) => ({
                    ...item,
                    actions: [...item.actions, newAction()],
                  }))
                }
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--border)] px-3 text-sm"
              >
                <Plus size={14} /> Добавить
              </button>
            </div>
            <div className="mt-3 space-y-3">
              {selectedStage.actions.map((action) => (
                <div
                  key={action.id}
                  className="grid gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 md:grid-cols-[auto_1fr_150px_auto]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateAction(selectedStage.id, action.id, {
                        completed: !action.completed,
                      })
                    }
                    aria-pressed={action.completed}
                    aria-label={`Выполнение действия: ${action.title}`}
                    className={`grid size-10 place-items-center rounded-xl border ${
                      action.completed
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[#06231d]"
                        : "border-[var(--border)]"
                    }`}
                  >
                    <Check size={15} />
                  </button>
                  <div className="space-y-2">
                    <input
                      value={action.title}
                      onChange={(event) =>
                        updateAction(selectedStage.id, action.id, {
                          title: event.target.value,
                        })
                      }
                      aria-label="Название действия"
                      className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    />
                    <input
                      value={action.description ?? ""}
                      onChange={(event) =>
                        updateAction(selectedStage.id, action.id, {
                          description: event.target.value,
                        })
                      }
                      placeholder="Описание, необязательно"
                      aria-label="Описание действия"
                      className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                    />
                  </div>
                  <label className="text-xs text-[var(--muted)]">
                    Минимум, минут
                    <input
                      type="number"
                      min={0}
                      value={action.minimumMinutes}
                      onChange={(event) =>
                        updateAction(selectedStage.id, action.id, {
                          minimumMinutes: Number(event.target.value),
                        })
                      }
                      className="mt-1 min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Удалить действие «${action.title}»?`)) {
                        updateStage(selectedStage.id, (item) => ({
                          ...item,
                          actions: item.actions.filter(
                            (candidate) => candidate.id !== action.id,
                          ),
                        }));
                      }
                    }}
                    aria-label="Удалить действие"
                    className="grid size-10 place-items-center rounded-xl text-[var(--muted)]"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </article>
      ) : (
        <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                Этапы
              </p>
              <h2 className="mt-1 text-xl font-semibold text-[var(--text)]">
                Выберите этап для редактирования
              </h2>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Сначала найдите нужный этап — так удобнее, когда roadmap большой.
              </p>
            </div>
            <button
              type="button"
              onClick={addStage}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-dashed border-[var(--border)] px-4 text-sm text-[var(--text)]"
            >
              <Plus size={16} /> Добавить этап
            </button>
          </div>

          <label className="relative mt-5 block">
            <span className="sr-only">Поиск этапа</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
            />
            <input
              value={stageQuery}
              onChange={(event) => setStageQuery(event.target.value)}
              placeholder="Поиск по названию, цели, действиям…"
              className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2 pl-10 pr-3 text-sm text-[var(--text)]"
            />
          </label>

          <ul className="mt-4 space-y-2">
            {filteredStages.length === 0 ? (
              <li className="rounded-2xl border border-dashed border-[var(--border)] p-6 text-center text-sm text-[var(--muted)]">
                Ничего не найдено. Измените запрос или добавьте новый этап.
              </li>
            ) : (
              filteredStages.map((stage) => {
                const index = draft.stages.findIndex(
                  (item) => item.id === stage.id,
                );
                return (
                  <li key={stage.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedStageId(stage.id)}
                      className="flex w-full min-h-16 items-start justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-left transition hover:border-[var(--accent-soft-strong)] hover:bg-[var(--elevated)]"
                    >
                      <span className="min-w-0">
                        <span className="block text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                          Этап {index + 1} · {statusLabel[stage.status]}
                        </span>
                        <strong className="mt-1 block text-[var(--text)]">
                          {stage.title}
                        </strong>
                        <span className="mt-1 line-clamp-2 block text-sm text-[var(--muted)]">
                          {stage.goal}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-[var(--muted)]">
                        {stage.actions.length} действий
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </section>
      )}
    </section>
  );
};
