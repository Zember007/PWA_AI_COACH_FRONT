export interface UserProfile {
  name: string;
  age: number;
  sex: string;
  height: number;
  weight: number;
  goal: string;
  activityLevel: string;
  wellbeing: string;
  dietRestrictions: string[];
  allergies: string[];
  currentSupplements: string[];
  symptoms: string[];
  medicalConsent: boolean;
}

export interface FoodItem {
  id: string;
  name: string;
  category: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  fatPer100g: number;
  carbsPer100g: number;
}

export interface FoodLogEntry {
  id: string;
  foodId?: string | null;
  foodName?: string | null;
  displayName: string;
  grams: number;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  source: "catalog" | "manual" | "ai_photo" | string;
  confidence?: number | null;
  notes?: string | null;
  uploadId?: string | null;
  createdAt: string;
}

export interface WaterLogEntry {
  id: string;
  ml: number;
  container?: string | null;
  createdAt: string;
}

export type LabStatus = "low" | "normal" | "high" | "consult" | string;

export interface LabResult {
  id: string;
  name: string;
  value: number;
  unit: string;
  reference: string;
  status: LabStatus;
  explanation: string;
  actions: string[];
  relatedTags: string[];
  createdAt?: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  composition: string[];
  goodFor: string[];
  notFor: string[];
  tags: string[];
  rating: number;
  imageTone: string;
  nutrients: string[];
  contraindications: string[];
  whyRecommended: string;
}

export interface Recommendation {
  product: Product;
  reason: string;
  confidence: number;
}

export interface DailySummary {
  caloriesEaten: number;
  calorieGoal: number;
  protein: number;
  proteinGoal: number;
  fat: number;
  fatGoal: number;
  carbs: number;
  carbsGoal: number;
  water: number;
  waterGoal: number;
  sleepHours: number;
  steps: number;
  energy: number;
  mood: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
  recommendedProductIds?: string[];
  citations?: Array<{ title: string; sourceId?: string }>;
  safety?: Record<string, unknown>;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContentItem {
  id: string;
  slug: string;
  type: "article" | "material" | "news" | "release" | string;
  title: string;
  summary: string;
  body: string;
  category: string;
  tags: string[];
  relatedProductIds: string[];
  citations: string[];
  publishedAt: string;
}

export interface PersonalPlan {
  water: string[];
  nutrition: string[];
  habits: string[];
  supplements: string[];
  reminders: string[];
}
