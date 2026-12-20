import { safeExternalUrl } from "@/lib/mapLinks";
import { formatDayHe } from "@/lib/tripSummary";
import { CITY_LABELS, type EditorDay } from "@/types/editor";

/**
 * Text to paste into an AI chat (Gemini, ChatGPT, Claude) so it finds every place of the trip in
 * Google Maps and returns them as points: one link per place, plus a CSV for Google My Maps.
 * No routes. Everything in it comes from the user's own itinerary, and the instructions ask the
 * assistant to say when it could not find a place rather than guess.
 */

function cityName(day: EditorDay) {
  if (day.city === "Other") return day.cityCustom?.trim() || "עיר לא צוינה";
  return `${CITY_LABELS[day.city]} (${day.city})`;
}

function hasCoords(p: { lat?: number; lng?: number }) {
  return Number.isFinite(p.lat) && Number.isFinite(p.lng);
}

/** An address worth sending: not empty and not just the place's name again. */
function addressOf(address: string | undefined, name: string) {
  const a = address?.trim();
  if (!a || a.toLowerCase() === name.trim().toLowerCase()) return undefined;
  return a;
}

/** Name, then whatever we know of where it is. */
function placeDetails(name: string, address: string | undefined, p: { lat?: number; lng?: number; mapsLink?: string }) {
  const parts = [name];
  const addr = addressOf(address, name);
  if (addr) parts.push(`כתובת: ${addr}`);
  if (hasCoords(p)) parts.push(`מיקום: ${p.lat},${p.lng}`);
  const link = safeExternalUrl(p.mapsLink);
  if (link) parts.push(`קישור: ${link}`);
  return parts.join(" · ");
}

function dayBlock(day: EditorDay, index: number) {
  const date = formatDayHe(day.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const lines = [`יום ${index + 1} · ${date} · ${cityName(day)}`];
  const h = day.hotel;
  if (h.name.trim()) lines.push(`- לינה: ${placeDetails(h.name.trim(), h.address, h)}`);
  for (const a of day.activities) {
    lines.push(`- ${placeDetails(a.title.trim() || "פעילות בלי שם", a.location, a)}`);
  }
  if (lines.length === 1) lines.push("- (אין מקומות ביום הזה)");
  return lines.join("\n");
}

const STEPS = [
  "מה לעשות:",
  "1. למצוא ב־Google Maps כל מקום ברשימה, כולל מקומות הלינה.",
  "2. לכל מקום לכתוב שורה אחת: השם באנגלית (ובעברית אם יש), הכתובת כפי שהיא מופיעה ב־Google Maps, " +
    "וקישור שפותח אותו ב־Google Maps, בפורמט https://www.google.com/maps/search/?api=1&query=<שם המקום וכתובת>.",
  "3. בסוף: טבלת CSV לייבוא ל־Google My Maps, בתוך בלוק קוד, כדי לראות את כל הנקודות על מפה אחת. " +
    "העמודות: Name,Day,Date,City,Type,Address,Latitude,Longitude. ב־Type לכתוב Hotel או Place. " +
    "Latitude ו־Longitude רק אם הם מופיעים כאן ברשימה; אחרת להשאיר ריק, ו־My Maps ימצא לפי הכתובת.",
  "",
  "חשוב:",
  "- רק נקודות. לא לתכנן מסלול, לא דרכי הגעה, לא זמני נסיעה, לא שעות פתיחה ולא המלצות.",
  "- פריט שהוא לא מקום (למשל \"מנוחה במלון\", \"נסיעה\" או \"טיסה\") לדלג עליו, ולכתוב שדילגת.",
  "- מקום שחוזר בכמה ימים, כמו אותו מלון, הוא נקודה אחת. ב־Day לכתוב את כל הימים שלו.",
  "- אם לא מוצאים מקום בוודאות, לכתוב \"לא נמצא בוודאות\" ולא לנחש. לא להמציא כתובות או קואורדינטות.",
  "- לענות בעברית. שמות המקומות גם באנגלית.",
].join("\n");

export function buildDayPrompt(day: EditorDay, index: number) {
  return [
    "אנחנו מתכננים טיול ביפן, ורוצים לראות ב־Google Maps את כל המקומות של היום הזה כנקודות על המפה.",
    "",
    dayBlock(day, index),
    "",
    STEPS,
  ].join("\n");
}

export function buildTripPrompt(days: EditorDay[]) {
  return [
    `אנחנו מתכננים טיול של ${days.length} ימים ביפן, ורוצים לראות ב־Google Maps את כל המקומות של הטיול כנקודות על המפה.`,
    "",
    ...days.flatMap((day, i) => [dayBlock(day, i), ""]),
    STEPS,
  ].join("\n");
}
