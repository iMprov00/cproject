import { Archive, Pencil, RotateCcw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Roadmap } from "../components/Roadmap";
import { RoadmapEditor } from "../components/RoadmapEditor";
import { RoadmapJsonDialog } from "../components/RoadmapJsonDialog";
import { TopBar } from "../components/TopBar";
import { useDashboard } from "../state/DashboardContext";
import { formatMinutes } from "../utils";

export const RoadmapPage = () => {
  const {
    state,
    activeProfileId,
    saveRoadmap,
    importRoadmap,
    archiveRoadmap,
    restoreRoadmap,
  } = useDashboard();
  const [editing, setEditing] = useState(false);
  const profile = state.profiles[activeProfileId];
  const profileRoadmaps = state.roadmaps.filter(
    (roadmap) => roadmap.ownerId === activeProfileId,
  );
  const activeRoadmap = profileRoadmaps.find(
    (roadmap) => roadmap.status === "active",
  );
  const archivedRoadmaps = profileRoadmaps.filter(
    (roadmap) => roadmap.status === "archived",
  );

  return (
    <div className="space-y-4">
      <TopBar
        title="Roadmap"
        description={`Управляемый план перехода в ${profile.direction}. Его можно редактировать вручную или полностью заменить JSON от ИИ.`}
      />

      {editing && activeRoadmap ? (
        <RoadmapEditor
          key={activeRoadmap.id}
          roadmap={activeRoadmap}
          onCancel={() => setEditing(false)}
          onSave={(roadmap) => {
            saveRoadmap(roadmap);
            setEditing(false);
            toast.success("Roadmap сохранён");
          }}
        />
      ) : (
        <>
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
                Активный roadmap
              </p>
              <h2 className="mt-1 text-xl font-semibold text-[var(--text)]">
                {activeRoadmap?.title ?? "Не выбран"}
              </h2>
              {activeRoadmap ? (
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {activeRoadmap.profession} · {activeRoadmap.stages.length} этапов ·
                  минимум{" "}
                  {formatMinutes(
                    activeRoadmap.stages.reduce(
                      (sum, stage) => sum + stage.minimumMinutes,
                      0,
                    ),
                  )}
                </p>
              ) : (
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Восстановите roadmap из архива или импортируйте JSON.
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {activeRoadmap ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
                  >
                    <Pencil size={15} /> Редактировать
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          "Переместить активный roadmap в архив?",
                        )
                      ) {
                        archiveRoadmap(activeRoadmap.id);
                        toast.success("Roadmap перемещён в архив");
                      }
                    }}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)]"
                  >
                    <Archive size={15} /> В архив
                  </button>
                </>
              ) : null}
              <RoadmapJsonDialog
                roadmap={activeRoadmap}
                ownerId={activeProfileId}
                onImport={importRoadmap}
              />
            </div>
          </section>

          {activeRoadmap ? (
            <Roadmap
              key={activeRoadmap.id}
              items={[...activeRoadmap.stages].sort((a, b) => a.order - b.order)}
            />
          ) : null}

          <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-lg font-semibold text-[var(--text)]">Архив</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              У каждого пользователя может быть только один активный roadmap.
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {archivedRoadmaps.length ? (
                archivedRoadmaps.map((roadmap) => (
                  <article
                    key={roadmap.id}
                    className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4"
                  >
                    <h3 className="font-semibold text-[var(--text)]">
                      {roadmap.title}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {roadmap.profession} · {roadmap.stages.length} этапов
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            "Восстановить этот roadmap? Текущий активный будет архивирован.",
                          )
                        ) {
                          restoreRoadmap(roadmap.id);
                          toast.success("Roadmap восстановлен");
                        }
                      }}
                      className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-3 text-sm"
                    >
                      <RotateCcw size={14} /> Сделать активным
                    </button>
                  </article>
                ))
              ) : (
                <p className="text-sm text-[var(--muted)]">
                  Архив пока пуст.
                </p>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
