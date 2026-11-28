import { z } from "astro/zod";

const DD_MM_YYYY_REGEX = /^(\d{2})-(\d{2})-(\d{4})$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX = /^(\d{4})-(\d{2})-(\d{2})T.+$/;

function createUtcDate(year: number, month: number, day: number): Date | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return parsed;
}

/**
 * Parses front matter dates in DD-MM-YYYY format (preferred) while preserving
 * compatibility with YAML-parsed Date objects and ISO-8601 date strings.
 * Invalid values are returned unchanged so Zod validation emits a schema error.
 */
export function parseFrontmatterDate(value: unknown): unknown {
  if (value instanceof Date) {
    return value;
  }

  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();

  const dmyMatch = DD_MM_YYYY_REGEX.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    return createUtcDate(year, month, day) ?? value;
  }

  const isoDateMatch = ISO_DATE_REGEX.exec(trimmed);
  if (isoDateMatch) {
    const year = Number(isoDateMatch[1]);
    const month = Number(isoDateMatch[2]);
    const day = Number(isoDateMatch[3]);
    return createUtcDate(year, month, day) ?? value;
  }

  const isoDatetimeMatch = ISO_DATETIME_REGEX.exec(trimmed);
  if (isoDatetimeMatch) {
    const year = Number(isoDatetimeMatch[1]);
    const month = Number(isoDatetimeMatch[2]);
    const day = Number(isoDatetimeMatch[3]);
    if (!createUtcDate(year, month, day)) {
      return value;
    }
    const parsed = new Date(trimmed);
    return Number.isNaN(parsed.getTime()) ? value : parsed;
  }

  return value;
}

export const frontmatterDateSchema = z.preprocess(
  parseFrontmatterDate,
  z.date({ error: "Expected a valid date in DD-MM-YYYY format" }),
);

export function isUpdatedAtValid(date: Date, updatedAt?: Date): boolean {
  return !updatedAt || updatedAt.valueOf() >= date.valueOf();
}
