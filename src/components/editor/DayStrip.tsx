"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useItineraryEditor } from "@/store/itineraryEditor";
import { formatDayHe } from "@/lib/tripSummary";
import { cn } from "@/lib/utils";
import { navPillTransition } from "@/lib/motion";

/** Pixels a mouse must travel before a press on the strip becomes a drag-scroll. */
const DRAG_THRESHOLD = 6;
/** How long after a tap the strip is held in place. */
const HOLD_MS = 700;

/**
 * After a tap, keep the strip exactly where the finger left it. Some phones scroll a sideways
 * RTL strip back to its start when the selected chip re-renders; this undoes any such move
 * that the person did not make. A new touch, wheel or drag on the strip ends the hold.
 */
function holdPosition(el: HTMLElement) {
  const saved = el.scrollLeft;
  const until = performance.now() + HOLD_MS;
  let raf = 0;
  let released = false;
  const release = () => {
    released = true;
    cancelAnimationFrame(raf);
  };
  const check = () => {
    if (released) return;
    if (Math.abs(el.scrollLeft - saved) > 1) el.scrollLeft = saved;
    if (performance.now() < until) raf = requestAnimationFrame(check);
  };
  el.addEventListener("pointerdown", release, { once: true });
  el.addEventListener("touchstart", release, { once: true, passive: true });
  el.addEventListener("wheel", release, { once: true, passive: true });
  raf = requestAnimationFrame(check);
  return () => {
    release();
    el.removeEventListener("pointerdown", release);
    el.removeEventListener("touchstart", release);
    el.removeEventListener("wheel", release);
  };
}

/**
 * Horizontal day picker. Touch screens swipe it natively; on desktop it also scrolls with the
 * mouse wheel and by dragging, and the arrow buttons step to the previous or next day.
 */
export function DayStrip() {
  const days = useItineraryEditor((s) => s.days);
  const selectedDayId = useItineraryEditor((s) => s.selectedDayId);
  const selectDay = useItineraryEditor((s) => s.selectDay);
  const addDay = useItineraryEditor((s) => s.addDay);
  const activeRef = useRef<HTMLButtonElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const [grabbing, setGrabbing] = useState(false);
  const reduce = useReducedMotion();

  const index = days.findIndex((d) => d.id === selectedDayId);
  const prev = index > 0 ? days[index - 1] : undefined;
  const next = index >= 0 && index < days.length - 1 ? days[index + 1] : undefined;

  // Bring the selected day into view: centred on first show, otherwise only when it is off-screen
  // (arrows, new day). Tapping a day that is already visible leaves the strip where the finger put it.
  const firstCenterRef = useRef(true);
  /** Set when the change came from tapping a chip: the strip must stay exactly where it is. */
  const tappedRef = useRef(false);
  useEffect(() => {
    const el = scrollerRef.current;
    const chip = activeRef.current;
    if (!el || !chip) return;
    const first = firstCenterRef.current;
    firstCenterRef.current = false;
    if (tappedRef.current && !first) {
      tappedRef.current = false;
      return holdPosition(el);
    }
    const elBox = el.getBoundingClientRect();
    const chipBox = chip.getBoundingClientRect();
    const visible = chipBox.left >= elBox.left - 1 && chipBox.right <= elBox.right + 1;
    if (visible && !first) return;
    const delta = chipBox.left + chipBox.width / 2 - (elBox.left + elBox.width / 2);
    el.scrollBy({ left: delta, behavior: reduce || first ? "auto" : "smooth" });
  }, [selectedDayId, days.length, reduce]);

  // Vertical mouse wheel scrolls the strip sideways. Non-passive so the page does not move too.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth + 1) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; // trackpad sideways swipe: native
      event.preventDefault();
      // RTL: later days sit to the left, so wheel-down moves left.
      const rtl = getComputedStyle(el).direction === "rtl";
      el.scrollBy({ left: rtl ? -event.deltaY : event.deltaY, behavior: "auto" });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragRef.current = { x: event.clientX, left: el.scrollLeft, moved: false };
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const el = scrollerRef.current;
    if (!drag || !el) return;
    const dx = event.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!drag.moved) {
      drag.moved = true;
      setGrabbing(true);
      el.setPointerCapture(event.pointerId);
    }
    el.scrollLeft = drag.left - dx;
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.moved) return;
    suppressClickRef.current = true;
    setGrabbing(false);
    scrollerRef.current?.releasePointerCapture?.(event.pointerId);
  }

  function onClickCapture(event: React.MouseEvent) {
    // A drag ends with a click on whichever chip is under the mouse: swallow it.
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      event.stopPropagation();
      event.preventDefault();
    }
  }

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => prev && selectDay(prev.id)}
        disabled={!prev}
        aria-label="היום הקודם"
        className="btn btn-tertiary btn-icon h-14 w-8 shrink-0 px-0 disabled:opacity-30"
      >
        <ChevronRight aria-hidden />
      </button>

      <div
        ref={scrollerRef}
        data-scroll-x
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        className={cn(
          "flex min-w-0 flex-1 items-center gap-1 overflow-x-auto overscroll-x-contain py-1 [overflow-anchor:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          grabbing ? "cursor-grabbing select-none" : "md:cursor-grab",
        )}
      >
        <LayoutGroup id="day-strip">
          <div role="tablist" aria-label="ימי הטיול" className="flex gap-1">
            <AnimatePresence initial={false}>
              {days.map((day, i) => {
                const active = day.id === selectedDayId;
                return (
                  <motion.button
                    key={day.id}
                    ref={active ? activeRef : undefined}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    draggable={false}
                    onClick={() => {
                      if (day.id === selectedDayId) return;
                      tappedRef.current = true;
                      selectDay(day.id);
                    }}
                    aria-label={`יום ${i + 1}, ${formatDayHe(day.date, { weekday: "long", day: "numeric", month: "long" })}`}
                    initial={reduce ? false : { opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
                    whileTap={reduce || grabbing ? undefined : { scale: 0.94 }}
                    className={cn(
                      "relative flex h-14 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border",
                      grabbing ? "cursor-grabbing" : "cursor-pointer",
                      active
                        ? "border-transparent text-on-ink"
                        : "border-rule text-ink-soft hover:border-ink hover:text-ink",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="day-strip-active"
                        className="absolute inset-0 bg-ink"
                        transition={reduce ? { duration: 0 } : navPillTransition}
                      />
                    )}
                    <span className="t-num relative z-10 text-lg leading-none">{i + 1}</span>
                    <span
                      className={cn(
                        "relative z-10 mt-1 text-[0.68rem] leading-none",
                        active ? "opacity-80" : "text-muted",
                      )}
                    >
                      {formatDayHe(day.date, { day: "numeric", month: "numeric" })}
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>
        </LayoutGroup>
        <button
          type="button"
          onClick={() => addDay()}
          aria-label="הוספת יום"
          className="btn btn-secondary ms-1 h-14 shrink-0 border-dashed px-3"
        >
          <Plus aria-hidden />
          יום
        </button>
      </div>

      <button
        type="button"
        onClick={() => next && selectDay(next.id)}
        disabled={!next}
        aria-label="היום הבא"
        className="btn btn-tertiary btn-icon h-14 w-8 shrink-0 px-0 disabled:opacity-30"
      >
        <ChevronLeft aria-hidden />
      </button>
    </div>
  );
}
