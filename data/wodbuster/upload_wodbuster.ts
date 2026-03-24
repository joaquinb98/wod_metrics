#!/usr/bin/env npx tsx
/**
 * Upload wodbuster_scores.csv to the database.
 *
 * WARNING: This script DELETES all exercises, sessions, sets, and pr_log entries
 * for the given user before importing. Use with caution.
 *
 * Required env vars:
 *   NEXT_PUBLIC_SUPABASE_URL     - Supabase project URL
 *   SUPABASE_SERVICE_ROLE_KEY    - Service role key (bypasses RLS)
 *   USER_ID                      - Your Supabase auth user ID (uuid)
 *
 * Run: npx tsx data/wodbuster/upload_wodbuster.ts
 * Or:  npm run upload-wodbuster
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve } from "path";
import type { Database } from "../../src/types/database";

const CSV_PATH = resolve(__dirname, "wodbuster_scores.csv");

type ExerciseCategory = Database["public"]["Enums"]["exercise_category"];
type WeightUnit = "kg" | "lb";

interface CsvRow {
  filename: string;
  exercise: string;
  category: string;
  date: string;
  reps: string;
  weight: string;
  unit: string;
}

interface SessionGroup {
  exercise: string;
  category: ExerciseCategory;
  date: string;
  sets: Array<{ reps: number; weight: number; weightUnit: WeightUnit }>;
}

function parseDate(ddMmYyyy: string): string {
  const [dd, mm, yyyy] = ddMmYyyy.split("/");
  return `${yyyy}-${mm}-${dd}`;
}

function parseWeightUnit(unit: string): WeightUnit {
  const u = unit?.trim().toLowerCase();
  return u === "lb" ? "lb" : "kg";
}

const VALID_CATEGORIES: ExerciseCategory[] = ["weightlifting", "gym", "gymnastics"];

function parseCategory(raw: string): ExerciseCategory {
  const c = raw?.trim().toLowerCase();
  return VALID_CATEGORIES.includes(c as ExerciseCategory) ? (c as ExerciseCategory) : "weightlifting";
}

function loadAndParseCsv(): CsvRow[] {
  const raw = readFileSync(CSV_PATH, "utf-8");
  const lines = raw.trim().split("\n").filter(Boolean);
  if (lines.length < 2) return [];
  const rows: CsvRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(",");
    if (parts.length >= 7) {
      rows.push({
        filename: parts[0].trim(),
        exercise: parts[1].trim(),
        category: parts[2].trim(),
        date: parts[3].trim(),
        reps: parts[4].trim(),
        weight: parts[5].trim(),
        unit: parts[6].trim() || "Kg",
      });
    }
  }
  return rows;
}

function groupByExerciseAndDate(rows: CsvRow[]): SessionGroup[] {
  const map = new Map<string, SessionGroup>();

  for (const row of rows) {
    const key = `${row.exercise}|${row.date}`;
    const reps = row.reps?.trim() ? parseInt(row.reps, 10) : 1;
    const weight = parseFloat(row.weight?.replace(",", ".") || "0");
    const weightUnit = parseWeightUnit(row.unit);

    if (isNaN(reps) || reps < 1) continue;
    if (isNaN(weight) || weight <= 0) continue;

    if (!map.has(key)) {
      map.set(key, {
        exercise: row.exercise,
        category: parseCategory(row.category),
        date: row.date,
        sets: [],
      });
    }
    map.get(key)!.sets.push({ reps, weight, weightUnit });
  }

  const result = Array.from(map.values());
  result.sort((a, b) => parseDate(a.date).localeCompare(parseDate(b.date)));
  return result;
}

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const userId = process.env.USER_ID;

  if (!url || !serviceKey || !userId) {
    console.error(
      "Missing env vars. Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, USER_ID"
    );
    process.exit(1);
  }

  const supabase = createClient<Database>(url, serviceKey);

  const rows = loadAndParseCsv();
  const groups = groupByExerciseAndDate(rows);

  if (groups.length === 0) {
    console.error("No valid rows to import.");
    process.exit(1);
  }

  console.log(`Deleting all data for user ${userId}...`);
  const { error: deleteError } = await supabase
    .from("exercise")
    .delete()
    .eq("user_id", userId);

  if (deleteError) {
    console.error("Delete failed:", deleteError);
    process.exit(1);
  }
  console.log("Deleted existing exercises (sessions, sets, pr_log cascaded).");

  const exerciseByName = new Map<string, ExerciseCategory>();
  for (const g of groups) {
    if (!exerciseByName.has(g.exercise)) exerciseByName.set(g.exercise, g.category);
  }
  const exerciseIds = new Map<string, string>();

  for (const [name, category] of exerciseByName) {
    const { data, error } = await supabase
      .from("exercise")
      .insert({
        name,
        category,
        user_id: userId,
      })
      .select("id")
      .single();

    if (error) {
      console.error(`Failed to create exercise "${name}":`, error);
      process.exit(1);
    }
    exerciseIds.set(name, data!.id);
  }
  console.log(`Created ${exerciseByName.size} exercises.`);

  let sessionsCreated = 0;
  let setsCreated = 0;

  for (const group of groups) {
    const exerciseId = exerciseIds.get(group.exercise);
    if (!exerciseId) continue;

    const date = parseDate(group.date);

    const { data: session, error: sessionError } = await supabase
      .from("session")
      .insert({
        exercise_id: exerciseId,
        user_id: userId,
        date,
      })
      .select("id")
      .single();

    if (sessionError) {
      console.error(`Failed to create session for ${group.exercise} on ${date}:`, sessionError);
      continue;
    }

    const setPayloads = group.sets.map((s) => ({
      session_id: session!.id,
      reps: s.reps,
      weight: s.weight,
      weight_unit: s.weightUnit,
    }));

    const { error: setsError } = await supabase.from("set").insert(setPayloads);

    if (setsError) {
      console.error(`Failed to create sets for session ${session!.id}:`, setsError);
      continue;
    }

    sessionsCreated++;
    setsCreated += group.sets.length;

    const setsForMetrics = group.sets.map((s) => ({
      reps: s.reps,
      weight: s.weight,
      weightUnit: s.weightUnit,
    }));

    const dailyMax1Rm = calculateDailyMax1Rm(setsForMetrics);
    if (dailyMax1Rm !== null) {
      const { data: existingMax } = await supabase
        .from("pr_log")
        .select("rm_value")
        .eq("exercise_id", exerciseId)
        .eq("user_id", userId)
        .order("rm_value", { ascending: false })
        .limit(1)
        .maybeSingle();

      const prevMax = (existingMax as { rm_value?: number } | null)?.rm_value ?? null;
      if (prevMax === null || dailyMax1Rm > prevMax) {
        await supabase.from("pr_log").insert({
          exercise_id: exerciseId,
          session_id: session!.id,
          user_id: userId,
          rm_value: dailyMax1Rm,
          detected_at: `${date}T00:00:00.000Z`,
        });
      }
    }
  }

  console.log(`Created ${sessionsCreated} sessions with ${setsCreated} sets.`);
  console.log("Done.");
}

function calculateDailyMax1Rm(
  sets: Array<{ reps: number; weight: number; weightUnit: string }>
): number | null {
  let max = 0;
  for (const s of sets) {
    if (s.weight <= 0) continue;
    const weightKg = s.weightUnit === "lb" ? s.weight * 0.45359237 : s.weight;
    const rm = weightKg * (1 + s.reps / 30);
    if (rm > max) max = rm;
  }
  return max > 0 ? max : null;
}

main();
