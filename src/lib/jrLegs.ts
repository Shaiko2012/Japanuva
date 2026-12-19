import { isJrCity, type JrCity, type JrLeg } from "@/data/tools";
import type { EditorDay } from "@/types/editor";

export type RouteLeg = JrLeg & { date?: string };

/** Each change of city between consecutive days of the itinerary is one train ride. */
export function legsFromItinerary(days: EditorDay[]): RouteLeg[] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const legs: RouteLeg[] = [];
  let prev: JrCity | null = null;
  for (const day of sorted) {
    if (!isJrCity(day.city)) continue;
    const city = day.city;
    if (prev && city !== prev) {
      legs.push({ id: `it-${day.id}`, from: prev, to: city, date: day.date });
    }
    prev = city;
  }
  return legs;
}
