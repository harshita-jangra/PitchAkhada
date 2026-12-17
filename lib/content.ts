import type { BizId, InvestorId, Level, Period } from "./types";

export const INVESTORS: Record<InvestorId, { name: string; line: string; persona: string; multiple: number; jholWeight: number; answerWeight: number }> = {
  aunty: {
    name: "Hisaabi Aunty", line: "Har number ka hisaab maangti hain",
    persona: "a sharp neighbourhood aunty who ran a shop for 30 years, checks every sum, warm but strict, says 'beta'",
    multiple: 2.4, jholWeight: 0.55, answerWeight: 4,
  },
  seth: {
    name: "Shaq Seth", line: "Kisi baat par bharosa nahi karte",
    persona: "a suspicious old trader who doubts every claim and asks what will go wrong, dry humour",
    multiple: 1.8, jholWeight: 0.4, answerWeight: 6,
  },
  josh: {
    name: "Josh Bhaiya", line: "Idea pasand, sapne bade",
    persona: "an over-excited young investor who loves growth and big dreams, says 'bhai' and 'scale'",
    multiple: 3.6, jholWeight: 0.25, answerWeight: 5,
  },
};
export const INVESTOR_IDS = Object.keys(INVESTORS) as InvestorId[];

export const BUSINESSES: Record<BizId, { name: string; unit: string; period: Period; days: number; sample: string }> = {
  chai: {
    name: "Chai stall", unit: "chai", period: "day", days: 30,
    sample: "Mera chai stall college gate ke paas hai. Roz 100 chai bikti hai, ₹10 ki. Mahine ki kamai ₹1 lakh hai. Mujhe ₹2 lakh chahiye, 10% hisse ke badle.",
  },
  momos: {
    name: "Momos stall", unit: "plate", period: "day", days: 26,
    sample: "Mera momos stall metro station ke paas hai. Roz 80 plate bikti hain, ₹50 ki ek. Mahine ka kharcha ₹70 hazaar hai, munafa ₹50 hazaar. Mujhe ₹3 lakh chahiye, 10% hisse ke badle.",
  },
  tiffin: {
    name: "Tiffin service", unit: "tiffin", period: "day", days: 26,
    sample: "Main hostel ke students ko ghar ka khana deti hoon. Roz 40 tiffin jaate hain, ₹80 ka ek. Mahine ka kharcha ₹50 hazaar hai. Mujhe ₹1.5 lakh chahiye, 15% hisse ke badle.",
  },
  coaching: {
    name: "Coaching class", unit: "student", period: "month", days: 26,
    sample: "Main 9th aur 10th ko maths padhati hoon. Mere paas 45 student hain, fees ₹1200 hai. Mahine ka kharcha ₹22 hazaar hai, munafa ₹50 hazaar. Mujhe ₹3 lakh chahiye, 12% hisse ke badle.",
  },
  boutique: {
    name: "Boutique", unit: "suit", period: "month", days: 26,
    sample: "Main ghar se boutique chalati hoon. Mahine mein 60 suit silte hain, ₹900 ka ek. Kharcha ₹8 hazaar hai. Mujhe ₹4 lakh chahiye, 8% hisse ke badle.",
  },
  custom: {
    name: "Apna idea", unit: "order", period: "day", days: 30, sample: "",
  },
};
export const BIZ_IDS = Object.keys(BUSINESSES) as BizId[];

export const LEVELS: Record<Level, { name: string; line: string; tolerance: number; seconds: number; generosity: number }> = {
  aasan: { name: "Aasan", line: "Time ki tension nahi", tolerance: 0.2, seconds: 0, generosity: 1.3 },
  asli: { name: "Asli", line: "Har jawab ke liye 60 second", tolerance: 0.1, seconds: 60, generosity: 1 },
  khatarnak: { name: "Khatarnak", line: "35 second, koi reham nahi", tolerance: 0.05, seconds: 35, generosity: 0.8 },
};

/** Jab hisaab mein koi gadbad na bache, tab yeh sawaal aate hain. */
export const GENERAL_QUESTIONS: { id: string; investor: InvestorId; text: string }[] = [
  { id: "udhaar", investor: "aunty", text: "Beta, udhaar kitna chalta hai? Aur jo paisa wapas na de, uska kya karte ho?" },
  { id: "use", investor: "aunty", text: "Mera paisa aaya to pehle mahine mein kahan lagega? Ek ek cheez batao." },
  { id: "copy", investor: "seth", text: "Kal saamne wala yahi dukaan khol le, aur sasta bech de. Phir?" },
  { id: "worst", investor: "seth", text: "Sabse kharab mahina kaunsa tha, aur usme kya galat hua?" },
  { id: "growth", investor: "josh", text: "Bhai, ek se das kaise banoge? Agle ek saal ka plan batao!" },
  { id: "why", investor: "josh", text: "Grahak tumhare paas hi kyun aaye? Woh ek khaas baat kya hai?" },
];
