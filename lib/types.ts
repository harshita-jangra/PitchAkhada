export type Period = "day" | "month";

/** Bahi-khata: player ke bole hue saare numbers. null = abhi bataya nahi. */
export interface Ledger {
  price: number | null;
  qty: number | null;
  qtyPeriod: Period;
  days: number;
  revenue: number | null; // per month
  cost: number | null; // per month
  profit: number | null; // per month
  ask: number | null;
  equity: number | null; // percent
  biz?: BizId; // kaunsa dhandha, taaki asli bazaar se tulna ho sake
}
export type Field = Exclude<keyof Ledger, "qtyPeriod" | "biz">;

export type InvestorId = "aunty" | "seth" | "josh";
export type Level = "aasan" | "asli" | "khatarnak";
export type BizId = "chai" | "momos" | "tiffin" | "coaching" | "boutique" | "custom";

export type FlagId = "revenue" | "profit" | "cost" | "loss" | "margin" | "valuation" | "market";
export interface Flag {
  id: FlagId;
  investor: InvestorId;
  points: number; // Jhol Meter mein kitna judega
  title: string;
  math: string;
  question: string;
  expect: Field[]; // is sawaal ke jawab mein kaunse number aa sakte hain
}

export interface Palti { field: Field; from: number; to: number }

export interface Question {
  id: string;
  investor: InvestorId;
  text: string;
  flag?: FlagId;
  expect: Field[];
  follow?: boolean; // player ke jawab se nikla sawaal
  choices?: string[]; // taiyaar jawab ke button
  spoken?: string; // wahi sawaal Hindi script mein, sirf bolne ke liye
  quote?: string; // player ki wahi baat jis par sawaal aaya
}
export interface FollowUp { investor: InvestorId; question: string; spoken?: string; quote?: string; choices?: string[] }
export interface Turn {
  question: Question;
  answer: string;
  score: number; // 0-10
  reaction: string;
}

export interface Offer {
  investor: InvestorId;
  out: boolean;
  amount: number;
  equity: number;
  floor: number; // chhupi hui limit: isse kam hissa investor nahi lega
  patience: number;
  reason: string;
}
export interface Deal { investor: InvestorId; amount: number; equity: number }
export interface Score { hisaab: number; jawab: number; deal: number; pitch: number; total: number; title: string }
