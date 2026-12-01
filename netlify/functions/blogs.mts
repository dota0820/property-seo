import type { Config, Context } from "@netlify/functions";
import { deleteBlogBySlug, getBlogBySlug, listAllBlogs } from "./_lib/store.mts";

export default async (req: Request, context: Context) => {
  const slug = context.params?.slug;
  try {
    if (req.method === "DELETE") {
      if (!slug) {
        return Response.json({ ok: false, error: "Missing slug" }, { status: 400 });
      }
      await deleteBlogBySlug(slug);
      return Response.json({ ok: true, deleted: slug });
    }

    if (slug) {
      const post = await getBlogBySlug(slug);
      if (!post) {
        return Response.json({ ok: false, error: "Blog post not found" }, { status: 404 });
      }
      return Response.json(
        { ok: true, post },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const posts = await listAllBlogs();
    return Response.json(
      { ok: true, count: posts.length, posts },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: ["/api/blogs", "/api/blogs/:slug"],
  method: ["GET", "DELETE"],
};
