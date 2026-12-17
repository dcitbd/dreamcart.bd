/**
 * DREAM CART BD — PRIVACY POLICY PAGE (PrivacyPage.js)
 * Clean, readable, clutter-free layout:
 * - All 16 clauses & sub-clauses preserved intact
 * - No stock clutter, no mini-stat spam, no sample/example text
 * - Explicit .pp-* CSS spacing, margins, paddings & gaps
 * - High-contrast Light & Dark mode support
 * - Live Admin Panel sync status + 1.5s-capped background refresh
 * - Simple search filter + compact single-row quick navigation
 */

import { apiClient, getGlobalSiteSettings } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

function toBnDigits(input) {
  const map = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  return String(input ?? '').replace(/[0-9]/g, (d) => map[d] || d);
}

function getLivePrivacyConfig() {
  const s = getGlobalSiteSettings() || {};
  const shopName = s.shopName || s.shop_name || 'ড্রিম কার্ট বিডি';
  const hotline1 = String(s.hotline1 || '01581703822').trim();
  const hotline2 = String(s.hotline2 || '01818273838').trim();
  const primaryEmail = String(s.email || 'jainal.dcitbd@gmail.com').trim();
  const officialEmail = 'dreamcartbd.store@gmail.com';
  const supportEmail = 'saiful05333@gmail.com';
  const officeHours = String(s.officeHours || 'প্রতিদিন সকাল ৮:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত').trim();

  return {
    shopName,
    hotline1,
    hotline2,
    officialEmail,
    primaryEmail,
    supportEmail,
    officeHours,
  };
}

function formatSyncTime() {
  try {
    return new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}

export function renderPrivacyPage() {
  const cfg = getLivePrivacyConfig();
  const syncTimeStr = formatSyncTime();

  if (typeof window !== 'undefined') {
    window.filterPrivacyClauses = function (rawQuery) {
      const term = String(rawQuery || '').toLowerCase().trim();
      const cards = document.querySelectorAll('.pp-section-group');
      const clearBtn = document.getElementById('pp-search-clear');
      const countBadge = document.getElementById('pp-search-count');
      const emptyBox = document.getElementById('pp-empty-state');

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

    window.clearPrivacySearch = function () {
      const input = document.getElementById('pp-search-input');
      if (input) {
        input.value = '';
        input.focus();
      }
      if (typeof window.filterPrivacyClauses === 'function') {
        window.filterPrivacyClauses('');
      }
    };

    window.jumpToPrivacyGroup = function (groupId, pillEl) {
      const input = document.getElementById('pp-search-input');
      if (input && input.value.trim()) {
        input.value = '';
        if (typeof window.filterPrivacyClauses === 'function') {
          window.filterPrivacyClauses('');
        }
      }
      document.querySelectorAll('.pp-nav-pill').forEach((p) => p.classList.remove('pp-nav-pill-active'));
      if (pillEl) pillEl.classList.add('pp-nav-pill-active');
      const target = document.getElementById(groupId);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    window.applyLivePrivacyToDom = function () {
      const live = getLivePrivacyConfig();
      const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setText('pp-sync-time', formatSyncTime());
      setText('pp-live-hours', live.officeHours);

      const h1Card = document.getElementById('pp-live-hotline1-card');
      const h1Text = document.getElementById('pp-live-hotline1-text');
      if (h1Card) h1Card.setAttribute('href', `tel:${live.hotline1}`);
      if (h1Text) h1Text.textContent = live.hotline1;

      const h2Card = document.getElementById('pp-live-hotline2-card');
      const h2Text = document.getElementById('pp-live-hotline2-text');
      if (h2Card) h2Card.setAttribute('href', `tel:${live.hotline2}`);
      if (h2Text) h2Text.textContent = live.hotline2;

      const emCard = document.getElementById('pp-live-email2-card');
      const emText = document.getElementById('pp-live-email2-text');
      if (emCard) emCard.setAttribute('href', `mailto:${live.primaryEmail}`);
      if (emText) emText.textContent = live.primaryEmail;

      const waBtn = document.getElementById('pp-live-wa-btn');
      if (waBtn) {
        const cleanPhone = live.hotline1.replace(/[^0-9]/g, '');
        const waNum = cleanPhone.startsWith('88') ? cleanPhone : `88${cleanPhone}`;
        waBtn.setAttribute('href', `https://wa.me/${waNum}`);
      }
    };

    window.refreshLivePrivacy = async function (ev) {
      if (ev) ev.preventDefault();
      const btn = document.getElementById('pp-refresh-btn');
      const label = document.getElementById('pp-refresh-label');
      if (btn) btn.classList.add('pp-refreshing');
      if (label) label.textContent = 'আপডেট হচ্ছে...';

      try {
        await Promise.race([
          apiClient.request('settings/list'),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
        if (typeof window.applyLivePrivacyToDom === 'function') {
          window.applyLivePrivacyToDom();
        }
      } catch (e) {
        // Fallback silently to cached values
      } finally {
        if (btn) btn.classList.remove('pp-refreshing');
        if (label) label.textContent = 'রিফ্রেশ';
      }
    };

    setTimeout(() => {
      if (typeof window.refreshLivePrivacy === 'function') {
        window.refreshLivePrivacy();
      }
    }, 45);
  }

  const waClean = cfg.hotline1.replace(/[^0-9]/g, '');
  const waHref = `https://wa.me/${waClean.startsWith('88') ? waClean : '88' + waClean}`;

  return `
    <style id="privacy-page-custom-styles">
      .pp-wrapper, .pp-wrapper * {
        box-sizing: border-box;
      }
      .pp-wrapper {
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif;
        max-width: 980px;
        margin: 0 auto;
        padding: 20px 16px 88px;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 640px) {
        .pp-wrapper {
          padding: 28px 24px 96px;
          gap: 22px;
        }
      }

      @keyframes ppSlideUp {
        from { opacity: 0; transform: translateY(10px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes ppPulseDot {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.45; }
      }
      @keyframes ppSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      /* Clean Minimal Hero */
      .pp-hero {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 22px 20px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        box-shadow: 0 6px 20px -12px rgba(15, 23, 42, 0.1);
        animation: ppSlideUp 0.28s ease-out both;
      }
      @media (min-width: 640px) {
        .pp-hero {
          padding: 28px 30px;
        }
      }
      .dark .pp-hero {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 10px 26px -14px rgba(0, 0, 0, 0.5);
      }

      .pp-hero-topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .pp-breadcrumb {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        font-weight: 600;
        color: #64748b;
      }
      .dark .pp-breadcrumb { color: #94a3b8; }
      .pp-breadcrumb a {
        color: inherit;
        text-decoration: none;
        transition: color 0.16s ease;
      }
      .pp-breadcrumb a:hover { color: #10b981; }

      .pp-sync-row {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .pp-sync-badge {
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
      .dark .pp-sync-badge {
        background: rgba(16, 185, 129, 0.14);
        border-color: rgba(52, 211, 153, 0.32);
        color: #6ee7b7;
      }
      .pp-sync-dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: #10b981;
        flex-shrink: 0;
        animation: ppPulseDot 1.8s infinite ease-in-out;
      }
      .pp-btn-refresh {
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
      .dark .pp-btn-refresh {
        background: #1e293b;
        border-color: #334155;
        color: #e2e8f0;
      }
      .pp-btn-refresh:hover { border-color: #10b981; color: #059669; }
      .dark .pp-btn-refresh:hover { color: #34d399; }
      .pp-btn-refresh.pp-refreshing .pp-refresh-icon {
        animation: ppSpin 0.8s linear infinite;
      }

      .pp-hero-title {
        font-size: 24px;
        line-height: 1.25;
        font-weight: 900;
        color: #0f172a;
        margin: 0;
        letter-spacing: -0.015em;
      }
      .dark .pp-hero-title { color: #f8fafc; }
      @media (min-width: 640px) {
        .pp-hero-title { font-size: 30px; }
      }
      .pp-hero-sub {
        font-size: 13.5px;
        line-height: 1.65;
        color: #475569;
        margin: 0;
        max-width: 680px;
      }
      .dark .pp-hero-sub { color: #cbd5e1; }
      .pp-hero-meta {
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
      .dark .pp-hero-meta {
        border-top-color: #1e293b;
        color: #94a3b8;
      }

      /* Standard Card */
      .pp-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 20px 18px;
        box-shadow: 0 4px 16px -10px rgba(15, 23, 42, 0.08);
        animation: ppSlideUp 0.32s ease-out both;
      }
      @media (min-width: 640px) {
        .pp-card { padding: 24px 26px; }
      }
      .dark .pp-card {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 8px 22px -12px rgba(0, 0, 0, 0.45);
      }

      /* Compact Search & Single-Row Quick Nav */
      .pp-nav-card {
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 16px 18px;
      }
      @media (min-width: 640px) {
        .pp-nav-card { padding: 18px 22px; }
      }
      .pp-search-bar-row {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      @media (min-width: 640px) {
        .pp-search-bar-row {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
        }
      }
      .pp-search-input-wrap {
        position: relative;
        width: 100%;
        display: flex;
        align-items: center;
        flex: 1 1 auto;
      }
      .pp-search-input {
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
      .dark .pp-search-input {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
      .pp-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.16);
      }
      .pp-search-clear {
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
      .dark .pp-search-clear { background: #334155; color: #e2e8f0; }
      .pp-search-count {
        font-size: 12px;
        font-weight: 700;
        color: #64748b;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .dark .pp-search-count { color: #94a3b8; }

      .pp-pills-wrap {
        display: flex;
        flex-wrap: nowrap;
        gap: 8px;
        overflow-x: auto;
        padding-bottom: 4px;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: thin;
      }
      .pp-nav-pill {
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
      .dark .pp-nav-pill {
        background: #1e293b;
        color: #cbd5e1;
        border-color: #334155;
      }
      .pp-nav-pill:hover,
      .pp-nav-pill-active {
        background: #059669;
        color: #ffffff;
        border-color: #059669;
      }

      /* Empty Search State */
      .pp-empty-state {
        display: none;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        gap: 12px;
        padding: 36px 20px;
      }

      /* Card Group Header */
      .pp-group-header {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .pp-group-header { border-bottom-color: #1e293b; }
      .pp-group-icon {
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
      .dark .pp-group-icon { color: #34d399; background: rgba(16, 185, 129, 0.16); }
      .pp-group-title {
        font-size: 16px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
        line-height: 1.35;
      }
      .dark .pp-group-title { color: #f8fafc; }

      /* Clause Item */
      .pp-clause-item {
        margin-bottom: 18px;
        padding-bottom: 16px;
        border-bottom: 1px solid #f1f5f9;
      }
      .dark .pp-clause-item { border-bottom-color: #1e293b; }
      .pp-clause-item:last-child {
        margin-bottom: 0;
        padding-bottom: 0;
        border-bottom: none;
      }
      .pp-clause-title {
        font-size: 14px;
        font-weight: 800;
        color: #059669;
        margin-bottom: 8px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .dark .pp-clause-title { color: #34d399; }
      .pp-clause-num {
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
      .dark .pp-clause-num { background: rgba(16, 185, 129, 0.22); color: #6ee7b7; }

      /* Typography */
      .pp-text {
        font-size: 13.5px;
        line-height: 1.75;
        color: #334155;
        margin: 0 0 8px 0;
      }
      .dark .pp-text { color: #cbd5e1; }
      .pp-text:last-child { margin-bottom: 0; }
      .pp-note-muted {
        font-size: 12.2px;
        line-height: 1.65;
        color: #64748b;
        margin: 10px 0 0 0;
      }
      .dark .pp-note-muted { color: #94a3b8; }

      /* Lists */
      .pp-list {
        list-style: none;
        padding-left: 0;
        margin: 8px 0 0 0;
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .pp-list li {
        position: relative;
        padding-left: 20px;
        font-size: 13px;
        line-height: 1.68;
        color: #334155;
      }
      .dark .pp-list li { color: #cbd5e1; }
      .pp-list li::before {
        content: '•';
        position: absolute;
        left: 4px;
        top: 0;
        color: #10b981;
        font-weight: 900;
        font-size: 16px;
        line-height: 1.45;
      }

      .pp-num-list {
        list-style: none;
        padding-left: 0;
        margin: 10px 0;
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .pp-num-list li {
        position: relative;
        padding-left: 30px;
        font-size: 13px;
        line-height: 1.65;
        color: #334155;
      }
      .dark .pp-num-list li { color: #cbd5e1; }
      .pp-num-badge {
        position: absolute;
        left: 0;
        top: 2px;
        width: 21px;
        height: 21px;
        border-radius: 6px;
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .dark .pp-num-badge { background: rgba(16, 185, 129, 0.22); color: #6ee7b7; }

      /* Sub-cards & Grids */
      .pp-sub-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
        margin: 12px 0 4px 0;
      }
      @media (min-width: 640px) {
        .pp-sub-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .pp-sub-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .dark .pp-sub-box {
        background: rgba(30, 41, 59, 0.5);
        border-color: #334155;
      }
      .pp-sub-term {
        font-size: 12.5px;
        font-weight: 800;
        color: #059669;
      }
      .dark .pp-sub-term { color: #34d399; }
      .pp-sub-desc {
        font-size: 12.5px;
        line-height: 1.55;
        color: #475569;
      }
      .dark .pp-sub-desc { color: #cbd5e1; }

      /* Alert Boxes */
      .pp-alert-amber {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 12px;
        padding: 12px 14px;
        margin-top: 12px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12.5px;
        line-height: 1.6;
        color: #92400e;
      }
      .dark .pp-alert-amber {
        background: rgba(245, 158, 11, 0.12);
        border-color: rgba(245, 158, 11, 0.35);
        color: #fde68a;
      }
      .pp-alert-emerald {
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        border-radius: 12px;
        padding: 12px 14px;
        margin-bottom: 14px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12.5px;
        line-height: 1.6;
        color: #065f46;
      }
      .dark .pp-alert-emerald {
        background: rgba(16, 185, 129, 0.12);
        border-color: rgba(52, 211, 153, 0.32);
        color: #a7f3d0;
      }
      .pp-alert-blue {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-radius: 12px;
        padding: 12px 14px;
        margin-top: 12px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12.5px;
        line-height: 1.6;
        color: #1e40af;
      }
      .dark .pp-alert-blue {
        background: rgba(59, 130, 246, 0.12);
        border-color: rgba(59, 130, 246, 0.35);
        color: #bfdbfe;
      }

      .pp-link {
        color: #059669;
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 3px;
      }
      .dark .pp-link { color: #34d399; }

      /* Contact Cards */
      .pp-contact-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
        margin: 12px 0;
      }
      @media (min-width: 640px) {
        .pp-contact-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      .pp-contact-card {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 12px 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        text-decoration: none;
        min-width: 0;
        transition: border-color 0.18s ease;
      }
      .dark .pp-contact-card { background: #1e293b; border-color: #334155; }
      .pp-contact-card:hover { border-color: #10b981; }
      .pp-contact-card-wide { grid-column: 1 / -1; }
      .pp-contact-icon {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        flex-shrink: 0;
      }
      .dark .pp-contact-icon { color: #34d399; background: rgba(16, 185, 129, 0.18); }
      .pp-contact-meta {
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .pp-contact-label {
        font-size: 11px;
        font-weight: 700;
        color: #64748b;
      }
      .dark .pp-contact-label { color: #94a3b8; }
      .pp-contact-val {
        font-size: 13px;
        font-weight: 800;
        color: #059669;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dark .pp-contact-val { color: #34d399; }
      .pp-contact-val-muted { color: #1e293b; }
      .dark .pp-contact-val-muted { color: #e2e8f0; }

      /* Action Buttons */
      .pp-cta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
        margin-top: 18px;
      }
      .pp-btn {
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
        transition: transform 0.18s ease, border-color 0.18s ease;
        white-space: nowrap;
      }
      .pp-btn:hover { transform: translateY(-1px); }
      .pp-btn-primary {
        background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
        color: #ffffff;
        box-shadow: 0 8px 18px -6px rgba(5, 150, 105, 0.45);
      }
      .pp-btn-secondary {
        background: #f1f5f9;
        color: #0f172a;
        border-color: #cbd5e1;
      }
      .dark .pp-btn-secondary {
        background: #1e293b;
        color: #f8fafc;
        border-color: #334155;
      }
      .pp-btn-secondary:hover { border-color: #10b981; }

      .pp-footer-box {
        margin-top: 18px;
        padding-top: 16px;
        border-top: 1px solid #e2e8f0;
        text-align: center;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .dark .pp-footer-box { border-top-color: #1e293b; }
      .pp-footer-brand {
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
      }
      .dark .pp-footer-brand { color: #f1f5f9; }
      .pp-footer-sub {
        font-size: 12px;
        line-height: 1.6;
        color: #64748b;
        max-width: 600px;
        margin: 0 auto;
      }
      .dark .pp-footer-sub { color: #94a3b8; }
    </style>

    <div class="pp-wrapper">

      <!-- 1. Clean Minimal Header -->
      <div class="pp-hero">
        <div class="pp-hero-topbar">
          <div class="pp-breadcrumb">
            <a href="#/" onclick="event.preventDefault(); window.navigate ? window.navigate('/') : (window.location.hash = '#/')">হোম</a>
            <span>/</span>
            <span>গোপনীয়তা নীতি</span>
          </div>

          <div class="pp-sync-row">
            <div class="pp-sync-badge">
              <span class="pp-sync-dot"></span>
              <span>লাইভ সিঙ্কড • <span id="pp-sync-time">${escapeHtml(syncTimeStr)}</span></span>
            </div>
            <button type="button" id="pp-refresh-btn" class="pp-btn-refresh" onclick="window.refreshLivePrivacy(event)">
              <span class="pp-refresh-icon" style="display:inline-block;">🔄</span>
              <span id="pp-refresh-label">রিফ্রেশ</span>
            </button>
          </div>
        </div>

        <h1 class="pp-hero-title">গোপনীয়তা নীতি</h1>
        <p class="pp-hero-sub">
          ${escapeHtml(cfg.shopName)} প্ল্যাটফর্মে আপনার ব্যক্তিগত তথ্যের সংগ্রহ, ব্যবহার, সুরক্ষা এবং আপনার অধিকার সংক্রান্ত নীতিমালা।
        </p>

        <div class="pp-hero-meta">
          <span>ওয়েবসাইট: dreamcartbd.com</span>
          <span>কার্যকর: ১১ অক্টোবর ২০২৬</span>
          <span>সাপোর্ট: <span id="pp-live-hours">${escapeHtml(cfg.officeHours)}</span></span>
        </div>
      </div>

      <!-- 2. Clean Search & Single-Row Quick Jump -->
      <div class="pp-card pp-nav-card">
        <div class="pp-search-bar-row">
          <div class="pp-search-input-wrap">
            <input
              type="text"
              id="pp-search-input"
              class="pp-search-input"
              placeholder="ধারা বা বিষয় খুঁজুন"
              oninput="window.filterPrivacyClauses(this.value)"
            />
            <button
              type="button"
              id="pp-search-clear"
              class="pp-search-clear"
              title="মুছুন"
              onclick="window.clearPrivacySearch()"
            >✕</button>
          </div>
          <span id="pp-search-count" class="pp-search-count">১২টি বিভাগ</span>
        </div>

        <div class="pp-pills-wrap">
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-1', this)" class="pp-nav-pill pp-nav-pill-active">১. ভূমিকা</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-2', this)" class="pp-nav-pill">২. তথ্য সংগ্রহ</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-3', this)" class="pp-nav-pill">৩. ব্যবহার</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-4', this)" class="pp-nav-pill">৪. শেয়ারিং</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-5', this)" class="pp-nav-pill">৫. প্রচারণা</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-6', this)" class="pp-nav-pill">৬. নিরাপত্তা</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-7', this)" class="pp-nav-pill">৭. সংরক্ষণ</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-8', this)" class="pp-nav-pill">৮. অধিকার</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-9', this)" class="pp-nav-pill">৯-১২. বিধান</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-10', this)" class="pp-nav-pill">১৩-১৪. পরিবর্তন</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-11', this)" class="pp-nav-pill">১৫. যোগাযোগ</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-12', this)" class="pp-nav-pill">১৬. আইন</button>
        </div>
      </div>

      <!-- Empty Search State -->
      <div id="pp-empty-state" class="pp-card pp-empty-state">
        <div style="font-size: 14px; font-weight: 800;">কোনো ধারা খুঁজে পাওয়া যায়নি</div>
        <button type="button" class="pp-btn pp-btn-primary" onclick="window.clearPrivacySearch()">সব ধারা দেখুন</button>
      </div>

      <!-- 3. All 16 Clauses Preserved -->

      <!-- Group 1: ১. ভূমিকা -->
      <div class="pp-card pp-section-group" id="pp-grp-1">
        <div class="pp-group-header">
          <div class="pp-group-icon">🏛️</div>
          <h2 class="pp-group-title">১. ভূমিকা</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-1">
          <p class="pp-text">
            ড্রিম কার্ট বিডি-তে আপনাকে স্বাগতম। আমাদের ওয়েবসাইট ব্যবহারকারী, গ্রাহক, বিক্রেতা, ভেন্ডর, রিসেলার এবং হোলসেলারদের ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তা রক্ষা করা আমাদের গুরুত্বপূর্ণ দায়িত্ব।
          </p>
          <p class="pp-text">
            এই গোপনীয়তা নীতিতে ব্যাখ্যা করা হয়েছে, আপনি আমাদের ওয়েবসাইট ব্যবহার করলে বা অর্ডার করলে আমরা কী ধরনের তথ্য সংগ্রহ করতে পারি, কেন সেই তথ্য ব্যবহার করি, কার সঙ্গে প্রয়োজন অনুযায়ী শেয়ার করতে পারি এবং কীভাবে তথ্যের নিরাপত্তা রক্ষার চেষ্টা করি।
          </p>
          <p class="pp-text">
            আমাদের ওয়েবসাইট ব্যবহার, অ্যাকাউন্ট তৈরি, অর্ডার প্রদান অথবা সেবা গ্রহণের আগে অনুগ্রহ করে এই নীতিটি মনোযোগ দিয়ে পড়ুন।
          </p>
          <p class="pp-note-muted">
            অফিসিয়াল ওয়েবসাইট:
            <a href="https://dreamcartbd.com/" target="_blank" rel="noopener noreferrer" class="pp-link">https://dreamcartbd.com/</a>
          </p>
        </div>
      </div>

      <!-- Group 2: ২. আমরা কী ধরনের তথ্য সংগ্রহ করি -->
      <div class="pp-card pp-section-group" id="pp-grp-2">
        <div class="pp-group-header">
          <div class="pp-group-icon">📋</div>
          <h2 class="pp-group-title">২. আমরা কী ধরনের তথ্য সংগ্রহ করি</h2>
        </div>

        <p class="pp-text">
          আমাদের সেবা পরিচালনা, অর্ডার সম্পন্ন করা, পেমেন্ট যাচাই এবং গ্রাহকসেবা প্রদানের জন্য প্রয়োজন অনুযায়ী বিভিন্ন ধরনের তথ্য সংগ্রহ করা হতে পারে।
        </p>

        <div class="pp-clause-item" id="pp-sec-2-1">
          <div class="pp-clause-title"><span class="pp-clause-num">২.১</span> ব্যক্তিগত তথ্য</div>
          <p class="pp-text">আপনি অ্যাকাউন্ট তৈরি বা অর্ডার করার সময় নিচের তথ্য দিতে পারেন:</p>
          <ul class="pp-list">
            <li>সম্পূর্ণ নাম।</li>
            <li>মোবাইল নম্বর।</li>
            <li>ইমেইল ঠিকানা।</li>
            <li>ডেলিভারির ঠিকানা।</li>
            <li>জেলা, উপজেলা, থানা এবং এলাকার তথ্য।</li>
            <li>বাড়ি, রাস্তা বা পরিচিত স্থানের বিবরণ।</li>
            <li>বিলিং-সংক্রান্ত তথ্য, যেখানে প্রযোজ্য।</li>
            <li>গ্রাহকসেবার সঙ্গে যোগাযোগের তথ্য।</li>
          </ul>
        </div>

        <div class="pp-clause-item" id="pp-sec-2-2">
          <div class="pp-clause-title"><span class="pp-clause-num">২.২</span> অ্যাকাউন্ট-সংক্রান্ত তথ্য</div>
          <p class="pp-text">আপনি ওয়েবসাইটে অ্যাকাউন্ট তৈরি করলে আপনার অ্যাকাউন্ট পরিচালনার জন্য প্রয়োজনীয় তথ্য সংরক্ষণ করা হতে পারে:</p>
          <ul class="pp-list">
            <li>ইউজার আইডি।</li>
            <li>অ্যাকাউন্টের নাম ও যোগাযোগের তথ্য।</li>
            <li>অর্ডারের ইতিহাস।</li>
            <li>অ্যাকাউন্টের পছন্দ ও সেটিংস।</li>
            <li>অ্যাকাউন্টের নিরাপত্তা-সংক্রান্ত রেকর্ড।</li>
          </ul>

          <div class="pp-alert-amber">
            <span style="font-size: 15px; flex-shrink: 0;">⚠️</span>
            <div>
              <strong>নিরাপত্তা সতর্কতা:</strong>
              পাসওয়ার্ডের মতো সংবেদনশীল তথ্য সুরক্ষিত পদ্ধতিতে পরিচালনা করা উচিত। আমরা কখনো গ্রাহকের কাছে তার পাসওয়ার্ড, পেমেন্ট PIN বা OTP চেয়ে অর্ডার নিশ্চিত করি না।
            </div>
          </div>
        </div>

        <div class="pp-clause-item" id="pp-sec-2-3">
          <div class="pp-clause-title"><span class="pp-clause-num">২.৩</span> অর্ডার ও লেনদেনের তথ্য</div>
          <p class="pp-text">অর্ডার সম্পন্ন করার জন্য আমরা প্রয়োজন অনুযায়ী সংগ্রহ বা সংরক্ষণ করতে পারি:</p>
          <ul class="pp-list">
            <li>অর্ডার নম্বর।</li>
            <li>পণ্যের নাম, পরিমাণ ও মূল্য।</li>
            <li>প্রযোজ্য ডিসকাউন্ট ও ডেলিভারি চার্জ।</li>
            <li>অর্ডারের তারিখ ও সময়।</li>
            <li>অর্ডারের বর্তমান অবস্থা।</li>
            <li>পেমেন্ট পদ্ধতি ও লেনদেনের রেফারেন্স।</li>
            <li>ডেলিভারি ও ট্র্যাকিং-সংক্রান্ত তথ্য।</li>
            <li>রিটার্ন, রিফান্ড ও অভিযোগের বিবরণ।</li>
          </ul>
          <p class="pp-note-muted">
            কার্ড বা মোবাইল ফাইন্যান্সিয়াল সার্ভিসের সম্পূর্ণ গোপন পেমেন্ট তথ্য আমরা সংগ্রহ করি না। পেমেন্ট প্রসেসরের মাধ্যমে লেনদেন সম্পন্ন হলে সেই সেবাদাতার নিজস্ব গোপনীয়তা নীতিও প্রযোজ্য হতে পারে।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-2-4">
          <div class="pp-clause-title"><span class="pp-clause-num">২.৪</span> প্রযুক্তিগত তথ্য</div>
          <p class="pp-text">
            ওয়েবসাইটের নিরাপত্তা, কার্যকারিতা ও ব্যবহারকারীর অভিজ্ঞতা উন্নত করার জন্য প্রযুক্তিগত তথ্য সংগ্রহ করা হতে পারে:
          </p>
          <div class="pp-sub-grid">
            <div class="pp-sub-box">
              <div class="pp-sub-term">আইপি ও নেটওয়ার্ক</div>
              <div class="pp-sub-desc">IP address ও নেটওয়ার্ক কানেক্টিভিটি তথ্য।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">ব্রাউজার ও সিস্টেম</div>
              <div class="pp-sub-desc">ব্রাউজারের ধরন ও সংস্করণ, ডিভাইসের ধরন ও অপারেটিং সিস্টেম।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">ব্রাউজিং টাইমলাইন</div>
              <div class="pp-sub-desc">ওয়েবসাইটে প্রবেশের সময়কাল ও সেশন স্থায়িত্ব।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">ভিজিট লগ ও ত্রুটি</div>
              <div class="pp-sub-desc">ভিজিট করা পেজ ও সংশ্লিষ্ট কার্যক্রম, ত্রুটি ও নিরাপত্তা-সংক্রান্ত লগ।</div>
            </div>
          </div>
          <p class="pp-note-muted">
            কোন তথ্য বাস্তবে সংগ্রহ করা হবে, তা ওয়েবসাইটের প্রযুক্তিগত ব্যবস্থা, হোস্টিং এবং ব্যবহৃত সেবার ওপর নির্ভর করবে।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-2-5">
          <div class="pp-clause-title"><span class="pp-clause-num">২.৫</span> কুকিজ ও অনুরূপ প্রযুক্তি</div>
          <p class="pp-text">আমাদের ওয়েবসাইটে কুকিজ বা অনুরূপ প্রযুক্তি ব্যবহার করা হতে পারে, যাতে:</p>
          <ul class="pp-list">
            <li>শপিং কার্টের তথ্য ধরে রাখা যায়।</li>
            <li>ব্যবহারকারীর লগইন সেশন পরিচালনা করা যায়।</li>
            <li>ওয়েবসাইটের পছন্দ ও সেটিংস সংরক্ষণ করা যায়।</li>
            <li>নিরাপত্তা উন্নত করা যায়।</li>
            <li>ওয়েবসাইটের কার্যকারিতা বিশ্লেষণ করা যায়, যেখানে প্রযোজ্য।</li>
          </ul>
          <div class="pp-alert-blue">
            <span style="font-size: 15px; flex-shrink: 0;">💡</span>
            <div>
              <strong>কুকিজ নিয়ন্ত্রণ:</strong> আপনি ব্রাউজারের সেটিংস থেকে কুকিজ নিয়ন্ত্রণ করতে পারেন। তবে কিছু কুকিজ বন্ধ করলে ওয়েবসাইটের নির্দিষ্ট ফিচার সঠিকভাবে কাজ নাও করতে পারে।
            </div>
          </div>
        </div>
      </div>

      <!-- Group 3: ৩. আমরা কেন আপনার তথ্য ব্যবহার করি -->
      <div class="pp-card pp-section-group" id="pp-grp-3">
        <div class="pp-group-header">
          <div class="pp-group-icon">🎯</div>
          <h2 class="pp-group-title">৩. আমরা কেন আপনার তথ্য ব্যবহার করি</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-3">
          <p class="pp-text">
            প্রয়োজনীয় ও বৈধ ব্যবসায়িক উদ্দেশ্যে আমরা আপনার তথ্য ব্যবহার করতে পারি:
          </p>
          <ul class="pp-num-list">
            <li><span class="pp-num-badge">১</span> গ্রাহকের অ্যাকাউন্ট তৈরি ও পরিচালনা করা।</li>
            <li><span class="pp-num-badge">২</span> অর্ডার গ্রহণ, নিশ্চিতকরণ, প্রস্তুত ও সম্পন্ন করা।</li>
            <li><span class="pp-num-badge">৩</span> পেমেন্ট যাচাই এবং প্রযোজ্য রিফান্ড পরিচালনা করা।</li>
            <li><span class="pp-num-badge">৪</span> পণ্য ডেলিভারি এবং কুরিয়ার সেবার সঙ্গে সমন্বয় করা।</li>
            <li><span class="pp-num-badge">৫</span> অর্ডারের অবস্থা, ডেলিভারি বা গুরুত্বপূর্ণ পরিবর্তন সম্পর্কে জানানো।</li>
            <li><span class="pp-num-badge">৬</span> গ্রাহকের প্রশ্ন, অভিযোগ, রিটার্ন ও ওয়ারেন্টি-সংক্রান্ত অনুরোধ সমাধান করা।</li>
            <li><span class="pp-num-badge">৭</span> জালিয়াতি, অননুমোদিত কার্যক্রম এবং নিরাপত্তা ঝুঁকি প্রতিরোধ করা।</li>
            <li><span class="pp-num-badge">৮</span> ওয়েবসাইটের কার্যকারিতা ও ব্যবহারকারীর অভিজ্ঞতা উন্নত করা।</li>
            <li><span class="pp-num-badge">৯</span> প্রযোজ্য আইন, হিসাবরক্ষণ ও বৈধ ব্যবসায়িক দায়িত্ব পালন করা।</li>
            <li><span class="pp-num-badge">১০</span> আপনার সম্মতি বা প্রযোজ্য আইনি ভিত্তি থাকলে নতুন পণ্য, অফার বা প্রচারণার তথ্য জানানো।</li>
          </ul>
        </div>
      </div>

      <!-- Group 4: ৪. আপনার তথ্য কার সঙ্গে শেয়ার করা হতে পারে -->
      <div class="pp-card pp-section-group" id="pp-grp-4">
        <div class="pp-group-header">
          <div class="pp-group-icon">🤝</div>
          <h2 class="pp-group-title">৪. আপনার তথ্য কার সঙ্গে শেয়ার করা হতে পারে</h2>
        </div>

        <div class="pp-alert-emerald">
          <span style="font-size: 15px; flex-shrink: 0;">🛡️</span>
          <div>
            <strong>গোপনীয়তার নিশ্চয়তা:</strong>
            ড্রিম কার্ট বিডি আপনার ব্যক্তিগত তথ্য বিক্রি করে না। তবে সেবা প্রদানের জন্য প্রয়োজন হলে এবং আইনসম্মত ভিত্তি থাকলে সীমিত তথ্য সংশ্লিষ্ট পক্ষের সঙ্গে শেয়ার করা হতে পারে।
          </div>
        </div>

        <div class="pp-clause-item" id="pp-sec-4">
          <div class="pp-sub-grid">
            <div class="pp-sub-box">
              <div class="pp-sub-term">৪.১ ডেলিভারি ও কুরিয়ার প্রতিষ্ঠান</div>
              <div class="pp-sub-desc">পণ্য পৌঁছে দেওয়ার জন্য প্রয়োজনীয় নাম, মোবাইল নম্বর, ঠিকানা, অর্ডারের বিবরণ এবং ডেলিভারি-সংক্রান্ত তথ্য কুরিয়ার বা ডেলিভারি পার্টনারকে দেওয়া হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৪.২ পেমেন্ট সেবাদাতা</div>
              <div class="pp-sub-desc">পেমেন্ট গ্রহণ, লেনদেন যাচাই, প্রতারণা প্রতিরোধ বা রিফান্ডের জন্য প্রয়োজনীয় তথ্য সংশ্লিষ্ট ব্যাংক, পেমেন্ট গেটওয়ে বা মোবাইল ফাইন্যান্সিয়াল সার্ভিসের সঙ্গে শেয়ার করা হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৪.৩ ভেন্ডর ও সরবরাহকারী</div>
              <div class="pp-sub-desc">কোনো পণ্য তৃতীয় পক্ষের বিক্রেতা বা সরবরাহকারীর মাধ্যমে সরবরাহ করা হলে অর্ডার পূরণ এবং প্রয়োজনীয় বিক্রয়োত্তর সেবার জন্য প্রাসঙ্গিক তথ্য শেয়ার করা হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৪.৪ প্রযুক্তি ও হোস্টিং সেবাদাতা</div>
              <div class="pp-sub-desc">ওয়েবসাইট পরিচালনা, ডেটাবেস সংরক্ষণ, নিরাপত্তা, ব্যাকআপ, ইমেইল বা অন্যান্য প্রযুক্তিগত সেবা প্রদানের জন্য অনুমোদিত সেবাদাতারা প্রয়োজন অনুযায়ী তথ্য প্রক্রিয়া করতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৪.৫ আইন প্রয়োগকারী ও সরকারি কর্তৃপক্ষ</div>
              <div class="pp-sub-desc">প্রযোজ্য আইন, বৈধ আদালতের আদেশ, সরকারি নির্দেশনা বা জালিয়াতি তদন্তের জন্য প্রয়োজন হলে সংশ্লিষ্ট কর্তৃপক্ষকে তথ্য দেওয়া হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৪.৬ ব্যবসায়িক পুনর্গঠন</div>
              <div class="pp-sub-desc">ব্যবসার মালিকানা পরিবর্তন, একীভূতকরণ বা সম্পদ হস্তান্তরের মতো পরিস্থিতিতে প্রযোজ্য আইন ও গোপনীয়তার শর্ত মেনে তথ্য স্থানান্তর হতে পারে।</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Group 5: ৫. বিজ্ঞাপন, মার্কেটিং ও প্রচারণা -->
      <div class="pp-card pp-section-group" id="pp-grp-5">
        <div class="pp-group-header">
          <div class="pp-group-icon">📢</div>
          <h2 class="pp-group-title">৫. বিজ্ঞাপন, মার্কেটিং ও প্রচারণা</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-5">
          <p class="pp-text">
            নতুন পণ্য, বিশেষ ছাড়, অফার এবং অন্যান্য প্রাসঙ্গিক আপডেট জানাতে আপনার যোগাযোগের তথ্য ব্যবহার করা হতে পারে, যেখানে প্রযোজ্য সম্মতি বা বৈধ ভিত্তি রয়েছে।
          </p>
          <ul class="pp-list">
            <li>প্রচারণামূলক ইমেইল বা বার্তা পেতে না চাইলে আনসাবস্ক্রাইব ব্যবস্থা ব্যবহার করতে পারেন অথবা আমাদের সঙ্গে যোগাযোগ করতে পারেন।</li>
            <li>অর্ডার নিশ্চিতকরণ, পেমেন্ট, নিরাপত্তা বা ডেলিভারি-সংক্রান্ত গুরুত্বপূর্ণ বার্তা প্রচারণামূলক বার্তা থেকে আলাদা এবং প্রয়োজন অনুযায়ী পাঠানো হতে পারে।</li>
            <li>ভবিষ্যতে বিজ্ঞাপন বা অ্যানালিটিক্স সেবা ব্যবহার করলে তা প্রযোজ্য নীতি ও সম্মতির শর্ত অনুযায়ী পরিচালিত হবে।</li>
          </ul>
        </div>
      </div>

      <!-- Group 6: ৬. তথ্য সংরক্ষণ ও নিরাপত্তা -->
      <div class="pp-card pp-section-group" id="pp-grp-6">
        <div class="pp-group-header">
          <div class="pp-group-icon">🛡️</div>
          <h2 class="pp-group-title">৬. তথ্য সংরক্ষণ ও নিরাপত্তা</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-6">
          <p class="pp-text">
            আপনার তথ্য অননুমোদিত প্রবেশ, ব্যবহার, পরিবর্তন, প্রকাশ বা ধ্বংস থেকে সুরক্ষিত রাখার জন্য আমরা যুক্তিসংগত প্রযুক্তিগত ও সাংগঠনিক ব্যবস্থা গ্রহণ করি:
          </p>
          <ul class="pp-list">
            <li>অ্যাকাউন্টে প্রবেশাধিকার নিয়ন্ত্রণ।</li>
            <li>অনুমোদিত ব্যক্তিদের সীমিত ডেটা অ্যাক্সেস।</li>
            <li>নিরাপদ পাসওয়ার্ড ব্যবস্থাপনা।</li>
            <li>সার্ভার ও ওয়েবসাইটের নিরাপত্তা ব্যবস্থা।</li>
            <li>ব্যাকআপ এবং পুনরুদ্ধারের ব্যবস্থা।</li>
            <li>সন্দেহজনক কার্যক্রম পর্যবেক্ষণ।</li>
            <li>প্রয়োজন অনুযায়ী সফটওয়্যার ও নিরাপত্তা আপডেট।</li>
          </ul>
          <p class="pp-note-muted">
            তবে ইন্টারনেটের মাধ্যমে তথ্য আদান-প্রদান বা ইলেকট্রনিক সংরক্ষণের কোনো পদ্ধতিই শতভাগ নিরাপদ বলে নিশ্চয়তা দেওয়া যায় না।
          </p>
        </div>
      </div>

      <!-- Group 7: ৭. আপনার তথ্য কতদিন সংরক্ষণ করা হবে -->
      <div class="pp-card pp-section-group" id="pp-grp-7">
        <div class="pp-group-header">
          <div class="pp-group-icon">⏳</div>
          <h2 class="pp-group-title">৭. আপনার তথ্য কতদিন সংরক্ষণ করা হবে</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-7">
          <p class="pp-text">ব্যক্তিগত তথ্য প্রয়োজনীয় সময় পর্যন্ত সংরক্ষণ করা হতে পারে:</p>
          <ul class="pp-list">
            <li>অ্যাকাউন্ট সচল থাকা অবস্থায়।</li>
            <li>অর্ডার ও ডেলিভারি সম্পন্ন করার জন্য।</li>
            <li>রিটার্ন, রিফান্ড বা অভিযোগ নিষ্পত্তির জন্য।</li>
            <li>হিসাবরক্ষণ ও কর-সংক্রান্ত বাধ্যবাধকতা পালনের জন্য।</li>
            <li>জালিয়াতি প্রতিরোধ ও নিরাপত্তা রক্ষার জন্য।</li>
            <li>আইনগত দাবি প্রতিষ্ঠা, প্রতিরক্ষা বা নিষ্পত্তির জন্য।</li>
          </ul>
          <p class="pp-note-muted">
            তথ্য আর প্রয়োজন না হলে প্রযোজ্য আইন ও বৈধ সংরক্ষণ-সংক্রান্ত বাধ্যবাধকতা সাপেক্ষে সেটি মুছে ফেলা বা নিরাপদভাবে নিষ্পত্তি করার ব্যবস্থা নেওয়া হতে পারে।
          </p>
        </div>
      </div>

      <!-- Group 8: ৮. আপনার গোপনীয়তার অধিকার -->
      <div class="pp-card pp-section-group" id="pp-grp-8">
        <div class="pp-group-header">
          <div class="pp-group-icon">⚖️</div>
          <h2 class="pp-group-title">৮. আপনার গোপনীয়তার অধিকার</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-8">
          <p class="pp-text">
            প্রযোজ্য আইন ও প্রযুক্তিগত ব্যবস্থার সীমার মধ্যে আপনি আপনার ব্যক্তিগত তথ্য সম্পর্কে নিচের অনুরোধগুলো করতে পারেন:
          </p>
          <div class="pp-sub-grid">
            <div class="pp-sub-box">
              <div class="pp-sub-term">৮.১ তথ্য জানার অনুরোধ</div>
              <div class="pp-sub-desc">আপনার সম্পর্কে কী ধরনের ব্যক্তিগত তথ্য সংরক্ষিত রয়েছে এবং কী উদ্দেশ্যে ব্যবহার করা হচ্ছে, তা জানতে চাইতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৮.২ তথ্য সংশোধন</div>
              <div class="pp-sub-desc">আপনার নাম, ফোন নম্বর, ইমেইল বা ঠিকানায় ভুল থাকলে সংশোধনের অনুরোধ করতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৮.৩ তথ্য মুছে ফেলার অনুরোধ</div>
              <div class="pp-sub-desc">আপনি আপনার ব্যক্তিগত তথ্য মুছে ফেলার অনুরোধ করতে পারেন। তবে আইনগতভাবে সংরক্ষণ করা প্রয়োজন এমন অর্ডার, লেনদেন বা হিসাবরক্ষণ-সংক্রান্ত তথ্য সঙ্গে সঙ্গে মুছে ফেলা সম্ভব নাও হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৮.৪ প্রচারণা বন্ধ করা</div>
              <div class="pp-sub-desc">আপনি প্রচারণামূলক ইমেইল বা বার্তা বন্ধ করার অনুরোধ করতে পারেন। তবে প্রয়োজনীয় লেনদেন বা নিরাপত্তা-সংক্রান্ত বার্তা পাঠানো অব্যাহত থাকতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৮.৫ সম্মতি প্রত্যাহার</div>
              <div class="pp-sub-desc">কোনো নির্দিষ্ট তথ্য ব্যবহারের ভিত্তি আপনার সম্মতি হলে, প্রযোজ্য আইন অনুযায়ী সেই সম্মতি প্রত্যাহারের অনুরোধ করতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">৮.৬ অভিযোগ জানানো</div>
              <div class="pp-sub-desc">আপনার ব্যক্তিগত তথ্যের ব্যবহার নিয়ে কোনো উদ্বেগ থাকলে আমাদের সঙ্গে যোগাযোগ করে অভিযোগ জানাতে পারেন।</div>
            </div>
          </div>
          <p class="pp-note-muted">
            আপনার অনুরোধ যাচাই করার জন্য যুক্তিসংগত পরিচয় নিশ্চিতকরণ প্রয়োজন হতে পারে।
          </p>
        </div>
      </div>

      <!-- Group 9: ৯ - ১২ -->
      <div class="pp-card pp-section-group" id="pp-grp-9">
        <div class="pp-group-header">
          <div class="pp-group-icon">🌐</div>
          <h2 class="pp-group-title">৯ - ১২. বিশেষ বিধান ও গ্রাহকের দায়িত্ব</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-9">
          <div class="pp-clause-title"><span class="pp-clause-num">৯</span> শিশু ও অপ্রাপ্তবয়স্ক ব্যবহারকারীর তথ্য</div>
          <p class="pp-text">
            অপ্রাপ্তবয়স্কদের জন্য প্রযোজ্য আইন ও অভিভাবকের অনুমতির প্রয়োজনীয়তা অনুসরণ করতে হবে। কোনো শিশুর তথ্য যথাযথ অনুমতি ছাড়া জমা হয়েছে বলে মনে করলে আমাদের সঙ্গে যোগাযোগ করুন।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-10">
          <div class="pp-clause-title"><span class="pp-clause-num">১০</span> তৃতীয় পক্ষের ওয়েবসাইট ও সেবা</div>
          <p class="pp-text">
            আমাদের ওয়েবসাইটে কুরিয়ার, পেমেন্ট সেবা, সামাজিক যোগাযোগমাধ্যম বা বিক্রেতাদের লিংক থাকতে পারে। এসব লিংকে প্রবেশ করলে সংশ্লিষ্ট তৃতীয় পক্ষের নিজস্ব গোপনীয়তা নীতি প্রযোজ্য হবে।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-11">
          <div class="pp-clause-title"><span class="pp-clause-num">১১</span> আন্তর্জাতিকভাবে তথ্য প্রক্রিয়াকরণ</div>
          <p class="pp-text">
            ওয়েবসাইট হোস্টিং, ক্লাউড স্টোরেজ, ইমেইল বা পেমেন্ট সেবাদাতা বাংলাদেশের বাইরে অবস্থিত সার্ভার ব্যবহার করতে পারে। সেক্ষেত্রে প্রযোজ্য আইন ও সংশ্লিষ্ট সেবার শর্ত অনুযায়ী উপযুক্ত সুরক্ষার ব্যবস্থা গ্রহণ করা হবে।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-12">
          <div class="pp-clause-title"><span class="pp-clause-num">১২</span> তথ্যের যথার্থতা ও গ্রাহকের দায়িত্ব</div>
          <p class="pp-text">
            সেবা সঠিকভাবে পরিচালনার জন্য গ্রাহকদের সঠিক ও হালনাগাদ তথ্য প্রদান করা প্রয়োজন। ভুল ফোন নম্বর বা অসম্পূর্ণ ঠিকানা দিলে ডেলিভারি বিলম্বিত হতে পারে।
          </p>
        </div>
      </div>

      <!-- Group 10: ১৩ & ১৪ -->
      <div class="pp-card pp-section-group" id="pp-grp-10">
        <div class="pp-group-header">
          <div class="pp-group-icon">📜</div>
          <h2 class="pp-group-title">১৩ ও ১৪. নিরাপত্তা লঙ্ঘন ও নীতি পরিবর্তন</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-13">
          <div class="pp-clause-title"><span class="pp-clause-num">১৩</span> তথ্য ফাঁস বা নিরাপত্তা লঙ্ঘনের ক্ষেত্রে</div>
          <p class="pp-text">
            ব্যক্তিগত তথ্য অননুমোদিতভাবে প্রকাশিত, হারানো বা ক্ষতিগ্রস্ত হলে ঘটনার প্রকৃতি ও ঝুঁকি মূল্যায়ন করে প্রয়োজনীয় ব্যবস্থা নেওয়া হবে এবং প্রযোজ্য আইন অনুযায়ী সংশ্লিষ্ট ব্যক্তি বা কর্তৃপক্ষকে অবহিত করা হবে।
          </p>
          <div class="pp-alert-amber">
            <span style="font-size: 15px; flex-shrink: 0;">🔔</span>
            <div>
              <strong>সতর্কতা:</strong> আপনার অ্যাকাউন্টে অস্বাভাবিক কার্যক্রম বা তথ্যের অপব্যবহার দেখতে পেলে দ্রুত আমাদের জানান।
            </div>
          </div>
        </div>

        <div class="pp-clause-item" id="pp-sec-14">
          <div class="pp-clause-title"><span class="pp-clause-num">১৪</span> গোপনীয়তা নীতির পরিবর্তন</div>
          <p class="pp-text">
            প্রয়োজন অনুযায়ী এই নীতি সংশোধন বা হালনাগাদ করা হতে পারে। সংশোধিত নীতি এই পেজে প্রকাশ করা হবে এবং কার্যকর হওয়ার তারিখ হালনাগাদ করা হবে।
          </p>
        </div>
      </div>

      <!-- Group 11: ১৫. আমাদের সঙ্গে যোগাযোগ -->
      <div class="pp-card pp-section-group" id="pp-grp-11">
        <div class="pp-group-header">
          <div class="pp-group-icon">📞</div>
          <h2 class="pp-group-title">১৫. আমাদের সঙ্গে যোগাযোগ</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-15">
          <p class="pp-text">
            আপনার ব্যক্তিগত তথ্য, অ্যাকাউন্ট, তথ্য সংশোধন বা এই নীতি সম্পর্কে কোনো প্রশ্ন থাকলে যোগাযোগ করুন:
          </p>

          <div class="pp-contact-grid">
            <a id="pp-live-hotline1-card" href="tel:${escapeHtml(cfg.hotline1)}" class="pp-contact-card">
              <div class="pp-contact-icon">📱</div>
              <div class="pp-contact-meta">
                <div class="pp-contact-label">হোয়াটসঅ্যাপ ও মোবাইল</div>
                <div id="pp-live-hotline1-text" class="pp-contact-val">${escapeHtml(cfg.hotline1)}</div>
              </div>
            </a>

            <a id="pp-live-hotline2-card" href="tel:${escapeHtml(cfg.hotline2)}" class="pp-contact-card">
              <div class="pp-contact-icon">📞</div>
              <div class="pp-contact-meta">
                <div class="pp-contact-label">বিকল্প মোবাইল</div>
                <div id="pp-live-hotline2-text" class="pp-contact-val pp-contact-val-muted">${escapeHtml(cfg.hotline2)}</div>
              </div>
            </a>

            <a href="mailto:${escapeHtml(cfg.officialEmail)}" class="pp-contact-card">
              <div class="pp-contact-icon">✉️</div>
              <div class="pp-contact-meta">
                <div class="pp-contact-label">অফিসিয়াল ইমেইল</div>
                <div class="pp-contact-val">${escapeHtml(cfg.officialEmail)}</div>
              </div>
            </a>

            <a id="pp-live-email2-card" href="mailto:${escapeHtml(cfg.primaryEmail)}" class="pp-contact-card">
              <div class="pp-contact-icon">📧</div>
              <div class="pp-contact-meta">
                <div class="pp-contact-label">সাপোর্ট ইমেইল</div>
                <div id="pp-live-email2-text" class="pp-contact-val pp-contact-val-muted">${escapeHtml(cfg.primaryEmail)}</div>
              </div>
            </a>

            <a href="mailto:${escapeHtml(cfg.supportEmail)}" class="pp-contact-card pp-contact-card-wide">
              <div class="pp-contact-icon">📩</div>
              <div class="pp-contact-meta">
                <div class="pp-contact-label">অতিরিক্ত সাপোর্ট ইমেইল</div>
                <div class="pp-contact-val pp-contact-val-muted">${escapeHtml(cfg.supportEmail)}</div>
              </div>
            </a>
          </div>

          <div class="pp-alert-amber">
            <span style="font-size: 15px; flex-shrink: 0;">💡</span>
            <div>
              <strong>নির্দেশিকা:</strong> অর্ডার-সংক্রান্ত বিষয়ে অর্ডার নম্বর এবং ব্যবহৃত মোবাইল নম্বর উল্লেখ করুন। কখনো <strong>পাসওয়ার্ড, PIN বা OTP শেয়ার করবেন না।</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Group 12: ১৬. প্রযোজ্য আইন -->
      <div class="pp-card pp-section-group" id="pp-grp-12">
        <div class="pp-group-header">
          <div class="pp-group-icon">⚖️</div>
          <h2 class="pp-group-title">১৬. প্রযোজ্য আইন</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-16">
          <p class="pp-text">
            এই গোপনীয়তা নীতি বাংলাদেশের প্রযোজ্য আইন ও বিধিবিধানের সঙ্গে সামঞ্জস্য রেখে পরিচালিত হবে।
          </p>
          <p class="pp-text">
            ব্যক্তিগত তথ্যের সুরক্ষা, ডিজিটাল বাণিজ্য, ভোক্তা অধিকার এবং সংশ্লিষ্ট অন্যান্য বিষয়ে যে আইনগত বাধ্যবাধকতা প্রযোজ্য হবে, তা অনুসরণ করা হবে।
          </p>

          <div class="pp-cta-row">
            <a
              id="pp-live-wa-btn"
              href="${escapeHtml(waHref)}"
              target="_blank"
              rel="noopener noreferrer"
              class="pp-btn pp-btn-primary"
            >
              <span>💬</span>
              <span>হোয়াটসঅ্যাপে যোগাযোগ</span>
            </a>

            <a
              href="#/terms"
              onclick="if(window.navigate){event.preventDefault(); window.navigate('/terms');}"
              class="pp-btn pp-btn-secondary"
            >
              <span>শর্তাবলী ও নিয়মনীতি</span>
            </a>

            <a
              href="#/products"
              onclick="if(window.navigate){event.preventDefault(); window.navigate('/products');}"
              class="pp-btn pp-btn-secondary"
            >
              <span>শপিং চালিয়ে যান</span>
            </a>
          </div>
        </div>

        <div class="pp-footer-box">
          <div class="pp-footer-brand">ড্রিম কার্ট বিডি</div>
          <p class="pp-footer-sub">
            আপনার ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তাকে আমরা সর্বোচ্চ গুরুত্ব দিই।
          </p>
        </div>
      </div>

    </div>
  `;
}
