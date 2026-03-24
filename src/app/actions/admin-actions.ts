"use server";

import { z } from "zod";
import { type ActionResult, failureResult, successResult } from "@/app/actions/action-result";
import { requireAdminUser } from "@/lib/auth/session";
import { updateAppUserStatus } from "@/server/repositories/app-users-repo";

const userIdSchema = z.object({ userId: z.string().uuid() });

function parseInput(input: unknown): { userId: string } {
  if (input instanceof FormData) {
    const userId = input.get("userId");
    return userIdSchema.parse({ userId });
  }
  return userIdSchema.parse(input);
}

export async function approveUserAction(input: unknown): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const { userId } = parseInput(input);
    await updateAppUserStatus(userId, "approved");
    return successResult(undefined);
  } catch (error) {
    return failureResult(error);
  }
}

export async function rejectUserAction(input: unknown): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const { userId } = parseInput(input);
    await updateAppUserStatus(userId, "rejected");
    return successResult(undefined);
  } catch (error) {
    return failureResult(error);
  }
}
