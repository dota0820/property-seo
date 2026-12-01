import type { Config } from "@netlify/functions";
import { generateSeoBlogPost } from "./_lib/ai.mts";
import { listAllBlogs, saveBlogPost } from "./_lib/store.mts";

const WEEKLY_IPOH_TOPICS = [
  { topic: "2026 Ipoh Subsale Bank Valuation Checklist: How to Avoid Cash Top-Ups", area: "Bandar Seri Botani" },
  { topic: "Freehold vs Leasehold in Ipoh Perak: Real Resale Liquidity & Loan Tenure Differences", area: "Canning / Ipoh Garden" },
  { topic: "Best Ipoh Guarded Townships Under RM 600,000 for Growing Families", area: "Meru Valley" },
  { topic: "How Much Salary Do You Need to Buy a RM 450,000 Terrace House in Ipoh (DSR & SRO Legal Fees)", area: "Station 18" },
  { topic: "Tambun & Sunway City Ipoh Medical & Homestay Rental Yield Guide 2026", area: "Tambun / Sunway" },
  { topic: "Tiger Lane Luxury Condos vs Canning Garden Landed Homes: Which Holds Value Better?", area: "Tiger Lane" },
];

export default async (req: Request) => {
  const payload = (await req.json().catch(() => ({}))) as { next_run?: string };
  const existing = await listAllBlogs();
  const existingTitles = existing.map((b) => b.titleEn.toLowerCase());

  const nextCandidate =
    WEEKLY_IPOH_TOPICS.find(
      (t) => !existingTitles.some((et) => et.includes(t.topic.toLowerCase().slice(0, 22)))
    ) || WEEKLY_IPOH_TOPICS[existing.length % WEEKLY_IPOH_TOPICS.length];

  const post = await generateSeoBlogPost({
    topic: nextCandidate.topic,
    area: nextCandidate.area,
    source: "scheduled-cron",
    existingTitles: existing.map((b) => b.titleEn),
  });

  await saveBlogPost(post);
  console.log(`[scheduled-blog] Published "${post.titleEn}" (${post.slug}). Next run: ${payload.next_run || "n/a"}`);
};

// Every Monday at 10:00 AM Malaysia Time (UTC+8) = 02:00 UTC
export const config: Config = {
  schedule: "0 2 * * 1",
};
