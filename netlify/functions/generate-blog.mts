import type { Config } from "@netlify/functions";
import { generateSeoBlogPost } from "./_lib/ai.mts";
import { listAllBlogs, saveBlogPost } from "./_lib/store.mts";

export default async (req: Request) => {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      topic?: string;
      area?: string;
      source?: string;
    };
    const existing = await listAllBlogs();
    const source =
      body.source === "telegram-bot" || body.source === "scheduled-cron"
        ? body.source
        : "web-demo";

    const post = await generateSeoBlogPost({
      topic: body.topic,
      area: body.area,
      source,
      existingTitles: existing.map((p) => p.titleEn),
    });

    await saveBlogPost(post);

    return Response.json({
      ok: true,
      post,
      url: `/blog/${post.slug}`,
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: "/api/generate-blog",
  method: ["POST"],
};
