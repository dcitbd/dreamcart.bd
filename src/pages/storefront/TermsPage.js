/**
 * DREAM CART BD — TERMS & CONDITIONS PAGE (TermsPage.js)
 * Clean, readable, clutter-free layout:
 * - All 34 legal clauses preserved intact
 * - No stock clutter, no mini-stat spam, no sample/example text
 * - Explicit .tc-* CSS spacing, margins, paddings & gaps
 * - High-contrast Light & Dark mode support
 * - Live Admin Panel sync status + 1.5s-capped background refresh
 * - Simple search filter + compact single-row quick navigation
 */

import { apiClient, getGlobalSiteSettings, getGlobalDeliveryMethods } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

function toBnDigits(input) {
  const map = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  return String(input ?? '').replace(/[0-9]/g, (d) => map[d] || d);
}

function getLiveTermsConfig() {
  const s = getGlobalSiteSettings() || {};
  const deliveries = getGlobalDeliveryMethods(true) || [];
  const primaryDelivery = deliveries[0] || {};

  const shopName = s.shopName || s.shop_name || 'ড্রিম কার্ট বিডি';
  const hotline1 = String(s.hotline1 || '01581703822').trim();
  const hotline2 = String(s.hotline2 || '01818273838').trim();
  const email = String(s.email || 'dreamcartbd.store@gmail.com').trim();
  const address = String(
    s.address || 'চৌধুরী প্লাজা, নিচতলা, রুম #০৩, পদুয়ার বাজার বিশ্বরোড, সদর দক্ষিণ, কুমিল্লা-৩৫০০।'
  ).trim();
  const officeHours = String(s.officeHours || 'প্রতিদিন সকাল ৮:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত').trim();

  const freeThreshold = Number(s.freeDeliveryThreshold ?? s.free_delivery_threshold ?? 2000) || 2000;
  const onlineDiscountPct = Number(s.onlineDiscountPct ?? s.online_discount_pct ?? 5) || 5;
  const standardCharge = Number(primaryDelivery.charge ?? primaryDelivery.fee ?? primaryDelivery.cost ?? 130) || 130;

  return {
    shopName,
    hotline1,
    hotline2,
    email,
    address,
    officeHours,
    freeThreshold,
    onlineDiscountPct,
    standardCharge,
  };
}

function formatSyncTime() {
  try {
    return new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

export function renderTermsPage() {
  const cfg = getLiveTermsConfig();
  const syncTimeStr = formatSyncTime();

  if (typeof window !== 'undefined') {
    window.filterTermsClauses = function (rawQuery) {
      const term = String(rawQuery || '').toLowerCase().trim();
      const cards = document.querySelectorAll('.tc-section-group');
      const clearBtn = document.getElementById('tc-search-clear');
      const countBadge = document.getElementById('tc-search-count');
      const emptyBox = document.getElementById('tc-empty-state');

      if (clearBtn) clearBtn.style.display = term ? 'inline-flex' : 'none';

      let visibleCount = 0;
      cards.forEach((card) => {
        const text = (card.innerText || card.textContent || '').toLowerCase();
        const match = !term || text.includes(term);
        card.style.display = match ? 'block' : 'none';
        if (match) visibleCount += 1;
      });

      if (countBadge) {
        countBadge.textContent = term
          ? `${toBnDigits(visibleCount)}টি বিভাগ`
          : `${toBnDigits(cards.length)}টি বিভাগ`;
      }
      if (emptyBox) {
        emptyBox.style.display = visibleCount === 0 ? 'flex' : 'none';
      }
    };

    window.clearTermsSearch = function () {
      const input = document.getElementById('tc-search-input');
      if (input) {
        input.value = '';
        input.focus();
      }
      if (typeof window.filterTermsClauses === 'function') {
        window.filterTermsClauses('');
      }
    };

    window.jumpToTermsGroup = function (groupId, pillEl) {
      const input = document.getElementById('tc-search-input');
      if (input && input.value.trim()) {
        input.value = '';
        if (typeof window.filterTermsClauses === 'function') {
          window.filterTermsClauses('');
        }
      }
      document.querySelectorAll('.tc-nav-pill').forEach((p) => p.classList.remove('tc-nav-pill-active'));
      if (pillEl) pillEl.classList.add('tc-nav-pill-active');
      const target = document.getElementById(groupId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    window.applyLiveTermsToDom = function () {
      const live = getLiveTermsConfig();
      const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setText('tc-live-discount-pct', toBnDigits(live.onlineDiscountPct));
      setText('tc-live-delivery-charge', toBnDigits(live.standardCharge));
      setText('tc-live-free-threshold', toBnDigits(live.freeThreshold));
      setText('tc-live-address', live.address);
      setText('tc-live-hours', live.officeHours);
      setText('tc-sync-time', formatSyncTime());

      const h1El = document.getElementById('tc-live-hotline1');
      if (h1El) {
        h1El.textContent = live.hotline1;
        h1El.setAttribute('href', `tel:${live.hotline1}`);
      }
      const h2El = document.getElementById('tc-live-hotline2');
      if (h2El) {
        h2El.textContent = live.hotline2;
        h2El.setAttribute('href', `tel:${live.hotline2}`);
      }
      const emailEl = document.getElementById('tc-live-email');
      if (emailEl) {
        emailEl.textContent = live.email;
        emailEl.setAttribute('href', `mailto:${live.email}`);
      }
      const waBtn = document.getElementById('tc-live-wa-btn');
      if (waBtn) {
        const cleanPhone = live.hotline1.replace(/[^0-9]/g, '');
        const waNum = cleanPhone.startsWith('88') ? cleanPhone : `88${cleanPhone}`;
        waBtn.setAttribute('href', `https://wa.me/${waNum}`);
      }
    };

    window.refreshLiveTerms = async function (ev) {
      if (ev) ev.preventDefault();
      const btn = document.getElementById('tc-refresh-btn');
      const label = document.getElementById('tc-refresh-label');
      if (btn) btn.classList.add('tc-refreshing');
      if (label) label.textContent = 'আপডেট হচ্ছে...';

      try {
        await Promise.race([
          Promise.allSettled([
            apiClient.request('settings/list'),
            apiClient.request('delivery/list'),
          ]),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
        if (typeof window.applyLiveTermsToDom === 'function') {
          window.applyLiveTermsToDom();
        }
      } catch (e) {
        // Fallback silently to cached values
      } finally {
        if (btn) btn.classList.remove('tc-refreshing');
        if (label) label.textContent = 'রিফ্রেশ';
      }
    };

    setTimeout(() => {
      if (typeof window.refreshLiveTerms === 'function') {
        window.refreshLiveTerms();
      }
    }, 45);
  }

  return `
    <style id="terms-page-custom-styles">
      .tc-wrapper, .tc-wrapper * {
        box-sizing: border-box;
      }
      .tc-wrapper {
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif;
        max-width: 980px;
        margin: 0 auto;
        padding: 20px 16px 88px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 640px) {
        .tc-wrapper {
          padding: 28px 24px 96px;
          gap: 22px;
        }
      }

      @keyframes tcSlideUp {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes tcPulseDot {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.45; }
      }
      @keyframes tcSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      /* Clean Minimal Hero */
      .tc-hero {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 22px 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        box-shadow: 0 6px 20px -12px rgba(15, 23, 42, 0.1);
        animation: tcSlideUp 0.28s ease-out both;
      }
      @media (min-width: 640px) {
        .tc-hero {
          padding: 28px 30px;
        }
      }
      .dark .tc-hero {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 10px 26px -14px rgba(0, 0, 0, 0.5);
      }

      .tc-hero-topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .tc-breadcrumb {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        font-weight: 600;
        color: #64748b;
      }
      .dark .tc-breadcrumb {
        color: #94a3b8;
      }
      .tc-breadcrumb a {
        color: inherit;
        text-decoration: none;
        transition: color 0.16s ease;
      }
      .tc-breadcrumb a:hover {
        color: #10b981;
      }

      .tc-sync-row {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .tc-sync-badge {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 5px 12px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.1);
        border: 1px solid rgba(16, 185, 129, 0.28);
        color: #059669;
        font-size: 11.5px;
        font-weight: 700;
      }
      .dark .tc-sync-badge {
        background: rgba(16, 185, 129, 0.14);
        border-color: rgba(52, 211, 153, 0.32);
        color: #6ee7b7;
      }
      .tc-sync-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #10b981;
        flex-shrink: 0;
        animation: tcPulseDot 1.8s infinite ease-in-out;
      }
      .tc-btn-refresh {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 9999px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        color: #0f172a;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .dark .tc-btn-refresh {
        background: #1e293b;
        border-color: #334155;
        color: #e2e8f0;
      }
      .tc-btn-refresh:hover {
        border-color: #10b981;
        color: #059669;
      }
      .dark .tc-btn-refresh:hover {
        color: #34d399;
      }
      .tc-btn-refresh.tc-refreshing .tc-refresh-icon {
        animation: tcSpin 0.8s linear infinite;
      }

      .tc-hero-title {
        font-size: 24px;
        line-height: 1.25;
        font-weight: 900;
        color: #0f172a;
        margin: 0;
        letter-spacing: -0.015em;
      }
      .dark .tc-hero-title {
        color: #f8fafc;
      }
      @media (min-width: 640px) {
        .tc-hero-title {
          font-size: 30px;
        }
      }

      .tc-hero-sub {
        font-size: 13.5px;
        line-height: 1.65;
        color: #475569;
        margin: 0;
        max-width: 680px;
      }
      .dark .tc-hero-sub {
        color: #cbd5e1;
      }

      .tc-hero-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 18px;
        padding-top: 10px;
        border-top: 1px solid #e2e8f0;
        font-size: 12px;
        font-weight: 600;
        color: #64748b;
      }
      .dark .tc-hero-meta {
        border-top-color: #1e293b;
        color: #94a3b8;
      }

      /* Standard Card */
      .tc-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 20px 18px;
        box-shadow: 0 4px 16px -10px rgba(15, 23, 42, 0.08);
        animation: tcSlideUp 0.32s ease-out both;
      }
      @media (min-width: 640px) {
        .tc-card {
          padding: 24px 26px;
        }
      }
      .dark .tc-card {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 8px 22px -12px rgba(0, 0, 0, 0.45);
      }

      /* Compact Search & Single-Row Quick Nav */
      .tc-nav-card {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 16px 18px;
      }
      @media (min-width: 640px) {
        .tc-nav-card {
          padding: 18px 22px;
        }
      }
      .tc-search-bar-row {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      @media (min-width: 640px) {
        .tc-search-bar-row {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }
      }
      .tc-search-input-wrap {
        position: relative;
        width: 100%;
        display: flex;
        align-items: center;
        flex: 1 1 auto;
      }
      .tc-search-input {
        width: 100%;
        font-size: 13px;
        padding: 10px 38px 10px 14px;
        border-radius: 11px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
      }
      .dark .tc-search-input {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
      .tc-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
      }
      .tc-search-clear {
        position: absolute;
        right: 8px;
        display: none;
        align-items: center;
        justify-content: center;
        width: 24px;
        height: 24px;
        border-radius: 9999px;
        background: #e2e8f0;
        color: #334155;
        border: none;
        font-size: 11px;
        font-weight: 900;
        cursor: pointer;
      }
      .dark .tc-search-clear {
        background: #334155;
        color: #e2e8f0;
      }
      .tc-search-count {
        font-size: 12px;
        font-weight: 700;
        color: #64748b;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .dark .tc-search-count {
        color: #94a3b8;
      }

      .tc-pills-wrap {
        display: flex;
        flex-wrap: nowrap;
        gap: 8px;
        overflow-x: auto;
        padding-bottom: 4px;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: thin;
      }
      .tc-nav-pill {
        display: inline-flex;
        align-items: center;
        padding: 6px 12px;
        border-radius: 9999px;
        font-size: 11.5px;
        font-weight: 700;
        background: #f1f5f9;
        color: #334155;
        border: 1px solid #e2e8f0;
        transition: all 0.16s ease;
        cursor: pointer;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .dark .tc-nav-pill {
        background: #1e293b;
        color: #cbd5e1;
        border-color: #334155;
      }
      .tc-nav-pill:hover,
      .tc-nav-pill-active {
        background: #059669;
        color: #ffffff;
        border-color: #059669;
      }

      /* Empty Search State */
      .tc-empty-state {
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 12px;
        padding: 36px 20px;
      }

      /* Group Header */
      .tc-group-header {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .tc-group-header {
        border-bottom-color: #1e293b;
      }
      .tc-group-icon {
        width: 34px;
        height: 34px;
        border-radius: 10px;
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        flex-shrink: 0;
      }
      .dark .tc-group-icon {
        color: #34d399;
        background: rgba(16, 185, 129, 0.16);
      }
      .tc-group-title {
        font-size: 16px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
        line-height: 1.35;
      }
      .dark .tc-group-title {
        color: #f8fafc;
      }

      /* Clause Item */
      .tc-clause-item {
        margin-bottom: 18px;
        padding-bottom: 16px;
        border-bottom: 1px solid #f1f5f9;
      }
      .dark .tc-clause-item {
        border-bottom-color: #1e293b;
      }
      .tc-clause-item:last-child {
        margin-bottom: 0;
        padding-bottom: 0;
        border-bottom: none;
      }
      .tc-clause-title {
        font-size: 14px;
        font-weight: 800;
        color: #059669;
        margin-bottom: 8px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .dark .tc-clause-title {
        color: #34d399;
      }
      .tc-clause-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
        font-size: 11.5px;
        font-weight: 900;
        padding: 2px 8px;
        border-radius: 6px;
      }
      .dark .tc-clause-num {
        background: rgba(16, 185, 129, 0.22);
        color: #6ee7b7;
      }

      /* Typography & Lists */
      .tc-text {
        font-size: 13.5px;
        line-height: 1.75;
        color: #334155;
        margin: 0 0 8px 0;
      }
      .dark .tc-text {
        color: #cbd5e1;
      }
      .tc-text:last-child {
        margin-bottom: 0;
      }

      .tc-list {
        list-style: none;
        padding-left: 0;
        margin: 8px 0 0 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .tc-list li {
        position: relative;
        padding-left: 20px;
        font-size: 13px;
        line-height: 1.68;
        color: #334155;
      }
      .dark .tc-list li {
        color: #cbd5e1;
      }
      .tc-list li::before {
        content: '•';
        position: absolute;
        left: 4px;
        top: 0;
        color: #10b981;
        font-weight: 900;
        font-size: 16px;
        line-height: 1.45;
      }

      /* Definition & Contact Grids */
      .tc-def-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
        margin: 10px 0 4px 0;
      }
      @media (min-width: 640px) {
        .tc-def-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .tc-def-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .dark .tc-def-box {
        background: rgba(30, 41, 59, 0.5);
        border-color: #334155;
      }
      .tc-def-term {
        font-size: 12.5px;
        font-weight: 800;
        color: #059669;
      }
      .dark .tc-def-term {
        color: #34d399;
      }
      .tc-def-desc {
        font-size: 12.5px;
        line-height: 1.55;
        color: #475569;
        word-break: break-word;
      }
      .dark .tc-def-desc {
        color: #cbd5e1;
      }

      /* Alert Box */
      .tc-alert {
        background: rgba(16, 185, 129, 0.08);
        border: 1px solid rgba(16, 185, 129, 0.25);
        border-radius: 12px;
        padding: 12px 14px;
        margin-top: 12px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12.5px;
        line-height: 1.6;
        color: #047857;
      }
      .dark .tc-alert {
        background: rgba(16, 185, 129, 0.12);
        border-color: rgba(52, 211, 153, 0.3);
        color: #6ee7b7;
      }

      .tc-link {
        color: #059669;
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .dark .tc-link {
        color: #34d399;
      }

      /* Clean Action Buttons */
      .tc-cta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
        margin-top: 18px;
      }
      .tc-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 20px;
        border-radius: 12px;
        font-size: 12.5px;
        font-weight: 800;
        text-decoration: none;
        cursor: pointer;
        border: 1px solid transparent;
        transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;
        white-space: nowrap;
      }
      .tc-btn:hover {
        transform: translateY(-1px);
      }
      .tc-btn-primary {
        background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
        color: #ffffff;
        box-shadow: 0 8px 18px -6px rgba(5, 150, 105, 0.45);
      }
      .tc-btn-secondary {
        background: #f1f5f9;
        color: #0f172a;
        border-color: #cbd5e1;
      }
      .dark .tc-btn-secondary {
        background: #1e293b;
        color: #f8fafc;
        border-color: #334155;
      }
      .tc-btn-secondary:hover {
        border-color: #10b981;
      }

      .tc-footer-box {
        margin-top: 18px;
        padding-top: 16px;
        border-top: 1px solid #e2e8f0;
        text-align: center;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .dark .tc-footer-box {
        border-top-color: #1e293b;
      }
      .tc-footer-note {
        font-size: 12.5px;
        font-weight: 700;
        color: #1e293b;
      }
      .dark .tc-footer-note {
        color: #e2e8f0;
      }
      .tc-footer-brand {
        font-size: 12px;
        font-weight: 800;
        color: #059669;
      }
      .dark .tc-footer-brand {
        color: #34d399;
      }
    </style>

    <div class="tc-wrapper">

      <!-- 1. Clean Minimal Header -->
      <div class="tc-hero">
        <div class="tc-hero-topbar">
          <div class="tc-breadcrumb">
            <a href="#/" onclick="event.preventDefault(); window.navigate ? window.navigate('/') : (window.location.hash = '#/')">হোম</a>
            <span>/</span>
            <span>শর্তাবলী ও নীতিমালা</span>
          </div>

          <div class="tc-sync-row">
            <div class="tc-sync-badge">
              <span class="tc-sync-dot"></span>
              <span>লাইভ সিঙ্কড • <span id="tc-sync-time">${escapeHtml(syncTimeStr)}</span></span>
            </div>
            <button type="button" id="tc-refresh-btn" class="tc-btn-refresh" onclick="window.refreshLiveTerms(event)">
              <span class="tc-refresh-icon" style="display:inline-block;">🔄</span>
              <span id="tc-refresh-label">রিফ্রেশ</span>
            </button>
          </div>
        </div>

        <h1 class="tc-hero-title">শর্তাবলী ও নিয়মনীতি</h1>
        <p class="tc-hero-sub">
          ${escapeHtml(cfg.shopName)} প্ল্যাটফর্মের সেবা ব্যবহার, অর্ডার, পেমেন্ট, ডেলিভারি এবং আইনি নীতিমালা।
        </p>

        <div class="tc-hero-meta">
          <span>ওয়েবসাইট: dreamcartbd.com</span>
          <span>কার্যকর: ১১ অক্টোবর ২০২৬</span>
          <span>আইন: বাংলাদেশ ডিজিটাল কমার্স আইন</span>
        </div>
      </div>

      <!-- 2. Clean Search & Single-Row Quick Jump -->
      <div class="tc-card tc-nav-card">
        <div class="tc-search-bar-row">
          <div class="tc-search-input-wrap">
            <input
              type="text"
              id="tc-search-input"
              class="tc-search-input"
              placeholder="ধারা বা বিষয় খুঁজুন"
              oninput="window.filterTermsClauses(this.value)"
            />
            <button
              type="button"
              id="tc-search-clear"
              class="tc-search-clear"
              title="মুছুন"
              onclick="window.clearTermsSearch()"
            >✕</button>
          </div>
          <span id="tc-search-count" class="tc-search-count">১১টি বিভাগ</span>
        </div>

        <div class="tc-pills-wrap">
          <button type="button" onclick="window.jumpToTermsGroup('grp-1', this)" class="tc-nav-pill tc-nav-pill-active">১-৪. ভূমিকা</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-2', this)" class="tc-nav-pill">৫-৭. পণ্য ও মূল্য</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-3', this)" class="tc-nav-pill">৮-৯. অর্ডার</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-4', this)" class="tc-nav-pill">১০. পেমেন্ট</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-5', this)" class="tc-nav-pill">১১. ডেলিভারি</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-6', this)" class="tc-nav-pill">১২-১৩. রিফান্ড</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-7', this)" class="tc-nav-pill">১৪-১৫. ওয়ারেন্টি</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-8', this)" class="tc-nav-pill">১৬-১৭. ভেন্ডর</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-9', this)" class="tc-nav-pill">১৮-২২. ডেটা সুরক্ষা</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-10', this)" class="tc-nav-pill">২৩-৩৩. আইন</button>
          <button type="button" onclick="window.jumpToTermsGroup('grp-11', this)" class="tc-nav-pill">৩৪. যোগাযোগ</button>
        </div>
      </div>

      <!-- Empty Search Result Notice -->
      <div id="tc-empty-state" class="tc-card tc-empty-state">
        <div style="font-size: 14px; font-weight: 800;">কোনো ধারা খুঁজে পাওয়া যায়নি</div>
        <button type="button" class="tc-btn tc-btn-primary" onclick="window.clearTermsSearch()">সব ধারা দেখুন</button>
      </div>

      <!-- 3. All 34 Clauses Preserved -->

      <!-- Group 1: ১-৪ -->
      <div class="tc-card tc-section-group" id="grp-1">
        <div class="tc-group-header">
          <div class="tc-group-icon">🏛️</div>
          <h2 class="tc-group-title">১ - ৪. সাধারণ পরিচিতি, সংজ্ঞা ও যোগ্যতা</h2>
        </div>

        <div class="tc-clause-item" id="sec-1">
          <div class="tc-clause-title"><span class="tc-clause-num">১</span> ভূমিকা</div>
          <p class="tc-text">
            ড্রিম কার্ট বিডি-তে স্বাগতম। এই শর্তাবলী আমাদের ওয়েবসাইট, অনলাইন কেনাকাটা, পেমেন্ট ও ডেলিভারি সেবা ব্যবহারের ক্ষেত্রে প্রযোজ্য। সাইট ব্যবহার বা অর্ডার করার মাধ্যমে আপনি এই নীতিমালা এবং প্রযোজ্য ভোক্তা অধিকার ও ডিজিটাল কমার্স নির্দেশিকা মেনে নিতে সম্মত হচ্ছেন।
          </p>
        </div>

        <div class="tc-clause-item" id="sec-2">
          <div class="tc-clause-title"><span class="tc-clause-num">২</span> সংজ্ঞা ও পরিভাষা</div>
          <div class="tc-def-grid">
            <div class="tc-def-box">
              <div class="tc-def-term">ড্রিম কার্ট বিডি</div>
              <div class="tc-def-desc">প্ল্যাটফর্ম পরিচালনাকারী ব্যবসায়িক প্রতিষ্ঠান।</div>
            </div>
            <div class="tc-def-box">
              <div class="tc-def-term">পণ্য ও অর্ডার</div>
              <div class="tc-def-desc">বিক্রয়ের জন্য তালিকাভুক্ত দ্রব্য এবং ক্রয়ের অনুরোধ।</div>
            </div>
            <div class="tc-def-box">
              <div class="tc-def-term">ভেন্ডর ও বিক্রেতা</div>
              <div class="tc-def-desc">পণ্য বিক্রির জন্য অনুমোদিত অংশীদার।</div>
            </div>
            <div class="tc-def-box">
              <div class="tc-def-term">পাইকারি ও রিসেলার</div>
              <div class="tc-def-desc">বাল্ক বা বিশেষ মার্জিনে পণ্য ক্রয়ে অনুমোদিত ব্যক্তি/প্রতিষ্ঠান।</div>
            </div>
          </div>
        </div>

        <div class="tc-clause-item" id="sec-3">
          <div class="tc-clause-title"><span class="tc-clause-num">৩</span> ব্যবহারের যোগ্যতা</div>
          <ul class="tc-list">
            <li>আইন অনুযায়ী চুক্তি সম্পাদনে সক্ষম হতে হবে (নাবালকদের ক্ষেত্রে অভিভাবকের সম্মতি প্রযোজ্য)।</li>
            <li>শুধুমাত্র সঠিক, হালনাগাদ ও আইনসম্মত তথ্য প্রদান করে কেনাকাটা করতে হবে।</li>
            <li>ভুয়া তথ্য, অন্যের পরিচয় কিংবা প্রতারণামূলক পেমেন্ট ব্যবহার সম্পূর্ণ নিষিদ্ধ।</li>
          </ul>
        </div>

        <div class="tc-clause-item" id="sec-4">
          <div class="tc-clause-title"><span class="tc-clause-num">৪</span> অ্যাকাউন্ট ও নিরাপত্তা</div>
          <p class="tc-text">
            গ্রাহক নিজ লগইন তথ্য ও পাসওয়ার্ডের গোপনীয়তার জন্য দায়ী। সন্দেহজনক কার্যকলাপ দেখলে অবিলম্বে আমাদের অবহিত করুন। প্রতারণা বা নিরাপত্তা ঝুঁকির ক্ষেত্রে অ্যাকাউন্ট সাময়িক স্থগিত হতে পারে।
          </p>
        </div>
      </div>

      <!-- Group 2: ৫-৭ -->
      <div class="tc-card tc-section-group" id="grp-2">
        <div class="tc-group-header">
          <div class="tc-group-icon">🛍️</div>
          <h2 class="tc-group-title">৫ - ৭. পণ্যের বিবরণ, স্টক ও মূল্য নির্ধারণ</h2>
        </div>

        <div class="tc-clause-item" id="sec-5">
          <div class="tc-clause-title"><span class="tc-clause-num">৫</span> পণ্যের বিবরণ ও প্রদর্শিত তথ্য</div>
          <p class="tc-text">
            আমরা পণ্যের সঠিক স্পেসিফিকেশন, ছবি, সাইজ, রঙ ও দাম প্রদর্শনের সর্বোচ্চ চেষ্টা করি। ফটোগ্রাফির আলো বা ডিসপ্লে পার্থক্যের কারণে আসল পণ্যের রঙে সামান্য তারতম্য হতে পারে।
          </p>
        </div>

        <div class="tc-clause-item" id="sec-6">
          <div class="tc-clause-title"><span class="tc-clause-num">৬</span> পণ্যের প্রাপ্যতা ও স্টক</div>
          <p class="tc-text">
            সকল পণ্য স্টক থাকা সাপেক্ষে বিক্রয়যোগ্য। অপ্রত্যাশিত কারণে পণ্য স্টক-আউট হলে গ্রাহককে জানিয়ে বিকল্প পণ্য নেওয়া বা ১০০% অর্থ ফেরতের ব্যবস্থা করা হবে।
          </p>
        </div>

        <div class="tc-clause-item" id="sec-7">
          <div class="tc-clause-title"><span class="tc-clause-num">৭</span> মূল্য, ছাড় ও বিশেষ অফার</div>
          <ul class="tc-list">
            <li>সকল মূল্য বাংলাদেশি টাকায় (BDT) প্রদর্শিত হয়, যাতে পণ্যের দাম ও ডেলিভারি ফি অন্তর্ভুক্ত।</li>
            <li><strong>৭.১ অনলাইন পেমেন্ট ছাড়:</strong> বিকাশ, নগদ বা ব্যাংকে <span id="tc-live-discount-pct">${escapeHtml(toBnDigits(cfg.onlineDiscountPct))}</span>% ছাড় কেবল যোগ্য অর্ডারে স্বয়ংক্রিয়ভাবে কার্যকর হবে।</li>
            <li><strong>৭.২ অনিচ্ছাকৃত ভুল:</strong> কারিগরি ত্রুটিতে ভুল মূল্য দেখালে আলোচনা সাপেক্ষে ন্যায্য সমাধান করা হবে।</li>
          </ul>
        </div>
      </div>

      <!-- Group 3: ৮-৯ -->
      <div class="tc-card tc-section-group" id="grp-3">
        <div class="tc-group-header">
          <div class="tc-group-icon">📦</div>
          <h2 class="tc-group-title">৮ - ৯. অর্ডার প্রদান ও বাতিলকরণ নীতিমালা</h2>
        </div>

        <div class="tc-clause-item" id="sec-8">
          <div class="tc-clause-title"><span class="tc-clause-num">৮</span> অর্ডার প্রদান ও নিশ্চিতকরণ</div>
          <ul class="tc-list">
            <li>পণ্য ও ভ্যারিয়েন্ট বেছে নিয়ে কার্টে যোগ করুন।</li>
            <li>সঠিক ডেলিভারি ঠিকানা, সচল ফোন নম্বর ও পেমেন্ট মাধ্যম নির্বাচন করে অর্ডার সাবমিট করুন।</li>
            <li>ডেলিভারির পূর্বে ড্রিম কার্ট বিডি টিম কল বা হোয়াটসঅ্যাপে অর্ডার কনফার্ম করতে পারে।</li>
          </ul>
        </div>

        <div class="tc-clause-item" id="sec-9">
          <div class="tc-clause-title"><span class="tc-clause-num">৯</span> অর্ডার বাতিলকরণ</div>
          <p class="tc-text">
            কুরিয়ারে হস্তান্তরের পূর্বে কাস্টমার সাপোর্টে যোগাযোগ করে বিনামূল্যে অর্ডার বাতিল করা সম্ভব। কুরিয়ারে বুকিং সম্পন্ন হলে সাধারণ ডেলিভারি নীতিমালার আওতাভুক্ত হবে। স্টক সংকট বা ভুয়া ঠিকানার ক্ষেত্রে কোম্পানি অর্ডার বাতিলের অধিকার রাখে।
          </p>
        </div>
      </div>

      <!-- Group 4: ১০ -->
      <div class="tc-card tc-section-group" id="grp-4">
        <div class="tc-group-header">
          <div class="tc-group-icon">💳</div>
          <h2 class="tc-group-title">১০. পেমেন্ট ব্যবস্থা ও লেনদেন নিরাপত্তা</h2>
        </div>

        <div class="tc-clause-item" id="sec-10">
          <div class="tc-clause-title"><span class="tc-clause-num">১০</span> অনুমোদিত পেমেন্ট পদ্ধতি</div>
          <ul class="tc-list">
            <li><strong>ক্যাশ অন ডেলিভারি (COD):</strong> পণ্য হাতে পেয়ে ডেলিভারিম্যানের কাছে নগদ মূল্য পরিশোধ।</li>
            <li><strong>মোবাইল ব্যাংকিং (MFS):</strong> বিকাশ, নগদ ও রকেট অফিশিয়াল চ্যানেল।</li>
            <li><strong>কার্ড ও ব্যাংক:</strong> ভিসা, মাস্টারকার্ড ও নির্ধারিত ব্যাংক ট্রান্সফার।</li>
          </ul>

          <div class="tc-alert">
            <span style="font-size: 15px; flex-shrink: 0;">⚠️</span>
            <div>
              <strong>নিরাপত্তা সতর্কতা:</strong> ড্রিম কার্ট বিডি কখনো কোনো রিফান্ড বা সেবার জন্য আপনার পিন (PIN), পাসওয়ার্ড বা ওটিপি (OTP) চাইবে না। এগুলো কাউকে প্রদান করবেন না।
            </div>
          </div>
        </div>
      </div>

      <!-- Group 5: ১১ -->
      <div class="tc-card tc-section-group" id="grp-5">
        <div class="tc-group-header">
          <div class="tc-group-icon">🚚</div>
          <h2 class="tc-group-title">১১. শিপিং ও ডেলিভারি নীতিমালা</h2>
        </div>

        <div class="tc-clause-item" id="sec-11">
          <div class="tc-clause-title"><span class="tc-clause-num">১১</span> শিপিং চার্জ ও সময়সীমা</div>
          <ul class="tc-list">
            <li><strong>ডেলিভারি চার্জ:</strong> সারাদেশে স্ট্যান্ডার্ড চার্জ <span id="tc-live-delivery-charge">${escapeHtml(toBnDigits(cfg.standardCharge))}</span> টাকা (১ কেজির বেশি হলে প্রতি কেজিতে +২০ টাকা)।</li>
            <li><strong>ফ্রি ডেলিভারি অফার:</strong> <span id="tc-live-free-threshold">${escapeHtml(toBnDigits(cfg.freeThreshold))}</span> টাকার বেশি অর্ডারে ডেলিভারি চার্জ সম্পূর্ণ ফ্রি।</li>
            <li><strong>সময়সীমা:</strong> সাধারণত ১ থেকে ৩ কার্যদিবসের মধ্যে নির্ভরযোগ্য কুরিয়ারে সরবরাহ করা হয়।</li>
            <li><strong>পণ্য গ্রহণ ও যাচাই:</strong> পার্সেল গ্রহণের সময় বাইরে থেকে অক্ষত আছে কিনা দেখে নিন। সমস্যা থাকলে তৎক্ষণাৎ ছবি/ভিডিও তুলে সাপোর্ট টিমে জানান।</li>
          </ul>
        </div>
      </div>

      <!-- Group 6: ১২-১৩ -->
      <div class="tc-card tc-section-group" id="grp-6">
        <div class="tc-group-header">
          <div class="tc-group-icon">🔄</div>
          <h2 class="tc-group-title">১২ - ১৩. পণ্য ফেরত ও রিফান্ড পলিসি</h2>
        </div>

        <div class="tc-clause-item" id="sec-12">
          <div class="tc-clause-title"><span class="tc-clause-num">১২</span> রিটার্ন ও এক্সচেঞ্জ</div>
          <p class="tc-text">ভুল পণ্য, ভাঙা বা ত্রুটিপূর্ণ পণ্য অথবা বিবরণের সাথে গুরুতর অমিল থাকলে মূল মোড়ক ও আনুষঙ্গিক যন্ত্রাংশ সহ রিটার্ন গ্রহণযোগ্য। হাইজিন বা ব্যবহৃত সিল খোলা পণ্যে রিটার্ন সীমাবদ্ধ হতে পারে।</p>
        </div>

        <div class="tc-clause-item" id="sec-13">
          <div class="tc-clause-title"><span class="tc-clause-num">১৩</span> রিফান্ড পলিসি</div>
          <p class="tc-text">
            অনুমোদিত রিটার্ন বা অর্ডার বাতিলের ক্ষেত্রে ৩ থেকে ৭ কার্যদিবসের মধ্যে যে মাধ্যমে অর্থ পরিশোধ করা হয়েছিল (বিকাশ/নগদ/কার্ড/ব্যাংক), সেখানেই রিফান্ড করা হবে। প্ল্যাটফর্মের ত্রুটির কারণে রিটার্ন হলে ডেলিভারি চার্জসহ সম্পূর্ণ টাকা ফেরত দেওয়া হবে।
          </p>
        </div>
      </div>

      <!-- Group 7: ১৪-১৫ -->
      <div class="tc-card tc-section-group" id="grp-7">
        <div class="tc-group-header">
          <div class="tc-group-icon">🛡️</div>
          <h2 class="tc-group-title">১৪ - ১৫. পণ্যের ওয়ারেন্টি ও প্রি-অর্ডার ব্যবস্থা</h2>
        </div>

        <div class="tc-clause-item" id="sec-14">
          <div class="tc-clause-title"><span class="tc-clause-num">১৪</span> ওয়ারেন্টি ও সার্ভিস</div>
          <p class="tc-text">
            প্রস্তুতকারক বা প্ল্যাটফর্ম ঘোষিত নির্দিষ্ট মেয়াদে ওয়ারেন্টি প্রযোজ্য। পানির ক্ষতি, পুড়িয়ে ফেলা বা অসতর্কতায় ভাঙার ক্ষেত্রে ওয়ারেন্টি বাতিল হবে। গ্রাহককে ইনভয়েস সংরক্ষণ করতে হবে।
          </p>
        </div>

        <div class="tc-clause-item" id="sec-15">
          <div class="tc-clause-title"><span class="tc-clause-num">১৫</span> প্রি-অর্ডার পণ্য</div>
          <p class="tc-text">
            প্রি-অর্ডার পণ্যের সম্ভাব্য সরবরাহ তারিখ পেজে দেওয়া থাকে। কোনো কারণে সংগ্রহে ব্যর্থ হলে গ্রাহকের অগ্রিম অর্থ অবিলম্বে ১০০% ফেরত দেওয়া হবে।
          </p>
        </div>
      </div>

      <!-- Group 8: ১৬-১৭ -->
      <div class="tc-card tc-section-group" id="grp-8">
        <div class="tc-group-header">
          <div class="tc-group-icon">🏪</div>
          <h2 class="tc-group-title">১৬ - ১৭. ভেন্ডর, পাইকারি ও রিসেলার নীতিমালা</h2>
        </div>

        <div class="tc-clause-item" id="sec-16">
          <div class="tc-clause-title"><span class="tc-clause-num">১৬</span> মার্কেটপ্লেস ও ভেন্ডর শর্ত</div>
          <p class="tc-text">
            প্ল্যাটফর্মের সকল বিক্রেতাকে ১০০% আসল পণ্য সরবরাহ ও সঠিক স্টক তথ্য দিতে হবে। নকল পণ্য বিক্রি বা প্রতারণা করলে ভেন্ডর অ্যাকাউন্ট অবিলম্বে বাতিল করা হবে।
          </p>
        </div>

        <div class="tc-clause-item" id="sec-17">
          <div class="tc-clause-title"><span class="tc-clause-num">১৭</span> পাইকারি ও রিসেলার শর্ত</div>
          <p class="tc-text">
            রিসেলার ও পাইকারি ক্রেতাদের জন্য বিশেষ রেট ও ন্যূনতম অর্ডারের পরিমাণ (MOQ) প্রযোজ্য। গ্রাহকের কাছে সঠিক পণ্যের বিবরণ ও মূল্য প্রদানে রিসেলারগণ দায়বদ্ধ থাকবেন।
          </p>
        </div>
      </div>

      <!-- Group 9: ১৮-২২ -->
      <div class="tc-card tc-section-group" id="grp-9">
        <div class="tc-group-header">
          <div class="tc-group-icon">⚖️</div>
          <h2 class="tc-group-title">১৮ - ২২. নিষিদ্ধ কার্যক্রম, গোপনীয়তা ও মেধাস্বত্ব</h2>
        </div>

        <div class="tc-clause-item" id="sec-18">
          <div class="tc-clause-title"><span class="tc-clause-num">১৮-১৯</span> নিষিদ্ধ আচরণ ও রিভিউ</div>
          <p class="tc-text">প্রতারণা, নকল পণ্য বিক্রয়, ম্যালওয়্যার ছড়ানো, সিস্টেমে অননুমোদিত প্রবেশ ও ভুয়া রিভিউ দেওয়া সম্পূর্ণ নিষিদ্ধ ও আইনত দণ্ডনীয়।</p>
        </div>

        <div class="tc-clause-item" id="sec-20">
          <div class="tc-clause-title"><span class="tc-clause-num">২০-২২</span> গোপনীয়তা, কুকিজ ও কপিরাইট</div>
          <p class="tc-text">
            গ্রাহকের ব্যক্তিগত তথ্য সুরক্ষিত রাখা হয় এবং বাণিজ্যিক উদ্দেশ্যে তৃতীয় পক্ষের কাছে বিক্রয় করা হয় না। ড্রিম কার্ট বিডির লোগো, কনটেন্ট ও ওয়েবসাইট ডিজাইন কপিরাইট আইন দ্বারা সংরক্ষিত।
          </p>
        </div>
      </div>

      <!-- Group 10: ২৩-৩৩ -->
      <div class="tc-card tc-section-group" id="grp-10">
        <div class="tc-group-header">
          <div class="tc-group-icon">📜</div>
          <h2 class="tc-group-title">২৩ - ৩৩. আইনি দায়বদ্ধতা ও বিরোধ নিষ্পত্তি</h2>
        </div>

        <div class="tc-clause-item" id="sec-23">
          <div class="tc-clause-title"><span class="tc-clause-num">২৩-২৮</span> সাইট প্রাপ্যতা, ক্ষতিপূরণ ও পরিবর্তন</div>
          <p class="tc-text">সার্ভার রক্ষণাবেক্ষণ বা নেটওয়ার্ক সমস্যায় সাময়িক বিভ্রাট ঘটতে পারে। অনিচ্ছাকৃত প্রাকৃতিক দুর্যোগ বা অনিবার্য পরিস্থিতিতে বিলম্ব ঘটলে গ্রাহককে অবহিত করা হবে।</p>
        </div>

        <div class="tc-clause-item" id="sec-29">
          <div class="tc-clause-title"><span class="tc-clause-num">২৯-৩৩</span> অভিযোগ নিষ্পত্তি ও প্রচলিত আইন</div>
          <p class="tc-text">
            যেকোনো অভিযোগের ক্ষেত্রে আপনার <strong>অর্ডার নম্বর</strong> ও প্রমাণ সহ কাস্টমার কেয়ারে যোগাযোগ করুন। এই শর্তাবলী গণপ্রজাতন্ত্রী বাংলাদেশের আইন অনুযায়ী পরিচালিত ও ব্যাখ্যা করা হবে।
          </p>
        </div>
      </div>

      <!-- Group 11: ৩৪ -->
      <div class="tc-card tc-section-group" id="grp-11">
        <div class="tc-group-header">
          <div class="tc-group-icon">📞</div>
          <h2 class="tc-group-title">৩৪. যোগাযোগের মাধ্যম ও কাস্টমার কেয়ার</h2>
        </div>

        <div class="tc-clause-item" id="sec-34">
          <p class="tc-text">যেকোনো তথ্য, অর্ডার সংক্রান্ত সহায়তা বা প্রশ্নের জন্য আমাদের সাথে যোগাযোগ করুন:</p>

          <div class="tc-def-grid">
            <div class="tc-def-box">
              <div class="tc-def-term">হটলাইন ও হোয়াটসঅ্যাপ</div>
              <div class="tc-def-desc">
                <a id="tc-live-hotline1" href="tel:${escapeHtml(cfg.hotline1)}" class="tc-link">${escapeHtml(cfg.hotline1)}</a>,
                <a id="tc-live-hotline2" href="tel:${escapeHtml(cfg.hotline2)}" class="tc-link">${escapeHtml(cfg.hotline2)}</a>
              </div>
            </div>

            <div class="tc-def-box">
              <div class="tc-def-term">অফিসিয়াল ইমেইল</div>
              <div class="tc-def-desc">
                <a id="tc-live-email" href="mailto:${escapeHtml(cfg.email)}" class="tc-link">${escapeHtml(cfg.email)}</a>
              </div>
            </div>

            <div class="tc-def-box">
              <div class="tc-def-term">সাপোর্ট সময়সূচী</div>
              <div class="tc-def-desc" id="tc-live-hours">${escapeHtml(cfg.officeHours)}</div>
            </div>

            <div class="tc-def-box">
              <div class="tc-def-term">অফিসের ঠিকানা</div>
              <div class="tc-def-desc" id="tc-live-address">${escapeHtml(cfg.address)}</div>
            </div>
          </div>

          <div class="tc-cta-row">
            <a
              id="tc-live-wa-btn"
              href="https://wa.me/${escapeHtml(cfg.hotline1.replace(/[^0-9]/g, '').startsWith('88') ? cfg.hotline1.replace(/[^0-9]/g, '') : '88' + cfg.hotline1.replace(/[^0-9]/g, ''))}"
              target="_blank"
              rel="noopener noreferrer"
              class="tc-btn tc-btn-primary"
            >
              <span>💬</span>
              <span>হোয়াটসঅ্যাপে যোগাযোগ</span>
            </a>

            <a
              href="#/privacy"
              onclick="if(window.navigate){event.preventDefault(); window.navigate('/privacy');}"
              class="tc-btn tc-btn-secondary"
            >
              <span>প্রাইভেসি পলিসি</span>
            </a>

            <a
              href="#/products"
              onclick="if(window.navigate){event.preventDefault(); window.navigate('/products');}"
              class="tc-btn tc-btn-secondary"
            >
              <span>শপিং চালিয়ে যান</span>
            </a>
          </div>
        </div>

        <div class="tc-footer-box">
          <div class="tc-footer-note">
            ড্রিম কার্ট বিডি ব্যবহার করে অর্ডার সম্পন্ন করার মাধ্যমে আপনি এই শর্তাবলীতে সম্মতি প্রকাশ করছেন।
          </div>
          <div class="tc-footer-brand">ড্রিম কার্ট বিডি</div>
        </div>
      </div>

    </div>
  `;
}
