"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

interface ChecklistState {
  vjw: Record<string, boolean>;
  /** Items of the "before you go" timeline the family marked done. */
  prep: Record<string, boolean>;
  toggleVjw: (id: string) => void;
  resetVjw: () => void;
  togglePrep: (id: string) => void;
}

/** Checklist progress, kept on this device. */
export const useChecklists = create<ChecklistState>()(
  persist(
    (set) => ({
      vjw: {},
      prep: {},
      toggleVjw: (id) => set((s) => ({ vjw: { ...s.vjw, [id]: !s.vjw[id] } })),
      resetVjw: () => set({ vjw: {} }),
      togglePrep: (id) => set((s) => ({ prep: { ...s.prep, [id]: !s.prep[id] } })),
    }),
    {
      name: "japanuva-checklists",
      // Older saves have no `prep` map.
      merge: (persisted, current) => ({
        ...current,
        ...(persisted as Partial<ChecklistState>),
        prep: (persisted as Partial<ChecklistState> | undefined)?.prep ?? {},
      }),
    },
  ),
);
