/**
 * AI na ho tab bhi agla sawaal player ke jawab se nikle.
 * Jawab mein jo baat mile, usi par cross-question. reply = ek taiyaar jawab ka button.
 */
import { t } from "./lang";
import type { FollowUp, InvestorId } from "./types";

type Both = [hi: string, en: string];
const TOPICS: { id: string; words: string; investor: InvestorId; ask: Both; reply: Both }[] = [
  { id: "pata-nahi", words: "pata nahi|malum nahi|maloom nahi|dekh lenge|ho jayega|पता नहीं|don'?t know|not sure|no idea|we'?ll see", investor: "seth",
    ask: ["Yeh to taalna hua. Andaaza hi sahi, par seedha jawab do. Nahi pata to pata kaise karoge?", "That is dodging. Give me at least a guess. If you don't know, how will you find out?"],
    reply: ["Ek hafta sab kuch likhkar pakka hisaab nikalega.", "I will write everything down for a week and find out."] },
  { id: "udhaar", words: "udhaar|udhar|credit|उधार", investor: "aunty",
    ask: ["Udhaar ki baat nikli hai to batao, abhi bazaar mein kitna paisa atka hai aur wapas kab aata hai?", "Since you mention credit, how much money is stuck with customers, and when does it come back?"],
    reply: ["Zyada tar paisa mahine ke ant tak wapas aa jaata hai.", "Most of it comes back by the end of the month."] },
  { id: "loan", words: "loan|karz|karza|emi|कर्ज", investor: "aunty",
    ask: ["Karz hai to kisht bhi hogi. Mahine ki kitni, aur kya woh kharche mein jodi thi?", "A loan means instalments. How much a month, and did you count it in your costs?"],
    reply: ["Haan, kisht kharche mein judi hui hai.", "Yes, the instalment is already in my costs."] },
  { id: "branch", words: "(?:aur|naya|nayi|naye|doosr[aie]|dusr[aie]|new|second|another|more|\\d+) (?:stall|dukaan|dukan|shop|center)s?|branch|franchise|outlet", investor: "seth",
    ask: ["Nayi jagah khologe to wahan baithega kaun? Aur purani wali kaun dekhega?", "Who will sit at the new place? And who will run the old one?"],
    reply: ["Pehle ek bharose ka aadmi taiyaar hoga, phir nayi jagah khulegi.", "First I train one trusted person, then I open the new place."] },
  { id: "staff", words: "staff|karigar|ladka|ladke|helper|naukar|employee|teacher|कर्मचारी", investor: "seth",
    ask: ["Jo aadmi kaam karta hai, woh kal chhod kar chala gaya to dhandha kitne din rukega?", "If your worker leaves tomorrow, how long does the business stop?"],
    reply: ["Ek din bhi nahi, kyunki saara kaam mujhe bhi aata hai.", "Not even a day, because I can do all the work too."] },
  { id: "machine", words: "machine|chulha|fridge|oven|silai|steamer|equipment|stove|मशीन", investor: "aunty",
    ask: ["Yeh cheez kharidne se mahine ki kamai kitni badhegi? Paisa kitne mahine mein wapas aayega?", "How much more will you earn after buying this? How many months to get the money back?"],
    reply: ["Kaam jaldi hoga, isliye zyada bikega. Poora hisaab abhi banana hai.", "Work gets faster, so we sell more. I still need to do the exact sum."] },
  { id: "online", words: "online|instagram|insta|whatsapp|zomato|swiggy|app|website|reel|reels", investor: "josh",
    ask: ["Online se abhi sach mein kitne grahak aate hain? Pichhle hafte ka example do bhai!", "How many customers really come from online right now? Give me last week's example, bhai!"],
    reply: ["Abhi kam aate hain, par jo aate hain woh dobara order karte hain.", "Only a few for now, but those who come order again."] },
  { id: "delivery", words: "delivery|deliver|ghar tak|home delivery|parcel|डिलीवरी", investor: "seth",
    ask: ["Delivery kaun karta hai, aur uska petrol aur time kharche mein joda hai ya nahi?", "Who does the delivery, and did you count the petrol and time in your costs?"],
    reply: ["Delivery paas mein hi hoti hai, petrol kharche mein juda hai.", "I only deliver nearby, and petrol is in my costs."] },
  { id: "jagah", words: "college|school|hostel|gate|station|market|office|mandir|temple|कॉलेज|हॉस्टल", investor: "seth",
    ask: ["Jagah ke bharose ho. Jab wahan chhutti hogi ya log kam aayenge, tab kya bechoge?", "You depend on your location. What happens on holidays, when nobody comes?"],
    reply: ["Chhutti mein paas ke ghar aur dukaanon se order aate hain.", "On holidays I take orders from nearby homes and shops."] },
  { id: "swad", words: "swad|taste|tasty|quality|ghar ka|ghar jaisa|home-cooked|masala|recipe|स्वाद", investor: "josh",
    ask: ["Sab kehte hain unka maal sabse achha hai. Ek grahak ki baat batao jo sirf isi wajah se wapas aaya!", "Everyone says theirs is the best. Tell me about one customer who came back only for that!"],
    reply: ["Ek grahak door se aata hai, aur apne doston ko bhi laata hai.", "One customer comes from far away and brings his friends too."] },
  { id: "sasta", words: "sasta|saste|cheap|cheaper|discount|kam daam|offer|सस्ता", investor: "aunty",
    ask: ["Daam kam rakhoge to bachega kya? Sabse kam daam kitna rakh sakte ho bina ghaate ke?", "If you sell cheap, what is left? What is the lowest price without a loss?"],
    reply: ["Daam utna hi kam hoga jitne mein kharcha nikal jaye.", "I never go below the price that covers my cost."] },
  { id: "doodh", words: "doodh|milk|chini|sugar|gas|sabzi|vegetables|tel|oil|kapda|kapde|cloth|raw material|saamaan|samaan|दूध|गैस", investor: "aunty",
    ask: ["Saamaan mehnga ho gaya to daam badhaoge ya munafa chhodoge? Grahak ko kaise samjhaoge?", "If materials get costly, will you raise prices or give up profit? How will you explain it to customers?"],
    reply: ["Daam thoda badhega, aur grahak ko pehle se bata diya jayega.", "I will raise the price a little and tell customers in advance."] },
  { id: "kiraya", words: "kiraya|rent|किराया", investor: "seth",
    ask: ["Makaan maalik ne kal kiraya badha diya ya dukaan khaali karwa li, to plan kya hai?", "The landlord raises the rent or throws you out tomorrow. What is the plan?"],
    reply: ["Paas mein ek aur jagah dekhi hui hai.", "I already have another place nearby in mind."] },
  { id: "parivar", words: "papa|mummy|bhai|behen|pati|patni|dost|family|ghar wale|brother|sister|mother|father|husband|wife|friend|परिवार", investor: "aunty",
    ask: ["Ghar ya dost ke log haath bataate hain to unki mehnat ka paisa hisaab mein joda hai?", "If family or friends help, did you count the cost of their work?"],
    reply: ["Nahi, yeh jodna reh gaya tha. Aage se judega.", "No, I missed that. I will count it from now on."] },
  { id: "mausam", words: "barish|garmi|sardi|thand|season|tyohar|diwali|rain|rainy|summer|winter|festival|बारिश", investor: "seth",
    ask: ["Mausam badalte hi bikri badalti hai. Kharab mahine ke liye kitna paisa alag rakhte ho?", "Sales change with the season. How much do you keep aside for a bad month?"],
    reply: ["Achhe mahine mein thoda paisa alag rakha jaata hai.", "I keep some money aside in good months."] },
  { id: "marketing", words: "marketing|ads?|poster|pamphlet|prachar|publicity", investor: "josh",
    ask: ["Ek naya grahak laane mein kitna kharcha aata hai bhai? Aur woh dobara aata hai kya?", "How much does one new customer cost you, bhai? And do they come back?"],
    reply: ["Kharcha lagbhag nahi, kyunki grahak hi doosre grahak laate hain.", "Almost nothing, because customers bring other customers."] },
  { id: "repeat", words: "grahak|customers?|students?|bachche|log|people|ग्राहक", investor: "josh",
    ask: ["Das grahak aate hain to unme se kitne dobara aate hain? Jo nahi aate, kyun nahi aate?", "Out of ten customers, how many come back? And why don't the others?"],
    reply: ["Zyada tar dobara aate hain. Jo nahi aate, unse ab poochha jayega.", "Most come back. I will start asking the ones who don't."] },
];

export function topicFollowUp(answer: string, usedIds: Set<string>): (FollowUp & { id: string }) | null {
  for (const x of TOPICS) {
    const id = `topic-${x.id}`;
    const m = answer.match(new RegExp(`(?<![\\p{L}\\p{M}])(?:${x.words})(?![\\p{L}\\p{M}])`, "iu"));
    if (!m || usedIds.has(id)) continue;
    return { id, investor: x.investor, question: t(...x.ask), quote: around(answer, m.index!, m[0].length), choices: [t(...x.reply)] };
  }
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0 || words >= 4 || usedIds.has("topic-chhota")) return null;
  return {
    id: "topic-chhota", investor: "seth", quote: answer.trim(),
    question: t("Itna chhota jawab? Ek asli example dekar samjhao, tab maanunga.", "Such a short answer? Give me one real example, then I'll believe you."),
    choices: [t("Kal hi ek purana grahak apne dost ko saath laya tha.", "Just yesterday an old customer brought a friend along.")],
  };
}

/** Mile hue shabd ke aas-paas ke 2-2 shabd, player ke apne alfaaz mein. */
function around(s: string, at: number, len: number): string {
  const before = s.slice(0, at).split(/[.,!?;\n]/).pop()!.split(/\s+/).filter(Boolean).slice(-2);
  const after = s.slice(at + len).split(/[.,!?;\n]/)[0].split(/\s+/).filter(Boolean).slice(0, 3);
  return [...before, s.slice(at, at + len), ...after].join(" ");
}
