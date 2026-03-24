import type { ExerciseCategory } from "@/types/database";

export function isGymnasticsCategory(category: ExerciseCategory): boolean {
  return category === "gymnastics";
}

export function requiresWeightInput(category: ExerciseCategory): boolean {
  return !isGymnasticsCategory(category);
}
