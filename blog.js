(function () {
  const DATA = window.APP_DATA || {};
  const C = window.PVConcierge;
  let lang = localStorage.getItem("pv_lang") || "en";
  let selectedCat = "ALL";
  let allPosts = [];

  const SEED_BLOGS = [
    {
      id: "best-ipoh-areas-2026",
      slug: "best-ipoh-areas-2026",
      categoryEn: "Area Guide",
      categoryZh: "社区指南",
      readTime: "4 min read",
      date: "Nov 2026",
      image: "/images/botani-exterior.jpg",
      titleEn: "Top 5 Subsale Neighbourhoods in Ipoh for Families & Retirees (2026 Price Guide)",
      titleZh: "2026 怡保最值得买的 5 大二手房社区（价格与回报全解析）",
      excerptEn: "Compare Bandar Seri Botani, Canning Garden, Tiger Lane, Meru Desa Park, and Station 18 by price range, school access, and resale demand.",
      excerptZh: "一次对比翠林城 Botani、桂和园 Canning Garden、Tiger Lane、Meru Desa Park 与 Station 18 的房价区间与配套。",
      bodyEn: `
        <p>When shopping for a subsale home in Ipoh, location determines both daily convenience and long-term resale value. Here is how the top 5 residential pockets compare in 2026:</p>
        <h4>1. Bandar Seri Botani (RM 480k – RM 680k)</h4>
        <p>Ipoh South's most active family township. Buyers love the 24-hour guarded lanes, Eco Park, private hospital, and immediate access to SJK(C) Bandar Seri Botani and international schools.</p>
        <h4>2. Canning Garden &amp; Ipoh Garden East (RM 450k – RM 750k)</h4>
        <p>Central, mature, and walkable to AEON Kinta City, Pantai Hospital, and Ipoh's best eateries. Refurbished freehold terraces here sell quickly.</p>
        <h4>3. Tiger Lane / Thompson (RM 510k – RM 890k for Condos)</h4>
        <p>Prestigious freehold condos like Upper East attract doctors, business owners, and downsizers looking for strict security near Royal Perak Golf Club.</p>
        <h4>4. Meru Desa Park &amp; Meru Valley (RM 365k – RM 850k)</h4>
        <p>Perfect for families attending Tenby International School or retirees wanting tranquil golf-course greenery right beside the North-South Highway.</p>
        <h4>5. Station 18 / Pasir Puteh (RM 320k – RM 450k)</h4>
        <p>High convenience around AEON Station 18 and Lotus's, offering Ipoh's best entry-level freehold homes for young couples.</p>
      `,
      bodyZh: `
        <p>在怡保买二手房（Subsale），选对生活圈决定了居住体验和未来的转手保值能力。以下是 2026 年怡保最受欢迎的 5 个核心社区对比：</p>
        <h4>1. Bandar Seri Botani 翠林城（约 RM48万 – RM68万）</h4>
        <p>怡保南区最具活力的生态围篱大城，自带公园、私立医院与华小/国际学校，双层排屋换房刚需极旺。</p>
        <h4>2. 桂和园 Canning Garden &amp; Ipoh Garden East（约 RM45万 – RM75万）</h4>
        <p>老字号美食与医疗中心集中地，3 分钟可达 AEON Kinta City 与班台医院，翻新后的永久地契排屋保值力顶尖。</p>
        <h4>3. Tiger Lane 老虎巷（公寓约 RM51万 – RM89万）</h4>
        <p>传统高尚名门区，低密度豪华公寓如 Upper East 深受医生、企业主及注重安保的改善买家青睐。</p>
        <h4>4. Meru Desa Park &amp; Meru Valley（约 RM36.5万 – RM85万）</h4>
        <p>紧邻 Tenby 国际学校、高尔夫球场与南北大道出口，适合注重清幽环境与跨州出行的家庭。</p>
        <h4>5. Station 18 上环十八（约 RM32万 – RM45万）</h4>
        <p>商业配套齐全，RM33万左右即可入手带泳池设施的三房永久地契公寓，首购门槛最低。</p>
      `,
      seoKeywords: ["Ipoh subsale property", "Bandar Seri Botani house price", "Canning Garden terrace", "Ipoh real estate 2026"],
    },
    {
      id: "botani-vs-meru",
      slug: "botani-vs-meru",
      categoryEn: "Comparison",
      categoryZh: "社区横评",
      readTime: "3 min read",
      date: "Nov 2026",
      image: "/images/meru-superlink.jpg",
      titleEn: "Bandar Seri Botani vs Meru Desa Park: Which Guarded Township Fits You?",
      titleZh: "Botani 翠林城 vs Meru Desa Park：怡保两大围篱排屋区怎么选？",
      excerptEn: "Both offer modern 24-hour guarded terraces around RM 530k–RM 630k, but serve completely different daily commutes and school needs.",
      excerptZh: "两区预算都在 RM53万–RM63万左右，同样主打保安围篱社区，但学区、交通与周边商圈差异很大。",
      bodyEn: `
        <p>Homebuyers comparing guarded double-storey terraces in Ipoh almost always narrow down to <strong>Bandar Seri Botani (South)</strong> and <strong>Meru Desa Park (North)</strong>.</p>
        <ul>
          <li><strong>Choose Bandar Seri Botani</strong> if you want bustling Chinese eateries, Chinese primary school (SJK(C) Botani), and quick access to Station 18 / Simpang Pulai toll.</li>
          <li><strong>Choose Meru Desa Park</strong> if your children attend Tenby International School, you work near government/Meru hubs, or you travel frequently via the North-South Highway northwards.</li>
        </ul>
        <p>In terms of entry price, Botani 20'x70' terraces generally start around RM520k–RM550k, while Meru Desa Park's larger 24'x75' superlinks typically trade around RM590k–RM650k.</p>
      `,
      bodyZh: `
        <p>在怡保寻找 RM50万–RM65万保安围篱双层排屋的买家，最后往往都会在南区的 <strong>Bandar Seri Botani</strong> 和北区的 <strong>Meru Desa Park</strong> 之间二选一。</p>
        <ul>
          <li><strong>选 Botani 翠林城：</strong> 华人餐饮生活氛围浓厚，自带大型公园与翠林城华小，往新邦波赖收费站与南区商场极为方便。</li>
          <li><strong>选 Meru Desa Park：</strong> 孩子就读 Tenby 国际学校或经常跑南北大道北上南下，且偏爱 24'x75' 更大面宽超排与会所设施。</li>
        </ul>
        <p>预算上，Botani 20'x70' 精装二手多在 RM52万–RM55万区间；Meru Desa Park 24'x75' 超排则约 RM59万–RM65万。</p>
      `,
      seoKeywords: ["Bandar Seri Botani vs Meru", "Ipoh guarded terrace", "Tenby Ipoh housing"],
    },
    {
      id: "ipoh-subsale-buying-checklist",
      slug: "ipoh-subsale-buying-checklist",
      categoryEn: "Buyer Tips",
      categoryZh: "买房干货",
      readTime: "5 min read",
      date: "Oct 2026",
      image: "/images/canning-terrace.jpg",
      titleEn: "Complete Guide to Buying a Subsale House in Ipoh: Valuation, DSR & Legal Fees",
      titleZh: "怡保买二手房（Subsale）完整攻略：银行估价、DSR 薪水门槛与印花税怎么算？",
      excerptEn: "Avoid cash top-up surprises! Learn how to check bank valuation before paying earnest deposit and estimate your MOT & lawyer fees.",
      excerptZh: "下订前先查银行估价才不会多掏现金！带你搞懂怡保 RM35万–RM55万房子需要多少头期、律师费与月薪条件。",
      bodyEn: `
        <p>Unlike buying a brand-new developer project, subsale purchases require checking three critical numbers before signing the booking form:</p>
        <h4>1. Bank Valuation Check</h4>
        <p>Always ask your Ipoh agent to verify the indicative bank valuation with at least two banks. If a house is priced at RM550,000 but valued at RM500,000, the 90% loan only covers RM450,000 (meaning RM100,000 downpayment instead of RM55,000).</p>
        <h4>2. Realistic Ipoh DSR Qualification</h4>
        <p>For a RM480,000 home at 90% loan (35 years, 4.0%), monthly installment is roughly <strong>RM1,913</strong>. With zero other loans, a household income around <strong>RM2,800–RM3,200</strong> is typically sufficient.</p>
        <h4>3. Upfront Cash Needed</h4>
        <p>Prepare 10% downpayment + roughly 3%–4% for MOT stamp duty and SPA/loan legal fees.</p>
      `,
      bodyZh: `
        <p>买二手房不像买发展商新盘那样通常免律师费，下定金（Booking Fee）前一定要先算清楚这 3 笔数字：</p>
        <h4>1. 先查银行估价（Bank Valuation）</h4>
        <p>签 Offer Letter 前，务必让顾问向至少两家银行核实估价。如果屋主卖 RM55万但银行只估 RM50万，9 成贷款只会批 RM45万，意味着你要自掏 RM10万差额现金。</p>
        <h4>2. 怡保真实 DSR 薪水参考</h4>
        <p>以 RM48万二手排屋贷 9 成 35 年（4.0%）为例，月供约 <strong>RM1,913</strong>；若无其他车贷，个人或夫妻联名净月入约 <strong>RM2,800–RM3,200</strong> 即有机会获批。</p>
        <h4>3. 预备现金（头期 + 律师印花税）</h4>
        <p>一般需准备 10% 头期款 + 约 3%–4% 律师费及 MOT 印花税。</p>
      `,
      seoKeywords: ["Ipoh subsale checklist", "Malaysia DSR calculator", "MOT stamp duty Perak"],
    },
    {
      id: "tambun-resort-homestay-roi",
      slug: "tambun-resort-homestay-roi",
      categoryEn: "Investment",
      categoryZh: "投资分析",
      readTime: "4 min read",
      date: "Oct 2026",
      image: "/images/tambun-lake.jpg",
      titleEn: "Can Ipoh Resort Condos Like The Haven Generate Good Homestay & Medical Rental Yields?",
      titleZh: "买怡保度假公寓（如 The Haven / Sunway 一带）做民宿或医院旁长租划算吗？",
      excerptEn: "Why Tambun & Sunway City Ipoh continue to draw weekend KL/SG tourists and medical staff tenants in 2026.",
      excerptZh: "拆解打扪温泉乐园与新建双威医疗中心带来的双轮租客需求，实算二手 RM48万单位真实回酬。",
      bodyEn: `
        <p>Ipoh's domestic tourism boom and the expansion of healthcare infrastructure around Sunway City Ipoh have turned Tambun into a standout rental pocket.</p>
        <p>Residences like <strong>The Haven Lakeside Residences</strong> benefit from two distinct tenant streams: weekend holidaymakers visiting Lost World of Tambun and outstation families/doctors seeking calm long-term accommodation near Sunway Medical Centre Ipoh.</p>
        <p>At a subsale entry price near RM485,000, well-furnished 2+1 bedroom units routinely achieve gross yields of <strong>6.0%–6.8%</strong> when priced competitively.</p>
      `,
      bodyZh: `
        <p>受惠于怡保周末旅游人潮以及双威城市（Sunway City Ipoh）医疗与商业配套扩张，打扪 Tambun 一带已成为怡保极少见同时具备“旅游短租 + 医护刚需长租”双引擎的板块。</p>
        <p>以 <strong>The Haven Lakeside Residences</strong> 为例，二手约 RM48.5万左右的 2+1 房单位若做好全精装配置，旺季民宿配合稳健长租客，毛租金回报率普遍可维持在 <strong>6.0%–6.8%</strong> 区间。</p>
      `,
      seoKeywords: ["The Haven Ipoh ROI", "Tambun condo investment", "Sunway Medical Ipoh rental"],
    },
  ];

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

  function getSlugFromUrl() {
    const params = new URLSearchParams(location.search);
    if (params.get("slug")) return params.get("slug").trim();
    const parts = location.pathname.split("/").filter(Boolean);
    if (parts[0] === "blog" && parts[1]) return decodeURIComponent(parts[1]);
    return "";
  }

  function setLangButtons() {
    const enBtn = document.getElementById("blog-lang-en");
    const zhBtn = document.getElementById("blog-lang-zh");
    if (!enBtn || !zhBtn) return;
    if (lang === "zh") {
      zhBtn.className = "px-2 py-1 rounded-md bg-white text-ink shadow-sm";
      enBtn.className = "px-2 py-1 rounded-md text-slate-500";
    } else {
      enBtn.className = "px-2 py-1 rounded-md bg-white text-ink shadow-sm";
      zhBtn.className = "px-2 py-1 rounded-md text-slate-500";
    }
  }

  function sourceBadge(post) {
    if (!post.isLiveAI) return "";
    const isZh = lang === "zh";
    if (post.source === "telegram-bot") {
      return `<span class="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">✈️ ${isZh ? "Telegram AI 发布" : "Telegram AI"}</span>`;
    }
    if (post.source === "scheduled-cron") {
      return `<span class="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[10px] font-bold">⏰ ${isZh ? "定时自动发文" : "Weekly Auto-SEO"}</span>`;
    }
    return `<span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">✨ ${isZh ? "AI 自动生成" : "AI Published"}</span>`;
  }

  function renderBlogIndex() {
    const isZh = lang === "zh";
    const heroTitle = document.getElementById("blog-hero-title");
    const heroSub = document.getElementById("blog-hero-sub");
    const formLabel = document.getElementById("ai-blog-label");
    const submitBtn = document.getElementById("ai-blog-submit");
    if (heroTitle) heroTitle.textContent = isZh ? "怡保房产 SEO 博客与自动化内容引擎" : "Ipoh Property Guides & Automated SEO Blog";
    if (heroSub) {
      heroSub.textContent = isZh
        ? "系统每周一自动发布全新怡保买房/贷款/社区双语 SEO 文章，也支持在 Telegram 发送 /blog 或下方一键实时生成上线。"
        : "Fresh Ipoh subsale guides published automatically every week (plus instant generation via Telegram /blog or below) to capture high-intent Google search traffic.";
    }
    if (formLabel) formLabel.textContent = isZh ? "✨ 现场演示：一键让 AI 自动写一篇双语 SEO 文章并直接上架到官网" : "✨ Try Live AI SEO Blog Automation (Publishes directly to this website)";
    if (submitBtn && !submitBtn.disabled) submitBtn.textContent = isZh ? "AI 一键生成并发布" : "Generate & Publish";

    const filterBar = document.getElementById("blog-filter-bar");
    const grid = document.getElementById("blog-grid");
    if (!filterBar || !grid) return;

    const cats = ["ALL", ...new Set(allPosts.map((p) => p.categoryEn))];
    filterBar.innerHTML = cats
      .map((c) => {
        const active = selectedCat === c;
        const label =
          c === "ALL"
            ? isZh
              ? `全部文章 (${allPosts.length})`
              : `All Articles (${allPosts.length})`
            : isZh
            ? allPosts.find((p) => p.categoryEn === c)?.categoryZh || c
            : c;
        return `<button type="button" data-cat="${esc(c)}" class="px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
          active
            ? "bg-slate-900 text-white border-slate-900"
            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
        }">${esc(label)}</button>`;
      })
      .join("");

    filterBar.querySelectorAll("[data-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedCat = btn.getAttribute("data-cat") || "ALL";
        renderBlogIndex();
      });
    });

    const filtered = selectedCat === "ALL" ? allPosts : allPosts.filter((p) => p.categoryEn === selectedCat);
    grid.innerHTML = filtered
      .map(
        (p) => `
      <a href="/blog/${encodeURIComponent(p.slug || p.id)}" class="group bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col">
        <div class="aspect-[16/10] bg-slate-100 overflow-hidden relative">
          <img src="${esc(normImg(p.image))}" alt="${esc(p.titleEn)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
          <div class="absolute top-3 left-3 flex flex-wrap gap-1.5">
            <span class="px-2.5 py-0.5 rounded-full bg-slate-900/80 text-white text-[11px] font-bold backdrop-blur">${esc(isZh ? p.categoryZh : p.categoryEn)}</span>
          </div>
        </div>
        <div class="p-5 flex-1 flex flex-col">
          <div class="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-semibold mb-2">
            <span>${esc(p.date)}</span>
            <span>·</span>
            <span>${esc(p.readTime)}</span>
            ${sourceBadge(p)}
          </div>
          <h2 class="text-base font-extrabold text-ink group-hover:text-blue-700 transition leading-snug line-clamp-2">
            ${esc(isZh ? p.titleZh || p.titleEn : p.titleEn)}
          </h2>
          <p class="text-xs sm:text-sm text-slate-600 mt-2 line-clamp-3 leading-relaxed">
            ${esc(isZh ? p.excerptZh || p.excerptEn : p.excerptEn)}
          </p>
          <div class="mt-auto pt-4 text-xs font-extrabold text-blue-600">
            ${isZh ? "阅读完整 SEO 文章 →" : "Read Full Guide →"}
          </div>
        </div>
      </a>`
      )
      .join("");
  }

  function renderArticle(post) {
    const root = document.getElementById("article-root");
    if (!root) return;
    const isZh = lang === "zh";

    if (!post) {
      root.innerHTML = `
        <div class="bg-white rounded-3xl border border-slate-200 p-8 text-center my-12">
          <h1 class="text-xl font-extrabold text-ink mb-2">${isZh ? "找不到这篇文章" : "Article Not Found"}</h1>
          <a href="/blog" class="inline-flex px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold mt-4">${isZh ? "返回博客首页" : "Back to Blog"}</a>
        </div>`;
      return;
    }

    const title = isZh ? post.titleZh || post.titleEn : post.titleEn;
    const excerpt = isZh ? post.excerptZh || post.excerptEn : post.excerptEn;
    const bodyHtml = isZh ? post.bodyZh || post.bodyEn : post.bodyEn;
    document.title = `${title} | PrimeVerse Ipoh Realty`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", excerpt || title);

    const oldLd = document.getElementById("article-jsonld");
    if (oldLd) oldLd.remove();
    const ld = document.createElement("script");
    ld.id = "article-jsonld";
    ld.type = "application/ld+json";
    ld.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.titleEn,
      description: post.excerptEn,
      image: location.origin + normImg(post.image),
      datePublished: post.createdAt || "2026-11-19",
      author: { "@type": "Organization", name: "PrimeVerse Ipoh Realty" },
    });
    document.head.appendChild(ld);

    const waUrl = C
      ? C.buildWhatsAppUrl(
          isZh
            ? `你好，我刚读了你们网站的文章《${title}》，想进一步了解怡保二手房源与贷款估价。`
            : `Hi, I just read "${title}" on PrimeVerse Ipoh and would like to enquire about Ipoh subsale homes.`
        )
      : "#";

    const related = allPosts.filter((x) => (x.slug || x.id) !== (post.slug || post.id)).slice(0, 3);

    root.innerHTML = `
      <div class="flex items-center gap-2 text-xs text-slate-500 mb-4">
        <a href="/" class="hover:text-blue-600 font-semibold">${isZh ? "首页" : "Home"}</a>
        <span>/</span>
        <a href="/blog" class="hover:text-blue-600 font-semibold">${isZh ? "怡保房产博客" : "SEO Blog"}</a>
        <span>/</span>
        <span class="text-slate-700 font-semibold truncate">${esc(isZh ? post.categoryZh : post.categoryEn)}</span>
      </div>

      <article class="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm">
        <div class="aspect-[21/9] bg-slate-900 relative overflow-hidden">
          <img src="${esc(normImg(post.image))}" alt="${esc(title)}" class="w-full h-full object-cover" />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"></div>
          <div class="absolute bottom-4 left-4 right-4 sm:bottom-7 sm:left-7 sm:right-7 text-white">
            <div class="flex flex-wrap items-center gap-2 mb-2 text-xs font-bold">
              <span class="px-2.5 py-0.5 rounded-full bg-blue-600">${esc(isZh ? post.categoryZh : post.categoryEn)}</span>
              <span>${esc(post.date)}</span>
              <span>·</span>
              <span>${esc(post.readTime)}</span>
              ${sourceBadge(post)}
            </div>
            <h1 class="text-xl sm:text-3xl font-extrabold leading-tight">${esc(title)}</h1>
          </div>
        </div>

        <div class="p-5 sm:p-9">
          <p class="text-base sm:text-lg font-medium text-slate-700 pb-5 mb-6 border-b border-slate-100 leading-relaxed">${esc(excerpt)}</p>
          <div class="article-prose text-sm sm:text-base">${bodyHtml}</div>

          ${
            post.faqs && post.faqs.length
              ? `<div class="mt-8 pt-6 border-t border-slate-100">
                  <h3 class="text-base font-extrabold text-ink mb-3">${isZh ? "延伸问答" : "Quick FAQs"}</h3>
                  <div class="space-y-3">
                    ${post.faqs
                      .map(
                        (f) => `
                      <div class="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                        <div class="font-bold text-sm text-ink">${esc(isZh ? f.qZh || f.qEn : f.qEn)}</div>
                        <p class="text-sm text-slate-600 mt-1">${esc(isZh ? f.aZh || f.aEn : f.aEn)}</p>
                      </div>`
                      )
                      .join("")}
                  </div>
                </div>`
              : ""
          }

          ${
            post.seoKeywords && post.seoKeywords.length
              ? `<div class="mt-7 pt-5 border-t border-slate-100 flex flex-wrap gap-1.5">
                  ${post.seoKeywords.map((kw) => `<span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-semibold">#${esc(kw)}</span>`).join("")}
                </div>`
              : ""
          }

          <!-- Lead Conversion CTA -->
          <div class="mt-8 rounded-2xl bg-slate-900 text-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div class="text-xs font-bold text-sky-300">${isZh ? "免费怡保买房咨询" : "Free Ipoh Subsale Consultation"}</div>
              <div class="text-base font-extrabold mt-0.5">${isZh ? "想查最新怡保银行估价或预约看房？" : "Need indicative bank valuations or verified Ipoh listings?"}</div>
            </div>
            <div class="flex flex-wrap gap-2 shrink-0">
              <a href="/" class="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold">${isZh ? "浏览全部房源" : "Browse Homes"}</a>
              <a href="${waUrl}" class="btn-whatsapp px-4 py-2.5 rounded-xl text-xs font-extrabold">${isZh ? "WhatsApp 顾问" : "WhatsApp Specialist"}</a>
            </div>
          </div>
        </div>
      </article>

      ${
        related.length
          ? `<section class="mt-10">
              <h2 class="text-lg font-extrabold text-ink mb-4">${isZh ? "更多怡保房产攻略" : "More Ipoh Guides"}</h2>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                ${related
                  .map(
                    (r) => `
                  <a href="/blog/${encodeURIComponent(r.slug || r.id)}" class="bg-white rounded-2xl border border-slate-200/80 p-4 hover:shadow-md transition">
                    <div class="text-[11px] font-bold text-blue-600">${esc(isZh ? r.categoryZh : r.categoryEn)}</div>
                    <div class="font-extrabold text-sm text-ink mt-1 line-clamp-2">${esc(isZh ? r.titleZh || r.titleEn : r.titleEn)}</div>
                  </a>`
                  )
                  .join("")}
              </div>
            </section>`
          : ""
      }
    `;
  }

  function wireBlogGeneratorForm() {
    const form = document.getElementById("ai-blog-form");
    const topicInput = document.getElementById("ai-blog-topic");
    const areaSelect = document.getElementById("ai-blog-area");
    const submitBtn = document.getElementById("ai-blog-submit");
    const statusEl = document.getElementById("ai-blog-status");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const isZh = lang === "zh";
      submitBtn.disabled = true;
      submitBtn.textContent = isZh ? "AI 写作与发布中..." : "Generating...";
      statusEl.className = "mt-3 text-xs font-semibold text-sky-200";
      statusEl.textContent = isZh
        ? "⏳ Gemini AI 正在撰写双语怡保房产 SEO 文章并写入数据库，请稍候 6–12 秒..."
        : "⏳ Gemini AI is writing a bilingual Ipoh SEO article and publishing to Netlify Blobs (6–12s)...";

      try {
        const res = await fetch("/api/generate-blog", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            topic: topicInput.value.trim(),
            area: areaSelect.value,
            source: "web-demo",
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) throw new Error(data.error || "Failed to generate blog");

        allPosts = [data.post, ...allPosts.filter((p) => p.slug !== data.post.slug)];
        topicInput.value = "";
        renderBlogIndex();

        statusEl.className = "mt-3 text-xs font-bold text-emerald-300";
        statusEl.innerHTML = isZh
          ? `✅ 已自动发布！<a href="${esc(data.url)}" class="underline text-white ml-1">点击立即打开新文章：${esc(data.post.titleZh || data.post.titleEn)} →</a>`
          : `✅ Published live! <a href="${esc(data.url)}" class="underline text-white ml-1">Open new article: ${esc(data.post.titleEn)} →</a>`;
      } catch (err) {
        statusEl.className = "mt-3 text-xs font-bold text-rose-300";
        statusEl.textContent = `⚠️ ${err.message || err}`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = lang === "zh" ? "AI 一键生成并发布" : "Generate & Publish";
      }
    });
  }

  async function boot() {
    setLangButtons();
    const pageType = document.body.getAttribute("data-page");

    let dynamicPosts = [];
    try {
      const res = await fetch("/api/blogs", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.posts)) dynamicPosts = json.posts;
      }
    } catch (_) {}

    allPosts = [...dynamicPosts, ...SEED_BLOGS];

    let activePost = null;
    if (pageType === "blog-post") {
      const slug = getSlugFromUrl();
      activePost = allPosts.find((p) => p.slug === slug || p.id === slug) || null;
      if (!activePost && slug) {
        try {
          const r = await fetch(`/api/blogs/${encodeURIComponent(slug)}`, { cache: "no-store" });
          if (r.ok) {
            const j = await r.json();
            if (j.post) activePost = j.post;
          }
        } catch (_) {}
      }
    }

    const rerender = () => {
      setLangButtons();
      if (pageType === "blog-post") renderArticle(activePost);
      else renderBlogIndex();
    };

    document.getElementById("blog-lang-en")?.addEventListener("click", () => {
      lang = "en";
      localStorage.setItem("pv_lang", "en");
      rerender();
    });
    document.getElementById("blog-lang-zh")?.addEventListener("click", () => {
      lang = "zh";
      localStorage.setItem("pv_lang", "zh");
      rerender();
    });

    if (pageType === "blog-index") wireBlogGeneratorForm();
    rerender();
  }

  boot();
})();
