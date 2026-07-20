import { format } from "date-fns";
import { ru } from "date-fns/locale";
import { Send } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { TopBar } from "../components/TopBar";
import { useDashboard } from "../state/DashboardContext";
import { formatProfileName } from "../utils";

export const MessagesPage = () => {
  const {
    state,
    activeProfileId,
    partnerId,
    sendMessage,
    markMessagesRead,
  } = useDashboard();
  const [body, setBody] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const partner = state.profiles[partnerId];
  const conversation = useMemo(
    () =>
      state.messages
        .filter(
          (message) =>
            (message.senderId === activeProfileId &&
              message.recipientId === partnerId) ||
            (message.senderId === partnerId &&
              message.recipientId === activeProfileId),
        )
        .sort((a, b) => a.sentAt.localeCompare(b.sentAt)),
    [activeProfileId, partnerId, state.messages],
  );

  useEffect(() => {
    markMessagesRead();
    // Only when opening messages for the current profile — not on every
    // markMessagesRead identity change (that caused a render loop).
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional
  }, [activeProfileId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [conversation.length]);

  const submit = () => {
    const text = body.trim();
    if (!text) {
      return;
    }
    sendMessage(text);
    setBody("");
    toast.success(
      `Сообщение для ${formatProfileName(partnerId, "genitive")} отправлено`,
    );
  };

  return (
    <div className="space-y-4">
      <TopBar
        title="Сообщения"
        description={`Локальная демонстрация диалога с ${formatProfileName(partnerId, "instrumental")}. Реальная синхронизация между устройствами появится вместе с backend.`}
      />

      <section className="flex min-h-[600px] flex-col overflow-hidden rounded-[24px] border border-[var(--border)] bg-[var(--surface)]">
        <header className="flex items-center gap-3 border-b border-[var(--border)] p-4">
          <div className="grid size-11 place-items-center rounded-2xl bg-[var(--accent-soft)] font-semibold">
            {partner.name[0]}
          </div>
          <div>
            <h2 className="font-semibold text-[var(--text)]">{partner.name}</h2>
            <p className="text-sm text-[var(--muted)]">{partner.direction}</p>
          </div>
        </header>

        <div
          className="flex-1 space-y-3 overflow-y-auto p-4 md:p-6"
          aria-live="polite"
        >
          {conversation.map((message) => {
            const own = message.senderId === activeProfileId;
            return (
              <article
                key={message.id}
                className={`max-w-[82%] rounded-2xl px-4 py-3 ${
                  own
                    ? "ml-auto bg-[var(--accent)] text-[#06231d]"
                    : "bg-[var(--bg)] text-[var(--text)]"
                }`}
              >
                <p className="whitespace-pre-wrap text-sm">{message.body}</p>
                <p
                  className={`mt-2 text-[11px] ${
                    own ? "text-[#174b40]" : "text-[var(--muted)]"
                  }`}
                >
                  {format(new Date(message.sentAt), "d MMM, HH:mm", {
                    locale: ru,
                  })}
                  {own ? ` · ${message.readAt ? "прочитано" : "доставлено"}` : ""}
                </p>
              </article>
            );
          })}
          <div ref={endRef} />
        </div>

        <div className="border-t border-[var(--border)] p-3 md:p-4">
          <div className="flex items-end gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2 focus-within:border-[var(--accent)]">
            <textarea
              value={body}
              maxLength={1000}
              rows={2}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
              placeholder={`Сообщение для ${formatProfileName(partnerId, "genitive")}`}
              aria-label={`Сообщение для ${formatProfileName(partnerId, "genitive")}`}
              className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-2 py-2 text-sm text-[var(--text)] outline-none"
            />
            <button
              type="button"
              disabled={!body.trim()}
              onClick={submit}
              aria-label="Отправить сообщение"
              className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-[#06231d] disabled:opacity-40"
            >
              <Send size={17} />
            </button>
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Enter — отправить, Shift+Enter — новая строка
          </p>
        </div>
      </section>
    </div>
  );
};
