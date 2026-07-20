import * as Dialog from "@radix-ui/react-dialog";
import { PauseCircle, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface PauseWorkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPauseSession: () => void;
  onPauseDay: (reason: string) => void;
}

export const PauseWorkDialog = ({
  open,
  onOpenChange,
  onPauseSession,
  onPauseDay,
}: PauseWorkDialogProps) => {
  const [reason, setReason] = useState("");

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) setReason("");
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,26rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <PauseCircle className="mt-0.5 text-[var(--accent)]" size={20} />
              <div>
                <Dialog.Title className="text-lg font-semibold text-[var(--text)]">
                  Пауза
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
                  Остановить таймер или отметить весь день как паузу в статистике.
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close
              className="grid size-9 place-items-center rounded-lg text-[var(--muted)] hover:bg-[var(--bg)]"
              aria-label="Закрыть"
            >
              <X size={16} />
            </Dialog.Close>
          </div>

          <button
            type="button"
            onClick={() => {
              onPauseSession();
              onOpenChange(false);
            }}
            className="mt-4 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-medium text-[var(--text)]"
          >
            Приостановить сессию
          </button>

          <label className="mt-4 block text-sm text-[var(--text)]">
            Пауза на весь день — причина
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Например: срочные дела на работе"
              className="mt-2 min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              const trimmed = reason.trim();
              if (!trimmed) {
                toast.error("Укажите причину паузы на день");
                return;
              }
              onPauseDay(trimmed);
              setReason("");
              onOpenChange(false);
            }}
            className="mt-3 min-h-11 w-full rounded-xl bg-[var(--accent)] text-sm font-semibold text-[#06231d]"
          >
            Пауза на сегодня
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
