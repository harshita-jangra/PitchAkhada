import { t } from "./lang";
import type { BizId, InvestorId, Level, Period } from "./types";

// "get" isliye, taaki bhasha badalte hi naam bhi badal jaye
export const INVESTORS: Record<InvestorId, { name: string; line: string; persona: string; multiple: number; jholWeight: number; answerWeight: number }> = {
  aunty: {
    name: "Hisaabi Aunty", get line() { return t("Har number ka hisaab maangti hain", "Checks every number"); },
    persona: "a sharp neighbourhood aunty who ran a shop for 30 years, checks every sum, warm but strict, says 'beta'",
    multiple: 2.4, jholWeight: 0.55, answerWeight: 4,
  },
  seth: {
    name: "Shaq Seth", get line() { return t("Kisi baat par bharosa nahi karte", "Trusts nobody"); },
    persona: "a suspicious old trader who doubts every claim and asks what will go wrong, dry humour",
    multiple: 1.8, jholWeight: 0.4, answerWeight: 6,
  },
  josh: {
    name: "Josh Bhaiya", get line() { return t("Idea pasand, sapne bade", "Loves big dreams"); },
    persona: "an over-excited young investor who loves growth and big dreams, says 'bhai' and 'scale'",
    multiple: 3.6, jholWeight: 0.25, answerWeight: 5,
  },
};
export const INVESTOR_IDS = Object.keys(INVESTORS) as InvestorId[];

export const BUSINESSES: Record<BizId, { name: string; unit: string; period: Period; days: number; sample: string }> = {
  chai: {
    name: "Chai stall", unit: "chai", period: "day", days: 30,
    get sample() {
      return t("Mera chai stall college gate ke paas hai. Roz 100 chai bikti hai, ₹10 ki. Mahine ki kamai ₹1 lakh hai. Mujhe ₹2 lakh chahiye, 10% hisse ke badle.",
        "I run a chai stall near the college gate. I sell 100 cups a day at ₹10 each. I earn ₹1 lakh a month. I need ₹2 lakh for a 10% share.");
    },
  },
  momos: {
    name: "Momos stall", unit: "plate", period: "day", days: 26,
    get sample() {
      return t("Mera momos stall metro station ke paas hai. Roz 80 plate bikti hain, ₹50 ki ek. Mahine ka kharcha ₹70 hazaar hai, munafa ₹50 hazaar. Mujhe ₹3 lakh chahiye, 10% hisse ke badle.",
        "I run a momos stall near the metro station. I sell 80 plates a day at ₹50 each. My monthly cost is ₹70,000 and my profit is ₹50,000. I need ₹3 lakh for a 10% share.");
    },
  },
  tiffin: {
    name: "Tiffin service", unit: "tiffin", period: "day", days: 26,
    get sample() {
      return t("Main hostel ke students ko ghar ka khana deti hoon. Roz 40 tiffin jaate hain, ₹80 ka ek. Mahine ka kharcha ₹50 hazaar hai. Mujhe ₹1.5 lakh chahiye, 15% hisse ke badle.",
        "I send home-cooked food to hostel students. I sell 40 tiffins a day at ₹80 each. My monthly cost is ₹50,000. I need ₹1.5 lakh for a 15% share.");
    },
  },
  coaching: {
    name: "Coaching class", unit: "student", period: "month", days: 26,
    get sample() {
      return t("Main 9th aur 10th ko maths padhati hoon. Mere paas 45 student hain, fees ₹1200 hai. Mahine ka kharcha ₹22 hazaar hai, munafa ₹50 hazaar. Mujhe ₹3 lakh chahiye, 12% hisse ke badle.",
        "I teach maths to classes 9 and 10. I have 45 students and the fee is ₹1200. My monthly cost is ₹22,000 and my profit is ₹50,000. I need ₹3 lakh for a 12% share.");
    },
  },
  boutique: {
    name: "Boutique", unit: "suit", period: "month", days: 26,
    get sample() {
      return t("Main ghar se boutique chalati hoon. Mahine mein 60 suit silte hain, ₹900 ka ek. Kharcha ₹8 hazaar hai. Mujhe ₹4 lakh chahiye, 8% hisse ke badle.",
        "I run a boutique from home. I stitch 60 suits a month at ₹900 each. My monthly cost is ₹8,000. I need ₹4 lakh for an 8% share.");
    },
  },
  custom: {
    get name() { return t("Apna idea", "My own idea"); }, unit: "order", period: "day", days: 30, sample: "",
  },
};
export const BIZ_IDS = Object.keys(BUSINESSES) as BizId[];

export const LEVELS: Record<Level, { name: string; line: string; questions: number; tolerance: number; seconds: number; generosity: number }> = {
  aasan: { get name() { return t("Aasan", "Easy"); }, get line() { return t("4 sawaal, time ki tension nahi", "4 questions, no timer"); }, questions: 4, tolerance: 0.2, seconds: 0, generosity: 1.3 },
  asli: { get name() { return t("Asli", "Real"); }, get line() { return t("7 sawaal, 60 second har ek", "7 questions, 60 seconds each"); }, questions: 7, tolerance: 0.1, seconds: 60, generosity: 1 },
  khatarnak: { get name() { return t("Khatarnak", "Brutal"); }, get line() { return t("7 sawaal, 35 second, koi reham nahi", "7 questions, 35 seconds, no mercy"); }, questions: 7, tolerance: 0.05, seconds: 35, generosity: 0.8 },
};

/** Jab hisaab mein koi gadbad na bache, tab yeh sawaal aate hain. reply = ek taiyaar jawab ka button. */
export const GENERAL_QUESTIONS: { id: string; investor: InvestorId; text: string; reply: string }[] = [
  { id: "udhaar", investor: "aunty",
    get text() { return t("Beta, udhaar kitna chalta hai? Aur jo paisa wapas na de, uska kya karte ho?", "Beta, how much do you sell on credit? And what if someone never pays?"); },
    get reply() { return t("Udhaar sirf pehchaan walon ko, aur copy mein likha jaata hai.", "Credit only for people I know, and I write it all down."); } },
  { id: "use", investor: "aunty",
    get text() { return t("Mera paisa aaya to pehle mahine mein kahan lagega? Ek ek cheez batao.", "If I give you money, where does it go in the first month? Tell me item by item."); },
    get reply() { return t("Pehle naya saamaan, phir thoda paisa mushkil time ke liye.", "First new equipment, then some kept aside for bad months."); } },
  { id: "copy", investor: "seth",
    get text() { return t("Kal saamne wala yahi dukaan khol le, aur sasta bech de. Phir?", "Tomorrow someone opens the same shop across the road, cheaper. Then what?"); },
    get reply() { return t("Mere grahak swad ki wajah se aate hain, sirf daam ke liye nahi.", "My customers come for the quality, not only the price."); } },
  { id: "worst", investor: "seth",
    get text() { return t("Sabse kharab mahina kaunsa tha, aur usme kya galat hua?", "Which was your worst month, and what went wrong?"); },
    get reply() { return t("Barish ke mahine mein, kyunki grahak kam aaye. Ab pehle se bachat hoti hai.", "The rainy month, because fewer people came. Now I save in advance."); } },
  { id: "growth", investor: "josh",
    get text() { return t("Bhai, ek se das kaise banoge? Agle ek saal ka plan batao!", "Bhai, how do you go from one to ten? Tell me your one-year plan!"); },
    get reply() { return t("Pehle isi jagah bikri badhegi, phir doosri jagah khulegi.", "First grow sales here, then open a second place."); } },
  { id: "why", investor: "josh",
    get text() { return t("Grahak tumhare paas hi kyun aaye? Woh ek khaas baat kya hai?", "Why should customers come to you? What is that one special thing?"); },
    get reply() { return t("Kyunki saaf-safai aur time par kaam, dono milte hain.", "Because we are clean and always on time."); } },
];
