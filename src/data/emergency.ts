import type { Source } from "./cityInfo";

/** Checked against the JNTO page below, December 2026. */
export const JNTO_HOTLINE_PAGE: Source = {
  label: "JNTO · Japan Visitor Hotline",
  href: "https://www.japan.travel/en/plan/hotline/",
};

export const EMERGENCY_NUMBERS = [
  { label: "משטרה", number: "110", tel: "110", note: "חירום" },
  { label: "אמבולנס וכיבוי אש", number: "119", tel: "119", note: "חירום" },
  {
    label: "קו המידע לתיירים של JNTO",
    number: "050-3816-2787",
    tel: "+815038162787",
    note: "24 שעות, גם באנגלית",
  },
] as const;

/** Official contacts page of the Embassy of Israel in Tokyo (phone, address and hours live there). */
export const ISRAEL_EMBASSY_CONTACTS = "https://embassies.gov.il/japan/en/contacts";

export interface Phrase {
  id: string;
  he: string;
  ja: string;
  romaji: string;
}

/** Everyday phrasing, not a professional translation. */
export const PHRASES: Phrase[] = [
  { id: "help", he: "עזרה, בבקשה", ja: "助けてください", romaji: "Tasukete kudasai" },
  { id: "ambulance", he: "בבקשה תזמינו אמבולנס", ja: "救急車を呼んでください", romaji: "Kyūkyūsha o yonde kudasai" },
  { id: "hospital", he: "בבקשה קחו אותי לבית חולים", ja: "病院に連れて行ってください", romaji: "Byōin ni tsurete itte kudasai" },
  { id: "english", he: "יש כאן מישהו שמדבר אנגלית?", ja: "英語を話せる人はいますか", romaji: "Eigo o hanaseru hito wa imasu ka" },
  { id: "toilet", he: "איפה השירותים?", ja: "トイレはどこですか", romaji: "Toire wa doko desu ka" },
  { id: "nuts", he: "יש לי אלרגיה לאגוזים", ja: "ナッツアレルギーがあります", romaji: "Nattsu arerugī ga arimasu" },
  { id: "pork", he: "אני לא אוכל/ת בשר חזיר", ja: "豚肉は食べられません", romaji: "Butaniku wa taberaremasen" },
  { id: "shellfish", he: "אני לא אוכל/ת פירות ים (צדפות וסרטנים)", ja: "貝と甲殻類は食べられません", romaji: "Kai to kōkakurui wa taberaremasen" },
];

/** External food links. Not checked by Japanuva: shown only as a starting point. */
export const FOOD_LINKS = [
  {
    label: "Chabad House Tokyo",
    description: "בית חב״ד בטוקיו",
    href: "https://chabadjapan.org/",
  },
];
