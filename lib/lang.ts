/**
 * Do bhasha: Hinglish aur English. Har jagah t("hinglish", "english") likho.
 * Bhasha sirf pehli screen par badalti hai, isliye ek game ke beech mein mix nahi hoti.
 */
export type Lang = "hi" | "en";
let current: Lang = "hi";
export const setLang = (l: Lang) => { current = l; };
export const getLang = () => current;
export const t = (hi: string, en: string) => (current === "en" ? en : hi);
