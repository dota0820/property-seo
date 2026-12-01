import { GoogleGenAI } from "@google/genai";
import { slugify, type BlogPost, type PropertyListing } from "./store.mts";

const PRIMARY_MODEL = "gemini-flash-latest";
const FALLBACK_MODEL = "gemini-3-flash-preview";

const IPOH_AREA_COORDS: Record<string, [number, number]> = {
  "Bandar Seri Botani": [4.5446, 101.1066],
  "Tiger Lane": [4.5964, 101.1056],
  "Tambun / Sunway": [4.6248, 101.1558],
  "Canning / Ipoh Garden": [4.6122, 101.1168],
  "Meru Valley": [4.6685, 101.0748],
  "Station 18": [4.5458, 101.0695],
};

const AREA_COVER_IMAGES: Record<string, string> = {
  "Bandar Seri Botani": "./images/botani-exterior.jpg",
  "Tiger Lane": "./images/tigerlane-condo.jpg",
  "Tambun / Sunway": "./images/haven-aerial.jpg",
  "Canning / Ipoh Garden": "./images/canning-terrace.jpg",
  "Meru Valley": "./images/meru-superlink.jpg",
  "Station 18": "./images/manhattan-exterior.jpg",
};

const AREA_SPECIALIST: Record<string, string> = {
  "Bandar Seri Botani": "jason-leong",
  "Station 18": "jason-leong",
  "Tiger Lane": "michelle-chong",
  "Canning / Ipoh Garden": "michelle-chong",
  "Tambun / Sunway": "kenny-yeoh",
  "Meru Valley": "kenny-yeoh",
};

function getAI() {
  // Netlify AI Gateway automatically injects GEMINI_API_KEY & GOOGLE_GEMINI_BASE_URL at runtime
  return new GoogleGenAI({});
}

async function generateJsonWithFallback(contents: unknown): Promise<Record<string, unknown>> {
  const ai = getAI();
  let lastErr: unknown;
  for (const model of [PRIMARY_MODEL, FALLBACK_MODEL]) {
    try {
      const resp = await ai.models.generateContent({
        model,
        contents: contents as never,
        config: {
          responseMimeType: "application/json",
          temperature: 0.35,
        },
      });
      const text = (resp.text || "").trim();
      if (!text) throw new Error(`Empty JSON response from ${model}`);
      const cleaned = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
      return JSON.parse(cleaned);
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

function jitterCoords(base: [number, number]): [number, number] {
  const latOff = (Math.random() - 0.5) * 0.008;
  const lngOff = (Math.random() - 0.5) * 0.008;
  return [
    Math.round((base[0] + latOff) * 10000) / 10000,
    Math.round((base[1] + lngOff) * 10000) / 10000,
  ];
}

function normalizeArea(rawArea: string): string {
  const s = String(rawArea || "").toLowerCase();
  if (s.includes("botani") || s.includes("翠林")) return "Bandar Seri Botani";
  if (s.includes("tiger") || s.includes("thompson") || s.includes("老虎")) return "Tiger Lane";
  if (s.includes("tambun") || s.includes("sunway") || s.includes("haven") || s.includes("打扪")) return "Tambun / Sunway";
  if (s.includes("canning") || s.includes("ipoh garden") || s.includes("桂和") || s.includes("怡保花园")) return "Canning / Ipoh Garden";
  if (s.includes("meru") || s.includes("美露")) return "Meru Valley";
  if (s.includes("station 18") || s.includes("pasir puteh") || s.includes("上环") || s.includes("manhattan")) return "Station 18";
  return "Bandar Seri Botani";
}

export async function extractPropertyFromInput(params: {
  text: string;
  images?: Array<{ mimeType: string; base64: string }>;
  imageUrls: string[];
  source: "telegram" | "web-demo" | "manual";
  telegramChatId?: number;
  telegramMediaGroupId?: string;
}): Promise<PropertyListing> {
  const prompt = `You are a senior Malaysian real estate listing editor for PrimeVerse Ipoh Realty (Ipoh, Perak subsale specialists).
A property agent sent raw notes (possibly messy Manglish, English, or Chinese) and optionally property photos.
Analyze BOTH the text AND any attached photos (notice renovation quality, interior/exterior style, furnishing, kitchen cabinets, facing/view, balcony, auto gate, etc.) and output ONE strict JSON object with these exact fields:

{
  "name": "Clean English listing title, e.g. 'Botani Seri Bougainvillea 2-Storey Corner Terrace'",
  "nameZh": "Clean Chinese listing title, e.g. '翠林城 Botani 双层角头精装排屋'",
  "area": "MUST be one of: 'Bandar Seri Botani', 'Tiger Lane', 'Tambun / Sunway', 'Canning / Ipoh Garden', 'Meru Valley', 'Station 18' (pick closest Ipoh hotspot)",
  "landmark": "Nearest Ipoh landmark/school/mall, e.g. '3 mins to Botani Eco Park & Lotus's'",
  "category": "'Landed' or 'Condo'",
  "tenure": "'Freehold' or 'Leasehold'",
  "priceFrom": 550000,
  "priceTo": 550000,
  "sqft": 1850,
  "beds": 4,
  "baths": 3,
  "bedsSummary": "4 Beds · 3 Baths",
  "sqftSummary": "22'x75' (1,950 sqft)",
  "rentalYield": 5.4,
  "amenityDrive": "Short drive summary, e.g. '3 mins to Eco Park & SJK(C) Botani'",
  "maintenanceLabel": "e.g. 'RM 80/mo (Guarded)' or 'RM 0.28 psf'",
  "gatedGuarded": true,
  "homestayHot": false,
  "furnishing": "e.g. 'Extended Kitchen, Auto Gate & Built-in Wardrobes'",
  "unitType": "e.g. '2-Storey Corner Terrace (Facing South)'",
  "estRent": "e.g. 'RM 2,300/mo'",
  "badgeEn": "Short 3-5 word badge, e.g. 'Just Listed · Move-In Ready'",
  "badgeZh": "Short Chinese badge, e.g. '最新上架 · 拎包入住'",
  "summaryEn": "2-3 crisp sentences in natural Malaysian property English highlighting location, condition, and buyer appeal.",
  "summaryZh": "2-3句自然地道的马来西亚华语房产介绍，突出地段、屋况与卖点。",
  "prosEn": ["3 concise buyer pros in English"],
  "prosZh": ["3条中文核心卖点"],
  "consEn": ["2 honest, balanced subsale inspection notes in English"],
  "consZh": ["2条客观提醒（如看房检查/高峰交通）"],
  "faqs": [
    { "qEn": "...", "qZh": "...", "aEn": "...", "aZh": "..." },
    { "qEn": "...", "qZh": "...", "aEn": "...", "aZh": "..." }
  ],
  "seoTitle": "SEO title under 65 chars with Ipoh area & price",
  "seoDescription": "SEO meta description under 155 chars"
}

Rules:
- Parse Malaysian shorthand accurately: "688k" = 688000, "1.2m" = 1200000, "4r3b" = 4 Beds · 3 Baths, "fh" = Freehold, "lh" = Leasehold, "2sty" = 2-Storey, "g&g" = Gated & Guarded.
- If photos show visible renovations (e.g., plaster ceiling, kitchen cabinets, modern flooring, swimming pool view, corner garden), mention them naturally in furnishing/summary/pros!
- If price is missing, estimate a realistic Ipoh subsale price in RM (e.g., 480000).
- Never invent fake contact numbers. Return valid JSON ONLY.

Agent raw message:
"""
${params.text || "Ipoh subsale property listing with attached photos"}
"""`;

  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  for (const img of (params.images || []).slice(0, 4)) {
    parts.push({
      inlineData: {
        mimeType: img.mimeType || "image/jpeg",
        data: img.base64,
      },
    });
  }

  const parsed = await generateJsonWithFallback([{ role: "user", parts }]);

  const area = normalizeArea(String(parsed.area || ""));
  const priceFrom = Math.max(150000, Math.round(Number(parsed.priceFrom) || 480000));
  const priceTo = Math.max(priceFrom, Math.round(Number(parsed.priceTo) || priceFrom));
  const sqft = Math.max(450, Math.round(Number(parsed.sqft) || 1500));
  const psfAvg = Math.max(120, Math.round(priceFrom / sqft));
  const beds = Math.max(1, Math.round(Number(parsed.beds) || 3));
  const baths = Math.max(1, Math.round(Number(parsed.baths) || 2));
  const category = String(parsed.category || "").toLowerCase().includes("condo") ? "Condo" : "Landed";
  const tenure = String(parsed.tenure || "").toLowerCase().includes("lease") ? "Leasehold" : "Freehold";
  const name = String(parsed.name || `Ipoh Subsale ${category} @ ${area}`).trim();
  const slug = slugify(name, "ipoh-home");

  const finalImages =
    params.imageUrls.length > 0
      ? params.imageUrls
      : [AREA_COVER_IMAGES[area] || "./images/botani-exterior.jpg"];

  const unitCode = `AI-${slug.slice(0, 4).toUpperCase()}-${Math.floor(10 + Math.random() * 89)}`;
  const topics: string[] = [];
  if (tenure === "Freehold") topics.push("freehold");
  if (Boolean(parsed.gatedGuarded ?? true)) topics.push("gated-guarded");
  if (Boolean(parsed.homestayHot)) topics.push("homestay-hot");
  if (priceFrom <= 450000) topics.push("first-home");

  return {
    id: slug,
    slug,
    name,
    nameZh: String(parsed.nameZh || name),
    area,
    coords: jitterCoords(IPOH_AREA_COORDS[area] || [4.5975, 101.0901]),
    landmark: String(parsed.landmark || `${area}, Ipoh, Perak`),
    category,
    tenure,
    completion: "Subsale (Ready Move-In)",
    priceFrom,
    priceTo,
    psfAvg,
    rentalYield: Math.round((Number(parsed.rentalYield) || 5.4) * 10) / 10,
    bedsSummary: String(parsed.bedsSummary || `${beds} Beds · ${baths} Baths`),
    sqftSummary: String(parsed.sqftSummary || `${sqft.toLocaleString("en-US")} sqft`),
    amenityDrive: String(parsed.amenityDrive || `5 mins to ${area} amenities`),
    maintenanceLabel: String(parsed.maintenanceLabel || (category === "Condo" ? "RM 0.28 psf" : "RM 80/mo (Guarded)")),
    gatedGuarded: Boolean(parsed.gatedGuarded ?? true),
    homestayHot: Boolean(parsed.homestayHot ?? false),
    specialistId: AREA_SPECIALIST[area] || "jason-leong",
    topics: topics.length ? topics : ["freehold"],
    gradient: "from-slate-900 via-blue-950 to-slate-900",
    images: finalImages,
    badgeEn: String(parsed.badgeEn || "AI Listed · Verified Info"),
    badgeZh: String(parsed.badgeZh || "AI 自动上架 · 实时房源"),
    summaryEn: String(parsed.summaryEn || ""),
    summaryZh: String(parsed.summaryZh || ""),
    prosEn: Array.isArray(parsed.prosEn) ? parsed.prosEn.map(String).slice(0, 4) : [],
    prosZh: Array.isArray(parsed.prosZh) ? parsed.prosZh.map(String).slice(0, 4) : [],
    consEn: Array.isArray(parsed.consEn) ? parsed.consEn.map(String).slice(0, 3) : [],
    consZh: Array.isArray(parsed.consZh) ? parsed.consZh.map(String).slice(0, 3) : [],
    floorPlans: [
      {
        type: String(parsed.unitType || `${category} Unit`),
        beds,
        baths,
        sqft,
        price: `RM ${priceFrom.toLocaleString("en-US")}`,
        estRent: String(parsed.estRent || `RM ${Math.round((priceFrom * 0.054) / 12 / 50) * 50}/mo`),
      },
    ],
    faqs: Array.isArray(parsed.faqs)
      ? parsed.faqs.slice(0, 3).map((f: Record<string, unknown>) => ({
          qEn: String(f.qEn || ""),
          qZh: String(f.qZh || ""),
          aEn: String(f.aEn || ""),
          aZh: String(f.aZh || ""),
        }))
      : [],
    verifiedUnits: [
      {
        code: unitCode,
        level: String(parsed.unitType || `${category} · ${tenure}`),
        layout: `${beds} Bed · ${baths} Bath · ${String(parsed.sqftSummary || `${sqft} sqft`)}`,
        furnishing: String(parsed.furnishing || "Move-in condition"),
        price: priceFrom,
        psf: psfAvg,
        tagEn: params.source === "telegram" ? "Auto-Listed via Telegram" : "AI Auto-Listed",
        tagZh: params.source === "telegram" ? "Telegram 自动上架" : "AI 自动上架",
      },
    ],
    seoTitle: String(parsed.seoTitle || `${name} | RM ${priceFrom.toLocaleString("en-US")} | Ipoh Subsale`),
    seoDescription: String(parsed.seoDescription || parsed.summaryEn || ""),
    source: params.source,
    rawInput: params.text,
    telegramChatId: params.telegramChatId,
    telegramMediaGroupId: params.telegramMediaGroupId,
    createdAt: new Date().toISOString(),
    isLiveAI: true,
  };
}

export async function generateSeoBlogPost(params: {
  topic?: string;
  area?: string;
  source: "telegram-bot" | "web-demo" | "scheduled-cron";
  existingTitles?: string[];
}): Promise<BlogPost> {
  const defaultTopics = [
    "Ipoh Subsale Stamp Duty & MOT Exemption Guide for First-Time Buyers in 2026",
    "Bandar Seri Botani vs Canning Garden: Where Should Young Families Buy in Ipoh?",
    "How Much Salary Do You Need to Buy a RM 450,000 House in Ipoh (DSR Breakdown)",
    "Freehold vs Leasehold in Ipoh: Does Tenure Really Affect Bank Valuation & Resale?",
    "Best Ipoh Condos for Retirement & Medical Tourism Near KPJ & Sunway Medical",
    "Station 18 & Pasir Puteh Subsale Guide: Top Freehold Homes Under RM 420,000",
  ];

  const chosenTopic =
    (params.topic || "").trim() ||
    defaultTopics[Math.floor(Math.random() * defaultTopics.length)];

  const prompt = `You are a Malaysian SEO real estate content strategist writing for PrimeVerse Ipoh Realty (Ipoh, Perak subsale property portal).
Write a high-value, local-expert bilingual (English + Simplified Chinese) SEO blog article on the following topic:
Topic: "${chosenTopic}"
${params.area ? `Focus Area: "${params.area}"` : ""}
${params.existingTitles?.length ? `Avoid duplicating these existing titles: ${params.existingTitles.slice(0, 8).join(" | ")}` : ""}

Output ONE strict JSON object with these exact fields:
{
  "titleEn": "Compelling SEO English headline (50-75 chars) mentioning Ipoh",
  "titleZh": "地道且吸引点击的马来西亚华语房产标题（含怡保关键词）",
  "categoryEn": "One of: 'Buyer Tips', 'Area Guide', 'Comparison', 'Investment', 'Loan & DSR'",
  "categoryZh": "Corresponding Chinese category: '买房干货', '社区指南', '社区横评', '投资分析', '贷款攻略'",
  "areaTag": "One of: 'Bandar Seri Botani', 'Tiger Lane', 'Tambun / Sunway', 'Canning / Ipoh Garden', 'Meru Valley', 'Station 18'",
  "readTime": "4 min read",
  "excerptEn": "2 crisp sentences summarizing the key takeaway for Google snippet.",
  "excerptZh": "2句精炼中文摘要。",
  "bodyEn": "Rich, well-structured HTML string using ONLY <p>, <h4>, <ul>, <li>, <strong> tags (at least 4 sections with concrete RM figures, Ipoh landmarks, and practical subsale advice — 450 to 650 words).",
  "bodyZh": "结构清晰的中文版完整 HTML（同样只用 <p>, <h4>, <ul>, <li>, <strong>，至少 4 个小节，包含马币 RM 实例与怡保真实地标）。",
  "seoKeywords": ["5-7 Ipoh property long-tail SEO keywords"],
  "faqs": [
    { "qEn": "...", "qZh": "...", "aEn": "...", "aZh": "..." },
    { "qEn": "...", "qZh": "...", "aEn": "...", "aZh": "..." }
  ]
}

Rules:
- Use realistic 2026 Ipoh Perak subsale benchmarks (RM 320k–RM 750k, 4.0% mortgage rate, 70% DSR, SRO legal fees, MOT stamp duty).
- Make the tone trustworthy, concise, and helpful — never robotic or spammy.
- Return valid JSON ONLY.`;

  const parsed = await generateJsonWithFallback(prompt);
  const titleEn = String(parsed.titleEn || chosenTopic).trim();
  const slug = slugify(titleEn, "ipoh-guide");
  const areaTag = normalizeArea(String(parsed.areaTag || params.area || ""));
  const now = new Date();
  const dateLabel = now.toLocaleDateString("en-US", { month: "short", year: "numeric" });

  return {
    id: slug,
    slug,
    categoryEn: String(parsed.categoryEn || "Buyer Tips"),
    categoryZh: String(parsed.categoryZh || "买房干货"),
    readTime: String(parsed.readTime || "4 min read"),
    date: dateLabel,
    image: AREA_COVER_IMAGES[areaTag] || "./images/botani-exterior.jpg",
    titleEn,
    titleZh: String(parsed.titleZh || titleEn),
    excerptEn: String(parsed.excerptEn || ""),
    excerptZh: String(parsed.excerptZh || ""),
    bodyEn: String(parsed.bodyEn || "<p>Ipoh subsale market guide.</p>"),
    bodyZh: String(parsed.bodyZh || "<p>怡保二手房实用指南。</p>"),
    seoKeywords: Array.isArray(parsed.seoKeywords) ? parsed.seoKeywords.map(String).slice(0, 8) : [],
    faqs: Array.isArray(parsed.faqs)
      ? parsed.faqs.slice(0, 3).map((f: Record<string, unknown>) => ({
          qEn: String(f.qEn || ""),
          qZh: String(f.qZh || ""),
          aEn: String(f.aEn || ""),
          aZh: String(f.aZh || ""),
        }))
      : [],
    areaTag,
    source: params.source,
    createdAt: now.toISOString(),
    isLiveAI: true,
  };
}
