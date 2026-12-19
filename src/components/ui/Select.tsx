"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";
import { softEase } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string> {
  value: T;
  label: string;
}

interface SelectProps<T extends string> {
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Lets a <label htmlFor> point at the button. */
  id?: string;
  /** Spoken before the current choice, e.g. "עיר". */
  label: string;
  className?: string;
}

type Place = { top: number; left: number; width: number; above: boolean; maxHeight: number };

const GAP = 6;
const MENU_MAX = 288;

/**
 * The app's own dropdown, in place of the browser's and Android's native pickers.
 * A button showing the current choice opens an animated list: arrows, Home/End, Enter or
 * Space to choose, Escape or Tab to close. It renders in a portal so scroll panes never clip it.
 */
export function Select<T extends string>({ value, options, onChange, id, label, className }: SelectProps<T>) {
  const reduce = useReducedMotion();
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [place, setPlace] = useState<Place | null>(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const current = options[selectedIndex];

  const measure = useCallback(() => {
    const button = buttonRef.current;
    if (!button) return;
    const r = button.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - GAP - 12;
    const aboveRoom = r.top - GAP - 12;
    const want = Math.min(MENU_MAX, options.length * 44 + 12);
    const above = below < want && aboveRoom > below;
    setPlace({
      top: above ? r.top - GAP : r.bottom + GAP,
      left: r.left,
      width: r.width,
      above,
      maxHeight: Math.max(140, Math.min(MENU_MAX, above ? aboveRoom : below)),
    });
  }, [options.length]);

  function openMenu() {
    measure();
    setActive(selectedIndex);
    setOpen(true);
  }

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function choose(index: number) {
    const option = options[index];
    if (option && option.value !== value) onChange(option.value);
    close();
  }

  // Follow the button while the page or a pane scrolls; close if it leaves the screen.
  useLayoutEffect(() => {
    if (!open) return;
    let raf = 0;
    const onMove = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = buttonRef.current?.getBoundingClientRect();
        if (!r || r.bottom < 0 || r.top > window.innerHeight) setOpen(false);
        else measure();
      });
    };
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    // The button may still be moving (a dialog sliding in): track it for a moment.
    const start = performance.now();
    let follow = 0;
    const track = () => {
      measure();
      if (performance.now() - start < 500) follow = requestAnimationFrame(track);
    };
    follow = requestAnimationFrame(track);
    return () => {
      cancelAnimationFrame(follow);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open, measure]);

  // Focus the list when it opens; close on a press anywhere else.
  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (listRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  // Keep the highlighted option in view inside the list.
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function onButtonKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      openMenu();
    }
  }

  function onListKey(event: React.KeyboardEvent) {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive((i) => Math.min(last, i + 1));
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive((i) => Math.max(0, i - 1));
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(active);
        break;
      case "Escape":
        // Close only the list, not a dialog around it.
        event.preventDefault();
        event.stopPropagation();
        close();
        break;
      case "Tab":
        close(false);
        break;
    }
  }

  const motionProps = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 } }
    : {
        initial: { opacity: 0, y: place?.above ? 8 : -8, scale: 0.96 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: place?.above ? 6 : -6, scale: 0.97 },
        transition: { duration: 0.2, ease: softEase },
      };

  return (
    <>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={`${label}: ${current?.label ?? ""}`}
        onClick={() => (open ? close() : openMenu())}
        onKeyDown={onButtonKey}
        className={cn("field select-trigger flex items-center justify-between gap-2 text-start", className)}
      >
        <span className="min-w-0 truncate">{current?.label}</span>
        <ChevronDown
          aria-hidden
          className={cn(
            "size-4 shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && place && (
              <motion.ul
                key="menu"
                ref={listRef}
                id={listId}
                role="listbox"
                tabIndex={-1}
                aria-label={label}
                aria-activedescendant={`${listId}-${active}`}
                onKeyDown={onListKey}
                data-lenis-prevent
                dir="rtl"
                {...motionProps}
                style={{
                  position: "fixed",
                  top: place.above ? undefined : place.top,
                  bottom: place.above ? window.innerHeight - place.top : undefined,
                  left: place.left,
                  width: place.width,
                  maxHeight: place.maxHeight,
                  transformOrigin: place.above ? "bottom center" : "top center",
                }}
                className="select-menu z-[90] overflow-y-auto overscroll-contain rounded-2xl border border-rule p-1.5 outline-none"
              >
                {options.map((option, index) => {
                  const selected = option.value === value;
                  return (
                    <li
                      key={option.value}
                      id={`${listId}-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={selected}
                      onPointerEnter={() => setActive(index)}
                      onClick={() => choose(index)}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-[0.9375rem] transition-colors duration-150",
                        index === active && "bg-surface-tint",
                        selected ? "font-semibold text-ink" : "text-ink-soft",
                      )}
                    >
                      <span className="min-w-0">{option.label}</span>
                      {selected && <Check aria-hidden className="size-4 shrink-0 text-[var(--mint-deep)]" />}
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
