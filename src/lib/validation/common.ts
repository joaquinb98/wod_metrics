import { z } from "zod";

export const idSchema = z.uuid();

export const nonEmptyStringSchema = z.string().trim().min(1);

export const isoDateSchema = z.iso.date();

export const positiveIntSchema = z.number().int().positive();

export const nonNegativeNumberSchema = z.number().min(0);
