import type { EditorDay } from "@/types/editor";
import { groupStays, nightsWithoutLodging } from "@/lib/tripSummary";
import { legsFromItinerary } from "@/lib/jrLegs";

export type StepTone = "urgent" | "todo" | "idea";

export interface NextStep {
  id: string;
  tone: StepTone;
  title: string;
  detail: string;
  /** Missing for sample-trip items: the itinerary page only ever shows the family's own trip. */
  href?: string;
  cta: string;
}

export function itineraryDayHref(dayId?: string) {
  return dayId ? `/itinerary?day=${encodeURIComponent(dayId)}` : "/itinerary";
}

/**
 * Open items, worked out only from what the family entered. Nothing here is a fixed reminder:
 * each step disappears once the data that caused it is filled in.
 */
export function computeNextSteps({
  days,
  isDemo,
  isEmpty,
  vjwDone,
  vjwTotal,
}: {
  days: EditorDay[];
  isDemo: boolean;
  isEmpty: boolean;
  vjwDone: number;
  vjwTotal: number;
}): NextStep[] {
  const steps: NextStep[] = [];

  if (isEmpty) {
    steps.push({
      id: "start",
      tone: "todo",
      title: "לבנות את היום הראשון",
      detail: "מוסיפים עיר, מלון ופעילות אחת, והסקירה כאן מתמלאת מעצמה.",
      href: "/itinerary",
      cta: "למסלול",
    });
  } else {
    const missing = isDemo ? [] : nightsWithoutLodging(days);
    if (missing.length > 0) {
      steps.push({
        id: "lodging-missing",
        tone: "urgent",
        title:
          missing.length === 1 ? "לילה אחד בלי לינה" : `${missing.length} לילות בלי לינה`,
        detail: "מלונות משפחתיים מתמלאים מוקדם, בעיקר בסתיו.",
        href: itineraryDayHref(missing[0].id),
        cta: "השלמת לינה",
      });
    }

    const unbooked = groupStays(days).filter((s) => s.status !== "booked");
    if (unbooked.length > 0) {
      const firstDay = days.find((d) => d.hotel.name.trim() === unbooked[0].name);
      steps.push({
        id: "lodging-unbooked",
        tone: "todo",
        title:
          unbooked.length === 1
            ? `${unbooked[0].name} עדיין לא שמור`
            : `${unbooked.length} מקומות לינה עדיין לא שמורים`,
        detail: "אחרי ההזמנה מסמנים ״שמור״ בפרטי הלינה.",
        href: isDemo ? undefined : itineraryDayHref(firstDay?.id),
        cta: "לפרטי הלינה",
      });
    }

    const toReserve = days.flatMap((d) =>
      d.activities
        .filter((a) => a.ticketStatus === "needs_reservation")
        .map((a) => ({ day: d, activity: a })),
    );
    if (toReserve.length > 0) {
      steps.push({
        id: "tickets",
        tone: "todo",
        title:
          toReserve.length === 1
            ? `לשריין כרטיסים: ${toReserve[0].activity.title}`
            : `${toReserve.length} פעילויות דורשות שריון מראש`,
        detail: "נמכרות לתאריך ושעה. אחרי הרכישה מסמנים ״כרטיסים הוזמנו״.",
        href: isDemo ? undefined : itineraryDayHref(toReserve[0].day.id),
        cta: "לפעילות",
      });
    }

    const legs = legsFromItinerary(days);
    if (legs.length >= 2) {
      steps.push({
        id: "jr",
        tone: "idea",
        title: `${legs.length} נסיעות בין ערים במסלול`,
        detail: "כדאי לבדוק אם JR Pass זול יותר מכרטיסים רגילים.",
        href: "/jr-pass",
        cta: "לחישוב",
      });
    }
  }

  if (vjwDone < vjwTotal) {
    steps.push({
      id: "vjw",
      tone: vjwDone === 0 ? "todo" : "idea",
      title: "Visit Japan Web",
      detail:
        vjwDone === 0
          ? "רישום הגירה ומכס לכל נוסע, כדי לעבור בשדה עם קוד QR."
          : `הושלמו ${vjwDone} מתוך ${vjwTotal} שלבים.`,
      href: "/vjw",
      cta: vjwDone === 0 ? "להתחיל" : "להמשיך",
    });
  }

  return steps;
}
