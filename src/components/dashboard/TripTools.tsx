"use client";

import Link from "next/link";
import { ArrowLeft, Luggage, Plane, Stamp, TrainFront } from "lucide-react";

const TOOLS = [
  {
    href: "/jr-pass",
    icon: TrainFront,
    title: "JR Pass משתלם?",
    detail: "השוואה לפי הנסיעות במסלול",
  },
  {
    href: "/transit",
    icon: Plane,
    title: "מהשדה למלון",
    detail: "Narita ו־Haneda, ו־Suica",
  },
  {
    href: "/vjw",
    icon: Stamp,
    title: "Visit Japan Web",
    detail: "רישום כניסה לכל נוסע",
  },
  {
    href: "/luggage",
    icon: Luggage,
    title: "משלוח מזוודות",
    detail: "בין מלונות ולשדה",
  },
] as const;

/** Shortcuts to the planning tools, so the overview is also the hub. */
export function TripTools() {
  return (
    <section aria-labelledby="tools-title">
      <h2 id="tools-title" className="t-h2">
        כלים לטיול
      </h2>
      <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          return (
            <li key={tool.href} className="min-w-0">
              <Link href={tool.href} className="card card-link group flex h-full flex-col gap-3 p-4 sm:p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint-wash text-mint-deep">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug">{tool.title}</span>
                  <span className="t-meta mt-0.5 block leading-5">{tool.detail}</span>
                </span>
                <ArrowLeft
                  className="mt-auto h-4 w-4 text-muted transition-transform group-hover:-translate-x-1 group-hover:text-mint-deep"
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
