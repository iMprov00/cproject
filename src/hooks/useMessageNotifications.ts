import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { showAppNotification } from "../notifications";
import { useDashboard } from "../state/DashboardContext";

/** Fires a browser notification when a new partner message arrives. */
export const useMessageNotifications = () => {
  const { state, session, activeProfileId, partnerId } = useDashboard();
  const { pathname } = useLocation();
  const knownIdsRef = useRef<Set<string> | null>(null);
  const profileKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!session) {
      knownIdsRef.current = null;
      profileKeyRef.current = null;
      return;
    }

    const profileKey = `${session.profileId}:${activeProfileId}`;
    const incoming = state.messages.filter(
      (message) =>
        message.recipientId === activeProfileId &&
        message.senderId === partnerId,
    );

    if (profileKeyRef.current !== profileKey || knownIdsRef.current === null) {
      profileKeyRef.current = profileKey;
      knownIdsRef.current = new Set(incoming.map((message) => message.id));
      return;
    }

    const settings = state.profiles[activeProfileId].notifications;
    const partnerName = state.profiles[partnerId].name;
    const known = knownIdsRef.current;
    const fresh = incoming.filter((message) => !known.has(message.id));

    for (const message of fresh) {
      known.add(message.id);
      if (!settings.enabled || !settings.notifyOnMessages) continue;
      if (typeof Notification === "undefined") continue;
      if (Notification.permission !== "granted") continue;
      // Don't interrupt if the chat is already open and visible.
      if (
        document.visibilityState === "visible" &&
        pathname.startsWith("/messages")
      ) {
        continue;
      }
      const preview =
        message.body.length > 140
          ? `${message.body.slice(0, 137)}…`
          : message.body;
      void showAppNotification(`${partnerName} · сообщение`, preview);
    }
  }, [
    activeProfileId,
    partnerId,
    pathname,
    session,
    state.messages,
    state.profiles,
  ]);
};
