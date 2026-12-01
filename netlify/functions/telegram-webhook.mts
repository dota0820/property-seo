import type { Config, Context } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import { extractPropertyFromInput, generateSeoBlogPost } from "./_lib/ai.mts";
import {
  getListingBySlug,
  listAllBlogs,
  saveBlogPost,
  saveListing,
  saveMediaBytes,
  TG_ALBUMS_STORE,
} from "./_lib/store.mts";

interface TelegramPhotoSize {
  file_id: string;
  width: number;
  height: number;
  file_size?: number;
}

interface TelegramMessage {
  message_id: number;
  chat: { id: number; first_name?: string; username?: string };
  text?: string;
  caption?: string;
  photo?: TelegramPhotoSize[];
  media_group_id?: string;
}

interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  channel_post?: TelegramMessage;
}

function getSiteOrigin(req: Request, context: Context): string {
  const fromCtx = context.site?.url;
  if (fromCtx) return fromCtx.replace(/\/$/, "");
  const u = new URL(req.url);
  return `${u.protocol}//${u.host}`;
}

async function tgApi(token: string, method: string, payload: Record<string, unknown>) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function downloadTelegramPhoto(
  token: string,
  fileId: string
): Promise<{ bytes: Uint8Array; mimeType: string; ext: string }> {
  const fileResp = (await tgApi(token, "getFile", { file_id: fileId })) as {
    ok?: boolean;
    result?: { file_path?: string };
  };
  const filePath = fileResp?.result?.file_path;
  if (!fileResp?.ok || !filePath) {
    throw new Error("Failed to resolve Telegram file_path");
  }
  const dl = await fetch(`https://api.telegram.org/file/bot${token}/${filePath}`);
  if (!dl.ok) throw new Error(`Telegram photo download failed (${dl.status})`);
  const ab = await dl.arrayBuffer();
  const ext = filePath.split(".").pop()?.toLowerCase() || "jpg";
  const mimeType = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  return { bytes: new Uint8Array(ab), mimeType, ext };
}

export default async (req: Request, context: Context) => {
  const url = new URL(req.url);
  const token = Netlify.env.get("TELEGRAM_BOT_TOKEN") || "";
  const webhookSecret = Netlify.env.get("TELEGRAM_WEBHOOK_SECRET") || "";
  const siteOrigin = getSiteOrigin(req, context);

  // Setup & status helper endpoint: GET /api/telegram-setup
  if (req.method === "GET") {
    const action = url.searchParams.get("action") || "status";
    if (!token) {
      return Response.json({
        ok: true,
        configured: false,
        webhookUrl: `${siteOrigin}/api/telegram-webhook`,
        message: "Set TELEGRAM_BOT_TOKEN in Netlify Site Environment Variables, redeploy, then click Register Webhook.",
      });
    }

    if (action === "register") {
      const targetWebhook = `${siteOrigin}/api/telegram-webhook`;
      const payload: Record<string, unknown> = {
        url: targetWebhook,
        allowed_updates: ["message", "channel_post"],
      };
      if (webhookSecret) payload.secret_token = webhookSecret;
      const result = await tgApi(token, "setWebhook", payload);
      return Response.json({ ok: Boolean((result as { ok?: boolean }).ok), webhookUrl: targetWebhook, telegram: result });
    }

    const me = (await tgApi(token, "getMe", {})) as { ok?: boolean; result?: { username?: string; first_name?: string } };
    const info = (await tgApi(token, "getWebhookInfo", {})) as { ok?: boolean; result?: { url?: string } };
    return Response.json({
      ok: true,
      configured: Boolean(me?.ok),
      botUsername: me?.result?.username || null,
      botName: me?.result?.first_name || null,
      currentWebhook: info?.result?.url || "",
      expectedWebhook: `${siteOrigin}/api/telegram-webhook`,
    });
  }

  // Webhook receiver: POST /api/telegram-webhook
  if (!token) {
    return Response.json({ ok: false, error: "TELEGRAM_BOT_TOKEN is not configured" }, { status: 200 });
  }

  if (webhookSecret) {
    const headerSecret = req.headers.get("x-telegram-bot-api-secret-token") || "";
    if (headerSecret !== webhookSecret) {
      return new Response("Unauthorized", { status: 401 });
    }
  }

  const update = (await req.json().catch(() => null)) as TelegramUpdate | null;
  const msg = update?.message || update?.channel_post;
  if (!msg || !msg.chat?.id) {
    return Response.json({ ok: true, ignored: true });
  }

  const chatId = msg.chat.id;
  const rawText = (msg.caption || msg.text || "").trim();
  const photos = msg.photo || [];

  try {
    // 1. /start or /help
    if (/^\/(start|help)\b/i.test(rawText)) {
      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        text: [
          "🏡 *PrimeVerse Ipoh AI 自动上架机器人*",
          "",
          "直接发给我：",
          "1️⃣ *房源照片 + 随手文字*（中/英/Manglish 都可以，例如：`Botani 2sty corner 22x75 fh 4r3b RM688k renovated kitchen`）→ AI 自动解析资料、生成双语介绍并上架到官网！",
          "2️⃣ *补发更多照片*：发完主图后 60 秒内直接补发其他角度照片，系统会自动加入同一套房源相册。",
          "3️⃣ *自动写 SEO 博客*：发送 `/blog 怡保买二手房印花税攻略`，AI 自动生成中英双语 SEO 文章并发布上线！",
        ].join("\n"),
        parse_mode: "Markdown",
      });
      return Response.json({ ok: true, handled: "help" });
    }

    // 2. /blog <topic>
    if (/^\/blog\b/i.test(rawText)) {
      const topic = rawText.replace(/^\/blog\s*/i, "").trim();
      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        text: `✍️ 收到！AI 正在撰写怡保双语 SEO 博客：${topic || "怡保最新二手房买房攻略"}...\n预计 8–15 秒完成发布。`,
      });
      const existing = await listAllBlogs();
      const post = await generateSeoBlogPost({
        topic,
        source: "telegram-bot",
        existingTitles: existing.map((b) => b.titleEn),
      });
      await saveBlogPost(post);
      const liveUrl = `${siteOrigin}/blog/${post.slug}`;
      await tgApi(token, "sendMessage", {
        chat_id: chatId,
        text: `✅ *SEO 博客已自动发布上线！*\n\n📰 *${post.titleZh}*\n${post.titleEn}\n\n🔗 立即查看：${liveUrl}`,
        parse_mode: "Markdown",
      });
      return Response.json({ ok: true, handled: "blog", slug: post.slug });
    }

    // 3. Property photo / text ingestion
    const albumStore = getStore({ name: TG_ALBUMS_STORE, consistency: "strong" });
    const recentKey = `recent/${chatId}`;

    // Download highest-res photo if present
    let uploadedUrl = "";
    let aiImage: { mimeType: string; base64: string } | null = null;
    if (photos.length > 0) {
      const bestPhoto = photos[photos.length - 1];
      const dl = await downloadTelegramPhoto(token, bestPhoto.file_id);
      const saved = await saveMediaBytes(dl.bytes, dl.mimeType, dl.ext);
      uploadedUrl = saved.url;
      aiImage = {
        mimeType: dl.mimeType,
        base64: Buffer.from(dl.bytes).toString("base64"),
      };
    }

    // Multi-photo album or quick follow-up photo with no caption: attach to the latest listing from this chat!
    if (uploadedUrl && !rawText) {
      const recent = (await albumStore.get(recentKey, { type: "json" })) as {
        slug: string;
        mediaGroupId?: string;
        updatedAt: number;
      } | null;

      const isSameGroup = Boolean(recent?.mediaGroupId && msg.media_group_id && recent.mediaGroupId === msg.media_group_id);
      const isRecentFollowup = Boolean(recent && Date.now() - recent.updatedAt < 60_000);

      if (recent && (isSameGroup || isRecentFollowup)) {
        const existing = await getListingBySlug(recent.slug);
        if (existing) {
          if (!existing.images.includes(uploadedUrl)) {
            existing.images.push(uploadedUrl);
            await saveListing(existing);
          }
          await albumStore.setJSON(recentKey, {
            slug: existing.slug,
            mediaGroupId: msg.media_group_id || recent.mediaGroupId,
            updatedAt: Date.now(),
          });
          if (!isSameGroup) {
            await tgApi(token, "sendMessage", {
              chat_id: chatId,
              text: `📸 已自动添加第 ${existing.images.length} 张照片到房源 *${existing.name}*！\n🔗 ${siteOrigin}/property/${existing.slug}`,
              parse_mode: "Markdown",
            });
          }
          return Response.json({ ok: true, handled: "photo_appended", slug: existing.slug });
        }
      }
    }

    if (!rawText && !uploadedUrl) {
      return Response.json({ ok: true, ignored: "empty" });
    }

    // Send instant ack so agent knows AI is working
    await tgApi(token, "sendMessage", {
      chat_id: chatId,
      text: "🤖 收到房源资料！AI 正在识别图片、提取价格/户型并生成中英双语详情页...",
    });

    const listing = await extractPropertyFromInput({
      text: rawText,
      images: aiImage ? [aiImage] : [],
      imageUrls: uploadedUrl ? [uploadedUrl] : [],
      source: "telegram",
      telegramChatId: chatId,
      telegramMediaGroupId: msg.media_group_id,
    });

    await saveListing(listing);
    await albumStore.setJSON(recentKey, {
      slug: listing.slug,
      mediaGroupId: msg.media_group_id || undefined,
      updatedAt: Date.now(),
    });

    const liveUrl = `${siteOrigin}/property/${listing.slug}`;
    await tgApi(token, "sendMessage", {
      chat_id: chatId,
      text: [
        "✅ *房源已自动上架到官网！*",
        "",
        `🏠 *${listing.name}*`,
        `📍 区域：${listing.area}`,
        `💰 价格：RM ${listing.priceFrom.toLocaleString("en-US")} (${listing.tenure})`,
        `📐 规格：${listing.bedsSummary} · ${listing.sqftSummary}`,
        "",
        `🔗 专属房源页：${liveUrl}`,
        "",
        "💡 _60秒内继续发照片，会自动补进这套房源的相册里！_",
      ].join("\n"),
      parse_mode: "Markdown",
    });

    return Response.json({ ok: true, handled: "listing_created", slug: listing.slug });
  } catch (err) {
    const msgText = err instanceof Error ? err.message : String(err);
    await tgApi(token, "sendMessage", {
      chat_id: chatId,
      text: `⚠️ AI 解析遇到一点小问题，请稍后重试：${msgText.slice(0, 180)}`,
    }).catch(() => {});
    return Response.json({ ok: false, error: msgText }, { status: 200 });
  }
};

export const config: Config = {
  path: ["/api/telegram-webhook", "/api/telegram-setup"],
  method: ["GET", "POST"],
};
