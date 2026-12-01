import type { Config, Context } from "@netlify/functions";
import { deleteListingBySlug, getListingBySlug, listAllListings } from "./_lib/store.mts";

export default async (req: Request, context: Context) => {
  const slug = context.params?.slug;
  try {
    if (req.method === "DELETE") {
      if (!slug) {
        return Response.json({ ok: false, error: "Missing slug" }, { status: 400 });
      }
      await deleteListingBySlug(slug);
      return Response.json({ ok: true, deleted: slug });
    }

    if (slug) {
      const listing = await getListingBySlug(slug);
      if (!listing) {
        return Response.json({ ok: false, error: "Listing not found" }, { status: 404 });
      }
      return Response.json(
        { ok: true, listing },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const listings = await listAllListings();
    return Response.json(
      { ok: true, count: listings.length, listings },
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
  path: ["/api/listings", "/api/listings/:slug"],
  method: ["GET", "DELETE"],
};
