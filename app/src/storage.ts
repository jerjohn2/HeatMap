import seed from "./seed.json";
import { STORAGE_KEY, UI_KEY, sanitizeWorkspace, workspaceFromRaw } from "./logic";
import type { RawFile, Workspace } from "./types";

export type UiPrefs = {
  theme: "dark" | "light";
  compact: boolean;
  segments: string[];
};

export function seedWorkspace(): Workspace {
  return workspaceFromRaw(seed as unknown as RawFile, "Account command center");
}

export function loadWorkspace(): Workspace {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = sanitizeWorkspace(JSON.parse(raw) as unknown);
      if (parsed) return parsed;
    }
  } catch {
    /* keep the starter snapshot */
  }
  return seedWorkspace();
}

export function saveWorkspace(workspace: Workspace): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    return true;
  } catch {
    return false;
  }
}

export function loadUi(): UiPrefs {
  try {
    const raw = localStorage.getItem(UI_KEY);
    if (!raw) return { theme: "dark", compact: false, segments: [] };
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    const segments = Array.isArray(parsed.segments)
      ? parsed.segments.filter((segment): segment is string => typeof segment === "string" && segment.trim().length > 0).slice(0, 40)
      : [];
    return {
      theme: parsed.theme === "light" ? "light" : "dark",
      compact: !!parsed.compact,
      segments,
    };
  } catch {
    return { theme: "dark", compact: false, segments: [] };
  }
}

export function saveUi(prefs: UiPrefs) {
  try {
    localStorage.setItem(UI_KEY, JSON.stringify(prefs));
  } catch {
    /* preference only */
  }
}
