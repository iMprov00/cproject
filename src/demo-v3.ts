import { addDays, format, setHours, setMinutes, startOfWeek, subDays } from "date-fns";
import type {
  ActivityRecord,
  DashboardState,
  ProfileId,
  RoadmapDocument,
  RoadmapStage,
  TodayAction,
} from "./types";

const now = new Date();
const dateKey = (date: Date) => format(date, "yyyy-MM-dd");
const today = dateKey(now);
const weekStart = dateKey(startOfWeek(now, { weekStartsOn: 1 }));

type StageSeed = [
  string,
  string,
  string,
  string,
  RoadmapStage["status"],
  number,
  Array<[string, number]>,
];

const stages = (seeds: StageSeed[]): RoadmapStage[] =>
  seeds.map(([id, title, goal, criteria, status, minimumMinutes, tasks], order) => ({
    id,
    title,
    goal,
    completionCriteria: criteria,
    status,
    order,
    minimumMinutes,
    actions: tasks.map(([task, minutes], index) => ({
      id: `${id}-action-${index}`,
      title: task,
      description: "",
      minimumMinutes: minutes,
      completed: status === "done",
    })),
  }));

const roadmap = (
  ownerId: ProfileId,
  title: string,
  profession: string,
  description: string,
  stageSeeds: StageSeed[],
): RoadmapDocument => ({
  schemaVersion: 1,
  id: `roadmap-${ownerId}-active`,
  ownerId,
  title,
  profession,
  description,
  status: "active",
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
  stages: stages(stageSeeds),
});

const roadmaps: RoadmapDocument[] = [
  roadmap("maxim", "Переход в DevOps", "DevOps Engineer", "От системной базы до проекта в портфолио и подготовки к собеседованиям.", [
    ["devops-linux", "Linux и сети", "Работать в Linux и понимать сетевой запрос.", "Развёрнут сервер с SSH и диагностикой сети.", "done", 900, [["Права и процессы", 240], ["TCP/IP и DNS", 300], ["SSH и firewall", 360]]],
    ["devops-git", "Git и автоматизация", "Хранить инфраструктурный код и автоматизировать рутину.", "Есть репозиторий со скриптами и документацией.", "done", 720, [["Git workflow", 180], ["Bash-скрипты", 360], ["README", 180]]],
    ["devops-docker", "Docker и Nginx", "Упаковать приложение и открыть через reverse proxy.", "Сервис запускается одной командой и доступен через Nginx.", "current", 960, [["Production Dockerfile", 300], ["Docker Compose", 300], ["Reverse proxy", 360]]],
    ["devops-cicd", "CI/CD", "Автоматизировать проверки, сборку и доставку.", "Pipeline проверяет проект и разворачивает сборку.", "next", 900, [["Проверки", 240], ["Сборка образа", 300], ["Автодеплой", 360]]],
    ["devops-job", "Проект и собеседования", "Собрать портфолио и подготовиться к поиску работы.", "Проект опубликован и проведены тренировочные интервью.", "planned", 1200, [["Мониторинг", 360], ["Документация", 300], ["Подготовка к интервью", 540]]],
  ]),
  roadmap("ivan", "Переход в GameDev", "Game Developer", "От основ C# до опубликованного игрового прототипа и портфолио.", [
    ["game-csharp", "Основы C#", "Использовать язык без копирования решений.", "Собраны три самостоятельных проекта.", "done", 900, [["Типы и условия", 240], ["Коллекции", 300], ["Классы", 360]]],
    ["game-loop", "Игровой цикл", "Создать цикл от старта до победы или поражения.", "В прототип можно сыграть несколько партий подряд.", "current", 900, [["Состояния игры", 300], ["Победа и поражение", 300], ["Перезапуск", 300]]],
    ["game-ui", "UI и сохранения", "Добавить интерфейс и сохранение результата.", "Лучший результат сохраняется между запусками.", "next", 720, [["HUD", 240], ["Меню", 240], ["Сохранение", 240]]],
    ["game-test", "Playtest и полировка", "Сделать прототип понятным новому игроку.", "Три тестировщика проходят игру без пояснений.", "planned", 900, [["Обратная связь", 300], ["Playtest", 360], ["Исправления", 240]]],
    ["game-publish", "Публикация и портфолио", "Подготовить сборку и страницу проекта.", "Сборка опубликована и добавлена в портфолио.", "planned", 720, [["Release build", 240], ["Страница проекта", 240], ["Описание решений", 240]]],
  ]),
];

const actions: TodayAction[] = [
  { id: "maxim-1", profileId: "maxim", commitmentId: "mc-1", title: "Собрать production-образ приложения", direction: "Docker", estimateMinutes: 45, date: today, completed: true },
  { id: "maxim-2", profileId: "maxim", commitmentId: "mc-2", title: "Настроить reverse proxy в Nginx", direction: "DevOps", estimateMinutes: 60, date: today, completed: false },
  { id: "maxim-3", profileId: "maxim", commitmentId: "mc-3", title: "Описать запуск проекта в README", direction: "DevOps", estimateMinutes: 40, date: today, completed: false },
  { id: "ivan-1", profileId: "ivan", commitmentId: "vc-1", title: "Добавить состояние победы", direction: "GameDev", estimateMinutes: 50, date: today, completed: true },
  { id: "ivan-2", profileId: "ivan", commitmentId: "vc-2", title: "Сохранить лучший результат", direction: "C#", estimateMinutes: 40, date: today, completed: false },
  { id: "ivan-3", profileId: "ivan", commitmentId: "vc-3", title: "Провести playtest", direction: "GameDev", estimateMinutes: 30, date: today, completed: false },
];

const directions: Record<ProfileId, string[]> = {
  maxim: ["DevOps", "Linux", "Сети", "Docker"],
  ivan: ["GameDev", "C#", "Unity", "Playtest"],
};

const activity = (): ActivityRecord[] => {
  const result: ActivityRecord[] = [];
  (["maxim", "ivan"] as const).forEach((profileId, profileIndex) => {
    for (let offset = 364; offset >= 1; offset -= 1) {
      const date = subDays(now, offset);
      const count = (offset + profileIndex) % 6 === 0 || date.getDay() === 0 ? 0 : 1 + ((offset + profileIndex) % 3);
      result.push({ id: `${profileId}-${dateKey(date)}`, profileId, date: dateKey(date), direction: directions[profileId][offset % 4], completedActions: count, focusMinutes: count * (30 + (offset % 15)), plannedMinutes: 90 });
    }
    actions.filter((item) => item.profileId === profileId).forEach((item) => {
      result.push({ id: `${profileId}-${today}-${item.id}`, profileId, date: today, direction: item.direction, completedActions: item.completed ? 1 : 0, focusMinutes: item.completed ? item.estimateMinutes : 0, plannedMinutes: item.estimateMinutes });
    });
  });
  return result;
};

const callTime = setMinutes(setHours(addDays(now, 3), 19), 30);

export const defaultDashboardState: DashboardState = {
  schemaVersion: 5,
  activeProfileId: "maxim",
  theme: "dark",
  profiles: {
    maxim: {
      id: "maxim",
      name: "Максим",
      direction: "DevOps",
      weeklyResult: "Развернуть сервис через Docker Compose и настроить Nginx",
      plannedMinutes: 420,
      motivation:
        "Я осваиваю DevOps, чтобы перейти в новую профессию, увеличить доход и получить больше профессиональной свободы.",
      avatarUrl: null,
      notifications: {
        enabled: false,
        days: [1, 2, 3, 4, 5],
        times: ["09:00"],
        repeats: 1,
        repeatIntervalMinutes: 60,
        includeTaskSummary: true,
        includeSimpleReminder: true,
        notifyOnMessages: true,
      },
    },
    ivan: {
      id: "ivan",
      name: "Иван",
      direction: "GameDev",
      weeklyResult: "Собрать игровой цикл прототипа и экран завершения",
      plannedMinutes: 360,
      motivation:
        "Я учусь создавать законченные игры, чтобы собрать портфолио и перейти к работе в GameDev.",
      avatarUrl: null,
      notifications: {
        enabled: false,
        days: [1, 2, 3, 4, 5],
        times: ["09:00"],
        repeats: 1,
        repeatIntervalMinutes: 60,
        includeTaskSummary: true,
        includeSimpleReminder: true,
        notifyOnMessages: true,
      },
    },
  },
  roadmaps,
  callProposals: [{ id: "call-demo", proposedBy: "maxim", startsAt: callTime.toISOString(), note: "Обсудить прогресс и согласовать обязательства.", status: "pending", createdAt: now.toISOString(), respondedAt: null }],
  pauses: [
    {
      id: "pause-demo-ivan",
      profileId: "ivan",
      startDate: dateKey(subDays(now, 10)),
      endDate: dateKey(subDays(now, 8)),
      reason: "Короткая поездка — дни в дороге",
      createdAt: subDays(now, 11).toISOString(),
    },
  ],
  commitments: [
    { id: "mc-1", profileId: "maxim", weekStart, title: "Собрать production-образ", completed: true },
    { id: "mc-2", profileId: "maxim", weekStart, title: "Настроить Nginx", completed: false },
    { id: "mc-3", profileId: "maxim", weekStart, title: "Описать запуск проекта", completed: false },
    { id: "vc-1", profileId: "ivan", weekStart, title: "Добавить состояние победы", completed: true },
    { id: "vc-2", profileId: "ivan", weekStart, title: "Сохранить результат", completed: false },
    { id: "vc-3", profileId: "ivan", weekStart, title: "Провести playtest", completed: false },
  ],
  actions,
  activity: activity(),
  messages: [
    { id: "msg-1", senderId: "ivan", recipientId: "maxim", body: "Отличный шаг с production-образом. Держи спокойный темп.", sentAt: subDays(now, 1).toISOString(), readAt: now.toISOString() },
    { id: "msg-2", senderId: "maxim", recipientId: "ivan", body: "Жду playtest — интересно, что заметят первые игроки.", sentAt: new Date(now.getTime() - 3_600_000).toISOString(), readAt: null },
  ],
  weeklyReviews: [{
    id: "review-ivan",
    profileId: "ivan",
    weekStart: dateKey(subDays(startOfWeek(now, { weekStartsOn: 1 }), 7)),
    achievement: "Собрал рабочее состояние победы и показал прототип.",
    obstacle: "Слишком долго выбирал способ хранения результата.",
    lesson: "Сначала достаточно простого решения.",
    adjustment: "Ограничить исследование вариантов тридцатью минутами.",
    nextCommitments: "Закончить цикл, сохранить рекорд, провести playtest.",
    status: "published",
    publishedAt: subDays(now, 5).toISOString(),
  }],
};
