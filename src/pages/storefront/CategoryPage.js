/**
 * DREAM CART BD — MAIN CATEGORIES PAGE (CategoryPage.js)
 * Implements user requirements:
 * - Ultra-fast O(P) single-pass category aggregation (no heavy nested tree DOM)
 * - Displays ONLY Main Categories with images, live product counts, and live Admin sync status
 * - Explicit CSS margins, paddings & gaps so hero badges, buttons, and cards never overlap or crowd
 * - Modern card design with smooth animations and animated shimmer buttons
 * - Instant 0ms live search filter across main categories
 * - Balanced responsive grid across Mobile (2-col), Tablet (3-col), and Desktop (4-col) in Light & Dark mode
 */

import { apiClient, INITIAL_CATEGORIES } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

// Global interactive handlers for fast Category search & live refresh
if (typeof window !== 'undefined') {
  window.filterMainCategories = function(query) {
    const q = (query || '').toLowerCase().trim();
    const cards = document.querySelectorAll('#cat-main-grid .cat-main-card');
    let visibleCount = 0;

    cards.forEach(function(card) {
      const name = (card.getAttribute('data-cat-name') || '').toLowerCase();
      const id = (card.getAttribute('data-cat-id') || '').toLowerCase();
      const slug = (card.getAttribute('data-cat-slug') || '').toLowerCase();
      const match = !q || name.includes(q) || id.includes(q) || slug.includes(q);
      card.style.display = match ? 'flex' : 'none';
      if (match) visibleCount++;
    });

    const emptyEl = document.getElementById('cat-search-empty');
    if (emptyEl) {
      emptyEl.classList.toggle('hidden', visibleCount > 0);
    }

    const clearBtn = document.getElementById('cat-search-clear');
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !q);
    }
  };

  window.clearMainCategorySearch = function() {
    const inp = document.getElementById('cat-live-search-input');
    if (inp) inp.value = '';
    window.filterMainCategories('');
  };

  window.refreshLiveCategories = async function() {
    const btn = document.getElementById('btn-cat-live-refresh');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-spinning');
    }
    try {
      if (window.router && window.router.resolve) {
        await window.router.resolve();
      }
      if (window.toast && window.toast.info) {
        window.toast.info('এডমিন প্যানেল থেকে সর্বশেষ ক্যাটাগরি তালিকা আপডেট হয়েছে।', 'লাইভ আপডেট ✓');
      }
    } catch (e) {
    } finally {
      const btnAfter = document.getElementById('btn-cat-live-refresh');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove('is-spinning');
      }
    }
  };
}

export async function renderCategoryPage() {
  let rawCategories = [];
  let products = [];
  let isLiveSynced = false;

  try {
    const [catRes, prodRes] = await Promise.all([
      apiClient.request("categories/list"),
      apiClient.request("products/list")
    ]);
    rawCategories = (catRes && catRes.data && catRes.data.items) || [];
    products = (prodRes && prodRes.data && prodRes.data.items) || [];
    isLiveSynced = true;
  } catch (e) {
    rawCategories = INITIAL_CATEGORIES || [];
    products = apiClient.products || [];
  }

  // O(P) single pass for product counts & fallback images per main category
  const productCounts = new Map();
  const productFirstThumb = new Map();
  const productCats = new Map();

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    if (!p) continue;
    const pCat = String(p.category || '').trim();
    if (!pCat || pCat.toLowerCase() === 'test id') continue;
    const key = pCat.toLowerCase();
    productCounts.set(key, (productCounts.get(key) || 0) + 1);
    if (!productFirstThumb.has(key) && p.thumbnail) {
      productFirstThumb.set(key, p.thumbnail);
    }
    if (!productCats.has(key)) {
      productCats.set(key, pCat);
    }
  }

  // Merge & deduplicate Main Categories strictly
  const catMap = new Map();

  for (let i = 0; i < rawCategories.length; i++) {
    const c = rawCategories[i];
    if (!c) continue;
    const rawName = String(c.category || c.name || '').trim();
    if (!rawName || rawName.toLowerCase() === 'test id' || rawName.toLowerCase() === 'category') continue;

    // Respect Admin Panel active/inactive status if explicitly disabled
    const rawStatus = String(c.status || '').trim().toLowerCase();
    if (c.is_active === false || rawStatus === 'inactive' || rawStatus === 'disabled' || rawStatus === 'hidden') {
      continue;
    }

    const key = rawName.toLowerCase();
    if (!catMap.has(key)) {
      catMap.set(key, {
        category: rawName,
        catagory_id: c.catagory_id || c.category_id || ('CAT-' + String(catMap.size + 1).padStart(3, '0')),
        catagory_slug: c.catagory_slug || c.slug || rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category_image: c.category_image || c.image || '',
        statusLabel: c.status || 'সক্রিয়'
      });
    } else {
      const existing = catMap.get(key);
      if (!existing.category_image && (c.category_image || c.image)) {
        existing.category_image = c.category_image || c.image;
      }
    }
  }

  // Include any main categories discovered directly from products
  productCats.forEach((pCat, key) => {
    if (!catMap.has(key)) {
      catMap.set(key, {
        category: pCat,
        catagory_id: 'CAT-' + String(catMap.size + 1).padStart(3, '0'),
        catagory_slug: pCat.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category_image: productFirstThumb.get(key) || '',
        statusLabel: 'সক্রিয়'
      });
    }
  });

  // Fallback to INITIAL_CATEGORIES only if empty
  if (catMap.size === 0 && Array.isArray(INITIAL_CATEGORIES)) {
    INITIAL_CATEGORIES.forEach((c, idx) => {
      const name = String(c.category || c.name || '').trim();
      if (!name) return;
      catMap.set(name.toLowerCase(), {
        category: name,
        catagory_id: c.catagory_id || ('CAT-' + String(idx + 1).padStart(3, '0')),
        catagory_slug: c.catagory_slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        category_image: c.category_image || '',
        statusLabel: 'সক্রিয়'
      });
    });
  }

  const fallbackImg = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=80';

  const categories = Array.from(catMap.entries()).map(([key, c]) => {
    let img = c.category_image;
    if ((!img || img.includes('jijistatic')) && productFirstThumb.has(key)) {
      img = productFirstThumb.get(key);
    }
    return {
      ...c,
      category_image: img || fallbackImg,
      matchingCount: productCounts.get(key) || 0
    };
  }).sort((a, b) => b.matchingCount - a.matchingCount || a.category.localeCompare(b.category));

  const lastSyncTime = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });

  return `
    <style id="dc-category-page-styles">
      .cat-wrapper,
      .cat-wrapper * {
        box-sizing: border-box;
      }
      .cat-wrapper {
        max-width: 1200px;
        width: 100%;
        margin: 0 auto;
        padding: 16px 14px 80px;
        overflow-x: hidden;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      }
      @media (min-width: 640px) {
        .cat-wrapper {
          padding: 24px 20px 88px;
        }
      }

      @keyframes catFadeUp {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes catLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.82); }
      }
      @keyframes catBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes catSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .cat-spin-icon {
        display: inline-block;
        animation: catSpin 0.8s linear infinite;
      }

      /* Hero Card */
      .cat-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 55%, #ffffff 100%);
        border: 1px solid #a7f3d0;
        border-radius: 24px;
        padding: 24px 20px;
        margin-bottom: 26px;
        box-shadow: 0 10px 30px -12px rgba(16, 185, 129, 0.18);
        animation: catFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @media (min-width: 640px) {
        .cat-hero-card {
          padding: 32px 32px;
          margin-bottom: 30px;
        }
      }
      .dark .cat-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.42) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.28);
        box-shadow: 0 12px 32px -10px rgba(0, 0, 0, 0.45);
      }

      .cat-hero-top {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 768px) {
        .cat-hero-top {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }
      }
      .cat-hero-left {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
      }
      .cat-breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #64748b;
        margin-bottom: 2px;
      }
      .dark .cat-breadcrumb {
        color: #94a3b8;
      }
      .cat-live-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.3);
        color: #047857;
        font-size: 12px;
        font-weight: 800;
      }
      .dark .cat-live-badge {
        color: #6ee7b7;
        background: rgba(16, 185, 129, 0.16);
      }
      .cat-hero-title {
        margin: 4px 0 0 0;
        font-size: 1.55rem;
        line-height: 1.25;
        font-weight: 900;
        color: #0f172a;
      }
      @media (min-width: 640px) {
        .cat-hero-title {
          font-size: 1.95rem;
        }
      }
      .dark .cat-hero-title {
        color: #ffffff;
      }
      .cat-hero-sub {
        margin: 2px 0 0 0;
        font-size: 13px;
        line-height: 1.55;
        color: #475569;
      }
      .dark .cat-hero-sub {
        color: #cbd5e1;
      }

      .cat-hero-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        flex-shrink: 0;
      }
      .cat-stat-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 10px 16px;
        border-radius: 13px;
        background: #ffffff;
        border: 1px solid #a7f3d0;
        color: #047857;
        font-size: 12.5px;
        font-weight: 800;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      .dark .cat-stat-chip {
        background: #1e293b;
        border-color: rgba(16, 185, 129, 0.3);
        color: #6ee7b7;
      }
      .cat-refresh-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 13px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        transition: border-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      .cat-refresh-btn:hover {
        border-color: #10b981;
        color: #059669;
        transform: translateY(-1px);
      }
      .dark .cat-refresh-btn {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #e2e8f0;
      }
      .dark .cat-refresh-btn:hover {
        border-color: #34d399;
        color: #6ee7b7;
      }

      /* Search & Live Bar */
      .cat-toolbar {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 22px;
        padding-top: 18px;
        border-top: 1px solid rgba(16, 185, 129, 0.18);
      }
      @media (min-width: 640px) {
        .cat-toolbar {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .cat-search-wrap {
        position: relative;
        flex: 1;
        max-width: 440px;
        width: 100%;
        min-width: 0;
      }
      .cat-search-input {
        width: 100%;
        height: 46px;
        padding: 0 40px 0 42px;
        border-radius: 14px;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13.5px;
        font-weight: 500;
        outline: none;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .cat-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
      }
      .dark .cat-search-input {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #f8fafc;
      }

      /* Responsive Grid */
      .cat-main-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      @media (max-width: 359px) {
        .cat-main-grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      @media (min-width: 640px) {
        .cat-main-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
      }
      @media (min-width: 1024px) {
        .cat-main-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 22px;
        }
      }

      /* Main Category Card */
      .cat-main-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 12px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 14px;
        box-shadow: 0 6px 20px -8px rgba(15, 23, 42, 0.08);
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, border-color 0.25s ease;
        animation: catFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        min-width: 0;
      }
      @media (min-width: 640px) {
        .cat-main-card {
          padding: 16px;
          border-radius: 22px;
        }
      }
      .cat-main-card:hover {
        transform: translateY(-5px);
        border-color: #10b981;
        box-shadow: 0 16px 32px -12px rgba(16, 185, 129, 0.24);
      }
      .dark .cat-main-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.45);
      }
      .dark .cat-main-card:hover {
        border-color: #34d399;
      }

      .cat-img-box {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        border-radius: 14px;
        overflow: hidden;
        background: #f8fafc;
        border: 1px solid #f1f5f9;
        margin-bottom: 12px;
      }
      .dark .cat-img-box {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.06);
      }
      .cat-img-box img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.38s ease;
      }
      .cat-main-card:hover .cat-img-box img {
        transform: scale(1.07);
      }
      .cat-count-pill {
        position: absolute;
        bottom: 8px;
        right: 8px;
        background: rgba(15, 23, 42, 0.78);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        color: #ffffff;
        font-size: 10.5px;
        font-weight: 800;
        padding: 4px 10px;
        border-radius: 9999px;
      }
      .cat-status-pill {
        position: absolute;
        top: 8px;
        left: 8px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(255, 255, 255, 0.92);
        color: #047857;
        font-size: 10px;
        font-weight: 800;
        padding: 4px 9px;
        border-radius: 9999px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
      }
      .dark .cat-status-pill {
        background: rgba(15, 23, 42, 0.88);
        color: #6ee7b7;
      }

      .cat-card-title {
        font-size: 14px;
        font-weight: 800;
        color: #0f172a;
        margin: 0 0 4px 0;
      }
      @media (min-width: 640px) {
        .cat-card-title {
          font-size: 15px;
        }
      }
      .dark .cat-card-title {
        color: #ffffff;
      }
      .cat-card-slug {
        font-size: 11px;
        color: #64748b;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        margin: 0;
      }
      .dark .cat-card-slug {
        color: #94a3b8;
      }

      /* Animated Shimmer Button */
      .cat-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        min-height: 40px;
        padding: 10px 14px;
        border-radius: 12px;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        font-size: 12.5px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        box-shadow: 0 6px 16px -6px rgba(16, 185, 129, 0.55);
        transition: transform 0.2s ease, box-shadow 0.2s ease;
      }
      .cat-anim-btn::after {
        content: "";
        position: absolute;
        top: 0;
        left: -80%;
        width: 55%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.34), transparent);
        transform: skewX(-22deg);
        pointer-events: none;
      }
      .cat-anim-btn:hover::after {
        animation: catBtnShine 0.72s ease forwards;
      }
      .cat-anim-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 10px 22px -6px rgba(16, 185, 129, 0.7);
      }
      .cat-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .cat-anim-btn:hover .cat-btn-arrow {
        transform: translateX(4px);
      }
    </style>

    <div class="cat-wrapper">

      <!-- Hero Header & Live Status -->
      <div class="cat-hero-card">
        <div class="cat-hero-top">
          <div class="cat-hero-left">
            <div class="cat-breadcrumb">
              <a href="/" class="hover:text-emerald-600 transition font-medium">হোম</a>
              <span>/</span>
              <span class="text-slate-800 dark:text-slate-200 font-bold">ক্যাটাগরি সমূহ</span>
            </div>

            <div class="cat-live-badge">
              <span style="width:7px;height:7px;border-radius:50%;background:#10b981;animation:catLiveDot 1.6s infinite;"></span>
              <span>${isLiveSynced ? 'এডমিন প্যানেল লাইভ সিঙ্কড' : 'ক্যাটাগরি ক্যাটালগ'} • ${escapeHtml(lastSyncTime)}</span>
            </div>

            <h1 class="cat-hero-title">
              সকল মেইন ক্যাটাগরি
            </h1>
            <p class="cat-hero-sub">
              আপনার পছন্দের ক্যাটাগরি বেছে নিন এবং সাথে সাথে পণ্য ব্রাউজ করুন।
            </p>
          </div>

          <div class="cat-hero-actions">
            <div class="cat-stat-chip">
              <span>🏷️</span>
              <span>মোট ${categories.length} টি ক্যাটাগরি</span>
            </div>
            <button
              type="button"
              id="btn-cat-live-refresh"
              onclick="window.refreshLiveCategories()"
              class="cat-refresh-btn"
            >
              <span class="cat-spin-icon">↻</span>
              <span>রিফ্রেশ</span>
            </button>
          </div>
        </div>

        <div class="cat-toolbar">
          <div class="cat-search-wrap">
            <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#94a3b8;pointer-events:none;">🔍</span>
            <input
              type="text"
              id="cat-live-search-input"
              placeholder="ক্যাটাগরি খুঁজুন..."
              class="cat-search-input"
              oninput="window.filterMainCategories(this.value)"
              autocomplete="off"
            />
            <button
              type="button"
              id="cat-search-clear"
              onclick="window.clearMainCategorySearch()"
              class="hidden"
              style="position:absolute;right:10px;top:50%;transform:translateY(-50%);width:22px;height:22px;border-radius:50%;border:none;background:#e2e8f0;color:#475569;font-size:11px;font-weight:800;cursor:pointer;"
              aria-label="সার্চ মুছুন"
            >✕</button>
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400 font-semibold">
            মোট পণ্য: <strong class="text-slate-900 dark:text-white">${products.length} টি</strong>
          </div>
        </div>
      </div>

      <!-- Main Categories Grid -->
      <div id="cat-main-grid" class="cat-main-grid">
        ${categories.map((c, idx) => {
          const shopUrl = '/products?cat=' + encodeURIComponent(c.category);
          const delayMs = Math.min(idx * 35, 350);
          return `
            <div
              class="cat-main-card"
              style="animation-delay: ${delayMs}ms;"
              data-cat-name="${escapeHtml(c.category)}"
              data-cat-id="${escapeHtml(c.catagory_id)}"
              data-cat-slug="${escapeHtml(c.catagory_slug)}"
            >
              <div>
                <a href="${shopUrl}" class="block cat-img-box">
                  <img
                    src="${escapeHtml(c.category_image)}"
                    alt="${escapeHtml(c.category)}"
                    loading="lazy"
                    onerror="this.onerror=null; this.src='${fallbackImg}';"
                  />
                  <span class="cat-status-pill">
                    <span style="width:6px;height:6px;border-radius:50%;background:#10b981;"></span>
                    <span>${escapeHtml(c.statusLabel || 'সক্রিয়')}</span>
                  </span>
                  <span class="cat-count-pill">${c.matchingCount} টি পণ্য</span>
                </a>

                <h2 class="cat-card-title truncate" title="${escapeHtml(c.category)}">
                  ${escapeHtml(c.category)}
                </h2>
                <div class="cat-card-slug truncate">
                  /${escapeHtml(c.catagory_slug)}
                </div>
              </div>

              <a href="${shopUrl}" class="cat-anim-btn">
                <span>পণ্য দেখুন</span>
                <span class="cat-btn-arrow">→</span>
              </a>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Empty Search State -->
      <div id="cat-search-empty" class="hidden" style="margin-top:24px;padding:40px 24px;border-radius:24px;text-align:center;">
        <div class="text-4xl" style="margin-bottom:10px;">🔍</div>
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white" style="margin:0 0 6px 0;">কোনো ক্যাটাগরি পাওয়া যায়নি</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400" style="margin:0 0 16px 0;">অন্য নাম দিয়ে খুঁজে দেখুন অথবা সার্চ মুছে ফেলুন।</p>
        <button type="button" onclick="window.clearMainCategorySearch()" class="cat-anim-btn" style="width:auto;padding:10px 22px;">
          সকল ক্যাটাগরি দেখুন
        </button>
      </div>

    </div>
  `;
}
