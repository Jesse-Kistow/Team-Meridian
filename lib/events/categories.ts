// The fixed list of event categories organizers pick from, plus an "Other" choice
// where they type their own. Pure (no Prisma, no Next) so it can be unit tested and
// imported by client components.
import type { CategoryPill } from "../../components/discover/types";

/** Shown in this order in the Create Event dropdown and as pills on Discover. */
export const EVENT_CATEGORIES = [
  "Music",
  "Nightlife",
  "Arts & Culture",
  "Comedy",
  "Film & Media",
  "Food & Drink",
  "Sports & Fitness",
  "Outdoors",
  "Health & Wellness",
  "Technology",
  "Business & Networking",
  "Workshops & Classes",
  "Community",
  "Family & Kids",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** The dropdown value for "Other", and the ?category= key for every custom category on Discover. */
export const OTHER_CATEGORY = "other";
export const OTHER_CATEGORY_LABEL = "Other";

const norm = (s: string) => s.trim().toLowerCase();

/**
 * The list entry a category matches, ignoring case and spacing ("food & drink" → "Food & Drink"),
 * or null when it's a custom one.
 */
export function standardCategory(category: string): EventCategory | null {
  const key = norm(category);
  return EVENT_CATEGORIES.find((c) => norm(c) === key) ?? null;
}

/** The stored categories that aren't on the list, i.e. what the "Other" pill covers. */
export const customCategories = (categories: string[]) => categories.filter((c) => c.trim() && !standardCategory(c));

/**
 * Discover's category pills: every listed category, in list order, then "Other" when
 * at least one upcoming event uses a custom category.
 */
export function discoverCategoryPills(categoriesInUse: string[]): CategoryPill[] {
  const pills: CategoryPill[] = EVENT_CATEGORIES.map((c) => ({ key: norm(c), label: c }));
  if (customCategories(categoriesInUse).length) pills.push({ key: OTHER_CATEGORY, label: OTHER_CATEGORY_LABEL });
  return pills;
}

/** Splits a stored category into the dropdown choice and the "Other" text, for the edit form. */
export function categoryChoice(category: string): { choice: string; other: string } {
  if (!category.trim()) return { choice: "", other: "" };
  const std = standardCategory(category);
  return std ? { choice: std, other: "" } : { choice: OTHER_CATEGORY, other: category.trim() };
}

/** The category to save for a dropdown choice and the "Other" text box. */
export const categoryFromChoice = (choice: string, other: string) => (choice === OTHER_CATEGORY ? other.trim() : choice);
