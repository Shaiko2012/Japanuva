"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { House, ListChecks, Route, TrainFront, type LucideIcon } from "lucide-react";
import { navSections, sectionForPath } from "@/data/navigation";
import { tripMeta } from "@/data/trip";
import { AuthButton } from "@/components/auth/AuthButton";
import { ThemeToggle } from "./ThemeToggle";
import { OfflineIndicator } from "@/components/pwa/OfflineIndicator";
import { InkPill, useSlidingPill } from "@/hooks/useSlidingPill";
import type { NavSection } from "@/data/navigation";

const SECTION_ICONS: Record<NavSection["id"], LucideIcon> = {
  overview: House,
  itinerary: Route,
  transport: TrainFront,
  prep: ListChecks,
};

function Wordmark() {
  const reduce = useReducedMotion();
  return (
    <Link
      href="/"
      className="group flex min-h-11 shrink-0 items-center gap-3 text-foreground no-underline"
      aria-label={`${tripMeta.name}, סקירת הטיול`}
    >
      <motion.span
        dir="ltr"
        className="inline-flex items-center gap-2 font-[family-name:var(--font-brand)] text-[1.4rem] font-bold leading-none tracking-[-0.02em]"
        whileHover={reduce ? undefined : { scale: 1.06, rotate: -3 }}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        transition={{ type: "spring", stiffness: 420, damping: 22 }}
      >
        <span aria-hidden className="sun-disc h-5 w-5 shadow-none" />
        Japanuva
      </motion.span>
      <span className="hidden border-s border-border ps-3 text-[0.8125rem] leading-none text-muted lg:inline">
        תכנון טיול משפחתי
      </span>
    </Link>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const current = sectionForPath(pathname);
  const {
    listRef: desktopListRef,
    pill: desktopPill,
    reduce: desktopReduce,
  } = useSlidingPill(current.id);
  const {
    listRef: mobileListRef,
    pill: mobilePill,
    reduce: mobileReduce,
  } = useSlidingPill(current.id, "[aria-current='page'] .nav-indicator");

  return (
    <>
      <header
        className="nav-chrome sticky top-0 z-50 border-b"
        style={{ paddingTop: "var(--safe-top)" }}
      >
        <div className="page flex h-[var(--header-h)] items-stretch gap-6 lg:gap-10">
          <div className="flex items-center">
            <Wordmark />
          </div>

          <nav aria-label="ניווט ראשי" className="hidden items-center md:flex">
            <ul ref={desktopListRef} className="nav-pill-shell flex items-stretch">
              <InkPill box={desktopPill} reduce={desktopReduce} />
              {navSections.map((section) => {
                const active = section.id === current.id;
                return (
                  <li key={section.id} className="relative z-10 flex">
                    <Link
                      href={section.href}
                      aria-current={active ? "page" : undefined}
                      className="relative flex min-h-9 items-center rounded-full px-4 text-[0.9375rem] font-semibold transition-colors"
                    >
                      <span
                        className={
                          active
                            ? "text-[#0a0a0a]"
                            : "rounded-full text-muted hover:text-foreground dark:text-[#f5f0e8]/80 dark:hover:text-[#f5f0e8]"
                        }
                      >
                        {section.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="ms-auto flex items-center gap-1.5">
            <OfflineIndicator />
            <AuthButton />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Phones: thumb-reach section bar. Sub-pages live in each page's tabs. */}
      <nav
        aria-label="ניווט ראשי"
        className="nav-chrome fixed inset-x-0 bottom-0 z-50 overflow-hidden border-t md:hidden"
        style={{ paddingBottom: "var(--safe-bottom)" }}
      >
        <ul ref={mobileListRef} className="relative grid h-[var(--tabbar-h)] grid-cols-4 px-1.5">
          <InkPill box={mobilePill} reduce={mobileReduce} />
          {navSections.map((section) => {
            const active = section.id === current.id;
            const Icon = SECTION_ICONS[section.id];
            return (
              <li key={section.id} className="relative z-10 flex">
                <Link
                  href={section.href}
                  aria-current={active ? "page" : undefined}
                  className={
                    "flex w-full flex-col items-center justify-center gap-0.5 text-[0.75rem] font-semibold " +
                    (active ? "text-foreground" : "text-muted")
                  }
                >
                  <span
                    className={
                      "nav-indicator flex h-7 w-14 items-center justify-center rounded-full " +
                      (active ? "text-[#10261a]" : "")
                    }
                  >
                    <Icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={active ? 2.4 : 2} aria-hidden />
                  </span>
                  {section.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
