import { format, startOfWeek } from "date-fns";
import type {
  DashboardState,
  ProfileId,
  RoadmapDocument,
  RoadmapStage,
} from "./types";
import { idleWorkSession } from "./work-session";

const now = new Date();
const weekStart = format(startOfWeek(now, { weekStartsOn: 1 }), "yyyy-MM-dd");

type StageTaskSeed = [string, number] | [string, number, string];

type StageSeed = [
  string,
  string,
  string,
  string,
  RoadmapStage["status"],
  number,
  StageTaskSeed[],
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
    actions: tasks.map((task, index) => {
      const [taskTitle, minutes, description = ""] = task;
      return {
        id: `${id}-action-${index}`,
        title: taskTitle,
        description,
        minimumMinutes: minutes,
        completed: false,
      };
    }),
  }));

const roadmap = (
  ownerId: ProfileId,
  id: string,
  title: string,
  profession: string,
  description: string,
  stageSeeds: StageSeed[],
): RoadmapDocument => ({
  schemaVersion: 1,
  id,
  ownerId,
  title,
  profession,
  description,
  status: "active",
  createdAt: now.toISOString(),
  updatedAt: now.toISOString(),
  stages: stages(stageSeeds),
});

/** Полноценный DevOps-маршрут Максима: практика на серверах, минимум теории заранее. */
export const maximDevOpsRoadmap: RoadmapDocument = roadmap(
  "maxim",
  "roadmap-maxim-devops-practice",
  "DevOps через практику",
  "DevOps Engineer",
  "Минимум теории для старта. Глубже — только когда задача на работе упирается. Каждый этап закрывается артефактом на реальном сервере, а не просмотром курса.",
  [
    [
      "devops-git",
      "Git — рабочая база",
      "Хранить конфиги и заметки в репозитории, не зубрить все команды заранее.",
      "Есть рабочий репозиторий: коммиты, ветка, push, короткий README.",
      "current",
      360,
      [
        [
          "Завести репозиторий под инфру/конспекты",
          60,
          "Git init/clone, remote, первый push. Достаточно 5 команд: add, commit, push, pull, status.",
        ],
        [
          "Вести изменения конфигов через коммиты",
          120,
          "Любой nginx/unit/скрипт — через git. Ветки и merge — когда реально понадобятся.",
        ],
        [
          "README «как поднять / куда смотреть»",
          90,
          "Коротко: что лежит в репо, как зайти на сервер, куда класть секреты (не в git).",
        ],
      ],
    ],
    [
      "devops-linux",
      "Linux на рабочих серверах",
      "Уверенно жить в терминале на боевых/тестовых машинах: найти процесс, починить сервис, не ломать вход.",
      "На тестовом сервере: SSH по ключу, firewall, свой systemd-юнит, умеешь читать top/logs.",
      "next",
      720,
      [
        [
          "Закрыть базовый доступ к серверу",
          120,
          "Пользователь, sudo, SSH-ключи, запрет root/пароля, ufw/iptables. Практика на тестовой VM.",
        ],
        [
          "Починить «что-то упало» руками",
          180,
          "systemctl status/logs, journalctl, ps/htop, kill/restart. Глубже (cgroups, OOM) — когда встретится.",
        ],
        [
          "Поднять сервис через systemd",
          180,
          "Любой скрипт/бинарник → unit: автозапуск, Restart=, лимит памяти. Проверить kill -9 → поднялся сам.",
        ],
        [
          "Развернуть приложение без Docker",
          240,
          "Frontend/backend/БД руками на Linux. Каждую непонятную вещь разбирать по ходу, не курсом заранее.",
        ],
      ],
    ],
    [
      "devops-docker",
      "Docker: упаковать то, что уже крутится",
      "Перенести рабочее приложение в контейнеры и открыть через Nginx — на том же стенде, где уже практикуешь.",
      "docker compose up поднимает стек; снаружи доступ через Nginx; конфиги и compose в git.",
      "planned",
      780,
      [
        [
          "Dockerfile под своё приложение",
          180,
          "FROM/RUN/COPY/CMD. Multi-stage и «идеальный» образ — только если образ реально раздулся.",
        ],
        [
          "Compose: app + БД (+ кэш по желанию)",
          180,
          "Одна команда поднимает связку. Volumes для данных, сеть между сервисами.",
        ],
        [
          "Nginx reverse proxy с bind-mount конфига",
          180,
          "Не просто docker run nginx — свой nginx.conf, статика/прокси, порты.",
        ],
        [
          "Сломать и починить контейнер",
          120,
          "logs, exec, restart, health. Понять bridge vs host когда упрёшься в сеть.",
        ],
      ],
    ],
    [
      "devops-cicd",
      "CI/CD: доставка без ручного SSH-ритуала",
      "Автоматизировать то, что уже умеешь руками: собрать образ → проверить → выкатить на сервер.",
      "В GitLab CI (или аналоге) есть pipeline build → test → deploy на тестовый сервер.",
      "planned",
      720,
      [
        [
          "Минимальный .gitlab-ci.yml",
          180,
          "Три стадии: build образа, lint/test, deploy по SSH. Секреты — в CI Variables, не в репо.",
        ],
        [
          "Деплой на тестовый сервер из pipeline",
          240,
          "Push → обновлённый контейнер на стенде. Manual для prod, если появится prod.",
        ],
        [
          "Описать «как устроен пайплайн» в README",
          90,
          "Что запускается когда, куда деплоится, как откатить руками если CI лежит.",
        ],
      ],
    ],
    [
      "devops-ansible",
      "Ansible: повторить руками написанное",
      "Автоматизировать настройку серверов, которую уже делал вручную (SSH, пакеты, nginx, юниты).",
      "Playbook/роль поднимает тестовый хост до известного состояния идемпотентно.",
      "planned",
      480,
      [
        [
          "Inventory + ad-hoc на своих хостах",
          90,
          "Список серверов, ping/setup по SSH. Без агентов — как в реальной работе.",
        ],
        [
          "Playbook «базовый сервер»",
          180,
          "Пользователь, пакеты, firewall, что уже настраивал руками. Второй прогон ничего не ломает.",
        ],
        [
          "Роль под nginx или свой сервис",
          150,
          "Роль с templates/handlers. Vault — когда появятся секреты, которые нельзя в git.",
        ],
      ],
    ],
    [
      "devops-k8s",
      "Kubernetes — когда фундамент уже есть",
      "Не учить «весь кубер» заранее. Локальный кластер + задеплоить своё приложение манифестами, потом Helm.",
      "Приложение из предыдущих этапов крутится в Minikube/Kind: Deployment + Service, умеешь смотреть pods/logs.",
      "planned",
      900,
      [
        [
          "Поднял локальный кластер",
          120,
          "Minikube / Kind / k3d. kubectl get nodes работает. Архитектуру — по мере вопросов.",
        ],
        [
          "Манифесты руками: Deployment + Service",
          240,
          "Без Helm сначала. Rolling update, откат, scale. Probes — когда увидишь «под жив, а трафик нет».",
        ],
        [
          "Helm chart со своими values",
          240,
          "replicas, image tag, limits. values-dev / values-prod если нужны два окружения.",
        ],
        [
          "Сломать readiness/liveness и понять разницу",
          120,
          "Практика траблшутинга > чтение про CNI заранее.",
        ],
      ],
    ],
    [
      "devops-ops",
      "Прод-гигиена по мере нужды",
      "Мониторинг, логи, бэкапы, облако, Terraform — подключать, когда на работе появляется конкретная дыра.",
      "На стенде есть хотя бы один стек наблюдаемости И понятный бэкап/восстановление того, что критично.",
      "planned",
      600,
      [
        [
          "Prometheus + Grafana на compose/стенде",
          180,
          "Метрики ноды/контейнера, один дашборд. Alertmanager — когда появятся реальные алерты.",
        ],
        [
          "Логи: Loki или ELK — поднять и потыкать",
          120,
          "Достаточно знать, откуда логи берутся и как найти ошибку. Глубже — на проде.",
        ],
        [
          "Бэкап и восстановление БД/томов",
          150,
          "Сделать dump, удалить, восстановить. Репликация — когда задача потребует.",
        ],
        [
          "Одна облачная/IaC задача из работы",
          150,
          "VM в облаке, S3, Terraform или Vault — только то, что реально нужно проекту сейчас.",
        ],
      ],
    ],
  ],
);

/** GameDev-маршрут Ивана: от рабочего прототипа к публикации. */
export const ivanGameDevRoadmap: RoadmapDocument = roadmap(
  "ivan",
  "roadmap-ivan-gamedev",
  "GameDev: от прототипа к портфолио",
  "Game Developer",
  "Делать играбельные куски, а не учить всё подряд. Каждый этап — то, что можно запустить и показать.",
  [
    [
      "game-csharp",
      "C# — минимум для игры",
      "Писать и править код прототипа без копирования вслепую.",
      "Есть небольшой проект на C#, который собирается и делает что-то игровое.",
      "current",
      600,
      [
        [
          "Типы, условия, циклы на задаче из прототипа",
          180,
          "Не учебник целиком — только то, что нужно текущей фиче.",
        ],
        [
          "Классы и состояние игровых объектов",
          210,
          "Игрок, враг, счёт — как сущности с полями и методами.",
        ],
        [
          "Собрать мини-сцену и запустить",
          210,
          "Критерий: сцена открывается и реагирует на ввод.",
        ],
      ],
    ],
    [
      "game-loop",
      "Игровой цикл",
      "От старта партии до победы или поражения без «дыр» в логике.",
      "Можно сыграть несколько партий подряд с перезапуском.",
      "next",
      720,
      [
        ["Состояния: меню → игра → итог", 240, "Чёткий переход между экранами/режимами."],
        ["Победа и поражение", 240, "Условия конца партии понятны игроку."],
        ["Перезапуск партии", 240, "Новая партия без перезапуска всего приложения."],
      ],
    ],
    [
      "game-ui",
      "UI и сохранения",
      "Игрок видит счёт/статус и может вернуться к лучшему результату.",
      "Лучший результат сохраняется между запусками.",
      "planned",
      540,
      [
        ["HUD: счёт и статус", 180, "Минимум текста на экране во время игры."],
        ["Меню старта/паузы", 180, "Старт и выход без консольных костылей."],
        ["Сохранение рекорда", 180, "Файл или PlayerPrefs — что проще для движка."],
      ],
    ],
    [
      "game-test",
      "Playtest и полировка",
      "Чужой человек проходит прототип без твоих пояснений.",
      "Три playtest с заметками и правками по обратной связи.",
      "planned",
      600,
      [
        ["Список вопросов для тестировщика", 120, "Где застрял, что непонятно, что бесит."],
        ["Три сессии playtest", 240, "Разные люди, короткие сессии."],
        ["Правки по топ-проблемам", 240, "Не полировать всё — только блокеры."],
      ],
    ],
    [
      "game-publish",
      "Публикация и портфолио",
      "Сборка и страница, куда можно скинуть ссылку.",
      "Сборка опубликована, в портфолио есть описание решений.",
      "planned",
      540,
      [
        ["Release build", 180, "Сборка без отладочного мусора."],
        ["Страница проекта", 180, "Скрин/гиф, как играть, что сделал сам."],
        ["Короткое описание решений", 180, "Что сломалось и как починил — для собеседников."],
      ],
    ],
  ],
);

const defaultNotifications = {
  enabled: false,
  days: [1, 2, 3, 4, 5] as const,
  times: ["09:00"],
  repeats: 1,
  repeatIntervalMinutes: 60,
  includeTaskSummary: true,
  includeSimpleReminder: true,
  notifyOnMessages: true,
};

export const defaultDashboardState: DashboardState = {
  schemaVersion: 7,
  activeProfileId: "maxim",
  theme: "dark",
  profiles: {
    maxim: {
      id: "maxim",
      name: "Максим",
      direction: "DevOps",
      weeklyResult: "Репозиторий под инфру + первый push конфигов",
      plannedMinutes: 420,
      dailyGoalMinutes: 60,
      motivation:
        "Учусь DevOps через практику на реальных серверах: минимум теории заранее, глубже — когда задача упирается.",
      avatarUrl: null,
      notifications: { ...defaultNotifications, days: [1, 2, 3, 4, 5] },
      workSession: idleWorkSession(),
    },
    ivan: {
      id: "ivan",
      name: "Иван",
      direction: "GameDev",
      weeklyResult: "Мини-сцена на C# запускается и реагирует на ввод",
      plannedMinutes: 360,
      dailyGoalMinutes: 60,
      motivation:
        "Делаю законченные куски игры, чтобы собрать портфолио и перейти в GameDev.",
      avatarUrl: null,
      notifications: { ...defaultNotifications, days: [1, 2, 3, 4, 5] },
      workSession: idleWorkSession(),
    },
  },
  roadmaps: [maximDevOpsRoadmap, ivanGameDevRoadmap],
  callProposals: [],
  pauses: [],
  commitments: [
    {
      id: "mc-1",
      profileId: "maxim",
      weekStart,
      title: "Завести репозиторий под инфру",
      completed: false,
    },
    {
      id: "mc-2",
      profileId: "maxim",
      weekStart,
      title: "Закоммитить первые конфиги",
      completed: false,
    },
    {
      id: "vc-1",
      profileId: "ivan",
      weekStart,
      title: "Собрать мини-сцену на C#",
      completed: false,
    },
  ],
  actions: [],
  activity: [],
  messages: [],
  weeklyReviews: [],
};
