import { applicationSchema } from "./schemas";

export const DRAFT_KEY = "nexora-application-draft";

export function loadDraft(): { values: Record<string, unknown>; step: number } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed.values || typeof parsed.step !== "number") return null;
    return { values: parsed.values, step: Math.min(5, Math.max(1, parsed.step)) };
  } catch {
    localStorage.removeItem(DRAFT_KEY);
    return null;
  }
}

export function saveDraft(values: Record<string, unknown>, step: number) {
  localStorage.setItem(DRAFT_KEY, JSON.stringify({ values, step, savedAt: new Date().toISOString() }));
}
