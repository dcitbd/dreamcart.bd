/**
 * DREAM CART BD — PRIVACY POLICY PAGE (PrivacyPage.js)
 * Implements:
 * - 100% Pure Bengali (বাংলা) Privacy Policy with all 16 clauses & sub-clauses preserved intact
 * - Explicit .pp-* CSS spacing, margins, paddings & gaps (no uncompiled Tailwind spacing collapse)
 * - High-contrast Light & Dark mode support
 * - Live Admin Panel sync status indicator + fast 1.5s-capped background refresh
 * - Hero banner with visual image + animated shimmer buttons + responsive mobile/desktop layout
 * - Instant search filter with clear button & match counter + smooth quick-jump pills
 */

import { apiClient, getGlobalSiteSettings } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

function toBnDigits(input) {
  const map = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  return String(input ?? '').replace(/[0-9]/g, (d) => map[d] || d);
}

function getLivePrivacyConfig() {
  const s = getGlobalSiteSettings() || {};
  const shopName = s.shopName || s.shop_name || 'Dream Cart BD';
  const shopLogo = s.shopLogo || s.shop_logo || '/public/icon/logo.png';
  const hotline1 = String(s.hotline1 || '01581703822').trim();
  const hotline2 = String(s.hotline2 || '01818273838').trim();
  const primaryEmail = String(s.email || 'jainal.dcitbd@gmail.com').trim();
  const officialEmail = 'dreamcartbd.store@gmail.com';
  const supportEmail = 'saiful05333@gmail.com';
  const officeHours = String(s.officeHours || 'প্রতিদিন সকাল ৮:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত').trim();

  return {
    shopName,
    shopLogo,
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
  const heroPhotoUrl =
    'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=720&auto=format&fit=crop&q=80';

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
          ? `পাওয়া গেছে: ${toBnDigits(visibleCount)}টি বিভাগ`
          : `মোট বিভাগ: ${toBnDigits(cards.length)}টি`;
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
      if (label) label.textContent = 'সিঙ্ক হচ্ছে...';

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
        if (label) label.textContent = 'লাইভ রিফ্রেশ';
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
      .pp-wrapper {
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif;
        max-width: 1120px;
        margin: 0 auto;
        padding: 20px 16px 88px 16px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        box-sizing: border-box;
      }
      @media (min-width: 640px) {
        .pp-wrapper {
          padding: 28px 24px 96px 24px;
          gap: 24px;
        }
      }

      @keyframes ppSlideUp {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes ppPulseGlow {
        0%, 100% { opacity: 0.25; transform: scale(1); }
        50% { opacity: 0.45; transform: scale(1.06); }
      }
      @keyframes ppPulseDot {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.35); opacity: 0.65; }
      }
      @keyframes ppSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes ppShimmer {
        0% { transform: translateX(-120%) skewX(-18deg); }
        100% { transform: translateX(220%) skewX(-18deg); }
      }

      /* Hero Header */
      .pp-hero {
        background: linear-gradient(135deg, #061816 0%, #0b1324 55%, #020617 100%);
        border: 1px solid rgba(16, 185, 129, 0.28);
        border-radius: 24px;
        padding: 22px 18px;
        color: #ffffff;
        position: relative;
        overflow: hidden;
        box-shadow: 0 20px 45px -15px rgba(2, 6, 23, 0.55);
        animation: ppSlideUp 0.32s ease-out both;
      }
      @media (min-width: 640px) {
        .pp-hero {
          padding: 30px 28px;
        }
      }
      .pp-hero-glow {
        position: absolute;
        top: -55px;
        right: -50px;
        width: 230px;
        height: 230px;
        background: radial-gradient(circle, rgba(16, 185, 129, 0.3) 0%, transparent 70%);
        border-radius: 50%;
        filter: blur(40px);
        pointer-events: none;
        animation: ppPulseGlow 6s ease-in-out infinite;
      }
      .pp-hero-glow-2 {
        position: absolute;
        bottom: -70px;
        left: -40px;
        width: 220px;
        height: 220px;
        background: radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, transparent 70%);
        border-radius: 50%;
        filter: blur(40px);
        pointer-events: none;
      }

      .pp-hero-grid {
        position: relative;
        z-index: 2;
        display: grid;
        grid-template-columns: 1fr;
        gap: 22px;
        align-items: center;
      }
      @media (min-width: 900px) {
        .pp-hero-grid {
          grid-template-columns: 1.35fr 0.85fr;
          gap: 28px;
        }
      }

      .pp-hero-topbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 14px;
      }
      .pp-breadcrumb {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        font-weight: 600;
        color: #94a3b8;
      }
      .pp-breadcrumb a {
        color: #cbd5e1;
        text-decoration: none;
        transition: color 0.16s ease;
      }
      .pp-breadcrumb a:hover {
        color: #34d399;
      }

      .pp-sync-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .pp-sync-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 13px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.38);
        color: #6ee7b7;
        font-size: 11.5px;
        font-weight: 700;
      }
      .pp-sync-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 8px #10b981;
        animation: ppPulseDot 1.8s infinite ease-in-out;
        flex-shrink: 0;
      }

      .pp-btn-refresh {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        padding: 7px 14px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.08);
        border: 1px solid rgba(255, 255, 255, 0.18);
        color: #f8fafc;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.2s ease;
      }
      .pp-btn-refresh:hover {
        background: rgba(16, 185, 129, 0.22);
        border-color: #34d399;
        transform: translateY(-1px);
      }
      .pp-btn-refresh.pp-refreshing .pp-refresh-icon {
        animation: ppSpin 0.8s linear infinite;
      }

      .pp-hero-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 14px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.15);
        border: 1px solid rgba(16, 185, 129, 0.35);
        color: #34d399;
        font-size: 12px;
        font-weight: 800;
        margin-bottom: 12px;
      }
      .pp-hero-title {
        font-size: 24px;
        line-height: 1.25;
        font-weight: 900;
        color: #ffffff;
        margin: 0 0 10px 0;
        letter-spacing: -0.015em;
      }
      @media (min-width: 640px) {
        .pp-hero-title {
          font-size: 32px;
        }
      }
      .pp-hero-sub {
        font-size: 13.5px;
        line-height: 1.7;
        color: #cbd5e1;
        margin: 0 0 18px 0;
        max-width: 640px;
      }

      .pp-meta-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .pp-meta-chip {
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.14);
        border-radius: 11px;
        padding: 7px 12px;
        font-size: 11.5px;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        color: #f1f5f9;
        font-weight: 500;
        line-height: 1.4;
      }

      /* Hero Visual Card (Image Support) */
      .pp-hero-visual {
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(52, 211, 153, 0.25);
        border-radius: 18px;
        padding: 12px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-shadow: 0 14px 30px -10px rgba(0, 0, 0, 0.45);
      }
      .pp-hero-img-wrap {
        position: relative;
        border-radius: 13px;
        overflow: hidden;
        height: 175px;
        background: #0f172a;
      }
      .pp-hero-img-wrap img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.45s ease;
      }
      .pp-hero-visual:hover .pp-hero-img-wrap img {
        transform: scale(1.04);
      }
      .pp-hero-img-overlay {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(2, 6, 23, 0.08) 0%, rgba(2, 6, 23, 0.84) 100%);
        display: flex;
        align-items: flex-end;
        padding: 12px;
      }
      .pp-hero-img-caption {
        display: flex;
        align-items: center;
        gap: 8px;
        color: #f8fafc;
        font-size: 12px;
        font-weight: 800;
      }
      .pp-hero-stats {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 8px;
      }
      .pp-stat-mini {
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        padding: 8px 6px;
        text-align: center;
      }
      .pp-stat-val {
        font-size: 13px;
        font-weight: 900;
        color: #34d399;
        margin-bottom: 2px;
      }
      .pp-stat-lbl {
        font-size: 10px;
        color: #cbd5e1;
        font-weight: 600;
      }

      /* Standard Card */
      .pp-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 20px 18px;
        box-shadow: 0 6px 20px -6px rgba(15, 23, 42, 0.06);
        transition: border-color 0.22s ease, box-shadow 0.22s ease, transform 0.22s ease;
        animation: ppSlideUp 0.35s ease-out both;
      }
      @media (min-width: 640px) {
        .pp-card {
          padding: 24px 26px;
        }
      }
      .dark .pp-card {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 8px 24px -6px rgba(0, 0, 0, 0.45);
      }
      .pp-card:hover {
        border-color: #10b981;
        box-shadow: 0 12px 28px -8px rgba(16, 185, 129, 0.16);
        transform: translateY(-2px);
      }

      /* Search & Quick Nav Card */
      .pp-nav-card {
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .pp-search-bar-row {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      @media (min-width: 768px) {
        .pp-search-bar-row {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .pp-search-title-wrap {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .pp-search-title {
        font-size: 13.5px;
        font-weight: 800;
        color: #0f172a;
        display: inline-flex;
        align-items: center;
        gap: 7px;
      }
      .dark .pp-search-title {
        color: #f1f5f9;
      }
      .pp-search-count {
        font-size: 11px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
        border: 1px solid rgba(16, 185, 129, 0.25);
      }
      .dark .pp-search-count {
        color: #34d399;
        background: rgba(16, 185, 129, 0.18);
      }

      .pp-search-input-wrap {
        position: relative;
        width: 100%;
        display: flex;
        align-items: center;
      }
      @media (min-width: 768px) {
        .pp-search-input-wrap {
          width: 340px;
        }
      }
      .pp-search-input {
        width: 100%;
        font-size: 12.5px;
        padding: 10px 38px 10px 14px;
        border-radius: 12px;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #0f172a;
        outline: none;
        transition: border-color 0.18s ease, box-shadow 0.18s ease;
        box-sizing: border-box;
      }
      .dark .pp-search-input {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
      .pp-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.18);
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
      .dark .pp-search-clear {
        background: #334155;
        color: #e2e8f0;
      }

      .pp-pills-wrap {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        padding-top: 4px;
      }
      .pp-nav-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 13px;
        border-radius: 9999px;
        font-size: 11.5px;
        font-weight: 700;
        background: #f1f5f9;
        color: #334155;
        border: 1px solid #e2e8f0;
        text-decoration: none;
        transition: all 0.18s ease;
        cursor: pointer;
        white-space: nowrap;
      }
      .dark .pp-nav-pill {
        background: #1e293b;
        color: #cbd5e1;
        border-color: #334155;
      }
      .pp-nav-pill:hover,
      .pp-nav-pill-active {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        border-color: #10b981;
        transform: translateY(-2px);
        box-shadow: 0 6px 14px rgba(16, 185, 129, 0.28);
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
      .dark .pp-group-header {
        border-bottom-color: #1e293b;
      }
      .pp-group-icon {
        width: 38px;
        height: 38px;
        border-radius: 11px;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.28);
        color: #059669;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
        transition: transform 0.2s ease;
      }
      .dark .pp-group-icon {
        color: #34d399;
        background: rgba(16, 185, 129, 0.2);
        border-color: rgba(16, 185, 129, 0.35);
      }
      .pp-card:hover .pp-group-icon {
        transform: scale(1.06);
      }
      .pp-group-title {
        font-size: 16.5px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
        line-height: 1.35;
      }
      .dark .pp-group-title {
        color: #ffffff;
      }

      /* Clause Item */
      .pp-clause-item {
        margin-bottom: 18px;
        padding-bottom: 16px;
        border-bottom: 1px dashed #e2e8f0;
      }
      .dark .pp-clause-item {
        border-bottom-color: #1e293b;
      }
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
      .dark .pp-clause-title {
        color: #34d399;
      }
      .pp-clause-num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        background: rgba(16, 185, 129, 0.15);
        color: #059669;
        font-size: 11.5px;
        font-weight: 900;
        padding: 2px 9px;
        border-radius: 7px;
      }
      .dark .pp-clause-num {
        background: rgba(16, 185, 129, 0.24);
        color: #34d399;
      }

      /* Typography */
      .pp-text {
        font-size: 13px;
        line-height: 1.72;
        color: #334155;
        margin: 0 0 8px 0;
      }
      .dark .pp-text {
        color: #cbd5e1;
      }
      .pp-text:last-child {
        margin-bottom: 0;
      }
      .pp-note-muted {
        font-size: 12px;
        line-height: 1.65;
        color: #64748b;
        margin: 10px 0 0 0;
      }
      .dark .pp-note-muted {
        color: #94a3b8;
      }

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
        padding-left: 22px;
        font-size: 12.8px;
        line-height: 1.65;
        color: #334155;
      }
      .dark .pp-list li {
        color: #cbd5e1;
      }
      .pp-list li::before {
        content: '✓';
        position: absolute;
        left: 0;
        top: 1px;
        color: #10b981;
        font-weight: 900;
        font-size: 12px;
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
        padding-left: 32px;
        font-size: 12.8px;
        line-height: 1.65;
        color: #334155;
      }
      .dark .pp-num-list li {
        color: #cbd5e1;
      }
      .pp-num-badge {
        position: absolute;
        left: 0;
        top: 2px;
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: rgba(16, 185, 129, 0.15);
        color: #059669;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .dark .pp-num-badge {
        background: rgba(16, 185, 129, 0.25);
        color: #34d399;
      }

      /* Sub-cards & Grids */
      .pp-sub-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
        margin: 12px 0 4px 0;
      }
      @media (min-width: 640px) {
        .pp-sub-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .pp-sub-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 13px;
        padding: 13px 15px;
        transition: all 0.2s ease;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .dark .pp-sub-box {
        background: rgba(30, 41, 59, 0.55);
        border-color: #334155;
      }
      .pp-sub-box:hover {
        border-color: #10b981;
        transform: translateY(-1px);
      }
      .pp-sub-term {
        font-size: 12.5px;
        font-weight: 800;
        color: #059669;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dark .pp-sub-term {
        color: #34d399;
      }
      .pp-sub-desc {
        font-size: 12px;
        line-height: 1.55;
        color: #475569;
      }
      .dark .pp-sub-desc {
        color: #cbd5e1;
      }

      /* Alert Boxes */
      .pp-alert-amber {
        background: #fffbeb;
        border: 1px solid #fde68a;
        border-radius: 12px;
        padding: 13px 15px;
        margin-top: 12px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12px;
        line-height: 1.65;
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
        padding: 13px 15px;
        margin-bottom: 14px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12px;
        line-height: 1.65;
        color: #065f46;
      }
      .dark .pp-alert-emerald {
        background: rgba(16, 185, 129, 0.12);
        border-color: rgba(16, 185, 129, 0.35);
        color: #a7f3d0;
      }

      .pp-alert-blue {
        background: #eff6ff;
        border: 1px solid #bfdbfe;
        border-radius: 12px;
        padding: 13px 15px;
        margin-top: 12px;
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12px;
        line-height: 1.65;
        color: #1e40af;
      }
      .dark .pp-alert-blue {
        background: rgba(59, 130, 246, 0.12);
        border-color: rgba(59, 130, 246, 0.35);
        color: #bfdbfe;
      }

      /* Links */
      .pp-link {
        color: #059669;
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 3px;
        transition: color 0.15s ease;
      }
      .dark .pp-link {
        color: #34d399;
      }
      .pp-link:hover {
        color: #10b981;
      }

      /* Contact Action Cards */
      .pp-contact-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
        margin: 12px 0;
      }
      @media (min-width: 640px) {
        .pp-contact-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .pp-contact-card {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 13px 16px;
        display: flex;
        align-items: center;
        gap: 12px;
        transition: all 0.2s ease;
        text-decoration: none;
        min-width: 0;
      }
      .dark .pp-contact-card {
        background: #1e293b;
        border-color: #334155;
      }
      .pp-contact-card:hover {
        border-color: #10b981;
        transform: translateY(-2px);
        box-shadow: 0 8px 18px -4px rgba(16, 185, 129, 0.18);
      }
      .pp-contact-card-wide {
        grid-column: 1 / -1;
      }
      .pp-contact-icon {
        width: 40px;
        height: 40px;
        border-radius: 11px;
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
      }
      .dark .pp-contact-icon {
        color: #34d399;
        background: rgba(16, 185, 129, 0.22);
      }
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
      .dark .pp-contact-label {
        color: #94a3b8;
      }
      .pp-contact-val {
        font-size: 13px;
        font-weight: 800;
        color: #059669;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dark .pp-contact-val {
        color: #34d399;
      }
      .pp-contact-val-muted {
        color: #1e293b;
      }
      .dark .pp-contact-val-muted {
        color: #e2e8f0;
      }

      /* Animated Shimmer CTA Buttons */
      .pp-cta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
        margin-top: 18px;
      }
      .pp-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 20px;
        border-radius: 13px;
        font-size: 12.5px;
        font-weight: 800;
        text-decoration: none;
        cursor: pointer;
        border: 1px solid transparent;
        transition: transform 0.2s ease, box-shadow 0.2s ease;
        white-space: nowrap;
      }
      .pp-btn::after {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        width: 45%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent);
        transform: translateX(-140%) skewX(-18deg);
        pointer-events: none;
      }
      .pp-btn:hover::after {
        animation: ppShimmer 0.75s ease forwards;
      }
      .pp-btn:hover {
        transform: translateY(-2px);
      }
      .pp-btn-arrow {
        transition: transform 0.2s ease;
      }
      .pp-btn:hover .pp-btn-arrow {
        transform: translateX(3px);
      }
      .pp-btn-primary {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        box-shadow: 0 10px 22px -6px rgba(16, 185, 129, 0.48);
      }
      .pp-btn-primary:hover {
        box-shadow: 0 14px 28px -6px rgba(16, 185, 129, 0.62);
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
      .pp-btn-secondary:hover {
        border-color: #10b981;
        box-shadow: 0 8px 18px -6px rgba(16, 185, 129, 0.22);
      }

      /* Closing Footer */
      .pp-footer-box {
        margin-top: 18px;
        padding-top: 16px;
        border-top: 1px solid #e2e8f0;
        text-align: center;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .dark .pp-footer-box {
        border-top-color: #1e293b;
      }
      .pp-footer-brand {
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
      }
      .dark .pp-footer-brand {
        color: #f1f5f9;
      }
      .pp-footer-sub {
        font-size: 12px;
        line-height: 1.65;
        color: #64748b;
        max-width: 600px;
        margin: 0 auto;
      }
      .dark .pp-footer-sub {
        color: #94a3b8;
      }
    </style>

    <div class="pp-wrapper">

      <!-- 1. Hero Header Card -->
      <div class="pp-hero">
        <div class="pp-hero-glow"></div>
        <div class="pp-hero-glow-2"></div>

        <div class="pp-hero-grid">
          <div>
            <div class="pp-hero-topbar">
              <div class="pp-breadcrumb">
                <a href="#/" onclick="event.preventDefault(); window.navigate ? window.navigate('/') : (window.location.hash = '#/')">হোম</a>
                <span>/</span>
                <span>গোপনীয়তা নীতি</span>
              </div>

              <div class="pp-sync-row">
                <div class="pp-sync-badge">
                  <span class="pp-sync-dot"></span>
                  <span>এডমিন প্যানেল লাইভ সিঙ্কড • <span id="pp-sync-time">${escapeHtml(syncTimeStr)}</span></span>
                </div>
                <button type="button" id="pp-refresh-btn" class="pp-btn-refresh" onclick="window.refreshLivePrivacy(event)">
                  <span class="pp-refresh-icon">🔄</span>
                  <span id="pp-refresh-label">লাইভ রিফ্রেশ</span>
                </button>
              </div>
            </div>

            <div class="pp-hero-pill">
              <span>🛡️</span>
              <span>ডেটা নিরাপত্তা ও ব্যবহারকারীর গোপনীয়তার অধিকার</span>
            </div>

            <h1 class="pp-hero-title">
              গোপনীয়তা নীতি (Privacy Policy)
            </h1>

            <p class="pp-hero-sub">
              ${escapeHtml(cfg.shopName)} — Smart Digital Commerce &amp; Multi-Vendor Platform-এ আপনার তথ্যের সর্বোচ্চ নিরাপত্তা, স্বচ্ছতা ও সুরক্ষা নিশ্চিত করার বিশদ রূপরেখা।
            </p>

            <div class="pp-meta-grid">
              <div class="pp-meta-chip">
                <span>🌐</span>
                <span><strong>ওয়েবসাইট:</strong> dreamcartbd.com</span>
              </div>
              <div class="pp-meta-chip">
                <span>🏢</span>
                <span><strong>প্রতিষ্ঠান:</strong> ${escapeHtml(cfg.shopName)}</span>
              </div>
              <div class="pp-meta-chip">
                <span>📅</span>
                <span><strong>কার্যকর:</strong> ১১ অক্টোবর ২০২৬</span>
              </div>
              <div class="pp-meta-chip">
                <span>🕒</span>
                <span><strong>সাপোর্ট:</strong> <span id="pp-live-hours">${escapeHtml(cfg.officeHours)}</span></span>
              </div>
              <div class="pp-meta-chip">
                <span>⚖️</span>
                <span><strong>আইন:</strong> বাংলাদেশ ডিজিটাল কমার্স আইন</span>
              </div>
            </div>
          </div>

          <div class="pp-hero-visual">
            <div class="pp-hero-img-wrap">
              <img
                src="${escapeHtml(heroPhotoUrl)}"
                alt="Dream Cart BD ডেটা নিরাপত্তা ও গোপনীয়তা নীতি"
                loading="lazy"
                onerror="this.onerror=null; this.src='${escapeHtml(cfg.shopLogo)}';"
              />
              <div class="pp-hero-img-overlay">
                <div class="pp-hero-img-caption">
                  <span>🔒</span>
                  <span>১০০% এনক্রিপ্টেড ও নিরাপদ তথ্য সুরক্ষা</span>
                </div>
              </div>
            </div>

            <div class="pp-hero-stats">
              <div class="pp-stat-mini">
                <div class="pp-stat-val">১৬টি</div>
                <div class="pp-stat-lbl">মোট ধারা</div>
              </div>
              <div class="pp-stat-mini">
                <div class="pp-stat-val">০%</div>
                <div class="pp-stat-lbl">তথ্য বিক্রি</div>
              </div>
              <div class="pp-stat-mini">
                <div class="pp-stat-val">SSL</div>
                <div class="pp-stat-lbl">সুরক্ষিত সিস্টেম</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Interactive Search & Quick Jump Navigator -->
      <div class="pp-card pp-nav-card">
        <div class="pp-search-bar-row">
          <div class="pp-search-title-wrap">
            <div class="pp-search-title">
              <span>🧭</span>
              <span>দ্রুত খুঁজে নিন (সার্চ ও নেভিগেশন)</span>
            </div>
            <span id="pp-search-count" class="pp-search-count">মোট বিভাগ: ১২টি</span>
          </div>

          <div class="pp-search-input-wrap">
            <input
              type="text"
              id="pp-search-input"
              class="pp-search-input"
              placeholder="🔍 ধারা বা বিষয় খুঁজুন (যেমন: কুকিজ, পেমেন্ট, অধিকার)..."
              oninput="window.filterPrivacyClauses(this.value)"
            />
            <button
              type="button"
              id="pp-search-clear"
              class="pp-search-clear"
              title="সার্চ মুছুন"
              onclick="window.clearPrivacySearch()"
            >✕</button>
          </div>
        </div>

        <div class="pp-pills-wrap">
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-1', this)" class="pp-nav-pill pp-nav-pill-active">১. ভূমিকা</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-2', this)" class="pp-nav-pill">২. তথ্য সংগ্রহ</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-3', this)" class="pp-nav-pill">৩. তথ্যের ব্যবহার</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-4', this)" class="pp-nav-pill">৪. তথ্য শেয়ারিং</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-5', this)" class="pp-nav-pill">৫. প্রচারণা ও অফার</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-6', this)" class="pp-nav-pill">৬. ডেটা নিরাপত্তা</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-7', this)" class="pp-nav-pill">৭. সংরক্ষণের মেয়াদ</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-8', this)" class="pp-nav-pill">৮. আপনার অধিকার</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-9', this)" class="pp-nav-pill">৯-১২. বিশেষ নির্দেশিকা</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-10', this)" class="pp-nav-pill">১৩-১৪. ব্রিচ ও পরিবর্তন</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-11', this)" class="pp-nav-pill">১৫. যোগাযোগ</button>
          <button type="button" onclick="window.jumpToPrivacyGroup('pp-grp-12', this)" class="pp-nav-pill">১৬. প্রযোজ্য আইন</button>
        </div>
      </div>

      <!-- Empty Search State -->
      <div id="pp-empty-state" class="pp-card pp-empty-state">
        <div style="font-size: 32px;">🔍</div>
        <div style="font-size: 14px; font-weight: 800;">দুঃখিত, এই বিষয়ে কোনো ধারা খুঁজে পাওয়া যায়নি</div>
        <button type="button" class="pp-btn pp-btn-primary" onclick="window.clearPrivacySearch()">সব ধারা দেখুন</button>
      </div>

      <!-- 3. Thematic Card Groups (All 16 Clauses Preserved) -->

      <!-- Group 1: ১. ভূমিকা -->
      <div class="pp-card pp-section-group" id="pp-grp-1">
        <div class="pp-group-header">
          <div class="pp-group-icon">🏛️</div>
          <h2 class="pp-group-title">১. ভূমিকা (Introduction)</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-1">
          <p class="pp-text">
            Dream Cart BD-তে আপনাকে স্বাগতম। আমাদের ওয়েবসাইট ব্যবহারকারী, গ্রাহক, বিক্রেতা, ভেন্ডর, রিসেলার এবং হোলসেলারদের ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তা রক্ষা করা আমাদের গুরুত্বপূর্ণ দায়িত্ব।
          </p>
          <p class="pp-text">
            এই গোপনীয়তা নীতিতে ব্যাখ্যা করা হয়েছে, আপনি আমাদের ওয়েবসাইট ব্যবহার করলে বা অর্ডার করলে আমরা কী ধরনের তথ্য সংগ্রহ করতে পারি, কেন সেই তথ্য ব্যবহার করি, কার সঙ্গে প্রয়োজন অনুযায়ী শেয়ার করতে পারি এবং কীভাবে তথ্যের নিরাপত্তা রক্ষার চেষ্টা করি।
          </p>
          <p class="pp-text">
            Dream Cart BD-এর ওয়েবসাইট ব্যবহার, অ্যাকাউন্ট তৈরি, অর্ডার প্রদান অথবা আমাদের সেবা গ্রহণের আগে অনুগ্রহ করে এই নীতিটি মনোযোগ দিয়ে পড়ুন।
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

        <!-- ২.১ ব্যক্তিগত তথ্য -->
        <div class="pp-clause-item" id="pp-sec-2-1">
          <div class="pp-clause-title"><span class="pp-clause-num">২.১</span> ব্যক্তিগত তথ্য (Personal Information)</div>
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

        <!-- ২.২ অ্যাকাউন্ট-সংক্রান্ত তথ্য -->
        <div class="pp-clause-item" id="pp-sec-2-2">
          <div class="pp-clause-title"><span class="pp-clause-num">২.২</span> অ্যাকাউন্ট-সংক্রান্ত তথ্য (Account Data)</div>
          <p class="pp-text">আপনি ওয়েবসাইটে অ্যাকাউন্ট তৈরি করলে আপনার অ্যাকাউন্ট পরিচালনার জন্য প্রয়োজনীয় তথ্য সংরক্ষণ করা হতে পারে, যেমন:</p>
          <ul class="pp-list">
            <li>ইউজার আইডি।</li>
            <li>অ্যাকাউন্টের নাম ও যোগাযোগের তথ্য।</li>
            <li>অর্ডারের ইতিহাস।</li>
            <li>অ্যাকাউন্টের পছন্দ ও সেটিংস।</li>
            <li>অ্যাকাউন্টের নিরাপত্তা-সংক্রান্ত রেকর্ড।</li>
          </ul>

          <div class="pp-alert-amber">
            <span style="font-size: 16px; flex-shrink: 0;">⚠️</span>
            <div>
              <strong>সংবেদনশীল তথ্যের নিরাপত্তা সতর্কতা:</strong>
              পাসওয়ার্ডের মতো সংবেদনশীল তথ্য সুরক্ষিত পদ্ধতিতে পরিচালনা করা উচিত। আমরা কখনো গ্রাহকের কাছে তার পাসওয়ার্ড, পেমেন্ট PIN বা OTP চেয়ে অর্ডার নিশ্চিত করার চেষ্টা করব না।
            </div>
          </div>
        </div>

        <!-- ২.৩ অর্ডার ও লেনদেনের তথ্য -->
        <div class="pp-clause-item" id="pp-sec-2-3">
          <div class="pp-clause-title"><span class="pp-clause-num">২.৩</span> অর্ডার ও লেনদেনের তথ্য (Order &amp; Transaction Details)</div>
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
            কার্ড বা মোবাইল ফাইন্যান্সিয়াল সার্ভিসের সম্পূর্ণ গোপন পেমেন্ট তথ্য আমরা অপ্রয়োজনে সংগ্রহ করার উদ্দেশ্যে ব্যবহার করি না। পেমেন্ট প্রসেসরের মাধ্যমে লেনদেন সম্পন্ন হলে সেই সেবাদাতার নিজস্ব গোপনীয়তা নীতিও প্রযোজ্য হতে পারে।
          </p>
        </div>

        <!-- ২.৪ প্রযুক্তিগত তথ্য -->
        <div class="pp-clause-item" id="pp-sec-2-4">
          <div class="pp-clause-title"><span class="pp-clause-num">২.৪</span> প্রযুক্তিগত তথ্য (Technical Information)</div>
          <p class="pp-text">
            ওয়েবসাইটের নিরাপত্তা, কার্যকারিতা ও ব্যবহারকারীর অভিজ্ঞতা উন্নত করার জন্য প্রযুক্তিগত তথ্য সংগ্রহ করা হতে পারে, যেমন:
          </p>
          <div class="pp-sub-grid">
            <div class="pp-sub-box">
              <div class="pp-sub-term">🌐 আইপি ও নেটওয়ার্ক</div>
              <div class="pp-sub-desc">IP address ও নেটওয়ার্ক কানেক্টিভিটি তথ্য।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">💻 ব্রাউজার ও সিস্টেম</div>
              <div class="pp-sub-desc">ব্রাউজারের ধরন ও সংস্করণ, ডিভাইসের ধরন ও অপারেটিং সিস্টেম।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">⏱️ ব্রাউজিং টাইমলাইন</div>
              <div class="pp-sub-desc">ওয়েবসাইটে প্রবেশের সময়কাল ও সেশন স্থায়িত্ব।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🔍 ভিজিট লগ ও ত্রুটি</div>
              <div class="pp-sub-desc">ভিজিট করা পেজ ও সংশ্লিষ্ট কার্যক্রম, ত্রুটি ও নিরাপত্তা-সংক্রান্ত লগ।</div>
            </div>
          </div>
          <p class="pp-note-muted">
            কোন তথ্য বাস্তবে সংগ্রহ করা হবে, তা ওয়েবসাইটের প্রযুক্তিগত ব্যবস্থা, হোস্টিং এবং ব্যবহৃত সেবার ওপর নির্ভর করবে।
          </p>
        </div>

        <!-- ২.৫ কুকিজ ও অনুরূপ প্রযুক্তি -->
        <div class="pp-clause-item" id="pp-sec-2-5">
          <div class="pp-clause-title"><span class="pp-clause-num">২.৫</span> কুকিজ ও অনুরূপ প্রযুক্তি (Cookies Policy)</div>
          <p class="pp-text">আমাদের ওয়েবসাইটে কুকিজ বা অনুরূপ প্রযুক্তি ব্যবহার করা হতে পারে, যাতে:</p>
          <ul class="pp-list">
            <li>শপিং কার্টের তথ্য ধরে রাখা যায়।</li>
            <li>ব্যবহারকারীর লগইন সেশন পরিচালনা করা যায়।</li>
            <li>ওয়েবসাইটের পছন্দ ও সেটিংস সংরক্ষণ করা যায়।</li>
            <li>নিরাপত্তা উন্নত করা যায়।</li>
            <li>ওয়েবসাইটের কার্যকারিতা বিশ্লেষণ করা যায়, যেখানে প্রযোজ্য।</li>
          </ul>
          <div class="pp-alert-blue">
            <span style="font-size: 16px; flex-shrink: 0;">💡</span>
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
            Dream Cart BD আপনার তথ্য প্রয়োজনীয় ও বৈধ ব্যবসায়িক উদ্দেশ্যে ব্যবহার করতে পারে, যেমন:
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
          <p class="pp-text" style="font-weight: 600;">
            আমরা সংগৃহীত তথ্যকে সংশ্লিষ্ট উদ্দেশ্যের সঙ্গে সামঞ্জস্য রেখে ব্যবহার করার চেষ্টা করি।
          </p>
        </div>
      </div>

      <!-- Group 4: ৪. আপনার তথ্য কার সঙ্গে শেয়ার করা হতে পারে -->
      <div class="pp-card pp-section-group" id="pp-grp-4">
        <div class="pp-group-header">
          <div class="pp-group-icon">🤝</div>
          <h2 class="pp-group-title">৪. আপনার তথ্য কার সঙ্গে শেয়ার করা হতে পারে</h2>
        </div>

        <div class="pp-alert-emerald">
          <span style="font-size: 16px; flex-shrink: 0;">🛡️</span>
          <div>
            <strong>গোপনীয়তার নিশ্চয়তা:</strong>
            Dream Cart BD আপনার ব্যক্তিগত তথ্য বিক্রি করার উদ্দেশ্যে ব্যবহার করে না। তবে সেবা প্রদানের জন্য প্রয়োজন হলে এবং আইনসম্মত ভিত্তি থাকলে সীমিত তথ্য সংশ্লিষ্ট পক্ষের সঙ্গে শেয়ার করা হতে পারে।
          </div>
        </div>

        <div class="pp-clause-item" id="pp-sec-4">
          <div class="pp-sub-grid">
            <div class="pp-sub-box">
              <div class="pp-sub-term">🚚 ৪.১ ডেলিভারি ও কুরিয়ার প্রতিষ্ঠান</div>
              <div class="pp-sub-desc">পণ্য পৌঁছে দেওয়ার জন্য প্রয়োজনীয় নাম, মোবাইল নম্বর, ঠিকানা, অর্ডারের বিবরণ এবং ডেলিভারি-সংক্রান্ত তথ্য কুরিয়ার বা ডেলিভারি পার্টনারকে দেওয়া হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">💳 ৪.২ পেমেন্ট সেবাদাতা</div>
              <div class="pp-sub-desc">পেমেন্ট গ্রহণ, লেনদেন যাচাই, প্রতারণা প্রতিরোধ বা রিফান্ডের জন্য প্রয়োজনীয় তথ্য সংশ্লিষ্ট ব্যাংক, পেমেন্ট গেটওয়ে বা মোবাইল ফাইন্যান্সিয়াল সার্ভিসের সঙ্গে শেয়ার করা হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🏪 ৪.৩ ভেন্ডর ও সরবরাহকারী</div>
              <div class="pp-sub-desc">কোনো পণ্য তৃতীয় পক্ষের বিক্রেতা বা সরবরাহকারীর মাধ্যমে সরবরাহ করা হলে অর্ডার পূরণ এবং প্রয়োজনীয় বিক্রয়োত্তর সেবার জন্য প্রাসঙ্গিক তথ্য শেয়ার করা হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🖥️ ৪.৪ প্রযুক্তি ও হোস্টিং সেবাদাতা</div>
              <div class="pp-sub-desc">ওয়েবসাইট পরিচালনা, ডেটাবেস সংরক্ষণ, নিরাপত্তা, ব্যাকআপ, ইমেইল বা অন্যান্য প্রযুক্তিগত সেবা প্রদানের জন্য অনুমোদিত সেবাদাতারা প্রয়োজন অনুযায়ী তথ্য প্রক্রিয়া করতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">⚖️ ৪.৫ আইন প্রয়োগকারী ও সরকারি কর্তৃপক্ষ</div>
              <div class="pp-sub-desc">প্রযোজ্য আইন, বৈধ আদালতের আদেশ, সরকারি নির্দেশনা বা জালিয়াতি তদন্তের জন্য প্রয়োজন হলে সংশ্লিষ্ট কর্তৃপক্ষকে তথ্য দেওয়া হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🏢 ৪.৬ ব্যবসায়িক পুনর্গঠন</div>
              <div class="pp-sub-desc">ব্যবসার মালিকানা পরিবর্তন, একীভূতকরণ বা সম্পদ হস্তান্তরের মতো পরিস্থিতিতে প্রযোজ্য আইন ও গোপনীয়তার শর্ত মেনে তথ্য স্থানান্তর হতে পারে।</div>
            </div>
          </div>
          <p class="pp-note-muted">
            আমরা প্রয়োজনের অতিরিক্ত ব্যক্তিগত তথ্য শেয়ার না করার চেষ্টা করি।
          </p>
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
            Dream Cart BD নতুন পণ্য, বিশেষ ছাড়, অফার এবং অন্যান্য প্রাসঙ্গিক আপডেট জানাতে আপনার যোগাযোগের তথ্য ব্যবহার করতে পারে, যেখানে প্রযোজ্য সম্মতি বা অন্য বৈধ ভিত্তি রয়েছে।
          </p>
          <ul class="pp-list">
            <li>আপনি প্রচারণামূলক ইমেইল বা বার্তা পেতে না চাইলে উপলব্ধ আনসাবস্ক্রাইব ব্যবস্থা ব্যবহার করতে পারেন অথবা আমাদের সঙ্গে যোগাযোগ করতে পারেন।</li>
            <li>অর্ডার নিশ্চিতকরণ, পেমেন্ট, নিরাপত্তা বা ডেলিভারি-সংক্রান্ত গুরুত্বপূর্ণ বার্তা প্রচারণামূলক বার্তা থেকে আলাদা এবং প্রয়োজন অনুযায়ী পাঠানো হতে পারে।</li>
            <li>আমরা যদি ভবিষ্যতে বিজ্ঞাপন বা অ্যানালিটিক্স সেবা ব্যবহার করি, তাহলে সংশ্লিষ্ট প্রযুক্তি কীভাবে তথ্য সংগ্রহ করে, তা প্রযোজ্য নীতি ও সম্মতির শর্ত অনুযায়ী পরিচালিত হবে।</li>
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
            আপনার তথ্য অননুমোদিত প্রবেশ, ব্যবহার, পরিবর্তন, প্রকাশ বা ধ্বংস থেকে সুরক্ষিত রাখার জন্য আমরা যুক্তিসংগত প্রযুক্তিগত ও সাংগঠনিক ব্যবস্থা গ্রহণের লক্ষ্য রাখি। এসব ব্যবস্থার মধ্যে প্রযোজ্য ক্ষেত্রে থাকতে পারে:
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
          <p class="pp-note-muted">
            কোনো নিরাপত্তা ঘটনা ঘটলে আমরা পরিস্থিতি অনুযায়ী প্রয়োজনীয় ব্যবস্থা গ্রহণ এবং প্রযোজ্য আইন অনুযায়ী সংশ্লিষ্ট ব্যক্তিদের বা কর্তৃপক্ষকে অবহিত করার ব্যবস্থা নেব।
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
          <p class="pp-text">ব্যক্তিগত তথ্য প্রয়োজনীয় সময় পর্যন্ত সংরক্ষণ করা হতে পারে, যেমন:</p>
          <ul class="pp-list">
            <li>অ্যাকাউন্ট সচল থাকা অবস্থায়।</li>
            <li>অর্ডার ও ডেলিভারি সম্পন্ন করার জন্য।</li>
            <li>রিটার্ন, রিফান্ড বা অভিযোগ নিষ্পত্তির জন্য।</li>
            <li>হিসাবরক্ষণ ও কর-সংক্রান্ত বাধ্যবাধকতা পালনের জন্য।</li>
            <li>জালিয়াতি প্রতিরোধ ও নিরাপত্তা রক্ষার জন্য।</li>
            <li>আইনগত দাবি প্রতিষ্ঠা, প্রতিরক্ষা বা নিষ্পত্তির জন্য।</li>
          </ul>
          <p class="pp-note-muted">
            তথ্য আর প্রয়োজন না হলে, প্রযোজ্য আইন ও বৈধ সংরক্ষণ-সংক্রান্ত বাধ্যবাধকতা সাপেক্ষে সেটি মুছে ফেলা, পরিচয়বিহীন করা বা নিরাপদভাবে নিষ্পত্তি করার ব্যবস্থা নেওয়া হতে পারে।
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
            প্রযোজ্য আইন ও প্রযুক্তিগত ব্যবস্থার সীমার মধ্যে আপনি আপনার ব্যক্তিগত তথ্য সম্পর্কে বিভিন্ন অনুরোধ করতে পারেন:
          </p>
          <div class="pp-sub-grid">
            <div class="pp-sub-box">
              <div class="pp-sub-term">🔍 ৮.১ তথ্য জানার অনুরোধ</div>
              <div class="pp-sub-desc">আপনার সম্পর্কে কী ধরনের ব্যক্তিগত তথ্য সংরক্ষিত রয়েছে এবং কী উদ্দেশ্যে ব্যবহার করা হচ্ছে, তা জানতে চাইতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">✏️ ৮.২ তথ্য সংশোধন</div>
              <div class="pp-sub-desc">আপনার নাম, ফোন নম্বর, ইমেইল বা ঠিকানায় ভুল থাকলে সংশোধনের অনুরোধ করতে পারেন।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🗑️ ৮.৩ তথ্য মুছে ফেলার অনুরোধ</div>
              <div class="pp-sub-desc">আপনি আপনার ব্যক্তিগত তথ্য মুছে ফেলার অনুরোধ করতে পারেন। তবে আইনগতভাবে সংরক্ষণ করা প্রয়োজন এমন অর্ডার, লেনদেন বা হিসাবরক্ষণ-সংক্রান্ত তথ্য সব ক্ষেত্রে সঙ্গে সঙ্গে মুছে ফেলা সম্ভব নাও হতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🚫 ৮.৪ প্রচারণা বন্ধ করা</div>
              <div class="pp-sub-desc">আপনি প্রচারণামূলক ইমেইল বা বার্তা বন্ধ করার অনুরোধ করতে পারেন। তবে প্রয়োজনীয় লেনদেন বা নিরাপত্তা-সংক্রান্ত বার্তা পাঠানো অব্যাহত থাকতে পারে।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">🔄 ৮.৫ সম্মতি প্রত্যাহার</div>
              <div class="pp-sub-desc">কোনো নির্দিষ্ট তথ্য ব্যবহারের ভিত্তি আপনার সম্মতি হলে, প্রযোজ্য আইন অনুযায়ী সেই সম্মতি প্রত্যাহারের অনুরোধ করতে পারেন। প্রত্যাহারের আগের বৈধ প্রক্রিয়াকরণের বৈধতা এতে স্বয়ংক্রিয়ভাবে বাতিল হয় না।</div>
            </div>
            <div class="pp-sub-box">
              <div class="pp-sub-term">📩 ৮.৬ অভিযোগ জানানো</div>
              <div class="pp-sub-desc">আপনার ব্যক্তিগত তথ্যের ব্যবহার নিয়ে কোনো উদ্বেগ থাকলে আমাদের সঙ্গে যোগাযোগ করে অভিযোগ জানাতে পারেন।</div>
            </div>
          </div>
          <p class="pp-note-muted">
            আপনার অনুরোধ যাচাই করার জন্য যুক্তিসংগত পরিচয় নিশ্চিতকরণ প্রয়োজন হতে পারে। আমরা প্রযোজ্য আইন অনুযায়ী অনুরোধ পর্যালোচনা করব।
          </p>
        </div>
      </div>

      <!-- Group 9: ৯ - ১২. বিশেষ নির্দেশিকা ও গ্রাহকের দায়িত্ব -->
      <div class="pp-card pp-section-group" id="pp-grp-9">
        <div class="pp-group-header">
          <div class="pp-group-icon">🌐</div>
          <h2 class="pp-group-title">৯ - ১২. বিশেষ বিধান ও গ্রাহকের দায়িত্ব</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-9">
          <div class="pp-clause-title"><span class="pp-clause-num">৯</span> শিশু ও অপ্রাপ্তবয়স্ক ব্যবহারকারীর তথ্য</div>
          <p class="pp-text">
            Dream Cart BD-এর সেবা ব্যবহার করার ক্ষেত্রে অপ্রাপ্তবয়স্কদের জন্য প্রযোজ্য আইন ও অভিভাবকের অনুমতির প্রয়োজনীয়তা অনুসরণ করতে হবে। যেখানে প্রয়োজন, শিশু বা অপ্রাপ্তবয়স্ক ব্যক্তির তথ্য সংগ্রহ ও ব্যবহারের ক্ষেত্রে আইনসম্মত অভিভাবকীয় সম্মতি নেওয়া হবে।
          </p>
          <p class="pp-text">
            আমরা জেনেশুনে প্রযোজ্য আইন লঙ্ঘন করে শিশুদের ব্যক্তিগত তথ্য সংগ্রহ করার উদ্দেশ্যে কাজ করি না। আপনি যদি মনে করেন কোনো শিশুর তথ্য যথাযথ অনুমতি ছাড়া আমাদের কাছে জমা হয়েছে, তাহলে আমাদের সঙ্গে যোগাযোগ করুন।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-10">
          <div class="pp-clause-title"><span class="pp-clause-num">১০</span> তৃতীয় পক্ষের ওয়েবসাইট ও সেবা</div>
          <p class="pp-text">
            আমাদের ওয়েবসাইটে কুরিয়ার, পেমেন্ট সেবা, সামাজিক যোগাযোগমাধ্যম, বিক্রেতা বা অন্যান্য তৃতীয় পক্ষের ওয়েবসাইটের লিংক থাকতে পারে। আপনি এসব লিংকে প্রবেশ করলে সংশ্লিষ্ট তৃতীয় পক্ষের নিজস্ব গোপনীয়তা নীতি ও ব্যবহারের শর্ত প্রযোজ্য হতে পারে।
          </p>
          <p class="pp-text">
            Dream Cart BD সব তৃতীয় পক্ষের ওয়েবসাইটের তথ্য সংগ্রহ, নিরাপত্তা বা নীতিমালা সরাসরি নিয়ন্ত্রণ করে না। তাই কোনো তৃতীয় পক্ষের সেবা ব্যবহারের আগে তাদের গোপনীয়তা নীতি পর্যালোচনা করার পরামর্শ দেওয়া হচ্ছে।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-11">
          <div class="pp-clause-title"><span class="pp-clause-num">১১</span> আন্তর্জাতিকভাবে তথ্য প্রক্রিয়াকরণ</div>
          <p class="pp-text">
            ওয়েবসাইট হোস্টিং, ক্লাউড স্টোরেজ, ইমেইল, পেমেন্ট বা অন্যান্য প্রযুক্তিগত সেবাদাতা বাংলাদেশের বাইরে অবস্থিত সার্ভার ব্যবহার করতে পারে।
          </p>
          <p class="pp-text">
            যদি আপনার তথ্য বাংলাদেশের বাইরে সংরক্ষণ বা প্রক্রিয়াকরণ করা হয়, তাহলে প্রযোজ্য আইন ও সংশ্লিষ্ট সেবার শর্ত অনুযায়ী উপযুক্ত সুরক্ষার ব্যবস্থা গ্রহণ করা হবে। এ ধরনের সেবা বাস্তবে ব্যবহার করা হলে তার প্রকৃতি ও প্রাসঙ্গিক শর্ত অনুযায়ী প্রয়োজনীয় তথ্য এই নীতিতে হালনাগাদ করা হবে।
          </p>
        </div>

        <div class="pp-clause-item" id="pp-sec-12">
          <div class="pp-clause-title"><span class="pp-clause-num">১২</span> তথ্যের যথার্থতা ও গ্রাহকের দায়িত্ব</div>
          <p class="pp-text">
            আমাদের সেবা সঠিকভাবে পরিচালনার জন্য গ্রাহকদের সঠিক ও হালনাগাদ তথ্য প্রদান করা প্রয়োজন। অর্ডার করার সময় ভুল ফোন নম্বর, অসম্পূর্ণ ঠিকানা বা ভুল প্রাপকের তথ্য দিলে ডেলিভারি বিলম্বিত হতে পারে।
          </p>
          <p class="pp-text">
            আপনার অ্যাকাউন্টের তথ্য পরিবর্তিত হলে, যেখানে সম্ভব, তা হালনাগাদ করুন। অন্য কোনো ব্যক্তির ব্যক্তিগত তথ্য প্রদান করার আগে নিশ্চিত করুন যে তা দেওয়ার যথাযথ অনুমতি বা আইনগত ভিত্তি আপনার রয়েছে।
          </p>
        </div>
      </div>

      <!-- Group 10: ১৩ & ১৪. নিরাপত্তা লঙ্ঘন ও নীতি পরিবর্তন -->
      <div class="pp-card pp-section-group" id="pp-grp-10">
        <div class="pp-group-header">
          <div class="pp-group-icon">📜</div>
          <h2 class="pp-group-title">১৩ &amp; ১৪. নিরাপত্তা লঙ্ঘন ও নীতি পরিবর্তন</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-13">
          <div class="pp-clause-title"><span class="pp-clause-num">১৩</span> তথ্য ফাঁস বা নিরাপত্তা লঙ্ঘনের ক্ষেত্রে</div>
          <p class="pp-text">
            আমরা যদি জানতে পারি যে ব্যক্তিগত তথ্য অননুমোদিতভাবে প্রকাশিত হয়েছে, হারিয়ে গেছে বা ক্ষতিগ্রস্ত হয়েছে, তাহলে ঘটনার প্রকৃতি ও ঝুঁকি মূল্যায়ন করে প্রয়োজনীয় ব্যবস্থা গ্রহণের চেষ্টা করব।
          </p>
          <p class="pp-text">
            প্রযোজ্য আইন অনুযায়ী যেখানে কর্তৃপক্ষ বা সংশ্লিষ্ট ব্যক্তিকে অবহিত করা বাধ্যতামূলক, সেখানে সেই বাধ্যবাধকতা অনুসরণ করা হবে।
          </p>
          <div class="pp-alert-amber">
            <span style="font-size: 16px; flex-shrink: 0;">🔔</span>
            <div>
              <strong>সতর্কতা:</strong> গ্রাহক হিসেবে আপনার অ্যাকাউন্টে অস্বাভাবিক কার্যক্রম, সন্দেহজনক বার্তা বা তথ্যের অপব্যবহার দেখতে পেলে দ্রুত আমাদের জানান।
            </div>
          </div>
        </div>

        <div class="pp-clause-item" id="pp-sec-14">
          <div class="pp-clause-title"><span class="pp-clause-num">১৪</span> গোপনীয়তা নীতির পরিবর্তন</div>
          <p class="pp-text">
            Dream Cart BD প্রয়োজন অনুযায়ী এই Privacy Policy সংশোধন বা হালনাগাদ করতে পারে। ওয়েবসাইটের কার্যক্রম, নতুন ফিচার, তথ্য ব্যবহারের পদ্ধতি বা প্রযোজ্য আইন পরিবর্তিত হলে নীতিতে সংশোধন আনা হতে পারে।
          </p>
          <p class="pp-text">
            সংশোধিত নীতি এই পেজে প্রকাশ করা হবে এবং প্রয়োজন অনুযায়ী কার্যকর হওয়ার তারিখ হালনাগাদ করা হবে। গুরুত্বপূর্ণ পরিবর্তনের ক্ষেত্রে প্রযোজ্য আইন অনুযায়ী যথাযথভাবে অবহিত করা বা নতুন সম্মতি নেওয়ার ব্যবস্থা করা হবে। গ্রাহকদের সময় সময় এই পেজটি পর্যালোচনা করার পরামর্শ দেওয়া হচ্ছে।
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
            আপনার ব্যক্তিগত তথ্য, অ্যাকাউন্ট, গোপনীয়তা, তথ্য সংশোধন, তথ্য মুছে ফেলা বা এই নীতি সম্পর্কে কোনো প্রশ্ন থাকলে নিচের যোগাযোগের মাধ্যম ব্যবহার করুন:
          </p>

          <div class="pp-contact-grid">
            <a id="pp-live-hotline1-card" href="tel:${escapeHtml(cfg.hotline1)}" class="pp-contact-card">
              <div class="pp-contact-icon">📱</div>
              <div class="pp-contact-meta">
                <div class="pp-contact-label">WhatsApp / মোবাইল</div>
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
            <span style="font-size: 16px; flex-shrink: 0;">💡</span>
            <div>
              <strong>গুরুত্বপূর্ণ নির্দেশিকা:</strong> অর্ডার-সংক্রান্ত কোনো বিষয়ে যোগাযোগ করলে অর্ডার নম্বর এবং অর্ডারের সঙ্গে ব্যবহৃত মোবাইল নম্বর উল্লেখ করুন। পরিচয় যাচাইয়ের প্রয়োজনে অতিরিক্ত তথ্য চাওয়া হতে পারে; তবে <strong>পাসওয়ার্ড, PIN বা OTP শেয়ার করবেন না।</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Group 12: ১৬. প্রযোজ্য আইন -->
      <div class="pp-card pp-section-group" id="pp-grp-12">
        <div class="pp-group-header">
          <div class="pp-group-icon">⚖️</div>
          <h2 class="pp-group-title">১৬. প্রযোজ্য আইন (Governing Law)</h2>
        </div>

        <div class="pp-clause-item" id="pp-sec-16">
          <p class="pp-text">
            এই গোপনীয়তা নীতি বাংলাদেশের প্রযোজ্য আইন ও বিধিবিধানের সঙ্গে সামঞ্জস্য রেখে পরিচালিত হবে।
          </p>
          <p class="pp-text">
            ব্যক্তিগত তথ্যের সুরক্ষা, ডিজিটাল বাণিজ্য, ভোক্তা অধিকার এবং সংশ্লিষ্ট অন্যান্য বিষয়ে যে আইনগত বাধ্যবাধকতা প্রযোজ্য হবে, তা অনুসরণ করা হবে।
          </p>
          <p class="pp-text">
            এই নীতির কোনো বিধান প্রযোজ্য আইনে স্বীকৃত আপনার অধিকারকে বাতিল বা সীমিত করার উদ্দেশ্যে প্রণীত নয়।
          </p>

          <!-- Animated CTA Buttons -->
          <div class="pp-cta-row">
            <a
              id="pp-live-wa-btn"
              href="${escapeHtml(waHref)}"
              target="_blank"
              rel="noopener noreferrer"
              class="pp-btn pp-btn-primary"
            >
              <span>💬</span>
              <span>হোয়াটসঅ্যাপে যোগাযোগ করুন</span>
              <span class="pp-btn-arrow">→</span>
            </a>

            <a
              href="#/terms"
              onclick="if(window.navigate){event.preventDefault(); window.navigate('/terms');}"
              class="pp-btn pp-btn-secondary"
            >
              <span>📜</span>
              <span>শর্তাবলী ও নিয়মনীতি দেখুন</span>
              <span class="pp-btn-arrow">→</span>
            </a>

            <a
              href="#/products"
              onclick="if(window.navigate){event.preventDefault(); window.navigate('/products');}"
              class="pp-btn pp-btn-secondary"
            >
              <span>🛍️</span>
              <span>শপিং চালিয়ে যান</span>
              <span class="pp-btn-arrow">→</span>
            </a>
          </div>
        </div>

        <div class="pp-footer-box">
          <div class="pp-footer-brand">
            ✨ Dream Cart BD — আপনার বিশ্বস্ত অনলাইন শপিং গন্তব্য
          </div>
          <p class="pp-footer-sub">
            আমাদের ওয়েবসাইট ব্যবহার করার আগে এই গোপনীয়তা নীতি এবং প্রযোজ্য অন্যান্য নীতিমালা পড়ে নেওয়ার জন্য ধন্যবাদ। আপনার ব্যক্তিগত তথ্যের গোপনীয়তা ও নিরাপত্তাকে আমরা সর্বোচ্চ গুরুত্ব দিই।
          </p>
        </div>
      </div>

    </div>
  `;
}
