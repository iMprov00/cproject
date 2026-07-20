import * as Dialog from "@radix-ui/react-dialog";
import { Copy, Download, FileJson, Upload, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  parseRoadmapJson,
  serializeRoadmap,
} from "../roadmap-schema";
import type { ProfileId, RoadmapDocument } from "../types";
import { formatMinutes } from "../utils";

interface RoadmapJsonDialogProps {
  roadmap?: RoadmapDocument;
  ownerId: ProfileId;
  onImport: (roadmap: RoadmapDocument) => void;
}

export const RoadmapJsonDialog = ({
  roadmap,
  ownerId,
  onImport,
}: RoadmapJsonDialogProps) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [reassignOwner, setReassignOwner] = useState(false);
  const [preview, setPreview] = useState<RoadmapDocument | null>(null);
  const [errors, setErrors] = useState<string[]>([]);

  const validate = () => {
    const result = parseRoadmapJson(text, ownerId, reassignOwner);
    setErrors(result.errors);
    setPreview(result.value ?? null);
  };

  const copy = async () => {
    if (!roadmap) return;
    try {
      await navigator.clipboard.writeText(serializeRoadmap(roadmap));
      toast.success("JSON скопирован");
    } catch {
      toast.error("Не удалось скопировать JSON");
    }
  };

  const download = () => {
    if (!roadmap) return;
    const blob = new Blob([serializeRoadmap(roadmap)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${roadmap.title.toLowerCase().replace(/[^a-zа-я0-9]+/gi, "-")}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)]"
        >
          <FileJson size={16} /> JSON
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[92vh] w-[min(94vw,760px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-[var(--text)] shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-xl font-semibold">
                Импорт и экспорт JSON
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
                Передайте экспорт ИИ или загрузите сгенерированный roadmap.
              </Dialog.Description>
            </div>
            <Dialog.Close
              aria-label="Закрыть"
              className="grid size-10 place-items-center rounded-xl hover:bg-[var(--elevated)]"
            >
              <X size={16} />
            </Dialog.Close>
          </div>

          {roadmap ? (
            <section className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <h3 className="font-semibold">Экспорт активного roadmap</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={copy}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm"
                >
                  <Copy size={15} /> Копировать
                </button>
                <button
                  type="button"
                  onClick={download}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm"
                >
                  <Download size={15} /> Скачать файл
                </button>
              </div>
            </section>
          ) : null}

          <section className="mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold">Импорт</h3>
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] px-4 text-sm">
                <Upload size={15} /> Выбрать файл
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    if (!file) return;
                    setText(await file.text());
                    setPreview(null);
                    setErrors([]);
                  }}
                />
              </label>
            </div>
            <textarea
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                setPreview(null);
                setErrors([]);
              }}
              placeholder="Вставьте JSON roadmap"
              spellCheck={false}
              className="mt-3 min-h-56 w-full resize-y rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs outline-none focus:border-[var(--accent)]"
            />
            <label className="mt-3 flex items-start gap-2 text-sm text-[var(--muted)]">
              <input
                type="checkbox"
                checked={reassignOwner}
                onChange={(event) => setReassignOwner(event.target.checked)}
                className="mt-1"
              />
              Если JSON создан для другого профиля, назначить его текущему
              пользователю
            </label>
            <button
              type="button"
              disabled={!text.trim()}
              onClick={validate}
              className="mt-3 min-h-11 rounded-xl border border-[var(--border)] px-4 text-sm disabled:opacity-40"
            >
              Проверить JSON
            </button>

            {errors.length ? (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-red-400/30 bg-red-400/10 p-4"
              >
                <p className="font-medium">Найдены ошибки</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[var(--muted)]">
                  {errors.slice(0, 8).map((error) => (
                    <li key={error}>{error}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {preview ? (
              <div className="mt-4 rounded-2xl border border-[var(--accent-soft-strong)] bg-[var(--accent-soft)] p-4">
                <p className="text-xs uppercase tracking-[0.12em] text-[var(--muted)]">
                  Предпросмотр
                </p>
                <h3 className="mt-2 text-lg font-semibold">{preview.title}</h3>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  {preview.profession} · {preview.stages.length} этапов · минимум{" "}
                  {formatMinutes(
                    preview.stages.reduce(
                      (sum, stage) => sum + stage.minimumMinutes,
                      0,
                    ),
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Импортировать roadmap? Текущий активный roadmap будет перемещён в архив.",
                      )
                    ) {
                      onImport(preview);
                      setOpen(false);
                      setText("");
                      setPreview(null);
                      toast.success("Roadmap импортирован");
                    }
                  }}
                  className="mt-4 min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
                >
                  Импортировать и активировать
                </button>
              </div>
            ) : null}
          </section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
