/**
 * AI na ho tab bhi agla sawaal player ke jawab se nikle.
 * Jawab mein jo baat mile, usi par cross-question.
 */
import type { FollowUp, InvestorId } from "./types";

const TOPICS: { id: string; words: string; investor: InvestorId; ask: string }[] = [
  { id: "pata-nahi", words: "pata nahi|malum nahi|maloom nahi|dekh lenge|ho jayega|पता नहीं", investor: "seth", ask: "Yeh to taalna hua. Andaaza hi sahi, par seedha jawab do. Nahi pata to pata kaise karoge?" },
  { id: "udhaar", words: "udhaar|udhar|credit|उधार", investor: "aunty", ask: "Udhaar ki baat nikli hai to batao, abhi bazaar mein kitna paisa atka hai aur wapas kab aata hai?" },
  { id: "loan", words: "loan|karz|karza|emi|कर्ज", investor: "aunty", ask: "Karz hai to kisht bhi hogi. Mahine ki kitni, aur kya woh kharche mein jodi thi?" },
  { id: "branch", words: "(?:aur|naya|nayi|naye|doosr[aie]|dusr[aie]|\\d+) (?:stall|dukaan|dukan|shop|center)s?|branch|franchise|outlet", investor: "seth", ask: "Nayi jagah khologe to wahan baithega kaun? Aur purani wali kaun dekhega?" },
  { id: "staff", words: "staff|karigar|ladka|ladke|helper|naukar|employee|teacher|कर्मचारी", investor: "seth", ask: "Jo aadmi kaam karta hai, woh kal chhod kar chala gaya to dhandha kitne din rukega?" },
  { id: "machine", words: "machine|chulha|fridge|oven|silai|equipment|मशीन", investor: "aunty", ask: "Yeh cheez kharidne se mahine ki kamai kitni badhegi? Paisa kitne mahine mein wapas aayega?" },
  { id: "online", words: "online|instagram|insta|whatsapp|zomato|swiggy|app|website|reel|reels", investor: "josh", ask: "Online se abhi sach mein kitne grahak aate hain? Pichhle hafte ka example do bhai!" },
  { id: "jagah", words: "college|school|hostel|gate|station|market|office|mandir|कॉलेज|हॉस्टल", investor: "seth", ask: "Jagah ke bharose ho. Jab wahan chhutti hogi ya log kam aayenge, tab kya bechoge?" },
  { id: "swad", words: "swad|taste|tasty|quality|ghar ka|ghar jaisa|masala|recipe|स्वाद", investor: "josh", ask: "Sab kehte hain unka maal sabse achha hai. Ek grahak ki baat batao jo sirf isi wajah se wapas aaya!" },
  { id: "sasta", words: "sasta|saste|discount|kam daam|offer|सस्ता", investor: "aunty", ask: "Daam kam rakhoge to bachega kya? Sabse kam daam kitna rakh sakte ho bina ghaate ke?" },
  { id: "delivery", words: "delivery|deliver|ghar tak|home delivery|parcel|डिलीवरी", investor: "seth", ask: "Delivery kaun karta hai, aur uska petrol aur time kharche mein joda hai ya nahi?" },
  { id: "doodh", words: "doodh|chini|gas|sabzi|tel|kapda|kapde|raw material|saamaan|samaan|दूध|गैस", investor: "aunty", ask: "Saamaan mehnga ho gaya to daam badhaoge ya munafa chhodoge? Grahak ko kaise samjhaoge?" },
  { id: "kiraya", words: "kiraya|rent|किराया", investor: "seth", ask: "Makaan maalik ne kal kiraya badha diya ya dukaan khaali karwa li, to plan kya hai?" },
  { id: "parivar", words: "papa|mummy|bhai|behen|pati|patni|dost|family|ghar wale|परिवार", investor: "aunty", ask: "Ghar ya dost ke log haath bataate hain to unki mehnat ka paisa hisaab mein joda hai?" },
  { id: "mausam", words: "barish|garmi|sardi|thand|season|tyohar|diwali|बारिश", investor: "seth", ask: "Mausam badalte hi bikri badalti hai. Kharab mahine ke liye kitna paisa alag rakhte ho?" },
  { id: "marketing", words: "marketing|ads?|poster|pamphlet|prachar|publicity", investor: "josh", ask: "Ek naya grahak laane mein kitna kharcha aata hai bhai? Aur woh dobara aata hai kya?" },
  { id: "repeat", words: "grahak|customers?|students?|bachche|log|ग्राहक", investor: "josh", ask: "Das grahak aate hain to unme se kitne dobara aate hain? Jo nahi aate, kyun nahi aate?" },
];
const SHORT: FollowUp & { id: string } = { id: "chhota", investor: "seth", question: "Itna chhota jawab? Ek asli example dekar samjhao, tab maanunga." };

export function topicFollowUp(answer: string, usedIds: Set<string>): (FollowUp & { id: string }) | null {
  for (const t of TOPICS) {
    const id = `topic-${t.id}`;
    const m = answer.match(new RegExp(`(?<![\\p{L}\\p{M}])(?:${t.words})(?![\\p{L}\\p{M}])`, "iu"));
    if (!m || usedIds.has(id)) continue;
    return { id, investor: t.investor, question: t.ask, quote: around(answer, m.index!, m[0].length) };
  }
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  return words > 0 && words < 6 && !usedIds.has(`topic-${SHORT.id}`) ? { ...SHORT, id: `topic-${SHORT.id}`, quote: answer.trim() } : null;
}

/** Mile hue shabd ke aas-paas ke 2-2 shabd, player ke apne alfaaz mein. */
function around(s: string, at: number, len: number): string {
  const before = s.slice(0, at).split(/[.,!?;\n]/).pop()!.split(/\s+/).filter(Boolean).slice(-2);
  const after = s.slice(at + len).split(/[.,!?;\n]/)[0].split(/\s+/).filter(Boolean).slice(0, 3);
  return [...before, s.slice(at, at + len), ...after].join(" ");
}
