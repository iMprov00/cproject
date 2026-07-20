import * as Dialog from "@radix-ui/react-dialog";
import { ImagePlus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { readImageFile } from "../utils";

interface CompleteTaskDialogProps {
  open: boolean;
  title: string;
  onOpenChange: (open: boolean) => void;
  onSubmit: (evidence: {
    comment: string;
    screenshotDataUrl: string | null;
  }) => void;
}

export const CompleteTaskDialog = ({
  open,
  title,
  onOpenChange,
  onSubmit,
}: CompleteTaskDialogProps) => {
  const [comment, setComment] = useState("");
  const [screenshot, setScreenshot] = useState<string | null>(null);

  const reset = () => {
    setComment("");
    setScreenshot(null);
  };

  const submit = () => {
    const trimmed = comment.trim();
    if (!trimmed && !screenshot) {
      toast.error("Нужен комментарий или скриншот");
      return;
    }
    onSubmit({ comment: trimmed, screenshotDataUrl: screenshot });
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-lg font-semibold text-[var(--text)]">
                Завершить задачу
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
                {title}
              </Dialog.Description>
            </div>
            <Dialog.Close
              className="grid size-9 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--bg)]"
              aria-label="Закрыть"
            >
              <X size={16} />
            </Dialog.Close>
          </div>

          <label className="mt-4 block text-sm text-[var(--text)]">
            Комментарий
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={4}
              placeholder="Ссылка на git-репозиторий или короткое обоснование"
              className="mt-2 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)]"
            />
          </label>

          <div className="mt-4">
            <p className="text-sm text-[var(--text)]">Скриншот (опционально)</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm text-[var(--text)]">
                <ImagePlus size={14} />
                Прикрепить
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={async (event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) return;
                    try {
                      setScreenshot(await readImageFile(file));
                    } catch (error) {
                      toast.error(
                        error instanceof Error
                          ? error.message
                          : "Не удалось загрузить скриншот",
                      );
                    }
                  }}
                />
              </label>
              {screenshot ? (
                <button
                  type="button"
                  onClick={() => setScreenshot(null)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border)] px-3 text-sm text-[var(--muted)]"
                >
                  <Trash2 size={14} /> Убрать
                </button>
              ) : null}
            </div>
            {screenshot ? (
              <img
                src={screenshot}
                alt="Скриншот результата"
                className="mt-3 max-h-40 rounded-xl border border-[var(--border)] object-contain"
              />
            ) : null}
          </div>

          <p className="mt-3 text-xs text-[var(--muted)]">
            Достаточно одного: комментарий или скриншот. Можно оба.
          </p>

          <button
            type="button"
            onClick={submit}
            className="mt-4 min-h-11 w-full rounded-xl bg-[var(--accent)] text-sm font-semibold text-[#06231d]"
          >
            Завершить
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
