/**
 * Asli bazaar ka andaaza: aam dukaan kitne mein bechti hai aur kitna bechti hai.
 * Yeh sarkari data nahi hai. News aur business guide se mile number hain, isliye game sirf
 * tab tokta hai jab player ka number aam range se bahut door ho (STRETCH guna).
 * Viral kisse (jaise roz 950 plate momos) jaan-boojhkar range mein nahi liye.
 */
import type { BizId } from "./types";

export const STRETCH = 1.5;
export interface Market { price: [lo: number, hi: number]; qty: [lo: number, hi: number]; sources: { name: string; url: string }[] }

/** qty usi hisaab se hai jaise dhandha ginta hai: chai, momos, tiffin roz ke. coaching, boutique mahine ke. */
export const MARKET: Partial<Record<BizId, Market>> = {
  chai: { price: [10, 20], qty: [100, 400], sources: [
    { name: "Business Today", url: "https://www.businesstoday.in/visualstories/money/how-one-tea-stall-can-earn-18-lakh-a-year-the-simple-math-behind-it-236034-23-05-2025" },
    { name: "Asianet Newsable", url: "https://newsable.asianetnews.com/india/viral-post-details-how-to-earn-5-lakhs-annually-by-selling-tea-articleshow-ou1oesd" },
    { name: "YourStory", url: "https://yourstory.com/smbstory/graduate-chaiwali-tea-stall-small-business-vijay-devarakonda" }] },
  momos: { price: [30, 80], qty: [35, 200], sources: [
    { name: "Citizen Matters", url: "https://citizenmatters.in/momo-sellers-of-bengaluru-northeast-india-livelihood-earnings-covid/" },
    { name: "Business Today", url: "https://www.businesstoday.in/latest/trends/story/this-is-how-much-a-momo-seller-earns-in-a-day-influencer-uncovers-details-that-shocked-netizens-451670-2024-10-26" }] },
  tiffin: { price: [60, 150], qty: [10, 100], sources: [
    { name: "Sharda Associates", url: "https://shardaassociates.in/pr-samples/online-tiffin-service/" },
    { name: "AimIndia", url: "https://aimindia.in/start-tiffin-business-from-home/" }] },
  coaching: { price: [500, 5700], qty: [15, 150], sources: [
    { name: "AimIndia", url: "https://aimindia.in/coaching-classes-business/" },
    { name: "SMERGERS", url: "https://www.smergers.com/coaching-centers-businesses-for-sale-and-investment-in-india/c33s1572b/?page=3" }] },
  boutique: { price: [300, 8000], qty: [10, 200], sources: [
    { name: "Sharda Associates", url: "https://shardaassociates.in/pr-samples/project-report-for-tailor-shop/" }] },
};
