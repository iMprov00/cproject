export type ProfileId = "maxim" | "ivan";

export type ThemeMode = "dark" | "light";

export type RoadmapStatus = "done" | "current" | "next" | "planned";
export type RoadmapDocumentStatus = "active" | "archived";
export type CallProposalStatus =
  | "pending"
  | "accepted"
  | "declined"
  | "superseded";

/** ISO weekday: 1 = Monday … 7 = Sunday */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface NotificationSettings {
  enabled: boolean;
  /** Days when reminders may fire (ISO weekdays). */
  days: Weekday[];
  /** Local app-zone times as HH:mm. */
  times: string[];
  /** How many notifications to send for each time slot. */
  repeats: number;
  /** Minutes between repeats of the same time slot. */
  repeatIntervalMinutes: number;
  /** Task summary line */
  includeTaskSummary: boolean;
  /** Simple reminder line */
  includeSimpleReminder: boolean;
  /** Notify when a partner message arrives */
  notifyOnMessages: boolean;
}

/** Proof that a task was finished — comment (incl. git link) and/or screenshot. */
export interface TaskEvidence {
  comment: string;
  screenshotDataUrl: string | null;
  completedAt: string;
}

export type WorkSessionStatus = "idle" | "active" | "paused";

export interface WorkSession {
  status: WorkSessionStatus;
  /** ISO timestamp when the current active segment started. */
  startedAt: string | null;
  /** Banked ms from previous active segments today. */
  accumulatedMs: number;
  /** Local date key (yyyy-MM-dd) the session belongs to. */
  date: string | null;
}

export interface TodayAction {
  id: string;
  profileId: ProfileId;
  commitmentId?: string;
  /** Link to a RoadmapAction.id when generated from the current stage. */
  roadmapActionId?: string;
  title: string;
  direction: string;
  estimateMinutes: number;
  date: string;
  completed: boolean;
  evidence?: TaskEvidence | null;
}

export interface RoadmapAction {
  id: string;
  title: string;
  description?: string;
  minimumMinutes: number;
  completed: boolean;
  evidence?: TaskEvidence | null;
}

export interface RoadmapStage {
  id: string;
  title: string;
  goal: string;
  completionCriteria: string;
  status: RoadmapStatus;
  order: number;
  minimumMinutes: number;
  actions: RoadmapAction[];
}

export interface RoadmapDocument {
  schemaVersion: 1;
  id: string;
  ownerId: ProfileId;
  title: string;
  profession: string;
  description: string;
  status: RoadmapDocumentStatus;
  createdAt: string;
  updatedAt: string;
  stages: RoadmapStage[];
}

export interface Commitment {
  id: string;
  profileId: ProfileId;
  title: string;
  weekStart: string;
  completed: boolean;
}

export interface ActivityRecord {
  id: string;
  profileId: ProfileId;
  date: string;
  direction: string;
  completedActions: number;
  focusMinutes: number;
  plannedMinutes: number;
}

export interface ProfileData {
  id: ProfileId;
  name: string;
  direction: string;
  weeklyResult: string;
  plannedMinutes: number;
  /**
   * Minutes of focus needed in a day for that day to count in regularity.
   * Set in settings by the user.
   */
  dailyGoalMinutes: number;
  motivation: string;
  avatarUrl: string | null;
  notifications: NotificationSettings;
  workSession: WorkSession;
}

export interface CallProposal {
  id: string;
  proposedBy: ProfileId;
  startsAt: string;
  note: string;
  status: CallProposalStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface Message {
  id: string;
  senderId: ProfileId;
  recipientId: ProfileId;
  body: string;
  sentAt: string;
  readAt: string | null;
}

export type WeeklyReviewStatus = "draft" | "published";

export interface WeeklyReview {
  id: string;
  profileId: ProfileId;
  weekStart: string;
  achievement: string;
  obstacle: string;
  lesson: string;
  adjustment: string;
  nextCommitments: string;
  status: WeeklyReviewStatus;
  publishedAt: string | null;
}

export interface ProgressPause {
  id: string;
  profileId: ProfileId;
  startDate: string;
  endDate: string;
  reason: string;
  createdAt: string;
}

export interface DashboardState {
  schemaVersion: 7;
  activeProfileId: ProfileId;
  theme: ThemeMode;
  profiles: Record<ProfileId, ProfileData>;
  roadmaps: RoadmapDocument[];
  callProposals: CallProposal[];
  pauses: ProgressPause[];
  commitments: Commitment[];
  actions: TodayAction[];
  activity: ActivityRecord[];
  messages: Message[];
  weeklyReviews: WeeklyReview[];
}