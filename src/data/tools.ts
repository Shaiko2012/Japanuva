import { CITY_LABELS, type EditorCity } from "@/types/editor";
import { CITY_COORDS } from "@/data/placeCoords";
import { haversineKm } from "@/lib/transitMath";

/** Every itinerary city reachable by JR rail (Okinawa has no JR; "Other" has no fixed place). */
export type JrCity = Exclude<EditorCity, "Other" | "Naha">;

export interface JrLeg {
  id: string;
  from: JrCity;
  to: JrCity;
}

export const jrCities: JrCity[] = (Object.keys(CITY_LABELS) as EditorCity[]).filter(
  (c): c is JrCity => c !== "Other" && c !== "Naha",
);

export const JR_CITY_LABELS = Object.fromEntries(
  jrCities.map((c) => [c, CITY_LABELS[c]]),
) as Record<JrCity, string>;

export function isJrCity(city: EditorCity): city is JrCity {
  return city !== "Other" && city !== "Naha";
}

/**
 * Rounded one-way adult estimates for a reserved seat on Hikari/Sakura-class trains
 * (the trains the pass covers without a supplement), or the JR local/limited express where
 * there is no Shinkansen. Planning estimates only; real fares vary by train and season.
 */
const legFareEstimates: Record<string, number> = {
  "Kyoto|Tokyo": 14000,
  "Osaka|Tokyo": 14500,
  "Nagoya|Tokyo": 11100,
  "Hiroshima|Tokyo": 19000,
  "Kyoto|Nagoya": 5800,
  "Nagoya|Osaka": 6600,
  "Hiroshima|Nagoya": 14000,
  "Kyoto|Osaka": 600,
  "Hiroshima|Kyoto": 11400,
  "Hiroshima|Osaka": 10400,
  "Tokyo|Yokohama": 500,
  "Kamakura|Tokyo": 950,
  "Hakone|Tokyo": 3900,
  "Nikko|Tokyo": 5600,
  "Sendai|Tokyo": 11400,
  "Kanazawa|Tokyo": 14400,
  "Matsumoto|Tokyo": 6600,
  "Sapporo|Tokyo": 27800,
  "Okayama|Tokyo": 17400,
  "Fukuoka|Tokyo": 23400,
  "Kawaguchiko|Tokyo": 4100,
  "Matsumoto|Nagoya": 5600,
  "Nagoya|Takayama": 6000,
  "Kanazawa|Kyoto": 9500,
  "Kanazawa|Osaka": 9900,
  "Kyoto|Nara": 720,
  "Nara|Osaka": 820,
  "Kobe|Osaka": 420,
  "Kobe|Kyoto": 1110,
  "Himeji|Osaka": 3300,
  "Himeji|Kyoto": 4500,
  "Okayama|Osaka": 6000,
  "Kyoto|Okayama": 7000,
  "Hiroshima|Okayama": 5600,
  "Fukuoka|Hiroshima": 9000,
  "Fukuoka|Osaka": 15600,
  "Fukuoka|Kyoto": 16300,
  "Fukuoka|Nagasaki": 5500,
};

/** Rough fare from distance, for pairs without a table entry. */
function estimateFareFromDistance(from: JrCity, to: JrCity): number {
  const a = CITY_COORDS[from];
  const b = CITY_COORDS[to];
  const railKm = haversineKm(a.lat, a.lng, b.lat, b.lng) * 1.2;
  let fare: number;
  if (railKm < 60) fare = 150 + 17 * railKm;
  else if (railKm < 150) fare = 600 + 30 * railKm;
  else fare = 4500 + 16.5 * railKm;
  return Math.round(fare / 100) * 100;
}

/** One-way adult fare estimate for a leg, from the table or by distance. */
export function fareForLeg(from: JrCity, to: JrCity): number {
  if (from === to) return 0;
  const key = [from, to].sort().join("|");
  return legFareEstimates[key] ?? estimateFareFromDistance(from, to);
}

/** True when the fare comes from the hand-checked table rather than the distance estimate. */
export function hasTableFare(from: JrCity, to: JrCity): boolean {
  if (from === to) return true;
  return [from, to].sort().join("|") in legFareEstimates;
}

/** Official Ordinary (standard car) prices when bought on japanrailpass.net, checked April 2026. */
export const jrPassPrices = {
  7: { adult: 50000, child: 25000 },
  14: { adult: 80000, child: 40000 },
  21: { adult: 100000, child: 50000 },
} as const;

export type JrPassDuration = keyof typeof jrPassPrices;

export const jrPassFacts = [
  "ילדים בגילאי 6-11 משלמים חצי מחיר, גם על הכרטיס וגם על כרטיסים רגילים. ילדים מתחת לגיל 6 נוסעים בדרך כלל בחינם עם מבוגר.",
  "הכרטיס לא כולל את רכבות Nozomi ו־Mizuho בלי כרטיס מיוחד בתשלום נוסף. בחישוב כאן מניחים רכבות Hikari.",
  "רכישה דרך נציג מחוץ ליפן יקרה מעט יותר מהרכישה באתר הרשמי.",
];

export const officialLinks = {
  jrPass: "https://japanrailpass.net/en/purchase/price/",
  visitJapanWeb: "https://services.digital.go.jp/en/visit-japan-web/",
  yamato: "https://www.global-yamato.com/en/hands-free-travel/",
  narita: "https://www.narita-airport.jp/en/access/",
  nex: "https://www.jreast.co.jp/multi/en/nex/",
  skyliner: "https://www.keisei.co.jp/keisei/tetudou/skyliner/us/",
  limousine: "https://www.limousinebus.co.jp/en/",
  haneda: "https://tokyo-haneda.com/en/access/",
  keikyu: "https://www.haneda-tokyo-access.com/en/",
  monorail: "https://www.tokyo-monorail.co.jp/english/",
  mofaVisa: "https://www.mofa.go.jp/j_info/visit/visa/",
} as const;

export const suicaSteps = [
  {
    title: "בחירת כרטיס",
    detail:
      "Suica ו־Pasmo עובדות בכל רכבות העיר ובאוטובוסים בטוקיו, וגם בקיוטו ובאוסקה. Welcome Suica מיועדת לתיירים, בלי פיקדון, ותקפה 28 יום.",
  },
  {
    title: "הנפקה בהגעה",
    detail:
      "בשדה התעופה או במכונות של JR בתחנות. במכשירי iPhone אפשר להוסיף Suica לארנק הדיגיטלי.",
  },
  {
    title: "טעינה ראשונה",
    detail:
      "טוענים במזומן במכונות שבתחנה. כדאי להתחיל בסכום קטן ולהטעין לפי הצורך. לילדים בגילאי 6-11 יש כרטיס ילד במחיר מוזל, שמונפק בדלפק עם הצגת דרכון.",
  },
  {
    title: "שימוש יומיומי",
    detail:
      "מצמידים בכניסה וביציאה מהשער. אותו כרטיס עובד גם במכונות שתייה ובחנויות נוחות. היתרה מוצגת בשער ובמכונות הטעינה.",
  },
];

export type AirportCode = "NRT" | "HND";

export const airports: Record<AirportCode, { name: string; detail: string; href: string }> = {
  NRT: {
    name: "Narita",
    detail: "רחוק יותר מהעיר: כשעה ברכבת עד מרכז טוקיו.",
    href: officialLinks.narita,
  },
  HND: {
    name: "Haneda",
    detail: "קרוב למרכז טוקיו, כ־20-40 דקות למרבית המלונות.",
    href: officialLinks.haneda,
  },
};

export const airportOptions: {
  id: string;
  airport: AirportCode;
  name: string;
  destination: string;
  minutes: string;
  approxJpy: number;
  note: string;
  href: string;
}[] = [
  {
    id: "hnd-keikyu",
    airport: "HND",
    name: "Keikyu Line",
    destination: "Shinagawa, ומשם JR לכל העיר",
    minutes: "כ־15-20",
    approxJpy: 330,
    note: "הזול והמהיר לדרום ולמרכז העיר. חלק מהרכבות ממשיכות ישירות לקו Asakusa.",
    href: officialLinks.keikyu,
  },
  {
    id: "hnd-monorail",
    airport: "HND",
    name: "Tokyo Monorail",
    destination: "Hamamatsucho, ומשם JR",
    minutes: "כ־15-25",
    approxJpy: 520,
    note: "נוח למלונות לאורך קו JR Yamanote. נוף יפה על המפרץ בדרך.",
    href: officialLinks.monorail,
  },
  {
    id: "hnd-bus",
    airport: "HND",
    name: "Airport Limousine Bus",
    destination: "מלונות ותחנות מרכזיות",
    minutes: "35-75, לפי התנועה",
    approxJpy: 1400,
    note: "בלי החלפות ובלי לסחוב מזוודות במדרגות. זמן הנסיעה תלוי בפקקים.",
    href: officialLinks.limousine,
  },
  {
    id: "nrt-skyliner",
    airport: "NRT",
    name: "Keisei Skyliner",
    destination: "Ueno ו־Nippori",
    minutes: "כ־40",
    approxJpy: 2600,
    note: "המהיר ביותר לצפון טוקיו. מ־Ueno ממשיכים במטרו או במונית.",
    href: officialLinks.skyliner,
  },
  {
    id: "nrt-nex",
    airport: "NRT",
    name: "Narita Express (N'EX)",
    destination: "Tokyo, Shinjuku, Shibuya",
    minutes: "כ־55 עד Tokyo",
    approxJpy: 3100,
    note: "רכבת JR ישירה עם מקום למזוודות. נוח למלונות במרכז ובמערב העיר.",
    href: officialLinks.nex,
  },
  {
    id: "nrt-bus",
    airport: "NRT",
    name: "Airport Limousine Bus",
    destination: "מלונות ותחנות מרכזיות",
    minutes: "70-120, לפי התנועה",
    approxJpy: 3600,
    note: "מגיע עד חלק מהמלונות בלי החלפות. זמן הנסיעה תלוי בפקקים.",
    href: officialLinks.limousine,
  },
];

export const luggageRoutes = [
  { id: "tyo-kyo", from: "מלון בטוקיו", to: "מלון בקיוטו", largeJpy: 2500, days: "למחרת" },
  { id: "kyo-osa", from: "מלון בקיוטו", to: "מלון באוסקה", largeJpy: 2200, days: "למחרת" },
  { id: "tyo-nrt", from: "מלון בטוקיו", to: "שדה התעופה Narita", largeJpy: 2300, days: "שליחה יומיים לפני הטיסה" },
  { id: "osa-nrt", from: "מלון באוסקה", to: "שדה התעופה Narita", largeJpy: 2800, days: "שליחה יומיים־שלושה לפני הטיסה" },
];

export const luggageSizes = [
  { id: "large", label: "גדולה", detail: "סכום המידות עד 160 ס״מ, עד 25 ק״ג", factor: 1 },
  { id: "medium", label: "בינונית", detail: "סכום המידות עד 140 ס״מ, עד 20 ק״ג", factor: 0.9 },
] as const;

export const vjwChecklist = [
  {
    id: "account",
    title: "פתיחת חשבון ב־Visit Japan Web",
    detail: "חשבון אחד יכול לרשום גם את בני המשפחה שנוסעים איתכם.",
    category: "לפני הטיסה",
  },
  {
    id: "passport",
    title: "רישום הדרכונים",
    detail: "סורקים או מקלידים את פרטי הדרכון של כל נוסע, כולל ילדים.",
    category: "לפני הטיסה",
  },
  {
    id: "flight",
    title: "פרטי הטיסה והמגורים",
    detail: "מספר טיסה, תאריך הנחיתה ושדה התעופה, וכתובת הלינה הראשונה.",
    category: "לפני הטיסה",
  },
  {
    id: "immigration",
    title: "טופס הגירה",
    detail: "ממלאים את הצהרת הכניסה של כל נוסע במקום הטופס המודפס.",
    category: "הצהרות",
  },
  {
    id: "customs",
    title: "הצהרת מכס",
    detail: "אפשר להגיש הצהרה אחת למשפחה שנוסעת יחד.",
    category: "הצהרות",
  },
  {
    id: "qr",
    title: "שמירת קודי ה־QR",
    detail: "הקודים מוצגים מהטלפון. כדאי לשמור גם צילום מסך, למקרה שאין קליטה.",
    category: "ביום הנחיתה",
  },
  {
    id: "landing",
    title: "הצגה בהגירה ובמכס",
    detail: "מציגים את הקוד בעמדות ההגירה ואחר כך במכס. ילדים עוברים עם המבוגר.",
    category: "ביום הנחיתה",
  },
  {
    id: "backup",
    title: "גיבוי מודפס",
    detail: "עותק של פרטי הדרכון והטיסה בתיק היד, למקרה שהטלפון נכבה.",
    category: "ביום הנחיתה",
  },
];

/** Preparation timeline for /guide. Each entry links to the tool that handles it, if any. */
export const prepTimeline = [
  {
    id: "months",
    when: "חודשיים־שלושה לפני",
    items: [
      {
        id: "entry-rules",
        title: "לבדוק את דרישות הכניסה",
        body: "תוקף הדרכון ודרישות הכניסה ליפן משתנים מעת לעת. בודקים באתר משרד החוץ של יפן או בשגרירות לפני שמזמינים.",
        href: officialLinks.mofaVisa,
        hrefLabel: "משרד החוץ של יפן",
        external: true,
      },
      {
        id: "lodging",
        title: "לסגור לינה לכל הלילות",
        body: "מלונות משפחתיים בטוקיו ובקיוטו מתמלאים מוקדם, בעיקר בעונת השלכת. סמנו במסלול מה כבר שמור.",
        href: "/itinerary",
        hrefLabel: "למסלול",
      },
      {
        id: "jr-pass",
        title: "להחליט על JR Pass",
        body: "הכרטיס משתלם רק כשיש כמה נסיעות ארוכות. בודקים לפי המסלול שלכם, לא לפי כלל אצבע.",
        href: "/jr-pass",
        hrefLabel: "לחישוב",
      },
    ],
  },
  {
    id: "weeks",
    when: "שבועיים לפני",
    items: [
      {
        id: "vjw",
        title: "Visit Japan Web",
        body: "ממלאים את פרטי ההגירה והמכס לכל נוסע, ושומרים את קודי ה־QR בטלפון.",
        href: "/vjw",
        hrefLabel: "לרשימת השלבים",
      },
      {
        id: "airport",
        title: "לתכנן את הדרך מהשדה",
        body: "בוחרים רכבת או אוטובוס לפי מיקום המלון הראשון והשעה שבה נוחתים.",
        href: "/transit",
        hrefLabel: "להשוואה",
      },
      {
        id: "tickets",
        title: "לשריין אטרקציות עם כרטיסים מראש",
        body: "חלק מהמקומות, כמו teamLab ומוזיאון ג׳יבלי, נמכרים מראש לתאריך ושעה. סמנו במסלול אילו פעילויות דורשות שריון.",
        href: "/itinerary",
        hrefLabel: "למסלול",
      },
    ],
  },
  {
    id: "there",
    when: "בזמן הטיול",
    items: [
      {
        id: "suica",
        title: "Suica לכל נוסע",
        body: "כרטיס נטען אחד לכל אחד, כולל כרטיס ילד לגילאי 6-11.",
        href: "/transit",
        hrefLabel: "איך מנפיקים",
      },
      {
        id: "luggage",
        title: "לשלוח מזוודות בין ערים",
        body: "שולחים מהמלון ערב לפני המעבר ונוסעים ברכבת עם תיק קטן. לשדה התעופה שולחים יומיים־שלושה לפני הטיסה.",
        href: "/luggage",
        hrefLabel: "לאומדן",
      },
      {
        id: "slack",
        title: "להשאיר מרווח ביום",
        body: "עם ילדים, שתי אטרקציות גדולות ביום הן בדרך כלל המקסימום. כדאי להשאיר חצי יום פנוי לגשם או לעייפות.",
        href: "/day-route",
        hrefLabel: "לתכנון יום",
      },
    ],
  },
];
