/**
 * City photos from Wikimedia Commons. Author, license and file page were read from the Commons
 * API (December 2026) and are shown with each photo, as the licenses require.
 */
export interface CommonsPhoto {
  src: string;
  width: number;
  height: number;
  alt: string;
  author: string;
  license: string;
  licenseUrl: string;
  filePage: string;
}

export const CITY_PHOTOS: Record<string, CommonsPhoto> = {
  Tokyo: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Flickr_-_Shinrya_-_Shinjuku_Skyline_at_dusk.jpg/960px-Flickr_-_Shinrya_-_Shinjuku_Skyline_at_dusk.jpg",
    width: 960,
    height: 640,
    alt: "קו הרקיע של שינג'וקו בטוקיו בשעת דמדומים",
    author: "Pete Stewart",
    license: "CC BY-SA 2.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0",
    filePage: "https://commons.wikimedia.org/wiki/File:Flickr_-_Shinrya_-_Shinjuku_Skyline_at_dusk.jpg",
  },
  Kyoto: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/Kiyomizu-dera%2C_Kyoto%2C_November_2016_-01.jpg/960px-Kiyomizu-dera%2C_Kyoto%2C_November_2016_-01.jpg",
    width: 960,
    height: 591,
    alt: "מקדש קיומיזו־דרה בקיוטו בסתיו",
    author: "Martin Falbisoner",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0",
    filePage: "https://commons.wikimedia.org/wiki/File:Kiyomizu-dera,_Kyoto,_November_2016_-01.jpg",
  },
  Osaka: {
    src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/9d/Osaka_Dotonbori_yoru.jpg/960px-Osaka_Dotonbori_yoru.jpg",
    width: 960,
    height: 640,
    alt: "תעלת דוטונבורי באוסקה בלילה",
    author: "Sakai Yayoi",
    license: "CC0",
    licenseUrl: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    filePage: "https://commons.wikimedia.org/wiki/File:Osaka_Dotonbori_yoru.jpg",
  },
};
