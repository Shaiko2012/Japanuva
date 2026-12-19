"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

/** When the family last saved the trip for offline use on this device. */
export const useOfflineStore = create<{
  lastDownloadAt: string | null;
  setLastDownloadAt: (iso: string) => void;
}>()(
  persist(
    (set) => ({
      lastDownloadAt: null,
      setLastDownloadAt: (iso) => set({ lastDownloadAt: iso }),
    }),
    { name: "japanuva-offline", version: 1 },
  ),
);
