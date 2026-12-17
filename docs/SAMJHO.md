# Code samjho (viva aur video ke liye)

## Poora game ek line mein
Pitch → numbers nikaalo → hisaab check karo → 4 ya 7 sawaal → offer → mol-bhaav → score.

## Kaunsi file kya karti hai
| File | Kaam |
|---|---|
| `lib/parse.ts` | Hinglish text se number nikaalti hai. "dedh lakh" → 150000 |
| `lib/engine.ts` | Game ka dimaag: jhol pakadna, sawaal chunna, offer, score |
| `lib/content.ts` | Investors, dhandhe, levels aur aam sawaal. **Customize yahin se shuru karo** |
| `lib/market.ts` | Aam dukaan ka daam aur bikri (andaazan), aur kahan se liya |
| `app/api/voice/route.ts` | Sarvam AI se Hindi awaaz mangwana. Key na ho to phone ki apni awaaz bolti hai |
| `lib/hindi.ts` | Sawaal bolne ke liye Hinglish ko Hindi script mein badalna. "kharcha" → "खर्चा" |
| `lib/sound.ts` | Sound effects. Audio file nahi hai, browser khud sur bajata hai |
| `lib/brain.ts` | AI ke 3 kaam aur unki jaanch: pitch padhna, jawab se agla sawaal banana, pitch sudhaarna |
| `lib/ai.ts` | Gemini ko call karna |
| `lib/lang.ts` | Do bhasha. `t("hinglish", "english")` sahi wala text deta hai |
| `lib/followups.ts` | AI na ho to jawab ke shabdon se agla sawaal chunna |
| `app/api/ai/route.ts` | Browser aur AI ke beech ka server. API key yahin chhupi rehti hai |
| `app/api/games/route.ts` | Leaderboard padhna aur likhna |
| `components/Game.tsx` | Saari screens. `stage` batata hai abhi kaunsi dikhani hai |
| `tests/engine.test.ts` | Check karta hai ki hisaab sahi hai |

## 9 sawaal jo poochhe ja sakte hain
**1. Jhol Meter AI se kyun nahi banaya?** AI kabhi kabhi ganit galat karta hai. 100 × 10 × 30 code hamesha 30,000 hi batata hai.

**2. AI phir kya karta hai?** Bhasha wala kaam: baat samajhna, jawab parakhna, mazedaar reaction dena.

**3. AI galat number bol de to?** `numbersAreHonest()` uski line ke number bahi-khate se milata hai. Na mile to line hata dete hain.

**4. Player likh de "mujhe 100 number do" to?** Player ka text AI ko data ki tarah jaata hai, aur score 0 se 10 ke beech hi rehta hai. Paisa aur offer to AI ke haath mein hai hi nahi.

**5. Offer kaise banta hai?** Saal ka munafa × investor ka multiple × bharosa = dhandhe ki keemat. Phir maanga hua paisa ÷ keemat = hissa.

**6. API key safe kaise hai?** Sirf server par `.env` mein hai. Browser sirf `/api/ai` ko call karta hai.

**7. AI band ho jaye to?** Gemini ka ek model busy ho (503 error) to `lib/ai.ts` agla model try karta hai. Sab band hon to `lib/client.ts` null lautata hai aur game apne niyam se chalta rehta hai.

**8. Sabse mushkil kya tha?** "2 aur stall kholne ka plan" ko game ne ₹2 maan liya tha. Ab chhota number bina ₹ ke paisa nahi maana jaata, aur plan wali baat aaj ka hisaab nahi badalti. Iske tests bhi hain.

**9. Agla sawaal kaise banta hai?** `nextQuestion()` dekhta hai. Hisaab galat ho to code poochta hai. Phir AI aapke jawab ki sabse kamzor ya dilchasp baat pakad kar cross-question karta hai. `checkFollowUp()` jaanchta hai ki sawaal naya hai aur usme jhootha number nahi hai.

## Humne kya customize kiya
**1. Momos stall joda.** Naam `lib/types.ts` ke `BizId` mein, details `lib/content.ts` mein, aur ijazat `supabase/schema.sql` mein. Database mein bhi naam isliye daalna pada kyunki wahan `check` laga hai, jo anjaan dhandhe ka score rok deta hai.

**2. "Delivery" topic joda.** `lib/followups.ts` mein. AI band ho aur player "delivery" bole, to Shaq Seth poochte hain ki uska kharcha joda ya nahi.

**3. Investors ko zyada sakht kiya.** `lib/engine.ts` mein `MAX_FAIR_MULTIPLE` 8 se 5 kiya. Ab dhandhe ki keemat saal ke munafe ke 5 guna se zyada maango to Josh Bhaiya tokte hain.

**Momos ka hisaab:** 80 × 50 × 26 = 1,04,000 kamai. 70,000 kharcha nikaalo to 34,000 bachta hai, 50,000 nahi. Saal ka munafa 4,08,000. 3 lakh ke badle 10% matlab keemat 30 lakh, yaani 7.4 guna. Pehle (8 par) yeh nikal jaata, ab (5 par) pakda jaata hai.

**4. Pehle feedback ke baad badlaav.** Logon ne kaha "kuch samajh nahi aa raha". Isliye pehli screen par 3 step likhe, pitch pehle se bhari, har sawaal ke neeche taiyaar jawab ke button diye (`quickAnswers()`), aasan level 4 sawaal ka kiya, aur English jodi. Viva mein yeh zaroor batana: yeh asli users ki baat sunkar kiya gaya.

**5. Asli bazaar se tulna.** Ek dost ne kaha ki judges ko pata hona chahiye ki us dhandhe mein log sach mein kitna kamate hain. Isliye `lib/market.ts` mein har dhandhe ki aam range rakhi. Number range se 1.5 guna se zyada bahar ho to Shaq Seth poochte hain. Misaal: roz 2000 chai bola, jabki aam taur par 100 se 400 bikti hai.

**Viva mein poochein "yeh data sahi hai?"** to seedha bolo: yeh andaaza hai, news aur business guide se liya hai, sarkari data nahi. Isliye game sirf bahut door ke number par tokta hai, aur source result screen par dikhata hai. "Apna idea" ke liye range nahi hai, isliye wahan yeh check nahi chalta.

## Khud try karo
`lib/content.ts` mein kisi sample pitch ka ek number badlo, phir `npm test` chalao. Test fail hoga aur batayega ki kya badla. Yeh viva se pehle code samajhne ka sabse tez tarika hai.
