(function () {
  const DATA = window.APP_DATA || {};
  const C = window.PVConcierge;
  let lang = localStorage.getItem("pv_lang") || "en";
  let currentProperty = null;
  let allProperties = [];
  let galleryIdx = 0;
  let mapInstance = null;

  function normImg(src) {
    if (!src) return "/images/botani-exterior.jpg";
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) return src;
    return "/" + src.replace(/^\.\//, "");
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtRM(n) {
    return "RM " + Math.round(Number(n) || 0).toLocaleString("en-US");
  }

  function getSlugFromUrl() {
    const params = new URLSearchParams(location.search);
    if (params.get("slug")) return params.get("slug").trim();
    if (params.get("id")) return params.get("id").trim();
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts[0] === "property" && parts[1]) return decodeURIComponent(parts[1]);
    return "";
  }

  function calcMonthly(loanAmt, ratePct, years) {
    const r = ratePct / 100 / 12;
    const n = years * 12;
    if (r <= 0 || n <= 0) return loanAmt / Math.max(1, n);
    return (loanAmt * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }

  function calcMotStampDuty(price) {
    let duty = 0;
    const t1 = Math.min(price, 100000);
    duty += t1 * 0.01;
    if (price > 100000) duty += Math.min(price - 100000, 400000) * 0.02;
    if (price > 500000) duty += Math.min(price - 500000, 500000) * 0.03;
    if (price > 1000000) duty += (price - 1000000) * 0.04;
    return Math.round(duty);
  }

  function injectJsonLd(p) {
    const existing = document.getElementById("prop-jsonld");
    if (existing) existing.remove();
    const script = document.createElement("script");
    script.id = "prop-jsonld";
    script.type = "application/ld+json";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "RealEstateListing",
      name: p.name,
      description: p.seoDescription || p.summaryEn,
      url: location.href,
      image: (p.images || []).map((i) => location.origin + normImg(i)),
      offers: {
        "@type": "Offer",
        priceCurrency: "MYR",
        price: p.priceFrom,
        availability: "https://schema.org/InStock",
      },
      address: {
        "@type": "PostalAddress",
        addressLocality: p.area || "Ipoh",
        addressRegion: "Perak",
        addressCountry: "MY",
      },
    });
    document.head.appendChild(script);
  }

  function updateSeoHead(p) {
    document.title = p.seoTitle || `${p.name} | ${fmtRM(p.priceFrom)} | PrimeVerse Ipoh Realty`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", p.seoDescription || p.summaryEn || p.name);
    injectJsonLd(p);
  }

  function setLangButtons() {
    const enBtn = document.getElementById("prop-lang-en");
    const zhBtn = document.getElementById("prop-lang-zh");
    if (!enBtn || !zhBtn) return;
    if (lang === "zh") {
      zhBtn.className = "px-2 py-1 rounded-md bg-white text-ink shadow-sm";
      enBtn.className = "px-2 py-1 rounded-md text-slate-500";
    } else {
      enBtn.className = "px-2 py-1 rounded-md bg-white text-ink shadow-sm";
      zhBtn.className = "px-2 py-1 rounded-md text-slate-500";
    }
  }

  function openLightbox(idx) {
    if (!currentProperty) return;
    const imgs = (currentProperty.images || []).map(normImg);
    if (!imgs.length) return;
    galleryIdx = (idx + imgs.length) % imgs.length;
    document.getElementById("lb-img").src = imgs[galleryIdx];
    document.getElementById("lb-counter").textContent = `${galleryIdx + 1} / ${imgs.length}`;
    document.getElementById("prop-lightbox").classList.remove("hidden");
  }

  function closeLightbox() {
    document.getElementById("prop-lightbox").classList.add("hidden");
  }

  function copyShareLink(btnEl) {
    const url = location.href;
    navigator.clipboard?.writeText(url).catch(() => {});
    if (btnEl) {
      const orig = btnEl.textContent;
      btnEl.textContent = lang === "zh" ? "✓ 已复制链接" : "✓ Link Copied";
      setTimeout(() => {
        btnEl.textContent = orig;
      }, 2000);
    }
  }

  function initPropertyMap(p) {
    const mapEl = document.getElementById("prop-detail-map");
    if (!mapEl || typeof maplibregl === "undefined") return;
    if (mapInstance) {
      mapInstance.remove();
      mapInstance = null;
    }
    const coords = Array.isArray(p.coords) && p.coords.length === 2 ? p.coords : [4.5975, 101.0901];
    mapInstance = new maplibregl.Map({
      container: mapEl,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [coords[1], coords[0]],
      zoom: 14,
      attributionControl: true,
    });
    mapInstance.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const markerEl = document.createElement("div");
    markerEl.className = "px-3 py-1.5 rounded-full bg-blue-600 text-white text-xs font-extrabold shadow-lg border-2 border-white whitespace-nowrap";
    markerEl.textContent = fmtRM(p.priceFrom);
    new maplibregl.Marker({ element: markerEl })
      .setLngLat([coords[1], coords[0]])
      .addTo(mapInstance);
  }

  function bindLoanCalculator(p, agent) {
    const dpSlider = document.getElementById("calc-dp-slider");
    const yrsSelect = document.getElementById("calc-yrs-select");
    const rateInput = document.getElementById("calc-rate-input");
    const outMonthly = document.getElementById("calc-out-monthly");
    const outIncome = document.getElementById("calc-out-income");
    const outMot = document.getElementById("calc-out-mot");
    const outDpLabel = document.getElementById("calc-dp-label");
    const waLoanBtn = document.getElementById("calc-wa-btn");

    if (!dpSlider) return;

    function recalc() {
      const dpPct = Number(dpSlider.value) || 10;
      const years = Number(yrsSelect.value) || 35;
      const rate = Number(rateInput.value) || 4.0;
      const downpayment = Math.round(p.priceFrom * (dpPct / 100));
      const loanAmt = p.priceFrom - downpayment;
      const monthly = Math.round(calcMonthly(loanAmt, rate, years));
      const minIncome = Math.round(monthly / 0.65);
      const mot = calcMotStampDuty(p.priceFrom);

      outDpLabel.textContent = `${dpPct}% (${fmtRM(downpayment)})`;
      outMonthly.textContent = `${fmtRM(monthly)} / mo`;
      outIncome.textContent = `${fmtRM(minIncome)} / mo`;
      outMot.textContent = fmtRM(mot);

      const msg =
        lang === "zh"
          ? `你好，我想了解 ${p.nameZh || p.name} (${fmtRM(p.priceFrom)})，预算头期 ${dpPct}%、贷款 ${years} 年（估算月供 ${fmtRM(monthly)}），请协助安排看房与银行估价。链接：${location.href}`
          : `Hi! I'm interested in ${p.name} (${fmtRM(p.priceFrom)}). Estimated ${100 - dpPct}% loan over ${years} yrs (~${fmtRM(monthly)}/mo). Could you share bank valuation & viewing slots? Link: ${location.href}`;
      if (waLoanBtn && C) waLoanBtn.href = C.buildWhatsAppUrl(msg, agent);
    }

    dpSlider.addEventListener("input", recalc);
    yrsSelect.addEventListener("change", recalc);
    rateInput.addEventListener("input", recalc);
    recalc();
  }

  function renderProperty() {
    const root = document.getElementById("property-root");
    const p = currentProperty;
    if (!p) {
      root.innerHTML = `
        <div class="max-w-xl mx-auto my-16 bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-sm">
          <div class="text-4xl mb-3">🏡</div>
          <h1 class="text-xl font-extrabold text-ink mb-2">${lang === "zh" ? "找不到这套房源" : "Property Not Found"}</h1>
          <p class="text-sm text-slate-500 mb-6">${lang === "zh" ? "该房源可能已下架或链接有误。" : "This listing may have been removed or the URL is incorrect."}</p>
          <a href="/" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700">${lang === "zh" ? "返回全部怡保房源" : "Back to All Ipoh Homes"}</a>
        </div>`;
      return;
    }

    const isZh = lang === "zh";
    const imgs = (p.images && p.images.length ? p.images : ["/images/botani-exterior.jpg"]).map(normImg);
    const agent = (DATA.agents || []).find((a) => a.id === p.specialistId) || (DATA.agents || [])[0] || {
      name: "Jason Leong",
      roleEn: "Ipoh Subsale Specialist",
      roleZh: "怡保二手房主理顾问",
      renCode: "REN 39412",
      initials: "JL",
    };

    const title = isZh ? p.nameZh || p.name : p.name;
    const summary = isZh ? p.summaryZh || p.summaryEn : p.summaryEn || p.summaryZh;
    const pros = isZh ? p.prosZh || p.prosEn || [] : p.prosEn || p.prosZh || [];
    const cons = isZh ? p.consZh || p.consEn || [] : p.consEn || p.consZh || [];
    const badge = isZh ? p.badgeZh || p.badgeEn : p.badgeEn || p.badgeZh;
    const priceDisplay =
      p.priceTo && p.priceTo > p.priceFrom
        ? `${fmtRM(p.priceFrom)} – ${fmtRM(p.priceTo)}`
        : fmtRM(p.priceFrom);

    const waMsg = isZh
      ? `你好 ${agent.name}，我对这套怡保房源很感兴趣：${title}（${p.area} · ${fmtRM(p.priceFrom)}），请问还可以安排看房吗？链接：${location.href}`
      : `Hi ${agent.name}, I'd like to enquire about ${title} (${p.area} · ${fmtRM(p.priceFrom)}). Is it still available for viewing? Link: ${location.href}`;
    const waUrl = C ? C.buildWhatsAppUrl(waMsg, agent) : "#";

    const headerWa = document.getElementById("header-wa-btn");
    const mobileWa = document.getElementById("mobile-wa-btn");
    const mobilePrice = document.getElementById("mobile-cta-price");
    if (headerWa) headerWa.href = waUrl;
    if (mobileWa) mobileWa.href = waUrl;
    if (mobilePrice) mobilePrice.textContent = fmtRM(p.priceFrom);

    const related = allProperties.filter((x) => x.id !== p.id).slice(0, 3);

    root.innerHTML = `
      <!-- Breadcrumb & Source Tag -->
      <div class="flex flex-wrap items-center justify-between gap-2 mb-4 text-xs text-slate-500">
        <div class="flex items-center gap-1.5 min-w-0 truncate">
          <a href="/" class="hover:text-blue-600 font-semibold">${isZh ? "首页" : "Home"}</a>
          <span>/</span>
          <a href="/?area=${encodeURIComponent(p.area)}" class="hover:text-blue-600 font-semibold">${esc(p.area)}</a>
          <span>/</span>
          <span class="text-slate-700 font-semibold truncate">${esc(title)}</span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${
            p.isLiveAI
              ? `<span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 border border-sky-200 font-bold text-[11px]">
                  <span>✈️</span>
                  <span>${p.source === "telegram" ? (isZh ? "Telegram AI 自动上架" : "Auto-Listed via Telegram AI") : (isZh ? "AI 自动解析上架" : "AI Auto-Listed")}</span>
                </span>`
              : ""
          }
          <button id="top-share-btn" type="button" class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs">
            ${isZh ? "复制房源链接" : "Copy Link"}
          </button>
        </div>
      </div>

      <!-- Photo Gallery Grid -->
      <section class="mb-6">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-2.5 rounded-3xl overflow-hidden bg-slate-200">
          <div class="${imgs.length > 1 ? "md:col-span-3" : "md:col-span-4"} relative aspect-[16/10] md:aspect-[16/9] bg-slate-900 cursor-pointer group overflow-hidden" data-lb="0">
            <img id="main-gallery-img" src="${esc(imgs[0])}" alt="${esc(title)}" class="w-full h-full object-cover group-hover:scale-[1.02] transition duration-500" />
            <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
              <span class="px-3 py-1 rounded-full bg-slate-900/80 text-white text-xs font-bold backdrop-blur">${esc(badge)}</span>
              <span class="px-2.5 py-1 rounded-full bg-emerald-600/90 text-white text-xs font-bold">${esc(p.tenure)}</span>
            </div>
            <button type="button" data-lb="0" class="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-white/90 text-ink text-xs font-bold shadow">
              📷 ${imgs.length} ${isZh ? "张实拍图 · 点击放大" : "Photos · View Gallery"}
            </button>
          </div>
          ${
            imgs.length > 1
              ? `<div class="grid grid-cols-3 md:grid-cols-1 gap-2.5 bg-slate-50 md:bg-transparent">
                  ${imgs
                    .slice(1, 4)
                    .map(
                      (img, i) => `
                    <button type="button" data-lb="${i + 1}" class="relative aspect-[4/3] md:aspect-auto md:h-full overflow-hidden bg-slate-900 group">
                      <img src="${esc(img)}" alt="Photo ${i + 2}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                      ${
                        i === 2 && imgs.length > 4
                          ? `<span class="absolute inset-0 bg-slate-900/55 text-white font-extrabold text-sm flex items-center justify-center">+${imgs.length - 4}</span>`
                          : ""
                      }
                    </button>`
                    )
                    .join("")}
                </div>`
              : ""
          }
        </div>
      </section>

      <!-- Main 2-Column Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Left 8 cols -->
        <div class="lg:col-span-8 space-y-6 min-w-0">
          <!-- Title & Price Summary Card -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-7 shadow-sm">
            <div class="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-100">
              <div class="min-w-0">
                <div class="text-xs font-bold text-blue-600 uppercase tracking-wider mb-1">${esc(p.area)} · ${esc(p.category)}</div>
                <h1 class="text-2xl sm:text-3xl font-extrabold text-ink leading-tight">${esc(title)}</h1>
                <p class="text-sm text-slate-500 mt-1.5">📍 ${esc(p.landmark || p.amenityDrive)}</p>
              </div>
              <div class="sm:text-right shrink-0">
                <div class="text-xs font-semibold text-slate-500">${isZh ? "挂牌参考价" : "Asking Price"}</div>
                <div class="text-2xl sm:text-3xl font-extrabold text-blue-700">${esc(priceDisplay)}</div>
                <div class="text-xs font-semibold text-slate-500 mt-0.5">~RM ${esc(p.psfAvg)} psf · ${isZh ? "租金回酬" : "Est. Yield"} ${esc(p.rentalYield)}%</div>
              </div>
            </div>

            <!-- Key Specs Grid -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                <div class="text-[11px] font-semibold text-slate-500">${isZh ? "户型" : "Layout"}</div>
                <div class="text-sm font-extrabold text-ink mt-0.5">${esc(p.bedsSummary)}</div>
              </div>
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                <div class="text-[11px] font-semibold text-slate-500">${isZh ? "面积尺寸" : "Size"}</div>
                <div class="text-sm font-extrabold text-ink mt-0.5">${esc(p.sqftSummary)}</div>
              </div>
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                <div class="text-[11px] font-semibold text-slate-500">${isZh ? "地契类型" : "Tenure"}</div>
                <div class="text-sm font-extrabold text-ink mt-0.5">${esc(p.tenure)}</div>
              </div>
              <div class="rounded-2xl bg-slate-50 border border-slate-100 p-3">
                <div class="text-[11px] font-semibold text-slate-500">${isZh ? "管理/保安费" : "Maintenance"}</div>
                <div class="text-sm font-extrabold text-ink mt-0.5">${esc(p.maintenanceLabel)}</div>
              </div>
            </div>

            <!-- Description -->
            <div class="mt-6">
              <h2 class="text-base font-extrabold text-ink mb-2">${isZh ? "房源详细介绍" : "Property Overview"}</h2>
              <p class="text-sm sm:text-[15px] text-slate-600 leading-relaxed">${esc(summary)}</p>
            </div>
          </div>

          <!-- Pros & Honest Inspection Notes -->
          ${
            pros.length || cons.length
              ? `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div class="bg-white rounded-3xl border border-emerald-200/70 p-5 shadow-sm">
                    <h3 class="text-sm font-extrabold text-emerald-800 mb-3">✓ ${isZh ? "核心买点" : "Key Highlights"}</h3>
                    <ul class="space-y-2 text-sm text-slate-600">
                      ${pros.map((item) => `<li class="flex gap-2"><span class="text-emerald-600 font-bold">•</span><span>${esc(item)}</span></li>`).join("")}
                    </ul>
                  </div>
                  <div class="bg-white rounded-3xl border border-amber-200/70 p-5 shadow-sm">
                    <h3 class="text-sm font-extrabold text-amber-800 mb-3">! ${isZh ? "看房实勘提醒" : "Honest Subsale Notes"}</h3>
                    <ul class="space-y-2 text-sm text-slate-600">
                      ${cons.map((item) => `<li class="flex gap-2"><span class="text-amber-600 font-bold">•</span><span>${esc(item)}</span></li>`).join("")}
                    </ul>
                  </div>
                </div>`
              : ""
          }

          <!-- Available Units -->
          ${
            p.verifiedUnits && p.verifiedUnits.length
              ? `<div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
                  <h2 class="text-base font-extrabold text-ink mb-3">${isZh ? "核验单位列表" : "Verified Unit Details"}</h2>
                  <div class="space-y-3">
                    ${p.verifiedUnits
                      .map((u) => {
                        const unitWa = C
                          ? C.buildWhatsAppUrl(
                              isZh
                                ? `你好，我想查询单位 ${u.code}（${title} · ${fmtRM(u.price)}），请发更多资料。${location.href}`
                                : `Hi, I'd like details for unit ${u.code} at ${title} (${fmtRM(u.price)}). ${location.href}`,
                              agent
                            )
                          : "#";
                        return `
                        <div class="rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div class="min-w-0">
                            <div class="flex flex-wrap items-center gap-2">
                              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-mono text-[11px] font-bold">${esc(u.code)}</span>
                              <span class="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">${esc(isZh ? u.tagZh || u.tagEn : u.tagEn)}</span>
                            </div>
                            <div class="font-bold text-sm text-ink mt-1.5">${esc(u.level)}</div>
                            <div class="text-xs text-slate-500 mt-0.5">${esc(u.layout)} · ${esc(u.furnishing)}</div>
                          </div>
                          <div class="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                            <div class="text-lg font-extrabold text-blue-700">${fmtRM(u.price)}</div>
                            <a href="${unitWa}" class="btn-whatsapp px-3.5 py-1.5 rounded-xl text-xs font-bold">${isZh ? "问这套房" : "Enquire Unit"}</a>
                          </div>
                        </div>`;
                      })
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          <!-- Interactive Ipoh Location Map -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div>
                <h2 class="text-base font-extrabold text-ink">${isZh ? "怡保地理位置地图" : "Ipoh Neighbourhood Map"}</h2>
                <p class="text-xs text-slate-500">${esc(p.amenityDrive || p.landmark)}</p>
              </div>
              <span class="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">${esc(p.area)}</span>
            </div>
            <div id="prop-detail-map" class="w-full h-72 sm:h-80 rounded-2xl overflow-hidden border border-slate-200"></div>
          </div>

          <!-- FAQs -->
          ${
            p.faqs && p.faqs.length
              ? `<div class="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-sm">
                  <h2 class="text-base font-extrabold text-ink mb-3">${isZh ? "常见买房问答" : "Frequently Asked Questions"}</h2>
                  <div class="space-y-3">
                    ${p.faqs
                      .map(
                        (f) => `
                      <details class="group rounded-2xl border border-slate-200 p-4" open>
                        <summary class="font-bold text-sm text-ink cursor-pointer list-none flex items-center justify-between gap-2">
                          <span>${esc(isZh ? f.qZh || f.qEn : f.qEn)}</span>
                          <span class="text-slate-400 group-open:rotate-180 transition">▾</span>
                        </summary>
                        <p class="text-sm text-slate-600 mt-2 leading-relaxed">${esc(isZh ? f.aZh || f.aEn : f.aEn)}</p>
                      </details>`
                      )
                      .join("")}
                  </div>
                </div>`
              : ""
          }
        </div>

        <!-- Right 4 cols: Sticky Specialist & Pre-Filled DSR Calculator -->
        <aside class="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <!-- Agent Card -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
            <div class="flex items-center gap-3 mb-4">
              <div class="w-12 h-12 rounded-2xl bg-gradient-to-br ${esc(agent.avatarBg || "from-blue-600 to-indigo-700")} text-white font-extrabold flex items-center justify-center text-base shrink-0">
                ${esc(agent.initials || "PV")}
              </div>
              <div class="min-w-0">
                <div class="font-extrabold text-sm text-ink truncate">${esc(agent.name)}</div>
                <div class="text-xs text-slate-500 truncate">${esc(isZh ? agent.roleZh || agent.roleEn : agent.roleEn)}</div>
                <div class="text-[11px] font-semibold text-emerald-700 mt-0.5">${esc(agent.renCode || "Licensed REN")} · ${isZh ? "直连屋主钥匙" : "Direct Viewing Keys"}</div>
              </div>
            </div>
            <a href="${waUrl}" class="btn-whatsapp w-full py-3 rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm">
              <span>${isZh ? "WhatsApp 预约看房 / 查估价" : "WhatsApp for Viewing & Valuation"}</span>
            </a>
            <button id="side-share-btn" type="button" class="mt-2.5 w-full py-2.5 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700">
              🔗 ${isZh ? "分享这套房源专属链接" : "Copy Dedicated Property Link"}
            </button>
          </div>

          <!-- Pre-filled Loan & DSR Calculator -->
          <div class="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-sm">
            <div class="text-[11px] font-bold text-blue-600 uppercase tracking-wider">${isZh ? "专属贷款试算" : "Instant Loan & DSR Check"}</div>
            <h3 class="text-base font-extrabold text-ink mt-0.5 mb-4">${isZh ? "买下这套房每月供多少？" : "Estimate Monthly Repayment"}</h3>

            <div class="space-y-3 text-xs">
              <div>
                <div class="flex justify-between font-semibold text-slate-600 mb-1">
                  <span>${isZh ? "头期比例 (Downpayment)" : "Downpayment"}</span>
                  <span id="calc-dp-label" class="font-bold text-ink">10%</span>
                </div>
                <input id="calc-dp-slider" type="range" min="10" max="40" step="5" value="10" class="w-full accent-blue-600" />
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block font-semibold text-slate-600 mb-1">${isZh ? "贷款年限" : "Tenure"}</label>
                  <select id="calc-yrs-select" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-ink">
                    <option value="35" selected>35 yrs</option>
                    <option value="30">30 yrs</option>
                    <option value="25">25 yrs</option>
                    <option value="20">20 yrs</option>
                  </select>
                </div>
                <div>
                  <label class="block font-semibold text-slate-600 mb-1">${isZh ? "参考利率 (%)" : "Interest (%)"}</label>
                  <input id="calc-rate-input" type="number" step="0.1" min="2.5" max="6.5" value="4.0" class="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-bold text-ink" />
                </div>
              </div>

              <div class="rounded-2xl bg-slate-900 text-white p-4 space-y-2.5 mt-3">
                <div class="flex justify-between items-baseline">
                  <span class="text-slate-300">${isZh ? "估算月供" : "Est. Monthly"}</span>
                  <span id="calc-out-monthly" class="text-lg font-extrabold text-white">—</span>
                </div>
                <div class="flex justify-between items-baseline text-[11px] border-t border-white/10 pt-2">
                  <span class="text-slate-400">${isZh ? "建议家庭净月入 (65% DSR)" : "Suggested Income (65% DSR)"}</span>
                  <span id="calc-out-income" class="font-bold text-emerald-400">—</span>
                </div>
                <div class="flex justify-between items-baseline text-[11px]">
                  <span class="text-slate-400">${isZh ? "估算 MOT 印花税" : "Est. MOT Stamp Duty"}</span>
                  <span id="calc-out-mot" class="font-bold text-amber-300">—</span>
                </div>
              </div>

              <a id="calc-wa-btn" href="${waUrl}" class="block text-center w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition">
                ${isZh ? "把试算结果发给顾问查银行估价 →" : "Send Breakdown for Free Bank Valuation →"}
              </a>
            </div>
          </div>
        </aside>
      </div>

      <!-- Related Homes -->
      ${
        related.length
          ? `<section class="mt-10 pt-8 border-t border-slate-200">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-lg font-extrabold text-ink">${isZh ? "更多怡保精选房源" : "More Verified Ipoh Homes"}</h2>
                <a href="/" class="text-xs font-bold text-blue-600 hover:underline">${isZh ? "查看全部 →" : "View all →"}</a>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                ${related
                  .map(
                    (r) => `
                  <a href="/property/${encodeURIComponent(r.slug || r.id)}" class="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:shadow-md transition flex flex-col">
                    <div class="aspect-[16/10] bg-slate-100 overflow-hidden">
                      <img src="${esc(normImg((r.images || [])[0]))}" alt="${esc(r.name)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                    </div>
                    <div class="p-4 flex-1 flex flex-col">
                      <div class="text-[11px] font-bold text-blue-600">${esc(r.area)} · ${esc(r.tenure)}</div>
                      <div class="font-extrabold text-sm text-ink mt-0.5 line-clamp-2">${esc(isZh ? r.nameZh || r.name : r.name)}</div>
                      <div class="mt-auto pt-2 text-base font-extrabold text-slate-900">${fmtRM(r.priceFrom)}</div>
                    </div>
                  </a>`
                  )
                  .join("")}
              </div>
            </section>`
          : ""
      }
    `;

    // Wire events
    root.querySelectorAll("[data-lb]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        openLightbox(Number(el.getAttribute("data-lb")) || 0);
      });
    });

    const topShare = document.getElementById("top-share-btn");
    const sideShare = document.getElementById("side-share-btn");
    const mobShare = document.getElementById("mobile-share-btn");
    if (topShare) topShare.addEventListener("click", () => copyShareLink(topShare));
    if (sideShare) sideShare.addEventListener("click", () => copyShareLink(sideShare));
    if (mobShare) mobShare.addEventListener("click", () => copyShareLink(mobShare));

    initPropertyMap(p);
    bindLoanCalculator(p, agent);
    updateSeoHead(p);
  }

  async function boot() {
    setLangButtons();
    document.getElementById("prop-lang-en")?.addEventListener("click", () => {
      lang = "en";
      localStorage.setItem("pv_lang", "en");
      setLangButtons();
      renderProperty();
    });
    document.getElementById("prop-lang-zh")?.addEventListener("click", () => {
      lang = "zh";
      localStorage.setItem("pv_lang", "zh");
      setLangButtons();
      renderProperty();
    });

    document.getElementById("lb-close")?.addEventListener("click", closeLightbox);
    document.getElementById("lb-prev")?.addEventListener("click", () => openLightbox(galleryIdx - 1));
    document.getElementById("lb-next")?.addEventListener("click", () => openLightbox(galleryIdx + 1));
    document.getElementById("prop-lightbox")?.addEventListener("click", (e) => {
      if (e.target.id === "prop-lightbox") closeLightbox();
    });

    const slug = getSlugFromUrl();
    const staticProjects = (DATA.projects || []).map((p) => ({ ...p, slug: p.slug || p.id }));
    let dynamicListings = [];
    try {
      const res = await fetch("/api/listings", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.listings)) dynamicListings = json.listings;
      }
    } catch (_) {}

    allProperties = [...dynamicListings, ...staticProjects];
    currentProperty = allProperties.find((p) => p.slug === slug || p.id === slug) || null;

    if (!currentProperty && slug) {
      try {
        const r = await fetch(`/api/listings/${encodeURIComponent(slug)}`, { cache: "no-store" });
        if (r.ok) {
          const j = await r.json();
          if (j.listing) currentProperty = j.listing;
        }
      } catch (_) {}
    }

    if (!currentProperty && !slug && allProperties.length) {
      currentProperty = allProperties[0];
    }

    renderProperty();
  }

  boot();
})();
