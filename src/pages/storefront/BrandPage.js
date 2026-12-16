/**
 * DREAM CART BD — ALL BRANDS PAGE (BrandPage.js)
 * Implements user requirements:
 * - Ultra-fast O(P) single-pass product count & brand aggregation
 * - Live Admin Panel sync with status indicator, active/inactive filtering, and instant refresh button
 * - Explicit CSS margins, paddings & gaps so hero badges, buttons, and cards never overlap or crowd
 * - Modern card design with brand image/logo, animations, and animated shimmer buttons
 * - Instant 0ms live search filter across brands
 * - Balanced responsive grid across Mobile (2-col), Tablet (3-col), and Desktop (4-col) in Light & Dark mode
 */

import { apiClient } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

if (typeof window !== 'undefined') {
  window.filterAllBrands = function(query) {
    const q = (query || '').toLowerCase().trim();
    const cards = document.querySelectorAll('#brand-main-grid .br-card');
    let visibleCount = 0;

    cards.forEach(function(card) {
      const name = (card.getAttribute('data-brand-name') || '').toLowerCase();
      const id = (card.getAttribute('data-brand-id') || '').toLowerCase();
      const desc = (card.getAttribute('data-brand-desc') || '').toLowerCase();
      const match = !q || name.includes(q) || id.includes(q) || desc.includes(q);
      card.style.display = match ? 'flex' : 'none';
      if (match) visibleCount++;
    });

    const emptyEl = document.getElementById('brand-search-empty');
    if (emptyEl) {
      emptyEl.classList.toggle('hidden', visibleCount > 0);
    }

    const clearBtn = document.getElementById('brand-search-clear');
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !q);
    }
  };

  window.clearBrandSearch = function() {
    const inp = document.getElementById('brand-live-search-input');
    if (inp) inp.value = '';
    window.filterAllBrands('');
  };

  window.refreshLiveBrands = async function() {
    const btn = document.getElementById('btn-brand-live-refresh');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-spinning');
    }
    try {
      if (window.router && window.router.resolve) {
        await window.router.resolve();
      }
      if (window.toast && window.toast.info) {
        window.toast.info('এডমিন প্যানেল থেকে সর্বশেষ ব্র্যান্ড তালিকা আপডেট হয়েছে।', 'লাইভ আপডেট ✓');
      }
    } catch (e) {
    } finally {
      const btnAfter = document.getElementById('btn-brand-live-refresh');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove('is-spinning');
      }
    }
  };
}

export async function renderBrandPage() {
  let rawBrands = [];
  let products = [];
  let isLiveSynced = false;

  try {
    const [brandRes, prodRes] = await Promise.all([
      apiClient.request("brands/list"),
      apiClient.request("products/list")
    ]);
    rawBrands = (brandRes && brandRes.data && brandRes.data.items) || [];
    products = (prodRes && prodRes.data && prodRes.data.items) || [];
    isLiveSynced = true;
  } catch (e) {
    rawBrands = [];
    products = apiClient.products || [];
  }

  // O(P) single pass for product counts & fallback images per brand
  const productCounts = new Map();
  const productFirstThumb = new Map();
  const productBrands = new Map();

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    if (!p) continue;
    const bName = String(p.brand || '').trim();
    if (!bName || bName.toLowerCase() === 'test id') continue;
    const key = bName.toLowerCase();
    productCounts.set(key, (productCounts.get(key) || 0) + 1);
    if (!productFirstThumb.has(key) && p.thumbnail) {
      productFirstThumb.set(key, p.thumbnail);
    }
    if (!productBrands.has(key)) {
      productBrands.set(key, bName);
    }
  }

  // Merge & deduplicate brands strictly
  const brandMap = new Map();

  for (let i = 0; i < rawBrands.length; i++) {
    const b = rawBrands[i];
    if (!b) continue;
    const name = String(b.brand_name || b.name || '').trim();
    if (!name || name.toLowerCase() === 'test id') continue;

    // Respect Admin Panel active/inactive status
    const rawStatus = String(b.status || '').trim().toLowerCase();
    if (b.is_active === false || rawStatus === 'inactive' || rawStatus === 'disabled' || rawStatus === 'hidden') {
      continue;
    }

    const key = name.toLowerCase();
    if (!brandMap.has(key)) {
      brandMap.set(key, {
        brand_id: b.brand_id || ('BRD-' + String(brandMap.size + 1).padStart(3, '0')),
        brand_name: name,
        brand_image: b.brand_image || b.image || '',
        brand_description: b.brand_description || b.description || 'অফিশিয়াল অথেন্টিক ব্র্যান্ড পণ্য।',
        statusLabel: b.status || 'সক্রিয়'
      });
    }
  }

  // Include any brands found in products
  productBrands.forEach((bName, key) => {
    if (!brandMap.has(key)) {
      brandMap.set(key, {
        brand_id: 'BRD-' + String(brandMap.size + 1).padStart(3, '0'),
        brand_name: bName,
        brand_image: productFirstThumb.get(key) || '',
        brand_description: 'অফিশিয়াল অথেন্টিক ব্র্যান্ড পণ্য।',
        statusLabel: 'সক্রিয়'
      });
    }
  });

  const brands = Array.from(brandMap.entries()).map(([key, b]) => ({
    ...b,
    brand_image: b.brand_image || productFirstThumb.get(key) || '/icon/logo.png',
    productCount: productCounts.get(key) || 0
  })).sort((a, b) => b.productCount - a.productCount || a.brand_name.localeCompare(b.brand_name));

  const lastSyncTime = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });

  return `
    <style id="dc-brand-page-styles">
      .br-wrapper,
      .br-wrapper * {
        box-sizing: border-box;
      }
      .br-wrapper {
        max-width: 1200px;
        width: 100%;
        margin: 0 auto;
        padding: 16px 14px 80px;
        overflow-x: hidden;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      }
      @media (min-width: 640px) {
        .br-wrapper {
          padding: 24px 20px 88px;
        }
      }

      @keyframes brFadeUp {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes brLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.82); }
      }
      @keyframes brBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes brSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .br-spin-icon {
        display: inline-block;
        animation: brSpin 0.8s linear infinite;
      }

      /* Hero Header Card */
      .br-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 55%, #ffffff 100%);
        border: 1px solid #a7f3d0;
        border-radius: 24px;
        padding: 24px 20px;
        margin-bottom: 26px;
        box-shadow: 0 10px 30px -12px rgba(16, 185, 129, 0.18);
        animation: brFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @media (min-width: 640px) {
        .br-hero-card {
          padding: 32px 32px;
          margin-bottom: 30px;
        }
      }
      .dark .br-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.42) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.28);
        box-shadow: 0 12px 32px -10px rgba(0, 0, 0, 0.45);
      }

      .br-hero-top {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 768px) {
        .br-hero-top {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }
      }
      .br-hero-left {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
      }
      .br-breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #64748b;
        margin-bottom: 2px;
      }
      .dark .br-breadcrumb {
        color: #94a3b8;
      }
      .br-live-badge {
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
      .dark .br-live-badge {
        color: #6ee7b7;
        background: rgba(16, 185, 129, 0.16);
      }
      .br-hero-title {
        margin: 4px 0 0 0;
        font-size: 1.55rem;
        line-height: 1.25;
        font-weight: 900;
        color: #0f172a;
      }
      @media (min-width: 640px) {
        .br-hero-title {
          font-size: 1.95rem;
        }
      }
      .dark .br-hero-title {
        color: #ffffff;
      }
      .br-hero-sub {
        margin: 2px 0 0 0;
        font-size: 13px;
        line-height: 1.55;
        color: #475569;
      }
      .dark .br-hero-sub {
        color: #cbd5e1;
      }

      .br-hero-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        flex-shrink: 0;
      }
      .br-stat-chip {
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
      .dark .br-stat-chip {
        background: #1e293b;
        border-color: rgba(16, 185, 129, 0.3);
        color: #6ee7b7;
      }
      .br-refresh-btn {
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
      .br-refresh-btn:hover {
        border-color: #10b981;
        color: #059669;
        transform: translateY(-1px);
      }
      .dark .br-refresh-btn {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #e2e8f0;
      }
      .dark .br-refresh-btn:hover {
        border-color: #34d399;
        color: #6ee7b7;
      }

      .br-toolbar {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 22px;
        padding-top: 18px;
        border-top: 1px solid rgba(16, 185, 129, 0.18);
      }
      @media (min-width: 640px) {
        .br-toolbar {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .br-search-wrap {
        position: relative;
        flex: 1;
        max-width: 440px;
        width: 100%;
        min-width: 0;
      }
      .br-search-input {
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
      .br-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
      }
      .dark .br-search-input {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #f8fafc;
      }

      /* Responsive Grid */
      .br-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 14px;
      }
      @media (max-width: 359px) {
        .br-grid {
          grid-template-columns: minmax(0, 1fr);
        }
      }
      @media (min-width: 640px) {
        .br-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
      }
      @media (min-width: 1024px) {
        .br-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 22px;
        }
      }

      /* Brand Card */
      .br-card {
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
        animation: brFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        min-width: 0;
      }
      @media (min-width: 640px) {
        .br-card {
          padding: 16px;
          border-radius: 22px;
        }
      }
      .br-card:hover {
        transform: translateY(-5px);
        border-color: #10b981;
        box-shadow: 0 16px 32px -12px rgba(16, 185, 129, 0.24);
      }
      .dark .br-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.45);
      }
      .dark .br-card:hover {
        border-color: #34d399;
      }

      .br-img-box {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        border-radius: 14px;
        overflow: hidden;
        background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
        border: 1px solid #f1f5f9;
        padding: 14px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 12px;
      }
      .dark .br-img-box {
        background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
        border-color: rgba(255, 255, 255, 0.06);
      }
      .br-img-box img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        transition: transform 0.35s ease;
      }
      .br-card:hover .br-img-box img {
        transform: scale(1.08);
      }

      .br-card-title-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 6px;
      }
      .br-card-desc {
        font-size: 11.5px;
        line-height: 1.5;
        color: #64748b;
        margin: 0;
      }
      .dark .br-card-desc {
        color: #94a3b8;
      }

      .br-status-pill {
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
      .dark .br-status-pill {
        background: rgba(15, 23, 42, 0.88);
        color: #6ee7b7;
      }
      .br-count-pill {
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

      /* Animated Shimmer Button */
      .br-anim-btn {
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
      .br-anim-btn::after {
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
      .br-anim-btn:hover::after {
        animation: brBtnShine 0.72s ease forwards;
      }
      .br-anim-btn:hover {
        transform: translateY(-1px);
        box-shadow: 0 10px 22px -6px rgba(16, 185, 129, 0.7);
      }
      .br-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .br-anim-btn:hover .br-btn-arrow {
        transform: translateX(4px);
      }
    </style>

    <div class="br-wrapper">

      <!-- Hero Header -->
      <div class="br-hero-card">
        <div class="br-hero-top">
          <div class="br-hero-left">
            <div class="br-breadcrumb">
              <a href="/" class="hover:text-emerald-600 transition font-medium">হোম</a>
              <span>/</span>
              <span class="text-slate-800 dark:text-slate-200 font-bold">ব্র্যান্ড সমূহ</span>
            </div>

            <div class="br-live-badge">
              <span style="width:7px;height:7px;border-radius:50%;background:#10b981;animation:brLiveDot 1.6s infinite;"></span>
              <span>${isLiveSynced ? 'এডমিন প্যানেল লাইভ সিঙ্কড' : 'ব্র্যান্ড ক্যাটালগ'} • ${escapeHtml(lastSyncTime)}</span>
            </div>

            <h1 class="br-hero-title">
              আমাদের ব্র্যান্ড পার্টনারগণ
            </h1>
            <p class="br-hero-sub">
              বিশ্বমানের শীর্ষস্থানীয় অথেন্টিক ব্র্যান্ডের গ্যাজেট ও পণ্য সামগ্রী।
            </p>
          </div>

          <div class="br-hero-actions">
            <div class="br-stat-chip">
              <span>🏷️</span>
              <span>মোট ${brands.length} টি ব্র্যান্ড</span>
            </div>
            <button
              type="button"
              id="btn-brand-live-refresh"
              onclick="window.refreshLiveBrands()"
              class="br-refresh-btn"
            >
              <span class="br-spin-icon">↻</span>
              <span>রিফ্রেশ</span>
            </button>
          </div>
        </div>

        <div class="br-toolbar">
          <div class="br-search-wrap">
            <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#94a3b8;pointer-events:none;">🔍</span>
            <input
              type="text"
              id="brand-live-search-input"
              placeholder="ব্র্যান্ড খুঁজুন..."
              class="br-search-input"
              oninput="window.filterAllBrands(this.value)"
              autocomplete="off"
            />
            <button
              type="button"
              id="brand-search-clear"
              onclick="window.clearBrandSearch()"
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

      <!-- Brands Grid -->
      <div id="brand-main-grid" class="br-grid">
        ${brands.map((b, idx) => {
          const shopUrl = '/products?brand=' + encodeURIComponent(b.brand_name);
          const delayMs = Math.min(idx * 35, 350);
          return `
            <div
              class="br-card"
              style="animation-delay: ${delayMs}ms;"
              data-brand-name="${escapeHtml(b.brand_name)}"
              data-brand-id="${escapeHtml(b.brand_id)}"
              data-brand-desc="${escapeHtml(b.brand_description)}"
            >
              <div>
                <a href="${shopUrl}" class="br-img-box">
                  <img
                    src="${escapeHtml(b.brand_image)}"
                    alt="${escapeHtml(b.brand_name)}"
                    loading="lazy"
                    onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');"
                  />
                  <span class="br-status-pill">
                    <span style="width:6px;height:6px;border-radius:50%;background:#10b981;"></span>
                    <span>${escapeHtml(b.statusLabel || 'সক্রিয়')}</span>
                  </span>
                  <span class="br-count-pill">${b.productCount} টি পণ্য</span>
                </a>

                <div class="br-card-title-row">
                  <h2 class="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white m-0 truncate" title="${escapeHtml(b.brand_name)}">
                    ${escapeHtml(b.brand_name)}
                  </h2>
                  <span class="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded flex-shrink-0">
                    ${escapeHtml(b.brand_id)}
                  </span>
                </div>

                <p class="br-card-desc line-clamp-2">
                  ${escapeHtml(b.brand_description)}
                </p>
              </div>

              <a href="${shopUrl}" class="br-anim-btn">
                <span>পণ্য দেখুন (${b.productCount})</span>
                <span class="br-btn-arrow">→</span>
              </a>
            </div>
          `;
        }).join('')}
      </div>

      <!-- Empty Search State -->
      <div id="brand-search-empty" class="hidden" style="margin-top:24px;padding:40px 24px;border-radius:24px;text-align:center;" >
        <div class="text-4xl" style="margin-bottom:10px;">🔍</div>
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white" style="margin:0 0 6px 0;">কোনো ব্র্যান্ড পাওয়া যায়নি</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400" style="margin:0 0 16px 0;">অন্য নাম দিয়ে খুঁজে দেখুন অথবা সার্চ মুছে ফেলুন।</p>
        <button type="button" onclick="window.clearBrandSearch()" class="br-anim-btn" style="width:auto;padding:10px 22px;">
          সকল ব্র্যান্ড দেখুন
        </button>
      </div>

    </div>
  `;
}
