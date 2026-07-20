import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { format } from "date-fns";
import {
  type AuthSession,
  authenticate,
  loadSession,
  saveSession,
} from "../auth";
import {
  activateRoadmap,
  archiveActiveRoadmap,
} from "../roadmap-schema";
import { loadState, resetState, saveState } from "../storage";
import type {
  CallProposal,
  DashboardState,
  Message,
  NotificationSettings,
  ProfileId,
  ProgressPause,
  RoadmapDocument,
  WeeklyReview,
} from "../types";

interface DashboardContextValue {
  state: DashboardState;
  session: AuthSession | null;
  activeProfileId: ProfileId;
  partnerId: ProfileId;
  login: (loginName: string, password: string) => boolean;
  logout: () => void;
  toggleTheme: () => void;
  setAvatar: (avatarUrl: string | null) => void;
  updateNotifications: (patch: Partial<NotificationSettings>) => void;
  toggleAction: (actionId: string) => boolean;
  sendMessage: (body: string) => Message;
  markMessagesRead: () => void;
  proposeCall: (startsAt: string, note: string) => CallProposal;
  respondToCall: (proposalId: string, accept: boolean) => void;
  addPause: (input: {
    startDate: string;
    endDate: string;
    reason: string;
  }) => ProgressPause;
  removePause: (pauseId: string) => void;
  saveRoadmap: (roadmap: RoadmapDocument) => void;
  importRoadmap: (roadmap: RoadmapDocument) => void;
  archiveRoadmap: (roadmapId: string) => void;
  restoreRoadmap: (roadmapId: string) => void;
  saveWeeklyReview: (
    review: Omit<WeeklyReview, "id" | "profileId" | "weekStart" | "publishedAt">,
  ) => void;
  resetDemo: () => void;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

const makeId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const DashboardProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<DashboardState>(() => loadState());
  const [session, setSession] = useState<AuthSession | null>(() =>
    loadSession(),
  );
  const activeProfileId = session?.profileId ?? state.activeProfileId;
  const partnerId: ProfileId =
    activeProfileId === "maxim" ? "ivan" : "maxim";

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    saveSession(session);
  }, [session]);

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  const value = useMemo<DashboardContextValue>(
    () => ({
      state,
      session,
      activeProfileId,
      partnerId,
      login: (loginName, password) => {
        const next = authenticate(loginName, password);
        if (!next) return false;
        setSession(next);
        setState((previous) => ({
          ...previous,
          activeProfileId: next.profileId,
        }));
        return true;
      },
      logout: () => setSession(null),
      toggleTheme: () =>
        setState((previous) => ({
          ...previous,
          theme: previous.theme === "dark" ? "light" : "dark",
        })),
      setAvatar: (avatarUrl) =>
        setState((previous) => ({
          ...previous,
          profiles: {
            ...previous.profiles,
            [activeProfileId]: {
              ...previous.profiles[activeProfileId],
              avatarUrl,
            },
          },
        })),
      updateNotifications: (patch) =>
        setState((previous) => {
          const current = previous.profiles[activeProfileId].notifications;
          return {
            ...previous,
            profiles: {
              ...previous.profiles,
              [activeProfileId]: {
                ...previous.profiles[activeProfileId],
                notifications: {
                  ...current,
                  ...patch,
                  days: patch.days ?? current.days,
                  times: patch.times ?? current.times,
                },
              },
            },
          };
        }),
      toggleAction: (actionId) => {
        const action = state.actions.find((item) => item.id === actionId);
        if (!action) {
          return false;
        }
        const completed = !action.completed;
        setState((previous) => {
          const nextActivity = [...previous.activity];
          const recordIndex = nextActivity.findIndex(
            (record) =>
              record.profileId === action.profileId &&
              record.date === action.date &&
              record.direction === action.direction,
          );
          const delta = completed ? 1 : -1;
          if (recordIndex >= 0) {
            const record = nextActivity[recordIndex];
            nextActivity[recordIndex] = {
              ...record,
              completedActions: Math.max(0, record.completedActions + delta),
              focusMinutes: Math.max(
                0,
                record.focusMinutes + delta * action.estimateMinutes,
              ),
            };
          } else if (completed) {
            nextActivity.push({
              id: makeId(),
              profileId: action.profileId,
              date: action.date,
              direction: action.direction,
              completedActions: 1,
              focusMinutes: action.estimateMinutes,
              plannedMinutes: action.estimateMinutes,
            });
          }
          return {
            ...previous,
            actions: previous.actions.map((item) =>
              item.id === actionId ? { ...item, completed } : item,
            ),
            activity: nextActivity,
            commitments: action.commitmentId
              ? previous.commitments.map((item) =>
                  item.id === action.commitmentId
                    ? { ...item, completed }
                    : item,
                )
              : previous.commitments,
          };
        });
        return completed;
      },
      sendMessage: (body) => {
        const message: Message = {
          id: makeId(),
          senderId: activeProfileId,
          recipientId: partnerId,
          body: body.trim(),
          sentAt: new Date().toISOString(),
          readAt: null,
        };
        setState((previous) => ({
          ...previous,
          messages: [...previous.messages, message],
        }));
        return message;
      },
      markMessagesRead: () =>
        setState((previous) => {
          const hasUnread = previous.messages.some(
            (message) =>
              message.recipientId === activeProfileId &&
              message.readAt === null,
          );
          if (!hasUnread) return previous;
          const readAt = new Date().toISOString();
          return {
            ...previous,
            messages: previous.messages.map((message) =>
              message.recipientId === activeProfileId && message.readAt === null
                ? { ...message, readAt }
                : message,
            ),
          };
        }),
      proposeCall: (startsAt, note) => {
        const proposal: CallProposal = {
          id: makeId(),
          proposedBy: activeProfileId,
          startsAt,
          note: note.trim(),
          status: "pending",
          createdAt: new Date().toISOString(),
          respondedAt: null,
        };
        setState((previous) => ({
          ...previous,
          callProposals: [
            ...previous.callProposals.map((item) =>
              item.proposedBy === activeProfileId && item.status === "pending"
                ? { ...item, status: "superseded" as const }
                : item,
            ),
            proposal,
          ],
        }));
        return proposal;
      },
      respondToCall: (proposalId, accept) =>
        setState((previous) => {
          const proposal = previous.callProposals.find(
            (item) => item.id === proposalId,
          );
          if (
            !proposal ||
            proposal.status !== "pending" ||
            proposal.proposedBy === activeProfileId
          ) {
            return previous;
          }
          const respondedAt = new Date().toISOString();
          return {
            ...previous,
            callProposals: previous.callProposals.map((item) => {
              if (item.id === proposalId) {
                return {
                  ...item,
                  status: accept ? ("accepted" as const) : ("declined" as const),
                  respondedAt,
                };
              }
              if (accept && item.status === "accepted") {
                return { ...item, status: "superseded" as const, respondedAt };
              }
              return item;
            }),
          };
        }),
      addPause: ({ startDate, endDate, reason }) => {
        const pause: ProgressPause = {
          id: makeId(),
          profileId: activeProfileId,
          startDate,
          endDate: endDate < startDate ? startDate : endDate,
          reason: reason.trim(),
          createdAt: new Date().toISOString(),
        };
        setState((previous) => ({
          ...previous,
          pauses: [...previous.pauses, pause],
        }));
        return pause;
      },
      removePause: (pauseId) =>
        setState((previous) => ({
          ...previous,
          pauses: previous.pauses.filter(
            (pause) =>
              !(pause.id === pauseId && pause.profileId === activeProfileId),
          ),
        })),
      saveRoadmap: (roadmap) =>
        setState((previous) => ({
          ...previous,
          roadmaps: previous.roadmaps.map((item) =>
            item.id === roadmap.id ? roadmap : item,
          ),
        })),
      importRoadmap: (roadmap) =>
        setState((previous) => ({
          ...previous,
          roadmaps: [
            ...archiveActiveRoadmap(previous.roadmaps, activeProfileId),
            {
              ...roadmap,
              ownerId: activeProfileId,
              status: "active",
              updatedAt: new Date().toISOString(),
            },
          ],
        })),
      archiveRoadmap: (roadmapId) =>
        setState((previous) => ({
          ...previous,
          roadmaps: previous.roadmaps.map((item) =>
            item.id === roadmapId
              ? { ...item, status: "archived" as const }
              : item,
          ),
        })),
      restoreRoadmap: (roadmapId) =>
        setState((previous) => ({
          ...previous,
          roadmaps: activateRoadmap(previous.roadmaps, roadmapId),
        })),
      saveWeeklyReview: (review) =>
        setState((previous) => {
          const weekStart = format(
            new Date(
              new Date().setDate(
                new Date().getDate() - ((new Date().getDay() + 6) % 7),
              ),
            ),
            "yyyy-MM-dd",
          );
          const existing = previous.weeklyReviews.find(
            (item) =>
              item.profileId === activeProfileId &&
              item.weekStart === weekStart,
          );
          const next: WeeklyReview = {
            ...review,
            id: existing?.id ?? makeId(),
            profileId: activeProfileId,
            weekStart,
            publishedAt:
              review.status === "published"
                ? existing?.publishedAt ?? new Date().toISOString()
                : null,
          };
          return {
            ...previous,
            weeklyReviews: existing
              ? previous.weeklyReviews.map((item) =>
                  item.id === existing.id ? next : item,
                )
              : [...previous.weeklyReviews, next],
          };
        }),
      resetDemo: () => {
        setState(resetState());
      },
    }),
    [activeProfileId, partnerId, session, state],
  );

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};

// Provider and hook intentionally live together to keep the state API cohesive.
// eslint-disable-next-line react-refresh/only-export-components
export const useDashboard = () => {
  const context = useContext(DashboardContext);
  if (!context) {
    throw new Error("useDashboard must be used inside DashboardProvider");
  }
  return context;
};
