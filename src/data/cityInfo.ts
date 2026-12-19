/**
 * "What to know in <city>": official links and a few stable facts, each with the page it was
 * checked against. Add a city by adding an entry; leave out anything that could not be verified.
 * Last checked against the linked pages: December 2026.
 */
export interface Source {
  label: string;
  href: string;
}

export interface CityFact {
  text: string;
  source: Source;
}

export interface CityLink {
  label: string;
  description: string;
  href: string;
}

export interface CityInfo {
  key: string;
  name: string;
  facts: CityFact[];
  links: CityLink[];
}

const JR_EAST_SUICA: Source = {
  label: "JR East · Suica",
  href: "https://www.jreast.co.jp/en/multi/pass/suica.html",
};

const IC_CARD_FACT: CityFact = {
  text: "כרטיס Suica עובד בכל מקום שמוצג בו הלוגו של Suica, PASMO או ICOCA, ברכבות ובאוטובוסים.",
  source: JR_EAST_SUICA,
};

export const CITY_INFO: CityInfo[] = [
  {
    key: "Tokyo",
    name: "טוקיו",
    facts: [
      IC_CARD_FACT,
      {
        text: "Welcome Suica מיועד לתיירים: בלי פיקדון, ותקף 28 יום.",
        source: JR_EAST_SUICA,
      },
    ],
    links: [
      {
        label: "GO TOKYO",
        description: "מדריך התיירות הרשמי של טוקיו",
        href: "https://www.gotokyo.org/en/",
      },
    ],
  },
  {
    key: "Kyoto",
    name: "קיוטו",
    facts: [
      IC_CARD_FACT,
      {
        text: "במקרה חירום: משטרה 110, אמבולנס וכיבוי אש 119.",
        source: { label: "Kyoto City Official Guide", href: "https://kyoto.travel/en/info/safety/emergency.html" },
      },
    ],
    links: [
      {
        label: "Kyoto City Official Guide",
        description: "מדריך התיירות הרשמי של העיר קיוטו",
        href: "https://kyoto.travel/en/",
      },
      {
        label: "Kyoto City Bus & Subway",
        description: "המדריך הרשמי לאוטובוסים העירוניים ולרכבת התחתית",
        href: "https://www2.city.kyoto.lg.jp/kotsu/webguide/en/",
      },
    ],
  },
  {
    key: "Osaka",
    name: "אוסקה",
    facts: [IC_CARD_FACT],
    links: [
      {
        label: "OSAKA-INFO",
        description: "מדריך התיירות הרשמי של אוסקה",
        href: "https://osaka-info.jp/en/",
      },
      {
        label: "Osaka Metro",
        description: "האתר הרשמי של הרכבת התחתית באוסקה",
        href: "https://subway.osakametro.co.jp/en/",
      },
    ],
  },
];
