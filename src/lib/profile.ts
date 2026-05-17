import type { UserProfile } from "../types";

export type ProfileForm = {
  name: string;
  age: string;
  sex: string;
  height: string;
  weight: string;
  goal: string;
  activityLevel: string;
  wellbeing: string;
  dietRestrictions: string;
  allergies: string;
  currentSupplements: string;
  symptoms: string;
  medicalConsent: boolean;
};

export const emptyProfileForm: ProfileForm = {
  name: "",
  age: "",
  sex: "",
  height: "",
  weight: "",
  goal: "",
  activityLevel: "",
  wellbeing: "",
  dietRestrictions: "",
  allergies: "",
  currentSupplements: "",
  symptoms: "",
  medicalConsent: false
};

export const sexOptions = ["Женский", "Мужской", "Не указывать"];
export const activityOptions = ["Низкая", "Умеренная", "Высокая"];
export const goalOptions = ["Энергия", "Похудение", "Набор массы", "Спорт", "Сон и восстановление", "Баланс питания"];
export const wellbeingOptions = ["Отличное", "Нормальное", "Усталость", "Стресс", "Сонливость", "Нужно разобраться"];

function listToText(items: string[]) {
  return items.join(", ");
}

export function textToList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function profileToForm(profile: UserProfile | null): ProfileForm {
  if (!profile) return emptyProfileForm;
  return {
    name: profile.name,
    age: String(profile.age),
    sex: profile.sex,
    height: String(profile.height),
    weight: String(profile.weight),
    goal: profile.goal,
    activityLevel: profile.activityLevel,
    wellbeing: profile.wellbeing || "",
    dietRestrictions: listToText(profile.dietRestrictions),
    allergies: listToText(profile.allergies),
    currentSupplements: listToText(profile.currentSupplements),
    symptoms: listToText(profile.symptoms),
    medicalConsent: profile.medicalConsent
  };
}

export function formToProfile(form: ProfileForm): UserProfile {
  return {
    name: form.name.trim(),
    age: Number(form.age),
    sex: form.sex,
    height: Number(form.height),
    weight: Number(form.weight),
    goal: form.goal.trim(),
    activityLevel: form.activityLevel,
    wellbeing: form.wellbeing.trim(),
    dietRestrictions: textToList(form.dietRestrictions),
    allergies: textToList(form.allergies),
    currentSupplements: textToList(form.currentSupplements),
    symptoms: textToList(form.symptoms),
    medicalConsent: form.medicalConsent
  };
}

export function validateProfileForm(form: ProfileForm) {
  const next = formToProfile(form);
  if (!next.name) return "Укажите имя.";
  if (!Number.isFinite(next.age) || next.age < 1 || next.age > 120) return "Возраст должен быть от 1 до 120.";
  if (!next.sex) return "Выберите пол.";
  if (!next.activityLevel) return "Выберите уровень активности.";
  if (!Number.isFinite(next.height) || next.height < 60 || next.height > 240) return "Рост должен быть от 60 до 240 см.";
  if (!Number.isFinite(next.weight) || next.weight < 25 || next.weight > 350) return "Вес должен быть от 25 до 350 кг.";
  if (!next.goal) return "Укажите цель.";
  if (!next.wellbeing) return "Укажите самочувствие.";
  return "";
}

