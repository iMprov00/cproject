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
  TaskEvidence,
  TodayAction,
  WeeklyReview,
} from "../types";
import { idleWorkSession, sessionElapsedMs } from "../work-session";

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
  updateDailyGoalMinutes: (minutes: number) => void;
  startWork: () => { createdActions: number };
  pauseWorkSession: () => void;
  resumeWork: () => void;
  pauseWorkDay: (reason: string) => void;
  completeAction: (
    actionId: string,
    evidence: { comment: string; screenshotDataUrl: string | null },
  ) => boolean;
  uncompleteAction: (actionId: string) => void;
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

const todayKey = () => format(new Date(), "yyyy-MM-dd");

const addFocusMinutes = (
  activity: DashboardState["activity"],
  profileId: ProfileId,
  date: string,
  direction: string,
  minutes: number,
  completedDelta = 0,
): DashboardState["activity"] => {
  if (minutes <= 0 && completedDelta === 0) return activity;
  const next = [...activity];
  const index = next.findIndex(
    (record) =>
      record.profileId === profileId &&
      record.date === date &&
      record.direction === direction,
  );
  if (index >= 0) {
    const record = next[index];
    next[index] = {
      ...record,
      completedActions: Math.max(0, record.completedActions + completedDelta),
      focusMinutes: Math.max(0, record.focusMinutes + minutes),
      plannedMinutes: Math.max(
        record.plannedMinutes,
        record.focusMinutes + minutes,
      ),
    };
    return next;
  }
  next.push({
    id: makeId(),
    profileId,
    date,
    direction,
    completedActions: Math.max(0, completedDelta),
    focusMinutes: Math.max(0, minutes),
    plannedMinutes: Math.max(0, minutes),
  });
  return next;
};

const bankSessionMinutes = (
  previous: DashboardState,
  profileId: ProfileId,
): DashboardState => {
  const profile = previous.profiles[profileId];
  const session = profile.workSession;
  if (session.status !== "active") return previous;
  const date = session.date ?? todayKey();
  const elapsed = sessionElapsedMs(session);
  const minutes = Math.floor(elapsed / 60_000);
  const remainder = elapsed % 60_000;
  return {
    ...previous,
    activity: addFocusMinutes(
      previous.activity,
      profileId,
      date,
      profile.direction,
      minutes,
    ),
    profiles: {
      ...previous.profiles,
      [profileId]: {
        ...profile,
        workSession: {
          ...session,
          status: "paused",
          startedAt: null,
          accumulatedMs: remainder,
          date,
        },
      },
    },
  };
};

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
      updateDailyGoalMinutes: (minutes) =>
        setState((previous) => ({
          ...previous,
          profiles: {
            ...previous.profiles,
            [activeProfileId]: {
              ...previous.profiles[activeProfileId],
              dailyGoalMinutes: Math.min(480, Math.max(15, Math.round(minutes))),
            },
          },
        })),
      startWork: () => {
        const date = todayKey();
        const profile = state.profiles[activeProfileId];
        const roadmap = state.roadmaps.find(
          (item) =>
            item.ownerId === activeProfileId && item.status === "active",
        );
        const currentStage = roadmap?.stages.find(
          (stage) => stage.status === "current",
        );
        const existingRoadmapIds = new Set(
          state.actions
            .filter(
              (action) =>
                action.profileId === activeProfileId &&
                action.date === date &&
                action.roadmapActionId,
            )
            .map((action) => action.roadmapActionId),
        );
        const freshActions: TodayAction[] = [];
        currentStage?.actions
          .filter((action) => !action.completed)
          .forEach((action) => {
            if (existingRoadmapIds.has(action.id)) return;
            freshActions.push({
              id: makeId(),
              profileId: activeProfileId,
              roadmapActionId: action.id,
              title: action.title,
              direction: profile.direction,
              estimateMinutes: Math.max(
                15,
                Math.round(action.minimumMinutes / 4) || 30,
              ),
              date,
              completed: false,
              evidence: null,
            });
          });

        setState((previous) => {
          const current = previous.profiles[activeProfileId];
          const session = current.workSession;
          const sameDay = session.date === date;
          const nextSession =
            sameDay && session.status === "paused"
              ? {
                  ...session,
                  status: "active" as const,
                  startedAt: new Date().toISOString(),
                  date,
                }
              : {
                  status: "active" as const,
                  startedAt: new Date().toISOString(),
                  accumulatedMs: sameDay ? session.accumulatedMs : 0,
                  date,
                };
          const alreadyIds = new Set(
            previous.actions
              .filter(
                (action) =>
                  action.profileId === activeProfileId && action.date === date,
              )
              .map((action) => action.roadmapActionId)
              .filter(Boolean),
          );
          const toAdd = freshActions.filter(
            (action) =>
              !action.roadmapActionId || !alreadyIds.has(action.roadmapActionId),
          );
          return {
            ...previous,
            actions: [...previous.actions, ...toAdd],
            profiles: {
              ...previous.profiles,
              [activeProfileId]: {
                ...current,
                workSession: nextSession,
              },
            },
          };
        });
        return { createdActions: freshActions.length };
      },
      pauseWorkSession: () =>
        setState((previous) => bankSessionMinutes(previous, activeProfileId)),
      resumeWork: () =>
        setState((previous) => {
          const profile = previous.profiles[activeProfileId];
          const date = todayKey();
          return {
            ...previous,
            profiles: {
              ...previous.profiles,
              [activeProfileId]: {
                ...profile,
                workSession: {
                  status: "active",
                  startedAt: new Date().toISOString(),
                  accumulatedMs:
                    profile.workSession.date === date
                      ? profile.workSession.accumulatedMs
                      : 0,
                  date,
                },
              },
            },
          };
        }),
      pauseWorkDay: (reason) =>
        setState((previous) => {
          const banked = bankSessionMinutes(previous, activeProfileId);
          const date = todayKey();
          const pause: ProgressPause = {
            id: makeId(),
            profileId: activeProfileId,
            startDate: date,
            endDate: date,
            reason: reason.trim(),
            createdAt: new Date().toISOString(),
          };
          return {
            ...banked,
            pauses: [...banked.pauses, pause],
            profiles: {
              ...banked.profiles,
              [activeProfileId]: {
                ...banked.profiles[activeProfileId],
                workSession: idleWorkSession(),
              },
            },
          };
        }),
      completeAction: (actionId, evidenceInput) => {
        const action = state.actions.find((item) => item.id === actionId);
        if (!action || action.completed) return false;
        const evidence: TaskEvidence = {
          comment: evidenceInput.comment.trim(),
          screenshotDataUrl: evidenceInput.screenshotDataUrl,
          completedAt: new Date().toISOString(),
        };
        if (!evidence.comment && !evidence.screenshotDataUrl) return false;
        setState((previous) => {
          const target = previous.actions.find((item) => item.id === actionId);
          if (!target || target.completed) return previous;
          return {
            ...previous,
            actions: previous.actions.map((item) =>
              item.id === actionId
                ? { ...item, completed: true, evidence }
                : item,
            ),
            activity: addFocusMinutes(
              previous.activity,
              target.profileId,
              target.date,
              target.direction,
              target.estimateMinutes,
              1,
            ),
            commitments: target.commitmentId
              ? previous.commitments.map((item) =>
                  item.id === target.commitmentId
                    ? { ...item, completed: true }
                    : item,
                )
              : previous.commitments,
            roadmaps: target.roadmapActionId
              ? previous.roadmaps.map((roadmap) => {
                  if (
                    roadmap.ownerId !== target.profileId ||
                    roadmap.status !== "active"
                  ) {
                    return roadmap;
                  }
                  return {
                    ...roadmap,
                    updatedAt: new Date().toISOString(),
                    stages: roadmap.stages.map((stage) => ({
                      ...stage,
                      actions: stage.actions.map((stageAction) =>
                        stageAction.id === target.roadmapActionId
                          ? {
                              ...stageAction,
                              completed: true,
                              evidence,
                            }
                          : stageAction,
                      ),
                    })),
                  };
                })
              : previous.roadmaps,
          };
        });
        return true;
      },
      uncompleteAction: (actionId) =>
        setState((previous) => {
          const target = previous.actions.find((item) => item.id === actionId);
          if (!target || !target.completed) return previous;
          return {
            ...previous,
            actions: previous.actions.map((item) =>
              item.id === actionId
                ? { ...item, completed: false, evidence: null }
                : item,
            ),
            activity: addFocusMinutes(
              previous.activity,
              target.profileId,
              target.date,
              target.direction,
              -target.estimateMinutes,
              -1,
            ),
            commitments: target.commitmentId
              ? previous.commitments.map((item) =>
                  item.id === target.commitmentId
                    ? { ...item, completed: false }
                    : item,
                )
              : previous.commitments,
            roadmaps: target.roadmapActionId
              ? previous.roadmaps.map((roadmap) => {
                  if (
                    roadmap.ownerId !== target.profileId ||
                    roadmap.status !== "active"
                  ) {
                    return roadmap;
                  }
                  return {
                    ...roadmap,
                    updatedAt: new Date().toISOString(),
                    stages: roadmap.stages.map((stage) => ({
                      ...stage,
                      actions: stage.actions.map((stageAction) =>
                        stageAction.id === target.roadmapActionId
                          ? {
                              ...stageAction,
                              completed: false,
                              evidence: null,
                            }
                          : stageAction,
                      ),
                    })),
                  };
                })
              : previous.roadmaps,
          };
        }),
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
