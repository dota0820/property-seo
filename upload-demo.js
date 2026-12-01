(function () {
  const chatLog = document.getElementById("tg-chat-log");
  const form = document.getElementById("tg-demo-form");
  const photoInput = document.getElementById("tg-photo-input");
  const photoPreviews = document.getElementById("tg-photo-previews");
  const photoHint = document.getElementById("tg-photo-hint");
  const msgInput = document.getElementById("tg-message-input");
  const sendBtn = document.getElementById("tg-send-btn");
  const pipelineBadge = document.getElementById("pipeline-badge");
  const pipelineResult = document.getElementById("pipeline-result");
  const liveFeedList = document.getElementById("live-feed-list");
  const tgStatusBox = document.getElementById("tg-status-box");
  const tgRegisterBtn = document.getElementById("tg-register-btn");

  let selectedFiles = [];

  const PRESETS = {
    botani:
      "Botani Seri Bougainvillea 2sty corner terrace 22x75 freehold 4r3b RM688k. Fully renovated dry & wet kitchen cabinet, plaster ceiling, auto gate, facing south, 3 mins to Botani Eco Park & Lotus's. Gated guarded RM80/mo.",
    tigerlane:
      "Upper East @ Tiger Lane Ipoh high floor pool view condo 1,162 sqft 3r2b freehold RM535k fully furnished with built-in wardrobes & airconds, 2 carparks, near Royal Perak Golf Club & KPJ Hospital.",
    blog: "/blog 怡保买二手房银行估价、DSR薪水与印花税避坑指南 2026",
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function addChatBubble(role, html) {
    const wrap = document.createElement("div");
    wrap.className = role === "user" ? "flex justify-end" : "flex justify-start";
    const bubble = document.createElement("div");
    bubble.className =
      role === "user"
        ? "max-w-[88%] bg-[#EFFDDE] border border-emerald-200/80 rounded-2xl rounded-tr-sm px-4 py-3 shadow-sm text-xs sm:text-sm text-slate-800 leading-relaxed"
        : "max-w-[88%] bg-white rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm text-xs sm:text-sm text-slate-700 leading-relaxed";
    bubble.innerHTML = html;
    wrap.appendChild(bubble);
    chatLog.appendChild(wrap);
    chatLog.scrollTop = chatLog.scrollHeight;
    return bubble;
  }

  function setStepState(num, state) {
    const el = document.getElementById(`step-${num}`);
    if (!el) return;
    const badge = el.querySelector("span");
    if (state === "active") {
      el.className = "flex items-center gap-2.5 p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 font-semibold";
      if (badge) badge.className = "w-5 h-5 rounded-full bg-sky-500 text-white font-bold flex items-center justify-center shrink-0 animate-pulse";
    } else if (state === "done") {
      el.className = "flex items-center gap-2.5 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 font-semibold";
      if (badge) {
        badge.className = "w-5 h-5 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0";
        badge.textContent = "✓";
      }
    } else {
      el.className = "flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-500";
      if (badge) {
        badge.className = "w-5 h-5 rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center shrink-0";
        badge.textContent = String(num);
      }
    }
  }

  function resetPipeline() {
    [1, 2, 3].forEach((n) => setStepState(n, "idle"));
    pipelineBadge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600";
    pipelineBadge.textContent = "待命 Ready";
    pipelineResult.classList.add("hidden");
  }

  function renderSelectedPhotos() {
    if (!selectedFiles.length) {
      photoPreviews.classList.add("hidden");
      photoPreviews.innerHTML = "";
      photoHint.textContent = "可留空（自动配对应社区图）或选本地照片真上传";
      return;
    }
    photoHint.textContent = `已选择 ${selectedFiles.length} 张照片准备上传`;
    photoPreviews.classList.remove("hidden");
    photoPreviews.innerHTML = "";
    selectedFiles.forEach((file, idx) => {
      const box = document.createElement("div");
      box.className = "relative w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-100";
      const img = document.createElement("img");
      img.className = "w-full h-full object-cover";
      img.src = URL.createObjectURL(file);
      const rm = document.createElement("button");
      rm.type = "button";
      rm.textContent = "×";
      rm.className = "absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-900/80 text-white text-xs font-bold flex items-center justify-center";
      rm.addEventListener("click", () => {
        selectedFiles.splice(idx, 1);
        renderSelectedPhotos();
      });
      box.appendChild(img);
      box.appendChild(rm);
      photoPreviews.appendChild(box);
    });
  }

  photoInput.addEventListener("change", () => {
    const incoming = Array.from(photoInput.files || []).slice(0, 5);
    selectedFiles = incoming;
    renderSelectedPhotos();
  });

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-preset");
      if (PRESETS[key]) {
        msgInput.value = PRESETS[key];
        msgInput.focus();
      }
    });
  });

  async function refreshLiveFeed() {
    liveFeedList.innerHTML = `<div class="text-slate-400 py-4 text-center">加载最新上架记录...</div>`;
    try {
      const [lRes, bRes] = await Promise.all([
        fetch("/api/listings", { cache: "no-store" }),
        fetch("/api/blogs", { cache: "no-store" }),
      ]);
      const lJson = lRes.ok ? await lRes.json() : { listings: [] };
      const bJson = bRes.ok ? await bRes.json() : { posts: [] };
      const listings = lJson.listings || [];
      const posts = bJson.posts || [];

      if (!listings.length && !posts.length) {
        liveFeedList.innerHTML = `
          <div class="rounded-2xl bg-slate-50 border border-dashed border-slate-200 p-4 text-center text-slate-500">
            还没有动态上架记录。<br/>点击左侧「一键填入话术」→「发送上架」，立刻看到真实 AI 发布效果！
          </div>`;
        return;
      }

      const rows = [];
      for (const l of listings.slice(0, 6)) {
        rows.push(`
          <div class="rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2.5">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 font-bold text-[10px]">🏠 房源</span>
                <span class="text-[10px] text-slate-400">${esc(l.area)} · RM ${Math.round(l.priceFrom).toLocaleString("en-US")}</span>
              </div>
              <a href="/property/${encodeURIComponent(l.slug)}" class="block font-bold text-ink hover:text-blue-600 truncate mt-0.5">${esc(l.name)}</a>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <a href="/property/${encodeURIComponent(l.slug)}" class="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-bold text-[11px]">查看页</a>
              <button type="button" data-del-listing="${esc(l.slug)}" class="px-2 py-1 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 text-[11px]">删</button>
            </div>
          </div>`);
      }
      for (const p of posts.slice(0, 4)) {
        rows.push(`
          <div class="rounded-2xl border border-slate-200 p-3 flex items-center justify-between gap-2.5">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5">
                <span class="px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 font-bold text-[10px]">📰 SEO 博客</span>
                <span class="text-[10px] text-slate-400">${esc(p.date)}</span>
              </div>
              <a href="/blog/${encodeURIComponent(p.slug)}" class="block font-bold text-ink hover:text-blue-600 truncate mt-0.5">${esc(p.titleZh || p.titleEn)}</a>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <a href="/blog/${encodeURIComponent(p.slug)}" class="px-2.5 py-1 rounded-lg bg-violet-600 text-white font-bold text-[11px]">阅读</a>
              <button type="button" data-del-blog="${esc(p.slug)}" class="px-2 py-1 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 text-[11px]">删</button>
            </div>
          </div>`);
      }
      liveFeedList.innerHTML = rows.join("");

      liveFeedList.querySelectorAll("[data-del-listing]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const slug = btn.getAttribute("data-del-listing");
          btn.disabled = true;
          await fetch(`/api/listings/${encodeURIComponent(slug)}`, { method: "DELETE" });
          refreshLiveFeed();
        });
      });
      liveFeedList.querySelectorAll("[data-del-blog]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const slug = btn.getAttribute("data-del-blog");
          btn.disabled = true;
          await fetch(`/api/blogs/${encodeURIComponent(slug)}`, { method: "DELETE" });
          refreshLiveFeed();
        });
      });
    } catch (err) {
      liveFeedList.innerHTML = `<div class="text-rose-500 text-center py-3">加载失败：${esc(err.message)}</div>`;
    }
  }

  async function checkTelegramStatus() {
    try {
      const res = await fetch("/api/telegram-setup?action=status", { cache: "no-store" });
      const data = await res.json();
      if (data.configured) {
        tgStatusBox.innerHTML = `✅ Bot 已连接：@${esc(data.botUsername || "bot")}<br/>Webhook：${esc(data.currentWebhook || "未注册")}`;
        tgRegisterBtn.disabled = false;
      } else {
        tgStatusBox.innerHTML = `⏳ 尚未配置 TELEGRAM_BOT_TOKEN<br/>Webhook 地址：${esc(data.webhookUrl)}`;
        tgRegisterBtn.disabled = false;
      }
    } catch (err) {
      tgStatusBox.textContent = `检查失败：${err.message}`;
    }
  }

  tgRegisterBtn?.addEventListener("click", async () => {
    tgRegisterBtn.disabled = true;
    tgRegisterBtn.textContent = "注册中...";
    try {
      const res = await fetch("/api/telegram-setup?action=register", { cache: "no-store" });
      const data = await res.json();
      tgStatusBox.textContent = JSON.stringify(data, null, 2);
    } catch (err) {
      tgStatusBox.textContent = `错误：${err.message}`;
    } finally {
      tgRegisterBtn.disabled = false;
      tgRegisterBtn.textContent = "一键注册 Telegram Webhook";
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text && !selectedFiles.length) return;

    const isBlogCmd = /^\/blog\b/i.test(text);
    const thumbHtml = selectedFiles.length
      ? `<div class="flex flex-wrap gap-1.5 mb-2">${selectedFiles
          .map((f) => `<img src="${URL.createObjectURL(f)}" class="w-16 h-16 rounded-lg object-cover border border-white" />`)
          .join("")}</div>`
      : "";
    addChatBubble("user", `${thumbHtml}<div>${esc(text || "（已上传实拍图）")}</div>`);

    const workingBubble = addChatBubble(
      "bot",
      `<div class="font-extrabold text-sky-700 text-xs mb-1">PrimeVerse Bot</div><div>${
        isBlogCmd
          ? "✍️ 收到 <code>/blog</code> 指令！AI 正在撰写中英双语怡保 SEO 文章并发布上线..."
          : "🤖 收到房源图文！AI 正在识别照片、解析价格/户型/地契并生成专属房源页..."
      }</div>`
    );

    sendBtn.disabled = true;
    sendBtn.textContent = "AI 处理中...";
    resetPipeline();
    pipelineBadge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-700";
    pipelineBadge.textContent = "运行中 Running...";
    setStepState(1, "active");

    try {
      if (isBlogCmd) {
        const topic = text.replace(/^\/blog\s*/i, "").trim();
        setStepState(1, "done");
        setStepState(2, "active");

        const res = await fetch("/api/generate-blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic, source: "web-demo" }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Blog generation failed");

        setStepState(2, "done");
        setStepState(3, "done");
        pipelineBadge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700";
        pipelineBadge.textContent = "✅ 已上线 Published";

        workingBubble.innerHTML = `
          <div class="font-extrabold text-emerald-700 text-xs mb-1">PrimeVerse Bot · ✅ 已自动发布</div>
          <div class="font-bold text-ink">${esc(data.post.titleZh || data.post.titleEn)}</div>
          <div class="text-xs text-slate-500 mt-0.5">${esc(data.post.titleEn)}</div>
          <a href="${esc(data.url)}" class="inline-flex items-center gap-1 mt-2.5 px-3 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-bold hover:bg-violet-700">
            打开完整 SEO 博客页 →
          </a>`;

        pipelineResult.classList.remove("hidden");
        pipelineResult.innerHTML = `
          <div class="text-xs font-extrabold text-emerald-800 mb-1">🎉 双语 SEO 博客已上线</div>
          <div class="text-xs text-slate-700 font-semibold">${esc(data.post.titleZh || data.post.titleEn)}</div>
          <div class="mt-2.5 flex gap-2">
            <a href="${esc(data.url)}" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">查看文章页 →</a>
            <a href="/blog" class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold">去博客中心</a>
          </div>`;
      } else {
        const fd = new FormData();
        fd.append("text", text);
        fd.append("source", "web-demo");
        selectedFiles.forEach((f) => fd.append("photos", f));

        setTimeout(() => {
          setStepState(1, "done");
          setStepState(2, "active");
        }, 700);

        const res = await fetch("/api/ingest-property", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Property ingestion failed");

        setStepState(1, "done");
        setStepState(2, "done");
        setStepState(3, "done");
        pipelineBadge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700";
        pipelineBadge.textContent = "✅ 已上架 Live";

        const l = data.listing;
        workingBubble.innerHTML = `
          <div class="font-extrabold text-emerald-700 text-xs mb-1">PrimeVerse Bot · ✅ 房源已自动上架！</div>
          <div class="font-extrabold text-ink">🏠 ${esc(l.name)}</div>
          <div class="text-xs text-slate-600 mt-1 space-y-0.5">
            <div>📍 区域：${esc(l.area)}</div>
            <div>💰 价格：RM ${Math.round(l.priceFrom).toLocaleString("en-US")} (${esc(l.tenure)})</div>
            <div>📐 规格：${esc(l.bedsSummary)} · ${esc(l.sqftSummary)}</div>
          </div>
          <div class="mt-2.5 flex flex-wrap gap-2">
            <a href="${esc(data.url)}" class="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700">打开专属房源页 →</a>
            <a href="/" class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200">去官网首页看卡片 &amp; 地图</a>
          </div>`;

        pipelineResult.classList.remove("hidden");
        pipelineResult.innerHTML = `
          <div class="text-xs font-extrabold text-emerald-800 mb-1">🎉 AI 解析成功并写入实时房源库</div>
          <div class="text-xs text-slate-700"><strong>${esc(l.name)}</strong> · ${esc(l.area)} · RM ${Math.round(l.priceFrom).toLocaleString("en-US")}</div>
          <div class="text-[11px] text-slate-500 mt-1">已保存 ${data.photoCount || 0} 张实拍图，自动生成双语介绍、优缺点、FAQ 与 MapLibre 坐标。</div>
          <div class="mt-3 flex flex-wrap gap-2">
            <a href="${esc(data.url)}" class="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">查看完整房源页 →</a>
            <a href="/" class="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold">返回官网首页</a>
          </div>`;
      }

      msgInput.value = "";
      selectedFiles = [];
      photoInput.value = "";
      renderSelectedPhotos();
      refreshLiveFeed();
    } catch (err) {
      pipelineBadge.className = "text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700";
      pipelineBadge.textContent = "⚠️ 出错";
      workingBubble.innerHTML = `<div class="font-extrabold text-rose-600 text-xs mb-1">PrimeVerse Bot</div><div>⚠️ 处理失败：${esc(err.message)}</div>`;
    } finally {
      sendBtn.disabled = false;
      sendBtn.innerHTML = `<span>发送上架</span><span>✈️</span>`;
    }
  });

  document.getElementById("refresh-feed-btn")?.addEventListener("click", refreshLiveFeed);
  refreshLiveFeed();
  checkTelegramStatus();
})();
