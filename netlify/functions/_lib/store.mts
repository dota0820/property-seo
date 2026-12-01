import { getStore } from "@netlify/blobs";

export const LISTINGS_STORE = "pv-listings";
export const BLOGS_STORE = "pv-blogs";
export const MEDIA_STORE = "pv-media";
export const TG_ALBUMS_STORE = "pv-tg-albums";

export interface PropertyListing {
  id: string;
  slug: string;
  name: string;
  nameZh?: string;
  area: string;
  coords: [number, number];
  landmark: string;
  category: "Landed" | "Condo" | "Commercial";
  tenure: "Freehold" | "Leasehold";
  completion: string;
  priceFrom: number;
  priceTo: number;
  psfAvg: number;
  rentalYield: number;
  bedsSummary: string;
  sqftSummary: string;
  amenityDrive: string;
  maintenanceLabel: string;
  gatedGuarded: boolean;
  homestayHot: boolean;
  specialistId: string;
  topics: string[];
  gradient: string;
  images: string[];
  badgeEn: string;
  badgeZh: string;
  summaryEn: string;
  summaryZh: string;
  prosEn: string[];
  prosZh: string[];
  consEn: string[];
  consZh: string[];
  floorPlans: Array<{
    type: string;
    beds: number;
    baths: number;
    sqft: number;
    price: string;
    estRent: string;
  }>;
  faqs: Array<{
    qEn: string;
    qZh: string;
    aEn: string;
    aZh: string;
  }>;
  verifiedUnits: Array<{
    code: string;
    level: string;
    layout: string;
    furnishing: string;
    price: number;
    psf: number;
    tagEn: string;
    tagZh: string;
  }>;
  seoTitle?: string;
  seoDescription?: string;
  source: "telegram" | "web-demo" | "manual";
  rawInput?: string;
  telegramChatId?: number;
  telegramMediaGroupId?: string;
  createdAt: string;
  isLiveAI: true;
}

export interface BlogPost {
  id: string;
  slug: string;
  categoryEn: string;
  categoryZh: string;
  readTime: string;
  date: string;
  image: string;
  titleEn: string;
  titleZh: string;
  excerptEn: string;
  excerptZh: string;
  bodyEn: string;
  bodyZh: string;
  seoKeywords?: string[];
  faqs?: Array<{
    qEn: string;
    qZh: string;
    aEn: string;
    aZh: string;
  }>;
  areaTag?: string;
  source: "telegram-bot" | "web-demo" | "scheduled-cron";
  createdAt: string;
  isLiveAI: true;
}

export function slugify(input: string, prefix = "ipoh"): string {
  const cleaned = String(input || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 52);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${cleaned || prefix}-${suffix}`;
}

export async function saveMediaBytes(
  bytes: ArrayBuffer | Uint8Array,
  mimeType: string,
  ext = "jpg"
): Promise<{ key: string; url: string }> {
  const store = getStore(MEDIA_STORE);
  const safeExt = (ext || "jpg").replace(/[^a-z0-9]/gi, "").toLowerCase() || "jpg";
  const key = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
  const ab =
    bytes instanceof Uint8Array
      ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
      : bytes;
  await store.set(key, ab, {
    metadata: {
      contentType: mimeType || "image/jpeg",
      uploadedAt: new Date().toISOString(),
    },
  });
  return { key, url: `/api/media/${key}` };
}

export async function getMediaBlob(key: string) {
  const store = getStore(MEDIA_STORE);
  const entry = await store.getWithMetadata(key, { type: "arrayBuffer" });
  if (entry === null) return null;
  return {
    data: entry.data as ArrayBuffer,
    contentType: String((entry.metadata as Record<string, unknown>)?.contentType || "image/jpeg"),
  };
}

export async function saveListing(listing: PropertyListing): Promise<PropertyListing> {
  const store = getStore({ name: LISTINGS_STORE, consistency: "strong" });
  await store.setJSON(`listing/${listing.slug}`, listing);
  return listing;
}

export async function getListingBySlug(slug: string): Promise<PropertyListing | null> {
  const store = getStore({ name: LISTINGS_STORE, consistency: "strong" });
  const data = await store.get(`listing/${slug}`, { type: "json" });
  return (data as PropertyListing) || null;
}

export async function listAllListings(): Promise<PropertyListing[]> {
  const store = getStore({ name: LISTINGS_STORE, consistency: "strong" });
  const { blobs } = await store.list({ prefix: "listing/" });
  const items = await Promise.all(
    blobs.map(async (b) => {
      try {
        return (await store.get(b.key, { type: "json" })) as PropertyListing | null;
      } catch {
        return null;
      }
    })
  );
  return items
    .filter((x): x is PropertyListing => Boolean(x && x.slug))
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function deleteListingBySlug(slug: string): Promise<void> {
  const store = getStore({ name: LISTINGS_STORE, consistency: "strong" });
  await store.delete(`listing/${slug}`);
}

export async function saveBlogPost(post: BlogPost): Promise<BlogPost> {
  const store = getStore({ name: BLOGS_STORE, consistency: "strong" });
  await store.setJSON(`blog/${post.slug}`, post);
  return post;
}

export async function getBlogBySlug(slug: string): Promise<BlogPost | null> {
  const store = getStore({ name: BLOGS_STORE, consistency: "strong" });
  const data = await store.get(`blog/${slug}`, { type: "json" });
  return (data as BlogPost) || null;
}

export async function listAllBlogs(): Promise<BlogPost[]> {
  const store = getStore({ name: BLOGS_STORE, consistency: "strong" });
  const { blobs } = await store.list({ prefix: "blog/" });
  const items = await Promise.all(
    blobs.map(async (b) => {
      try {
        return (await store.get(b.key, { type: "json" })) as BlogPost | null;
      } catch {
        return null;
      }
    })
  );
  return items
    .filter((x): x is BlogPost => Boolean(x && x.slug))
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

export async function deleteBlogBySlug(slug: string): Promise<void> {
  const store = getStore({ name: BLOGS_STORE, consistency: "strong" });
  await store.delete(`blog/${slug}`);
}
