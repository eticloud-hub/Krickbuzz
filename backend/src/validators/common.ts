import { z } from "zod";

/** Strict match identifier allowed in URL path parameters and bodies. */
export const matchIdSchema = z
  .string()
  .trim()
  .min(1, "matchId is required")
  .max(128, "matchId is too long")
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid matchId format");

/**
 * Strict non-negative integer query parser (rejects negative numbers,
 * floats, trailing characters like "10abc", empty strings, and arrays).
 */
export function makeNonNegIntQuerySchema(defaultValue = 0) {
  return z.preprocess(
    (val) => (val === undefined ? String(defaultValue) : val),
    z
      .string()
      .regex(/^\d+$/, "Must be a non-negative integer")
      .transform((val) => Number(val))
      .refine(
        (n) => Number.isSafeInteger(n) && n >= 0,
        "Must be a non-negative integer"
      )
  );
}

/**
 * Strict bounded positive integer query parser (rejects floats, negative
 * values, trailing non-digits, empty strings, and arrays).
 */
export function makePositiveIntQuerySchema(
  defaultValue: number,
  min = 1,
  max = 500
) {
  return z.preprocess(
    (val) => (val === undefined ? String(defaultValue) : val),
    z
      .string()
      .regex(/^\d+$/, "Must be a positive integer")
      .transform((val) => Number(val))
      .refine(
        (n) => Number.isSafeInteger(n) && n >= min && n <= max,
        `Must be an integer between ${min} and ${max}`
      )
  );
}

export const sinceQuerySchema = makeNonNegIntQuerySchema(0);

export const inningsQuerySchema = z.preprocess(
  (val) => (val === undefined ? "1" : val),
  z.enum(["1", "2"]).transform((val) => Number(val) as 1 | 2)
);
