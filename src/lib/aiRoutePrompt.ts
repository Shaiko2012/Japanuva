import { safeExternalUrl } from "@/lib/mapLinks";
import { formatDayHe } from "@/lib/tripSummary";
import {
  CITY_LABELS,
  TIME_SLOT_LABELS,
  type EditorDay,
} from "@/types/editor";

/**
 * Text to paste into an AI chat (Gemini, ChatGPT, Claude) so it lays out the day's route in
 * Google Maps. Everything in it comes from the user's own itinerary; the instructions ask the
 * assistant to check places in Google Maps and to say so when something was not checked.
 */

interface Travellers {
  adults: number;
  kids: number;
}

function travellersLine({ adults, kids }: Travellers) {
  const a = adults === 1 ? "מבוגר אחד" : `${adults} מבוגרים`;
  if (!kids) return a;
  return `${a} ו־${kids === 1 ? "ילד אחד" : `${kids} ילדים`}`;
}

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

function dayHeading(day: EditorDay, index: number) {
  const date = formatDayHe(day.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return `יום ${index + 1} · ${date} · ${cityName(day)}`;
}

function hotelLine(day: EditorDay) {
  const h = day.hotel;
  if (!h.name.trim()) return "לינה: אין עדיין מלון ליום הזה, אז מתחילים מהתחנה הראשונה.";
  const parts = [`לינה (יוצאים ממנה וחוזרים אליה): ${h.name.trim()}`];
  const address = addressOf(h.address, h.name);
  if (address) parts.push(`כתובת: ${address}`);
  if (hasCoords(h)) parts.push(`מיקום: ${h.lat},${h.lng}`);
  const link = safeExternalUrl(h.mapsLink);
  if (link) parts.push(`קישור: ${link}`);
  return parts.join(" · ");
}

function stopLines(day: EditorDay) {
  if (day.activities.length === 0) return ["(אין עדיין פעילויות ביום הזה)"];
  return day.activities.map((a, i) => {
    const parts = [`${i + 1}. ${a.title.trim() || "פעילות בלי שם"}`];
    const when = [TIME_SLOT_LABELS[a.timeSlot]];
    if (a.durationHours > 0) when.push(`כ־${a.durationHours} ${a.durationHours === 1 ? "שעה" : "שעות"}`);
    parts.push(when.join(", "));
    const address = addressOf(a.location, a.title);
    if (address) parts.push(`כתובת: ${address}`);
    if (hasCoords(a)) parts.push(`מיקום: ${a.lat},${a.lng}`);
    const link = safeExternalUrl(a.mapsLink);
    if (link) parts.push(`קישור: ${link}`);
    if (!a.location?.trim() && !hasCoords(a) && !link) parts.push("אין לנו מיקום מדויק, לחפש לפי השם בעיר");
    return parts.join(" · ");
  });
}

function dayBlock(day: EditorDay, index: number) {
  return [dayHeading(day, index), hotelLine(day), "התחנות לפי הסדר שלנו:", ...stopLines(day)].join("\n");
}

const RULES = [
  "חשוב:",
  "- לבדוק כל מקום ב־Google Maps לפני שמשתמשים בו. אם לא מוצאים מקום בוודאות, לכתוב את זה ולא לנחש.",
  "- שעות פתיחה: רק אם נבדקו ב־Google Maps לתאריך הזה. אחרת לכתוב \"לא נבדק\".",
  "- לא להמציא מחירים, שעות או פרטים. זמני נסיעה הם הערכה, ולכתוב שהם הערכה.",
  "- לענות בעברית. שמות מקומות גם באנגלית, כדי שיהיה קל לחפש אותם.",
].join("\n");

function linkRule() {
  return (
    "- קישורים ל־Google Maps בפורמט https://www.google.com/maps/dir/?api=1&origin=...&destination=...&waypoints=...&travelmode=transit " +
    "(עצירות ב־waypoints מופרדות ב־|). עד 3 עצירות ביניים בכל קישור, כדי שייפתח גם בטלפון. אם יש יותר, לחלק לכמה קישורים ברצף."
  );
}

export function buildDayPrompt(day: EditorDay, index: number, travellers: Travellers) {
  return [
    "אנחנו משפחה שמתכננת טיול ביפן, ורוצים מסלול ליום אחד ב־Google Maps.",
    `מטיילים: ${travellersLine(travellers)}. נוסעים בתחבורה ציבורית ובהליכה.`,
    "",
    dayBlock(day, index),
    "",
    "מה לעשות:",
    "1. לכל קטע בין שתי תחנות (כולל מהמלון ובחזרה אליו): איך מגיעים (קו, תחנת עלייה וירידה, הליכה) וכמה זמן בערך.",
    "2. אם סדר אחר של התחנות חוסך הרבה זמן, להציע אותו, ולהשאיר גם את המסלול בסדר שלנו.",
    "3. בסוף: קישור ל־Google Maps עם כל המסלול של היום.",
    "",
    RULES,
    linkRule(),
  ].join("\n");
}

export function buildTripPrompt(days: EditorDay[], travellers: Travellers) {
  return [
    `אנחנו משפחה שמתכננת טיול של ${days.length} ימים ביפן, ורוצים מסלול לכל יום ב־Google Maps.`,
    `מטיילים: ${travellersLine(travellers)}. נוסעים בתחבורה ציבורית ובהליכה.`,
    "",
    ...days.flatMap((day, i) => [dayBlock(day, i), ""]),
    "מה לעשות, לכל יום בנפרד:",
    "1. לכל קטע בין שתי תחנות (כולל מהמלון ובחזרה אליו): איך מגיעים וכמה זמן בערך.",
    "2. אם סדר אחר של התחנות חוסך הרבה זמן, להציע אותו, ולהשאיר גם את הסדר שלנו.",
    "3. קישור ל־Google Maps עם המסלול של היום.",
    "4. ביום שעוברים בו עיר, איך עוברים בין הערים (רכבת, קו, כמה זמן בערך).",
    "ימים בלי פעילויות אפשר לדלג עליהם.",
    "",
    RULES,
    linkRule(),
  ].join("\n");
}
