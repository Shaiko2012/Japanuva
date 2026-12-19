"use client";

import { create } from "zustand";

/** Which stop is hovered or focused, shared by a list and its map so each highlights the other. */
export const useMapHover = create<{
  hoveredId: string | null;
  setHovered: (id: string | null) => void;
}>()((set) => ({
  hoveredId: null,
  setHovered: (id) => set({ hoveredId: id }),
}));

/** Props that mark a list row as the hovered stop while the pointer or keyboard focus is on it. */
export function hoverProps(id: string) {
  const { setHovered } = useMapHover.getState();
  return {
    onMouseEnter: () => setHovered(id),
    onMouseLeave: () => setHovered(null),
    onFocusCapture: () => setHovered(id),
    onBlurCapture: () => setHovered(null),
  };
}
