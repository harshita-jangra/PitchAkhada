/**
 * Bolne ke liye Hinglish ko Hindi script mein badlo. Hindi voice "kharcha" galat padhti hai, "खर्चा" sahi.
 * Screen par Hinglish hi dikhti hai. Jo shabd list mein na ho, uske liye neeche aksharon ke niyam hain.
 */
const LIST = `aadmi आदमी, aage आगे, aaj आज, aam आम, aap आप, aapka आपका, aapke आपके, aapki आपकी, aapko आपको, aapne आपने, aata आता, aate आते, aati आती, aaya आया, aaye आए, aayega आएगा, aayenge आएँगे, abhi अभी, accha अच्छा, achha अच्छा, achhe अच्छे, achhi अच्छी, agar अगर, agle अगले, alag अलग, andaaza अंदाज़ा, apna अपना, apne अपने, apni अपनी, asli असली, atka अटका, aur और, awaaz आवाज़,
baad बाद, baaki बाकी, baar बार, baat बात, baatein बातें, bacha बचा, bachche बच्चे, bachega बचेगा, bachta बचता, bada बड़ा, badalte बदलते, badalti बदलती, bade बड़े, badha बढ़ा, badhaoge बढ़ाओगे, badhegi बढ़ेगी, badle बदले, bahar बाहर, bahut बहुत, baithega बैठेगा, banoge बनोगे, bas बस, bataate बताते, bataiye बताइए, batao बताओ, batate बताते, bataya बताया, bazaar बाज़ार, bech बेच, becha बेचा, beche बेचे, bechoge बेचोगे, beta बेटा, bhai भाई, bharose भरोसे, bharosa भरोसा, bheed भीड़, bhi भी, bhool भूल, bijli बिजली, bikri बिक्री, bikta बिकता, bikte बिकते, bikti बिकती, bikengi बिकेंगी, bikega बिकेगा, bilkul बिल्कुल, bina बिना, bola बोला, bolo बोलो, bol बोल, boutique बुटीक, branch ब्रांच, business बिज़नेस,
chahiye चाहिए, chai चाय, chala चला, chalao चलाओ, chalega चलेगा, chalta चलता, chalte चलते, chalti चलती, cheez चीज़, cheezein चीज़ें, chhod छोड़, chhodoge छोड़ोगे, chhota छोटा, chhote छोटे, chhutti छुट्टी, coaching कोचिंग, college कॉलेज, copy कॉपी, cup कप, customer कस्टमर, customers कस्टमर,
daam दाम, daan दान, das दस, de दे, deal डील, dekar देकर, dekha देखा, dekhega देखेगा, dekho देखो, delivery डिलीवरी, denge देंगे, dete देते, dhandha धंधा, dhandhe धंधे, dikhao दिखाओ, din दिन, diya दिया, do दो, dobara दोबारा, doge दोगे, doodh दूध, doosra दूसरा, doosre दूसरे, doosri दूसरी, dost दोस्त, dukaan दुकान, dukan दुकान, dum दम,
ek एक, example एग्ज़ाम्पल, extra एक्स्ट्रा, fees फ़ीस, fir फिर, galat गलत, galti गलती, gate गेट, gaya गया, gaye गए, ghaata घाटा, ghaate घाटे, ghar घर, grahak ग्राहक, growth ग्रोथ,
haan हाँ, haath हाथ, hafte हफ़्ते, hai है, hain हैं, har हर, hazaar हज़ार, hi ही, hisaab हिसाब, hisse हिस्से, ho हो, hoga होगा, hoge होगे, hogi होगी, honge होंगे, hostel हॉस्टल, hota होता, hote होते, hoti होती, hua हुआ, hue हुए, hui हुई, hum हम,
idea आइडिया, investor इन्वेस्टर, is इस, isi इसी, iska इसका, iske इसके, iski इसकी, isliye इसलिए, ismein इसमें, isme इसमें, itna इतना, itne इतने, itni इतनी, jab जब, jagah जगह, jaise जैसे, jawab जवाब, jisse जिससे, jo जो, joda जोड़ा, jodi जोड़ी, jodkar जोड़कर,
ka का, kaam काम, kab कब, kabhi कभी, kaha कहा, kahan कहाँ, kaise कैसे, kaisa कैसा, kaisi कैसी, kal कल, kam कम, kamai कमाई, kamaate कमाते, kamate कमाते, kar कर, karke करके, karna करना, karne करने, karo करो, karoge करोगे, karta करता, karte करते, karti करती, karwa करवा, karz कर्ज़, kaun कौन, kaunsa कौनसा, kaunsi कौनसी, ke के, keemat कीमत, kehte कहते, khaali खाली, khaana खाना, khana खाना, khaas खास, kharab खराब, kharcha खर्चा, kharche खर्चे, kharch खर्च, khareedne खरीदने, kharidne खरीदने, khol खोल, khologe खोलोगे, khologe खोलोगे, khud खुद, khush खुश, ki की, kiraya किराया, kisht किश्त, kisi किसी, kitna कितना, kitne कितने, kitni कितनी, kiya किया, ko को, koi कोई, kuch कुछ, kuchh कुछ, kya क्या, kyu क्यों, kyun क्यों, kyon क्यों, kyunki क्योंकि,
laane लाने, laoge लाओगे, lagega लगेगा, lagta लगता, lagti लगती, lakh लाख, le ले, lekin लेकिन, li ली, likha लिखा, liya लिया, liye लिए, loan लोन, log लोग, logon लोगों, loge लोगे, lo लो,
maal माल, maalik मालिक, maan मान, maanunga मानूँगा, machine मशीन, mahina महीना, mahine महीने, main मैं, makaan मकान, market मार्केट, matlab मतलब, mausam मौसम, mehnat मेहनत, mehnga महँगा, mein में, menu मेन्यू, mera मेरा, mere मेरे, meri मेरी, metro मेट्रो, mila मिला, milega मिलेगा, milta मिलता, milte मिलते, momos मोमोज़, mujhe मुझे, munafa मुनाफ़ा, mushkil मुश्किल,
na ना, naam नाम, nahi नहीं, nahin नहीं, naya नया, naye नए, nayi नई, ne ने, neeche नीचे, nikalta निकलता, niklega निकलेगा, nikli निकली, number नंबर, online ऑनलाइन, order ऑर्डर,
paas पास, paisa पैसा, paise पैसे, pakka पक्का, pakki पक्की, par पर, pata पता, pehla पहला, pehle पहले, pehli पहली, percent परसेंट, peti पेटी, petrol पेट्रोल, phir फिर, pichhle पिछले, pichle पिछले, plan प्लान, plate प्लेट, plates प्लेट, poora पूरा, poori पूरी, profit प्रॉफ़िट, proof प्रूफ़, purana पुराना, purane पुराने, purani पुरानी,
quality क्वालिटी, raha रहा, rahe रहे, rahi रही, rakh रख, rakhi रखी, rakhoge रखोगे, rakhte रखते, rate रेट, record रिकॉर्ड, recipe रेसिपी, regular रेगुलर, rent रेंट, risk रिस्क, roz रोज़, rukega रुकेगा, rupaye रुपये,
saal साल, saamaan सामान, saamne सामने, saath साथ, sab सब, sabko सबको, sabse सबसे, sabzi सब्ज़ी, sach सच, sahi सही, sakta सकता, sakte सकते, sakti सकती, samajh समझ, samjhao समझाओ, samjhaoge समझाओगे, sasta सस्ता, saste सस्ते, scale स्केल, school स्कूल, se से, seedha सीधा, seth सेठ, shop शॉप, sirf सिर्फ़, socha सोचा, special स्पेशल, staff स्टाफ़, stall स्टॉल, station स्टेशन, student स्टूडेंट, students स्टूडेंट, suit सूट, suits सूट, swad स्वाद,
taalna टालना, taaki ताकि, tab तब, tak तक, tarah तरह, taste टेस्ट, taur तौर, teen तीन, tension टेंशन, tha था, the थे, theek ठीक, thi थी, thoda थोड़ा, thodi थोड़ी, tiffin टिफ़िन, time टाइम, to तो, toh तो, tum तुम, tumhara तुम्हारा, tumhare तुम्हारे, tumhari तुम्हारी, tumne तुमने,
udhaar उधार, unhe उन्हें, unka उनका, unke उनके, unki उनकी, unme उनमें, unmein उनमें, us उस, use उसे, usi उसी, uska उसका, uske उसके, uski उसकी, usme उसमें, usmein उसमें, vo वो, wah वाह, wahan वहाँ, wahi वही, wajah वजह, wala वाला, wale वाले, wali वाली, wapas वापस, warna वरना, week वीक, wo वो, woh वो, worker वर्कर,
ya या, yaani यानी, yahan यहाँ, yahi यही, ye ये, yeh ये, zaroor ज़रूर, zaroorat ज़रूरत, zyada ज़्यादा`;
export const WORDS = new Map(LIST.split(/,\s*/).map((x) => x.trim().split(" ") as [string, string]));

const CONS: [string, string][] = [["chh", "छ"], ["kh", "ख"], ["gh", "घ"], ["ch", "च"], ["jh", "झ"], ["th", "थ"], ["dh", "ध"], ["ph", "फ"], ["bh", "भ"], ["sh", "श"], ["k", "क"], ["g", "ग"], ["j", "ज"], ["t", "त"], ["d", "द"], ["n", "न"], ["p", "प"], ["b", "ब"], ["m", "म"], ["y", "य"], ["r", "र"], ["l", "ल"], ["v", "व"], ["w", "व"], ["s", "स"], ["h", "ह"], ["z", "ज़"], ["f", "फ़"], ["q", "क"], ["c", "क"], ["x", "क्स"]];
const VOW: [string, string, string][] = [["aa", "आ", "ा"], ["ai", "ऐ", "ै"], ["au", "औ", "ौ"], ["ee", "ई", "ी"], ["oo", "ऊ", "ू"], ["a", "अ", ""], ["i", "इ", "ि"], ["u", "उ", "ु"], ["e", "ए", "े"], ["o", "ओ", "ो"]];

/** List ke bahar ka shabd: akshar dar akshar, jaisa suna jaata hai. */
function spell(word: string): string {
  let out = "", i = 0, afterCons = false;
  while (i < word.length) {
    const v = VOW.find(([r]) => word.startsWith(r, i));
    if (v) {
      const end = i + v[0].length === word.length;
      const long = end && i > 0 ? ({ a: ["आ", "ा"], i: ["ई", "ी"], u: ["ऊ", "ू"] } as Record<string, string[]>)[v[0]] : undefined;
      out += afterCons ? (long?.[1] ?? v[2]) : (long?.[0] ?? v[1]);
      i += v[0].length; afterCons = false; continue;
    }
    const c = CONS.find(([r]) => word.startsWith(r, i));
    if (!c) { i++; continue; }
    if (afterCons) out += "्";
    out += c[1]; i += c[0].length; afterCons = true;
  }
  return out;
}

/** 288000 -> "2 लाख 88 हज़ार". Lamba number sunkar samajh nahi aata. */
function sayBig(digitsOnly: string): string {
  let n = Number(digitsOnly);
  if (n < 1000 || !Number.isSafeInteger(n)) return digitsOnly;
  const parts: string[] = [];
  for (const [size, name] of [[1e7, "करोड़"], [1e5, "लाख"], [1e3, "हज़ार"]] as const) {
    const many = Math.floor(n / size);
    if (many) parts.push(`${many} ${name}`);
    n %= size;
  }
  return [...parts, ...(n ? [String(n)] : [])].join(" ");
}
/** Ginti aur nishaan jaise bole jaate hain. */
const sayNumbers = (s: string) => s.replace(/(\d),(?=\d)/g, "$1").replace(/₹\s*(\d+(?:\.\d+)?)/g, "$1 रुपये").replace(/(?<![\d.])\d{4,}(?![\d.]*\d)/g, sayBig).replace(/%/g, " प्रतिशत").replace(/×/g, " गुना ").replace(/÷/g, " भाग ").replace(/=/g, " बराबर ").replace(/−/g, " घटा ");
const KI_AFTER = /(?:^|[\s,])(?:batao|bataya|bola|boli|kaha|socha|pata|lagta|samjhao|dekho|hai|nahi|kyun)\s+$/i;

export function toHindi(text: string): string {
  const said = text.replace(/[a-z]+/gi, (w, at: number) => {
    const k = w.toLowerCase();
    if (k === "ki" && KI_AFTER.test(text.slice(0, at))) return "कि";
    return WORDS.get(k) ?? spell(k);
  });
  return sayNumbers(said).replace(/-/g, " ").replace(/\s+/g, " ").trim();
}

const digits = (s: string) => (s.replace(/(\d),(?=\d)/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).sort().join(" ");
/** AI ki likhi Hindi tabhi bolo jab woh sach mein usi sawaal ki ho: Hindi script, wahi ginti, milti-julti lambai. */
export function checkSpoken(raw: unknown, question: string): string | undefined {
  const s = typeof raw === "string" ? raw.replace(/\s+/g, " ").trim() : "";
  const size = s.length / Math.max(question.length, 1);
  if (!/[\u0900-\u097F]/.test(s) || /[a-z]/i.test(s) || size < 0.5 || size > 1.8 || digits(s) !== digits(question)) return undefined;
  return sayNumbers(s).replace(/\s+/g, " ").trim();
}
