# Code samjho (viva aur video ke liye)

## Poora game ek line mein
Pitch → numbers nikaalo → hisaab check karo → 7 sawaal → offer → mol-bhaav → score.

## Kaunsi file kya karti hai
| File | Kaam |
|---|---|
| `lib/parse.ts` | Hinglish text se number nikaalti hai. "dedh lakh" → 150000 |
| `lib/engine.ts` | Game ka dimaag: jhol pakadna, sawaal chunna, offer, score |
| `lib/content.ts` | Investors, dhandhe, levels aur aam sawaal. **Customize yahin se shuru karo** |
| `lib/brain.ts` | AI ke 3 kaam aur unki jaanch: pitch padhna, jawab se agla sawaal banana, pitch sudhaarna |
| `lib/ai.ts` | Gemini ko call karna |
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

## Khud yeh 3 badlaav karo
Assignment mein customize karna zaroori hai, aur isse code samajh bhi aayega.
1. `lib/content.ts` mein ek naya dhandha jodo, jaise momos stall. `lib/types.ts` ke `BizId` aur `supabase/schema.sql` mein bhi naam daalna hoga.
2. `lib/followups.ts` mein ek naya topic jodo, jaise "parking" ya "delivery".
3. `MAX_FAIR_MULTIPLE` ko 8 se 5 karo, phir khelkar dekho kya badla.
