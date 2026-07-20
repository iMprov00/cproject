import type {
  ProfileId,
  RoadmapAction,
  RoadmapDocument,
  RoadmapStage,
  RoadmapStatus,
} from "./types";

export interface RoadmapValidationResult {
  ok: boolean;
  value?: RoadmapDocument;
  errors: string[];
}

const stageStatuses = new Set<RoadmapStatus>([
  "done",
  "current",
  "next",
  "planned",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const nonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const nonNegativeNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;

export const validateRoadmap = (input: unknown): RoadmapValidationResult => {
  const errors: string[] = [];
  if (!isRecord(input)) {
    return { ok: false, errors: ["Корень JSON должен быть объектом."] };
  }
  if (input.schemaVersion !== 1) {
    errors.push("schemaVersion: ожидается значение 1.");
  }
  if (!nonEmptyString(input.id)) errors.push("id: укажите непустую строку.");
  if (input.ownerId !== "maxim" && input.ownerId !== "ivan") {
    errors.push("ownerId: допустимы только maxim или ivan.");
  }
  if (!nonEmptyString(input.title)) errors.push("title: укажите название.");
  if (!nonEmptyString(input.profession)) {
    errors.push("profession: укажите профессию.");
  }
  if (typeof input.description !== "string") {
    errors.push("description: ожидается строка.");
  }
  if (input.status !== "active" && input.status !== "archived") {
    errors.push("status: допустимы active или archived.");
  }
  if (!nonEmptyString(input.createdAt) || Number.isNaN(Date.parse(input.createdAt))) {
    errors.push("createdAt: ожидается ISO-дата.");
  }
  if (!nonEmptyString(input.updatedAt) || Number.isNaN(Date.parse(input.updatedAt))) {
    errors.push("updatedAt: ожидается ISO-дата.");
  }
  if (!Array.isArray(input.stages) || input.stages.length === 0) {
    errors.push("stages: добавьте хотя бы один этап.");
  }

  const stageIds = new Set<string>();
  const actionIds = new Set<string>();
  if (Array.isArray(input.stages)) {
    input.stages.forEach((rawStage, stageIndex) => {
      const path = `stages[${stageIndex}]`;
      if (!isRecord(rawStage)) {
        errors.push(`${path}: этап должен быть объектом.`);
        return;
      }
      if (!nonEmptyString(rawStage.id)) {
        errors.push(`${path}.id: укажите id.`);
      } else if (stageIds.has(rawStage.id)) {
        errors.push(`${path}.id: id этапа должен быть уникальным.`);
      } else {
        stageIds.add(rawStage.id);
      }
      if (!nonEmptyString(rawStage.title)) {
        errors.push(`${path}.title: укажите название.`);
      }
      if (!nonEmptyString(rawStage.goal)) {
        errors.push(`${path}.goal: укажите цель.`);
      }
      if (!nonEmptyString(rawStage.completionCriteria)) {
        errors.push(`${path}.completionCriteria: укажите критерий завершения.`);
      }
      if (!stageStatuses.has(rawStage.status as RoadmapStatus)) {
        errors.push(`${path}.status: недопустимый статус.`);
      }
      if (!nonNegativeNumber(rawStage.order)) {
        errors.push(`${path}.order: ожидается неотрицательное число.`);
      }
      if (!nonNegativeNumber(rawStage.minimumMinutes)) {
        errors.push(`${path}.minimumMinutes: ожидается неотрицательное число.`);
      }
      if (!Array.isArray(rawStage.actions)) {
        errors.push(`${path}.actions: ожидается массив.`);
        return;
      }
      rawStage.actions.forEach((rawAction, actionIndex) => {
        const actionPath = `${path}.actions[${actionIndex}]`;
        if (!isRecord(rawAction)) {
          errors.push(`${actionPath}: действие должно быть объектом.`);
          return;
        }
        if (!nonEmptyString(rawAction.id)) {
          errors.push(`${actionPath}.id: укажите id.`);
        } else if (actionIds.has(rawAction.id)) {
          errors.push(`${actionPath}.id: id действия должен быть уникальным.`);
        } else {
          actionIds.add(rawAction.id);
        }
        if (!nonEmptyString(rawAction.title)) {
          errors.push(`${actionPath}.title: укажите название.`);
        }
        if (
          rawAction.description !== undefined &&
          typeof rawAction.description !== "string"
        ) {
          errors.push(`${actionPath}.description: ожидается строка.`);
        }
        if (!nonNegativeNumber(rawAction.minimumMinutes)) {
          errors.push(`${actionPath}.minimumMinutes: ожидается неотрицательное число.`);
        }
        if (typeof rawAction.completed !== "boolean") {
          errors.push(`${actionPath}.completed: ожидается true или false.`);
        }
      });
    });
  }

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: input as unknown as RoadmapDocument, errors: [] };
};

export const parseRoadmapJson = (
  text: string,
  currentOwner: ProfileId,
  reassignOwner: boolean,
): RoadmapValidationResult => {
  try {
    const parsed = JSON.parse(text) as unknown;
    const validated = validateRoadmap(parsed);
    if (!validated.ok || !validated.value) return validated;
    if (validated.value.ownerId !== currentOwner && !reassignOwner) {
      return {
        ok: false,
        errors: [
          `ownerId: документ принадлежит ${validated.value.ownerId}. Разрешите назначить его текущему профилю.`,
        ],
      };
    }
    const now = new Date().toISOString();
    return {
      ok: true,
      errors: [],
      value: {
        ...validated.value,
        id: makeId("roadmap"),
        ownerId: currentOwner,
        status: "active",
        createdAt: now,
        updatedAt: now,
        stages: [...validated.value.stages]
          .sort((a, b) => a.order - b.order)
          .map((stage, index) => ({ ...stage, order: index })),
      },
    };
  } catch {
    return { ok: false, errors: ["JSON не удалось прочитать: проверьте синтаксис."] };
  }
};

export const serializeRoadmap = (roadmap: RoadmapDocument): string =>
  JSON.stringify(
    {
      ...roadmap,
      stages: [...roadmap.stages]
        .sort((a, b) => a.order - b.order)
        .map((stage) => ({
          ...stage,
          actions: stage.actions.map((action) => ({ ...action })),
        })),
    },
    null,
    2,
  );

export const activateRoadmap = (
  roadmaps: RoadmapDocument[],
  roadmapId: string,
): RoadmapDocument[] => {
  const target = roadmaps.find((roadmap) => roadmap.id === roadmapId);
  if (!target) return roadmaps;
  const updatedAt = new Date().toISOString();
  return roadmaps.map((roadmap) =>
    roadmap.ownerId === target.ownerId
      ? {
          ...roadmap,
          status: roadmap.id === roadmapId ? "active" : "archived",
          updatedAt,
        }
      : roadmap,
  );
};

export const archiveActiveRoadmap = (
  roadmaps: RoadmapDocument[],
  ownerId: ProfileId,
): RoadmapDocument[] =>
  roadmaps.map((roadmap) =>
    roadmap.ownerId === ownerId && roadmap.status === "active"
      ? { ...roadmap, status: "archived", updatedAt: new Date().toISOString() }
      : roadmap,
  );

export const normalizeStage = (
  stage: RoadmapStage,
  order: number,
): RoadmapStage => ({
  ...stage,
  id: stage.id || makeId("stage"),
  order,
  minimumMinutes: Math.max(0, Number(stage.minimumMinutes) || 0),
  actions: stage.actions.map(
    (action): RoadmapAction => ({
      ...action,
      id: action.id || makeId("action"),
      minimumMinutes: Math.max(0, Number(action.minimumMinutes) || 0),
    }),
  ),
});
