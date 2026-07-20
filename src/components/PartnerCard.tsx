import { MessageCircle, X } from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useDashboard } from "../state/DashboardContext";
import { formatProfileName } from "../utils";
import { Avatar } from "./Avatar";
import * as Dialog from "@radix-ui/react-dialog";

export const PartnerCard = () => {
  const { state, partnerId, sendMessage } = useDashboard();
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const partner = state.profiles[partnerId];
  const commitments = state.commitments.filter(
    (item) => item.profileId === partnerId,
  );
  const lastMessage = useMemo(
    () =>
      [...state.messages]
        .filter(
          (message) =>
            message.senderId === partnerId || message.recipientId === partnerId,
        )
        .sort((a, b) => b.sentAt.localeCompare(a.sentAt))[0],
    [partnerId, state.messages],
  );

  const submit = () => {
    const text = body.trim();
    if (!text) {
      return;
    }
    sendMessage(text);
    setBody("");
    setOpen(false);
    toast.success(
      `Сообщение для ${formatProfileName(partnerId, "genitive")} сохранено`,
    );
  };

  return (
    <section className="rounded-[24px] border border-[var(--border)] bg-[var(--surface)] p-5 shadow-[var(--card-shadow)]">
      <p className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
        Партнёр
      </p>
      <div className="mt-3 flex items-center gap-3">
        <Avatar name={partner.name} avatarUrl={partner.avatarUrl} size="sm" />
        <div>
          <p className="text-lg font-semibold text-[var(--text)]">{partner.name}</p>
          <p className="text-sm text-[var(--muted)]">{partner.direction}</p>
        </div>
      </div>
      <p className="mt-4 text-sm text-[var(--muted)]">
        Недельный прогресс: {commitments.filter((item) => item.completed).length} из{" "}
        {commitments.length}
      </p>
      {lastMessage ? (
        <blockquote className="mt-3 rounded-2xl bg-[var(--bg)] p-3 text-sm text-[var(--muted)]">
          «{lastMessage.body}»
        </blockquote>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d]"
            >
              <MessageCircle size={16} />
              Написать поддержку
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <Dialog.Title className="text-xl font-semibold text-[var(--text)]">
                    Сообщение для {formatProfileName(partnerId, "genitive")}
                  </Dialog.Title>
                  <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
                    Напишите конкретно, что вы заметили и хотите поддержать.
                  </Dialog.Description>
                </div>
                <Dialog.Close
                  aria-label="Закрыть"
                  className="grid size-10 place-items-center rounded-xl text-[var(--muted)] hover:bg-[var(--elevated)]"
                >
                  <X size={17} />
                </Dialog.Close>
              </div>
              <textarea
                autoFocus
                value={body}
                maxLength={500}
                onChange={(event) => setBody(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    submit();
                  }
                }}
                placeholder="Например: видел твой прогресс с игровым циклом…"
                className="mt-5 min-h-36 w-full resize-none rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
              />
              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--muted)]">{body.length}/500</span>
                <button
                  type="button"
                  disabled={!body.trim()}
                  onClick={submit}
                  className="min-h-11 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-[#06231d] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Отправить
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
        <Link
          to="/analytics?who=partner"
          className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)] hover:bg-[var(--elevated)]"
        >
          Статистика
        </Link>
        <Link
          to="/messages"
          className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border)] px-4 text-sm text-[var(--text)] hover:bg-[var(--elevated)]"
        >
          Открыть диалог
        </Link>
      </div>
    </section>
  );
};
