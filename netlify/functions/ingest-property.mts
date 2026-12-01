import type { Config } from "@netlify/functions";
import { extractPropertyFromInput } from "./_lib/ai.mts";
import { saveListing, saveMediaBytes } from "./_lib/store.mts";

function extFromMime(mime: string): string {
  if (mime.includes("png")) return "png";
  if (mime.includes("webp")) return "webp";
  return "jpg";
}

function bytesToBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

export default async (req: Request) => {
  try {
    const contentType = req.headers.get("content-type") || "";
    let text = "";
    let source: "telegram" | "web-demo" | "manual" = "web-demo";
    const aiImages: Array<{ mimeType: string; base64: string }> = [];
    const savedImageUrls: string[] = [];

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();
      text = String(form.get("text") || form.get("caption") || "").trim();
      const rawSource = String(form.get("source") || "web-demo");
      if (rawSource === "telegram" || rawSource === "manual") source = rawSource;

      const files = form.getAll("photos").concat(form.getAll("photo")).concat(form.getAll("files"));
      for (const item of files.slice(0, 6)) {
        if (item && typeof item === "object" && "arrayBuffer" in item) {
          const f = item as File;
          if (f.size === 0) continue;
          const ab = await f.arrayBuffer();
          const mime = f.type || "image/jpeg";
          const saved = await saveMediaBytes(ab, mime, extFromMime(mime));
          savedImageUrls.push(saved.url);
          if (aiImages.length < 4 && ab.byteLength <= 4 * 1024 * 1024) {
            aiImages.push({ mimeType: mime, base64: bytesToBase64(new Uint8Array(ab)) });
          }
        }
      }
    } else {
      const body = (await req.json().catch(() => ({}))) as {
        text?: string;
        source?: string;
        images?: Array<{ base64?: string; dataUrl?: string; mimeType?: string }>;
        existingImageUrls?: string[];
      };
      text = String(body.text || "").trim();
      if (body.source === "telegram" || body.source === "manual") source = body.source;

      if (Array.isArray(body.images)) {
        for (const img of body.images.slice(0, 6)) {
          let mime = img.mimeType || "image/jpeg";
          let b64 = img.base64 || "";
          if (!b64 && img.dataUrl) {
            const match = img.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (match) {
              mime = match[1];
              b64 = match[2];
            }
          }
          if (!b64) continue;
          const buf = Buffer.from(b64, "base64");
          const saved = await saveMediaBytes(buf, mime, extFromMime(mime));
          savedImageUrls.push(saved.url);
          if (aiImages.length < 4 && buf.byteLength <= 4 * 1024 * 1024) {
            aiImages.push({ mimeType: mime, base64: b64 });
          }
        }
      }
      if (Array.isArray(body.existingImageUrls)) {
        for (const u of body.existingImageUrls.slice(0, 6)) {
          if (typeof u === "string" && u.trim()) savedImageUrls.push(u.trim());
        }
      }
    }

    if (!text && savedImageUrls.length === 0) {
      return Response.json(
        { ok: false, error: "Please provide property text notes or at least one photo." },
        { status: 400 }
      );
    }

    const listing = await extractPropertyFromInput({
      text,
      images: aiImages,
      imageUrls: savedImageUrls,
      source,
    });

    await saveListing(listing);

    return Response.json({
      ok: true,
      listing,
      url: `/property/${listing.slug}`,
      photoCount: savedImageUrls.length,
    });
  } catch (err) {
    return Response.json(
      { ok: false, error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
};

export const config: Config = {
  path: "/api/ingest-property",
  method: ["POST"],
};
