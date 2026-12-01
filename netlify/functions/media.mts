import type { Config, Context } from "@netlify/functions";
import { getMediaBlob } from "./_lib/store.mts";

export default async (_req: Request, context: Context) => {
  const key = context.params?.key;
  if (!key || key.includes("..") || key.includes("/")) {
    return new Response("Invalid media key", { status: 400 });
  }
  try {
    const media = await getMediaBlob(key);
    if (!media) {
      return new Response("Not found", { status: 404 });
    }
    return new Response(media.data, {
      status: 200,
      headers: {
        "Content-Type": media.contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (err) {
    return new Response(`Media fetch error: ${err instanceof Error ? err.message : String(err)}`, {
      status: 500,
    });
  }
};

export const config: Config = {
  path: "/api/media/:key",
  method: ["GET", "HEAD"],
};
