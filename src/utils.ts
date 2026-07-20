import type { ProfileId } from "./types";

export const formatMinutes = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const remainMinutes = minutes % 60;
  return `${hours} ч ${remainMinutes.toString().padStart(2, "0")} мин`;
};

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const formatProfileName = (
  profileId: ProfileId,
  grammaticalCase: "genitive" | "dative" | "instrumental",
): string => {
  const names: Record<
    ProfileId,
    Record<typeof grammaticalCase, string>
  > = {
    maxim: {
      genitive: "Максима",
      dative: "Максиму",
      instrumental: "Максимом",
    },
    ivan: {
      genitive: "Ивана",
      dative: "Ивану",
      instrumental: "Иваном",
    },
  };
  return names[profileId][grammaticalCase];
};

const MAX_IMAGE_BYTES = 5_000_000;

export const readImageFile = (
  file: File,
  maxBytes = MAX_IMAGE_BYTES,
): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Выберите файл изображения"));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error(`Файл не больше ${Math.round(maxBytes / 1_000_000)} МБ`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Не удалось прочитать файл"));
    };
    reader.onerror = () => reject(new Error("Не удалось прочитать файл"));
    reader.readAsDataURL(file);
  });

export const readAvatarFile = (file: File): Promise<string> =>
  readImageFile(file, MAX_IMAGE_BYTES);
