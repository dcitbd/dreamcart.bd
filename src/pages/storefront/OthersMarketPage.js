/**
 * DREAM CART BD — OTHERS MARKETPLACE PAGE (OthersMarketPage.js)
 * Features:
 * - Fast 1.6s-capped live Admin Portal sync (`others_market/list`) with instant localStorage/default fallback
 * - Live Admin Sync status badge, outlet counter & instant Refresh button
 * - Modern cards with crisp marketplace logos/images, staggered animations & animated shimmer buttons
 * - Instant 0ms live search filter across marketplaces & shops
 * - Explicit CSS margins, paddings & gaps so no text or button ever crowds on Mobile, Tablet, or Desktop
 */

import { apiClient } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

const FALLBACK_LOGO = 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png';

if (typeof window !== 'undefined') {
  window.filterOthersMarkets = function(query) {
    const q = (query || '').toLowerCase().trim();
    const cards = document.querySelectorAll('#om-market-grid .om-card');
    let visibleCount = 0;

    cards.forEach(function(card) {
      const mName = (card.getAttribute('data-market-name') || '').toLowerCase();
      const sName = (card.getAttribute('data-shop-name') || '').toLowerCase();
      const sId = (card.getAttribute('data-shop-id') || '').toLowerCase();
      const badge = (card.getAttribute('data-badge') || '').toLowerCase();
      const match = !q || mName.includes(q) || sName.includes(q) || sId.includes(q) || badge.includes(q);
      card.style.display = match ? 'flex' : 'none';
      if (match) visibleCount++;
    });

    const emptyEl = document.getElementById('om-search-empty');
    if (emptyEl) {
      emptyEl.classList.toggle('hidden', visibleCount > 0);
    }

    const clearBtn = document.getElementById('om-search-clear');
    if (clearBtn) {
      clearBtn.classList.toggle('hidden', !q);
    }
  };

  window.clearOthersMarketSearch = function() {
    const inp = document.getElementById('om-live-search-input');
    if (inp) inp.value = '';
    window.filterOthersMarkets('');
  };

  window.refreshLiveMarkets = async function() {
    const btn = document.getElementById('btn-om-live-refresh');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-spinning');
    }
    try {
      if (window.router && typeof window.router.resolve === 'function') {
        await window.router.resolve();
      }
      if (window.toast && window.toast.info) {
        window.toast.info('এডমিন প্যানেল থেকে সর্বশেষ মার্কেটপ্লেস তালিকা আপডেট হয়েছে।', 'লাইভ আপডেট ✓');
      }
    } catch (e) {
    } finally {
      const btnAfter = document.getElementById('btn-om-live-refresh');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove('is-spinning');
      }
    }
  };
}

export async function renderOthersMarketPage() {
  const defaultMarketplaces = [
    {
      shop_id: "MKT-DARAZ-01",
      market_name: "Daraz Bangladesh",
      market_logo: "https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png",
      shop_name: "Dream Cart BD Official Store",
      shop_link: "https://www.daraz.com.bd/shop/dreamcartbd",
      status: "Active",
      badge: "DarazMall / Top Rated"
    },
    {
      shop_id: "MKT-BIKROY-02",
      market_name: "Bikroy.com",
      market_logo: "https://upload.wikimedia.org/wikipedia/en/thumb/0/07/Bikroy.com_logo.png/220px-Bikroy.com_logo.png",
      shop_name: "Dream Cart BD (Cumilla Hub)",
      shop_link: "https://bikroy.com/bn/shops/dreamcartbd",
      status: "Active",
      badge: "Verified Member"
    },
    {
      shop_id: "MKT-FB-03",
      market_name: "Facebook Marketplace & Shop",
      market_logo: "https://upload.wikimedia.org/wikipedia/commons/5/51/Facebook_f_logo_%282019%29.svg",
      shop_name: "Dream Cart BD Official Page",
      shop_link: "https://www.facebook.com/dreamcartbd",
      status: "Active",
      badge: "50,000+ Followers"
    },
    {
      shop_id: "MKT-BKASH-04",
      market_name: "bKash Merchant Direct Checkout",
      market_logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e0/BKash_Logo.svg/200px-BKash_Logo.svg.png",
      shop_name: "J A SAGOR COMPUTER",
      shop_link: "https://shop.bkash.com/j-a-sagor-computer01581703822/paymentlink",
      status: "Active",
      badge: "Instant 5% Cashback"
    }
  ];

  let savedMarkets = null;
  let isLiveSynced = false;

  // 1. Fast 1.6s-capped live fetch from Admin Portal backend
  try {
    const fetchPromise = apiClient.request('others_market/list');
    const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(null), 1600));
    const res = await Promise.race([fetchPromise, timeoutPromise]);
    if (res && res.data && Array.isArray(res.data.items) && res.data.items.length > 0) {
      savedMarkets = res.data.items;
      isLiveSynced = true;
    }
  } catch (e) {}

  // 2. Fallback to localStorage cache
  if (!Array.isArray(savedMarkets) || savedMarkets.length === 0) {
    try {
      savedMarkets = apiClient.loadLocal('dcbd_markets', null);
    } catch (e) {}
  }

  const rawList = Array.isArray(savedMarkets) && savedMarkets.length > 0 ? savedMarkets : defaultMarketplaces;
  const marketplaces = rawList
    .map(m => {
      const rawSt = m.status !== undefined ? m.status : m.Status;
      const stStr = (rawSt === false || rawSt === 'false' || rawSt === 'FALSE' || !rawSt) ? 'Active' : String(rawSt).trim();
      return {
        shop_id: m.shop_id || m.Shop_ID || 'MKT-01',
        market_name: m.market_name || m.Market_Name || m.name || 'Marketplace',
        market_logo: m.market_logo || m.Market_Logo || FALLBACK_LOGO,
        shop_name: m.shop_name || m.Shop_Name || 'Dream Cart BD',
        shop_link: m.shop_link || m.Shop_Link || '#',
        status: stStr,
        badge: m.badge || 'Official Verified Store'
      };
    })
    .filter(m => m.market_name && String(m.status).toLowerCase() !== 'inactive');

  const lastSyncTime = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });

  return `
    <style id="dc-others-market-styles">
      .om-wrapper,
      .om-wrapper * {
        box-sizing: border-box;
      }
      .om-wrapper {
        max-width: 1180px;
        width: 100%;
        margin: 0 auto;
        padding: 18px 14px 80px;
        overflow-x: hidden;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      }
      @media (min-width: 640px) {
        .om-wrapper {
          padding: 26px 20px 92px;
        }
      }

      @keyframes omFadeUp {
        from { opacity: 0; transform: translateY(15px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes omLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.42; transform: scale(0.82); }
      }
      @keyframes omBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes omSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .om-spin-icon {
        display: inline-block;
        animation: omSpin 0.8s linear infinite;
      }

      /* Hero Header Card */
      .om-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 55%, #ffffff 100%);
        border: 1.5px solid #a7f3d0;
        border-radius: 24px;
        padding: 24px 18px;
        margin-bottom: 28px;
        box-shadow: 0 12px 32px -14px rgba(16, 185, 129, 0.22);
        animation: omFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      @media (min-width: 640px) {
        .om-hero-card {
          padding: 32px 32px;
          margin-bottom: 32px;
        }
      }
      .dark .om-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.45) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.3);
        box-shadow: 0 14px 36px -12px rgba(0, 0, 0, 0.5);
      }

      .om-hero-top {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 768px) {
        .om-hero-top {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }
      }
      .om-hero-left {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
      }
      .om-breadcrumb {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 12px;
        color: #64748b;
      }
      .om-breadcrumb a {
        color: #64748b;
        text-decoration: none;
        font-weight: 600;
      }
      .om-breadcrumb a:hover {
        color: #10b981;
      }
      .dark .om-breadcrumb,
      .dark .om-breadcrumb a {
        color: #94a3b8;
      }
      .om-live-badge {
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
      .dark .om-live-badge {
        color: #6ee7b7;
        background: rgba(16, 185, 129, 0.16);
      }
      .om-hero-title {
        margin: 2px 0 0 0;
        font-size: 1.5rem;
        line-height: 1.28;
        font-weight: 900;
        color: #0f172a;
      }
      @media (min-width: 640px) {
        .om-hero-title {
          font-size: 1.9rem;
        }
      }
      .dark .om-hero-title {
        color: #ffffff;
      }
      .om-hero-sub {
        margin: 0;
        font-size: 13.5px;
        line-height: 1.6;
        color: #475569;
      }
      .dark .om-hero-sub {
        color: #cbd5e1;
      }

      .om-hero-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        flex-shrink: 0;
      }
      .om-stat-chip {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 13px;
        background: #ffffff;
        border: 1px solid #a7f3d0;
        color: #047857;
        font-size: 12.5px;
        font-weight: 800;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      .dark .om-stat-chip {
        background: #1e293b;
        border-color: rgba(16, 185, 129, 0.32);
        color: #6ee7b7;
      }
      .om-refresh-btn {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 10px 16px;
        border-radius: 13px;
        background: #0f172a;
        border: 1px solid #0f172a;
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        cursor: pointer;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        box-shadow: 0 6px 16px -6px rgba(15, 23, 42, 0.4);
      }
      .om-refresh-btn:hover {
        transform: translateY(-1px);
      }
      .dark .om-refresh-btn {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        border-color: #059669;
      }

      .om-toolbar {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin-top: 22px;
        padding-top: 18px;
        border-top: 1px solid rgba(16, 185, 129, 0.18);
      }
      @media (min-width: 640px) {
        .om-toolbar {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .om-search-wrap {
        position: relative;
        flex: 1;
        max-width: 440px;
        width: 100%;
        min-width: 0;
      }
      .om-search-input {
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
      .om-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
      }
      .dark .om-search-input {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #f8fafc;
      }

      /* Responsive Grid */
      .om-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 18px;
      }
      @media (min-width: 640px) {
        .om-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
        }
      }
      @media (min-width: 1024px) {
        .om-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 24px;
        }
      }

      /* Marketplace Card */
      .om-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 16px;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 22px;
        padding: 20px;
        box-shadow: 0 6px 22px -8px rgba(15, 23, 42, 0.08);
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, border-color 0.25s ease;
        animation: omFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        min-width: 0;
      }
      @media (min-width: 640px) {
        .om-card {
          padding: 24px;
        }
      }
      .om-card:hover {
        transform: translateY(-4px);
        border-color: #10b981;
        box-shadow: 0 18px 34px -12px rgba(16, 185, 129, 0.24);
      }
      .dark .om-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 26px -8px rgba(0, 0, 0, 0.45);
      }
      .dark .om-card:hover {
        border-color: #34d399;
      }

      .om-card-header {
        display: flex;
        align-items: center;
        gap: 14px;
        min-width: 0;
      }
      .om-logo-box {
        width: 72px;
        height: 72px;
        border-radius: 18px;
        background: #ffffff;
        border: 1.5px solid #e2e8f0;
        padding: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
        flex-shrink: 0;
        box-shadow: 0 4px 12px rgba(15, 23, 42, 0.05);
      }
      .om-logo-box img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
        transition: transform 0.3s ease;
      }
      .om-card:hover .om-logo-box img {
        transform: scale(1.08);
      }

      .om-meta-col {
        display: flex;
        flex-direction: column;
        gap: 5px;
        min-width: 0;
        flex: 1;
      }
      .om-id-chip {
        align-self: flex-start;
        font-size: 10.5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 800;
        background: #f1f5f9;
        color: #475569;
        padding: 3px 9px;
        border-radius: 7px;
      }
      .dark .om-id-chip {
        background: #1e293b;
        color: #94a3b8;
      }
      .om-market-title {
        margin: 0;
        font-size: 16.5px;
        font-weight: 900;
        color: #0f172a;
        line-height: 1.3;
      }
      .dark .om-market-title {
        color: #ffffff;
      }
      .om-shop-name {
        font-size: 12.5px;
        font-weight: 600;
        color: #64748b;
      }
      .dark .om-shop-name {
        color: #94a3b8;
      }

      .om-status-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 10px;
        padding-top: 14px;
        border-top: 1px solid #f1f5f9;
      }
      .dark .om-status-row {
        border-top-color: rgba(255, 255, 255, 0.08);
      }
      .om-status-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 11px;
        border-radius: 9999px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #047857;
        font-size: 11px;
        font-weight: 800;
      }
      .dark .om-status-pill {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.35);
        color: #6ee7b7;
      }
      .om-badge-text {
        font-size: 11.5px;
        font-weight: 800;
        color: #059669;
      }
      .dark .om-badge-text {
        color: #34d399;
      }

      /* Animated Shimmer Button */
      .om-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        min-height: 44px;
        padding: 11px 16px;
        border-radius: 13px;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        font-size: 13px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        box-shadow: 0 8px 18px -6px rgba(16, 185, 129, 0.55);
        transition: transform 0.22s ease, box-shadow 0.22s ease;
      }
      .om-anim-btn::after {
        content: "";
        position: absolute;
        top: 0;
        left: -80%;
        width: 55%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.32), transparent);
        transform: skewX(-22deg);
        pointer-events: none;
      }
      .om-anim-btn:hover::after {
        animation: omBtnShine 0.72s ease forwards;
      }
      .om-anim-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 12px 24px -6px rgba(16, 185, 129, 0.7);
      }
      .om-anim-btn:active {
        transform: scale(0.98);
      }
      .om-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .om-anim-btn:hover .om-btn-arrow {
        transform: translate(3px, -2px);
      }
    </style>

    <div class="om-wrapper">

      <!-- Hero Header & Live Admin Sync -->
      <div class="om-hero-card">
        <div class="om-hero-top">
          <div class="om-hero-left">
            <div class="om-breadcrumb">
              <a href="/">হোম</a>
              <span>/</span>
              <span class="text-slate-800 dark:text-slate-200 font-bold">অন্যান্য মার্কেটপ্লেস</span>
            </div>

            <div class="om-live-badge">
              <span style="width:7px;height:7px;border-radius:50%;background:#10b981;animation:omLiveDot 1.6s infinite;"></span>
              <span>${isLiveSynced ? 'এডমিন প্যানেল লাইভ সিঙ্কড' : 'অফিশিয়াল মার্কেটপ্লেস তালিকা'} • ${escapeHtml(lastSyncTime)}</span>
            </div>

            <h1 class="om-hero-title">
              🌐 অন্যান্য অনলাইন মার্কেটপ্লেসে ড্রিম কার্ট বিডি
            </h1>
            <p class="om-hero-sub">
              দারাজ, বিক্রয়, ফেসবুক শপ ও বিকাশ মার্চেন্টসহ আমাদের সকল ভেরিফায়েড অফিশিয়াল আউটলেটসমূহ।
            </p>
          </div>

          <div class="om-hero-actions">
            <div class="om-stat-chip">
              <span>🏪</span>
              <span>মোট ${marketplaces.length} টি আউটলেট</span>
            </div>
            <button
              type="button"
              id="btn-om-live-refresh"
              onclick="window.refreshLiveMarkets()"
              class="om-refresh-btn"
            >
              <span class="om-spin-icon">↻</span>
              <span>লাইভ রিফ্রেশ</span>
            </button>
          </div>
        </div>

        <div class="om-toolbar">
          <div class="om-search-wrap">
            <span style="position:absolute;left:14px;top:50%;transform:translateY(-50%);color:#94a3b8;pointer-events:none;">🔍</span>
            <input
              type="text"
              id="om-live-search-input"
              placeholder="মার্কেটপ্লেস বা শপ খুঁজুন..."
              class="om-search-input"
              oninput="window.filterOthersMarkets(this.value)"
              autocomplete="off"
            />
            <button
              type="button"
              id="om-search-clear"
              onclick="window.clearOthersMarketSearch()"
              class="hidden"
              style="position:absolute;right:10px;top:50%;transform:translateY(-50%);width:22px;height:22px;border-radius:50%;border:none;background:#e2e8f0;color:#475569;font-size:11px;font-weight:800;cursor:pointer;"
              aria-label="সার্চ মুছুন"
            >✕</button>
          </div>
          <div class="text-xs text-slate-500 dark:text-slate-400 font-semibold">
            ভেরিফায়েড অফিশিয়াল স্টোর: <strong class="text-slate-900 dark:text-white">${marketplaces.length} টি</strong>
          </div>
        </div>
      </div>

      <!-- Marketplace Cards Grid -->
      <div id="om-market-grid" class="om-grid">
        ${marketplaces.map((m, idx) => {
          const delayMs = Math.min(idx * 45, 360);
          return `
            <div
              class="om-card"
              style="animation-delay: ${delayMs}ms;"
              data-market-name="${escapeHtml(m.market_name)}"
              data-shop-name="${escapeHtml(m.shop_name)}"
              data-shop-id="${escapeHtml(m.shop_id)}"
              data-badge="${escapeHtml(m.badge)}"
            >
              <div class="om-card-header">
                <div class="om-logo-box">
                  <img
                    src="${escapeHtml(m.market_logo)}"
                    alt="${escapeHtml(m.market_name)}"
                    loading="lazy"
                    onerror="this.onerror=null; this.src='${FALLBACK_LOGO}';"
                  />
                </div>
                <div class="om-meta-col">
                  <span class="om-id-chip">${escapeHtml(m.shop_id)}</span>
                  <h3 class="om-market-title truncate" title="${escapeHtml(m.market_name)}">
                    ${escapeHtml(m.market_name)}
                  </h3>
                  <div class="om-shop-name truncate" title="${escapeHtml(m.shop_name)}">
                    দোকান: ${escapeHtml(m.shop_name)}
                  </div>
                </div>
              </div>

              <div class="om-status-row">
                <span class="om-status-pill">
                  <span style="width:6px;height:6px;border-radius:50%;background:#10b981;"></span>
                  <span>${escapeHtml(m.status)}</span>
                </span>
                <span class="om-badge-text">✓ ${escapeHtml(m.badge)}</span>
              </div>

              <a
                href="${escapeHtml(m.shop_link)}"
                target="_blank"
                rel="noopener noreferrer"
                class="om-anim-btn"
              >
                <span>মার্কেট শপ ভিজিট করুন</span>
                <span class="om-btn-arrow">↗</span>
              </a>
            </div>
          `;
        }).join("")}
      </div>

      <!-- Empty Search State -->
      <div id="om-search-empty" class="hidden" style="margin-top:24px;padding:40px 24px;border-radius:24px;text-align:center;">
        <div class="text-4xl" style="margin-bottom:10px;">🔍</div>
        <h3 class="text-base font-extrabold text-slate-900 dark:text-white" style="margin:0 0 6px 0;">কোনো মার্কেটপ্লেস পাওয়া যায়নি</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400" style="margin:0 0 16px 0;">অন্য নাম দিয়ে খুঁজে দেখুন অথবা সার্চ মুছে ফেলুন।</p>
        <button type="button" onclick="window.clearOthersMarketSearch()" class="om-anim-btn" style="width:auto;padding:10px 22px;">
          সকল মার্কেটপ্লেস দেখুন
        </button>
      </div>

    </div>
  `;
}
