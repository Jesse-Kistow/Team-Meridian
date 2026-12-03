import { describe, expect, it } from "vitest";
import {
  EVENT_CATEGORIES,
  OTHER_CATEGORY,
  categoryChoice,
  categoryFromChoice,
  customCategories,
  discoverCategoryPills,
  standardCategory,
} from "./categories";

describe("standardCategory", () => {
  it("matches listed categories ignoring case and spacing", () => {
    expect(standardCategory(" food & drink ")).toBe("Food & Drink");
    expect(standardCategory("MUSIC")).toBe("Music");
  });
  it("returns null for custom categories", () => {
    expect(standardCategory("Gaming")).toBeNull();
    expect(standardCategory("")).toBeNull();
  });
});

describe("customCategories", () => {
  it("keeps only categories that aren't on the list", () => {
    expect(customCategories(["Music", "Gaming", "technology", " ", "Arts"])).toEqual(["Gaming", "Arts"]);
  });
});

describe("discoverCategoryPills", () => {
  it("always lists every category in order", () => {
    const pills = discoverCategoryPills([]);
    expect(pills.map((p) => p.label)).toEqual([...EVENT_CATEGORIES]);
    expect(pills[5]).toEqual({ key: "food & drink", label: "Food & Drink" });
  });
  it("adds Other when an event uses a custom category", () => {
    const pills = discoverCategoryPills(["Music", "Gaming"]);
    expect(pills.at(-1)).toEqual({ key: OTHER_CATEGORY, label: "Other" });
    expect(pills).toHaveLength(EVENT_CATEGORIES.length + 1);
  });
});

describe("categoryChoice / categoryFromChoice", () => {
  it("round-trips a listed category", () => {
    expect(categoryChoice("comedy")).toEqual({ choice: "Comedy", other: "" });
    expect(categoryFromChoice("Comedy", "")).toBe("Comedy");
  });
  it("puts a custom category under Other", () => {
    expect(categoryChoice("Gaming ")).toEqual({ choice: OTHER_CATEGORY, other: "Gaming" });
    expect(categoryFromChoice(OTHER_CATEGORY, "  Gaming ")).toBe("Gaming");
  });
  it("starts empty for a new event", () => {
    expect(categoryChoice("")).toEqual({ choice: "", other: "" });
    expect(categoryFromChoice(OTHER_CATEGORY, "")).toBe("");
  });
});
