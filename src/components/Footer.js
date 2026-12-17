/**
 * DREAM CART BD — COMPACT RESPONSIVE FOOTER COMPONENT (Footer.js)
 * - Clean, slim footprint on both desktop and mobile (no oversized banners or redundant trust rows)
 * - Preserves all routes, portals, live Admin Panel sync IDs, social links, payment badges & dev credit
 * - Explicit .ft-* CSS for reliable spacing, alignment & dark-mode contrast
 */

import { apiClient, getGlobalSiteSettings, getGlobalDeliveryMethods } from "../api/client.js";
import { escapeHtml } from "../utils/security.js";

function toBnDigits(input) {
  const map = { "0": "০", "1": "১", "2": "২", "3": "৩", "4": "৪", "5": "৫", "6": "৬", "7": "৭", "8": "৮", "9": "৯" };
  return String(input ?? "").replace(/[0-9]/g, (d) => map[d] || d);
}

function getLiveFooterConfig() {
  const siteInfo = getGlobalSiteSettings() || {};
  const deliveries = getGlobalDeliveryMethods(true) || [];
  const primaryDelivery = deliveries[0] || {};

  const shopName = siteInfo.shopName || siteInfo.shop_name || "Dream Cart BD";
  const shopTagline = siteInfo.tagline || siteInfo.shopTagline || "Smart Digital Commerce";
  const rawLogo = siteInfo.shopLogo || siteInfo.shop_logo || siteInfo.logo_url || "/public/icon/logo.png";
  const shopLogo =
    typeof window !== "undefined" && window.getDcbdLogoUrl
      ? window.getDcbdLogoUrl(rawLogo)
      : rawLogo;
  const shopDesc =
    siteInfo.description ||
    "আমদানিকারকদের থেকে সরাসরি সংগৃহীত প্রিমিয়াম গ্যাজেট ও ডিজিটাল লাইফস্টাইল পণ্য।";
  const address =
    siteInfo.address || "চৌধুরী প্লাজা, নিচতলা, পদুয়ার বাজার বিশ্বরোড, কুমিল্লা-৩৫০০।";
  const hotline1 = String(siteInfo.hotline1 || "01581703822").trim();
  const hotline2 = String(siteInfo.hotline2 || "01818273838").trim();
  const email = String(siteInfo.email || "jainal.dcitbd@gmail.com").trim();
  const officeHours = String(
    siteInfo.officeHours || siteInfo.office_hours || "সকাল ৮:০০ - রাত ১০:০০"
  ).trim();
  const fbLink = siteInfo.facebookUrl || siteInfo.facebook_url || "https://facebook.com/dreamcartbd";
  const ytLink = siteInfo.youtubeUrl || siteInfo.youtube_url || "https://youtube.com";
  const waRaw = String(siteInfo.whatsapp || hotline1).replace(/[^0-9]/g, "");
  const waFull = waRaw.startsWith("88") ? waRaw : "88" + waRaw;

  const freeThreshold = Number(siteInfo.freeDeliveryThreshold ?? siteInfo.free_delivery_threshold ?? 2000) || 2000;
  const onlineDiscountPct = Number(siteInfo.onlineDiscountPct ?? siteInfo.online_discount_pct ?? 5) || 5;
  const standardCharge = Number(primaryDelivery.charge ?? primaryDelivery.fee ?? primaryDelivery.cost ?? 130) || 130;

  return {
    shopName,
    shopTagline,
    shopLogo,
    shopDesc,
    address,
    hotline1,
    hotline2,
    email,
    officeHours,
    fbLink,
    ytLink,
    waFull,
    freeThreshold,
    onlineDiscountPct,
    standardCharge,
  };
}

function formatSyncTime() {
  try {
    return new Date().toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" });
  } catch {
    return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}

export function renderFooter() {
  const currentYear = new Date().getFullYear();
  const cfg = getLiveFooterConfig();
  const syncTimeStr = formatSyncTime();

  if (typeof window !== "undefined") {
    window.applyLiveFooterToDom = function () {
      const live = getLiveFooterConfig();
      const setText = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
      };
      setText("ft-sync-time", formatSyncTime());
      setText("ft-live-address", live.address);
      setText("ft-live-hours", live.officeHours);
      setText("ft-live-desc", live.shopDesc);
      setText("ft-live-tagline", live.shopTagline);
      setText(
        "ft-live-promo-pill",
        `৳${toBnDigits(live.freeThreshold)}+ ফ্রি ডেলিভারি • ${toBnDigits(live.onlineDiscountPct)}% অনলাইন ছাড়`
      );
      setText("ft-live-copy-name", live.shopName);

      const h1 = document.getElementById("ft-live-hotline1");
      if (h1) {
        h1.textContent = live.hotline1;
        h1.setAttribute("href", `tel:${live.hotline1}`);
      }
      const h2 = document.getElementById("ft-live-hotline2");
      if (h2) {
        h2.textContent = live.hotline2;
        h2.setAttribute("href", `tel:${live.hotline2}`);
      }
      const em = document.getElementById("ft-live-email");
      if (em) {
        em.textContent = live.email;
        em.setAttribute("href", `mailto:${live.email}`);
      }
      const waSocial = document.getElementById("ft-live-wa-social");
      if (waSocial) waSocial.setAttribute("href", `https://wa.me/${live.waFull}`);
      const waBtn = document.getElementById("ft-live-wa-cta");
      if (waBtn) waBtn.setAttribute("href", `https://wa.me/${live.waFull}`);
    };

    window.refreshLiveFooter = async function (ev) {
      if (ev) ev.preventDefault();
      const btn = document.getElementById("ft-refresh-btn");
      const label = document.getElementById("ft-refresh-label");
      if (btn) btn.classList.add("ft-refreshing");
      if (label) label.textContent = "সিঙ্ক হচ্ছে...";

      try {
        await Promise.race([
          Promise.allSettled([
            apiClient.request("settings/list"),
            apiClient.request("delivery/list"),
          ]),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
        if (typeof window.applyLiveFooterToDom === "function") {
          window.applyLiveFooterToDom();
        }
      } catch (e) {
        // Silent fallback to cached settings
      } finally {
        if (btn) btn.classList.remove("ft-refreshing");
        if (label) label.textContent = "রিফ্রেশ";
      }
    };

    setTimeout(() => {
      if (typeof window.applyLiveFooterToDom === "function") {
        window.applyLiveFooterToDom();
      }
    }, 60);
  }

  const brandTitleHtml = escapeHtml(cfg.shopName).replace(
    /\s+BD$/i,
    ' <span class="ft-brand-accent">BD</span>'
  );

  return `
    <style id="footer-compact-styles">
      .site-footer {
        background: linear-gradient(180deg, #091120 0%, #030712 100%) !important;
        color: #cbd5e1 !important;
        border-top: 1px solid #1e293b !important;
        position: relative !important;
        overflow: hidden !important;
        padding: 18px 0 74px 0 !important;
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif !important;
        box-sizing: border-box !important;
      }
      @media (min-width: 768px) {
        .site-footer {
          padding: 20px 0 18px 0 !important;
        }
      }

      .ft-container {
        max-width: 1240px;
        margin: 0 auto;
        padding: 0 14px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        box-sizing: border-box;
      }
      @media (min-width: 640px) {
        .ft-container {
          padding: 0 20px;
          gap: 14px;
        }
      }

      @keyframes ftPulseDot {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.3); opacity: 0.6; }
      }
      @keyframes ftSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      .ft-top-glow {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, #10b981 0%, #06b6d4 55%, #10b981 100%);
      }

      /* Slim Live Status Row */
      .ft-live-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      }
      .ft-live-left {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .ft-sync-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 9px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.3);
        color: #6ee7b7;
        font-size: 10.5px;
        font-weight: 700;
      }
      .ft-sync-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #10b981;
        animation: ftPulseDot 1.8s infinite ease-in-out;
        flex-shrink: 0;
      }
      .ft-promo-pill {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        color: #bae6fd;
        font-size: 11px;
        font-weight: 600;
      }
      .ft-btn-refresh {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 3px 10px;
        border-radius: 9999px;
        background: rgba(255, 255, 255, 0.07);
        border: 1px solid rgba(255, 255, 255, 0.16);
        color: #e2e8f0;
        font-size: 10.5px;
        font-weight: 700;
        cursor: pointer;
        transition: background 0.18s ease, border-color 0.18s ease;
      }
      .ft-btn-refresh:hover {
        background: rgba(16, 185, 129, 0.22);
        border-color: #34d399;
      }
      .ft-btn-refresh.ft-refreshing .ft-refresh-icon {
        animation: ftSpin 0.8s linear infinite;
      }

      /* Compact 4-Column Grid */
      .ft-main-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 16px;
      }
      @media (min-width: 640px) {
        .ft-main-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px 20px;
        }
      }
      @media (min-width: 1024px) {
        .ft-main-grid {
          grid-template-columns: 1.25fr 0.85fr 0.85fr 1.15fr;
          gap: 20px;
        }
      }

      .ft-col {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-width: 0;
      }

      .ft-col-title {
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        margin: 0 0 2px 0;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        gap: 6px;
      }

      /* Brand Block */
      .ft-logo-wrap {
        display: inline-flex;
        align-items: center;
        gap: 9px;
        text-decoration: none;
      }
      .ft-logo-box {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        background: #ffffff;
        padding: 3px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .ft-logo-box img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 6px;
      }
      .ft-brand-title {
        font-size: 16px;
        font-weight: 900;
        color: #ffffff;
        line-height: 1.15;
      }
      .ft-brand-accent { color: #34d399; }
      .ft-brand-tagline {
        font-size: 9px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #34d399;
      }
      .ft-brand-desc {
        color: #94a3b8;
        font-size: 11.5px;
        line-height: 1.5;
        margin: 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      /* Socials */
      .ft-social-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 7px;
      }
      .ft-social-btn {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        background: rgba(30, 41, 59, 0.9);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
      }
      .ft-social-svg { width: 14px; height: 14px; }
      .ft-social-btn:hover { transform: translateY(-2px); color: #ffffff; }
      .ft-social-btn.fb:hover { background: #1877f2; border-color: #60a5fa; }
      .ft-social-btn.wa:hover { background: #16a34a; border-color: #4ade80; }
      .ft-social-btn.yt:hover { background: #dc2626; border-color: #f87171; }
      .ft-social-btn.dc:hover { background: #059669; border-color: #34d399; }

      /* Compact Action Pills */
      .ft-pill-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 2px;
      }
      .ft-action-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 5px 10px;
        border-radius: 8px;
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        text-decoration: none;
        transition: opacity 0.18s ease, transform 0.18s ease;
        white-space: nowrap;
      }
      .ft-action-pill:hover { opacity: 0.92; transform: translateY(-1px); }
      .ft-pill-career { background: #047857; border: 1px solid rgba(52, 211, 153, 0.35); }
      .ft-pill-support { background: #0369a1; border: 1px solid rgba(56, 189, 248, 0.35); }
      .ft-pill-wa { background: #059669; border: 1px solid rgba(110, 231, 183, 0.4); align-self: flex-start; }

      /* Links (tight 2-column on mobile if space allows) */
      .ft-links {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 4px 10px;
      }
      @media (min-width: 640px) {
        .ft-links {
          grid-template-columns: 1fr;
          gap: 3px;
        }
      }
      .ft-link {
        color: #cbd5e1;
        font-size: 11.5px;
        font-weight: 500;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 2px 0;
        transition: color 0.15s ease, transform 0.15s ease;
        line-height: 1.35;
        background: none;
        border: none;
        text-align: left;
        cursor: pointer;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ft-link:hover {
        color: #34d399;
        transform: translateX(2px);
      }

      /* Compact Contact List */
      .ft-contact-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ft-contact-item {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        font-size: 11.5px;
        color: #cbd5e1;
        line-height: 1.4;
      }
      .ft-contact-icon {
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: rgba(16, 185, 129, 0.14);
        color: #34d399;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        flex-shrink: 0;
      }
      .ft-contact-link {
        color: #6ee7b7;
        font-weight: 700;
        text-decoration: none;
        word-break: break-all;
      }
      .ft-contact-link:hover {
        color: #34d399;
        text-decoration: underline;
      }
      .ft-open-badge {
        display: inline-block;
        background: rgba(16, 185, 129, 0.18);
        color: #34d399;
        font-size: 9.5px;
        font-weight: 800;
        padding: 1px 6px;
        border-radius: 9999px;
        margin-left: 4px;
      }

      /* Compact Payment & Bottom Bar */
      .ft-bottom-wrap {
        padding-top: 10px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ft-pay-badges {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }
      @media (min-width: 768px) {
        .ft-pay-badges { justify-content: flex-start; }
      }
      .ft-pay-badge {
        padding: 3px 8px;
        border-radius: 6px;
        font-size: 10.5px;
        font-weight: 700;
        border: 1px solid;
      }
      .ft-pay-cod { background: rgba(16, 185, 129, 0.12); color: #34d399; border-color: rgba(16, 185, 129, 0.3); }
      .ft-pay-bkash { background: rgba(226, 19, 110, 0.12); color: #f472b6; border-color: rgba(226, 19, 110, 0.3); }
      .ft-pay-nagad { background: rgba(247, 148, 29, 0.12); color: #fb923c; border-color: rgba(247, 148, 29, 0.3); }
      .ft-pay-rocket { background: rgba(140, 52, 148, 0.14); color: #c084fc; border-color: rgba(140, 52, 148, 0.34); }
      .ft-pay-bank { background: rgba(2, 132, 199, 0.12); color: #38bdf8; border-color: rgba(2, 132, 199, 0.3); }
      .ft-pay-card { background: rgba(245, 158, 11, 0.12); color: #fbbf24; border-color: rgba(245, 158, 11, 0.3); }

      .ft-bottom-bar {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11px;
        color: #94a3b8;
        text-align: center;
      }
      @media (min-width: 768px) {
        .ft-bottom-bar {
          flex-direction: row;
          text-align: left;
        }
      }
      .ft-bottom-legal {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 10px;
      }
      .ft-bottom-legal a {
        color: #cbd5e1;
        text-decoration: none;
        font-weight: 600;
      }
      .ft-bottom-legal a:hover { color: #34d399; }
      .ft-dev-credit {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 4px;
        font-size: 10.5px;
      }
      .ft-dev-credit a {
        color: #34d399;
        font-weight: 700;
        text-decoration: none;
      }
      .ft-dev-credit a:hover { text-decoration: underline; }
    </style>

    <footer class="site-footer">
      <div class="ft-top-glow"></div>

      <div class="ft-container">

        <!-- Slim Live Admin Sync Strip -->
        <div class="ft-live-bar">
          <div class="ft-live-left">
            <div class="ft-sync-badge">
              <span class="ft-sync-dot"></span>
              <span>লাইভ সিঙ্কড • <span id="ft-sync-time">${escapeHtml(syncTimeStr)}</span></span>
            </div>
            <span class="ft-promo-pill" id="ft-live-promo-pill">৳${escapeHtml(toBnDigits(cfg.freeThreshold))}+ ফ্রি ডেলিভারি • ${escapeHtml(toBnDigits(cfg.onlineDiscountPct))}% অনলাইন ছাড়</span>
          </div>
          <button type="button" id="ft-refresh-btn" class="ft-btn-refresh" onclick="window.refreshLiveFooter(event)">
            <span class="ft-refresh-icon">🔄</span>
            <span id="ft-refresh-label">রিফ্রেশ</span>
          </button>
        </div>

        <!-- Compact 4-Column Grid -->
        <div class="ft-main-grid">

          <!-- Col 1: Brand, Socials & Compact Action Pills -->
          <div class="ft-col">
            <a href="/" class="ft-logo-wrap">
              <div class="ft-logo-box">
                <img
                  src="${escapeHtml(cfg.shopLogo)}"
                  alt="${escapeHtml(cfg.shopName)} Logo"
                  loading="lazy"
                  decoding="async"
                  onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/public/icon/logo.png');"
                />
              </div>
              <div>
                <div class="ft-brand-title">${brandTitleHtml}</div>
                <div class="ft-brand-tagline" id="ft-live-tagline">${escapeHtml(cfg.shopTagline)}</div>
              </div>
            </a>

            <p class="ft-brand-desc" id="ft-live-desc">${escapeHtml(cfg.shopDesc)}</p>

            <div class="ft-social-row">
              <a href="${escapeHtml(cfg.fbLink)}" target="_blank" rel="noopener noreferrer" class="ft-social-btn fb" title="Facebook">
                <svg class="ft-social-svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                </svg>
              </a>
              <a id="ft-live-wa-social" href="https://wa.me/${escapeHtml(cfg.waFull)}" target="_blank" rel="noopener noreferrer" class="ft-social-btn wa" title="WhatsApp">
                <svg class="ft-social-svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.301-.15-1.782-.879-2.058-.979-.276-.1-.477-.15-.678.15-.201.3-.778.979-.954 1.179-.176.2-.351.226-.652.075-.301-.151-1.27-.468-2.42-1.494-.895-.798-1.5-1.784-1.676-2.085-.176-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.201-.301.301-.502.101-.201.05-.376-.025-.526-.075-.151-.678-1.633-.929-2.235-.245-.586-.494-.506-.678-.515-.175-.008-.376-.01-.577-.01s-.527.075-.803.376c-.276.301-1.054 1.029-1.054 2.509 0 1.48 1.079 2.908 1.229 3.109.151.2 2.124 3.243 5.146 4.549.719.311 1.28.497 1.718.636.723.23 1.381.197 1.901.12.579-.087 1.782-.728 2.033-1.431.251-.703.251-1.305.176-1.431-.076-.126-.277-.201-.578-.352zM12 2.163c-5.466 0-9.91 4.444-9.91 9.91 0 1.748.456 3.454 1.321 4.957l-1.403 5.125 5.244-1.376c1.448.79 3.078 1.205 4.748 1.205 5.466 0 9.91-4.444 9.91-9.91s-4.444-9.911-9.91-9.911zm0 18.064c-1.528 0-3.024-.41-4.329-1.187l-.311-.185-3.218.844.859-3.138-.203-.323c-.854-1.36-1.305-2.94-1.305-4.56 0-4.664 3.794-8.458 8.458-8.458 4.664 0 8.458 3.794 8.458 8.458 0 4.665-3.794 8.459-8.458 8.459z"/>
                </svg>
              </a>
              <a href="${escapeHtml(cfg.ytLink)}" target="_blank" rel="noopener noreferrer" class="ft-social-btn yt" title="YouTube">
                <svg class="ft-social-svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
                </svg>
              </a>
              <a href="https://dcitbd.github.io/dcitbd/" target="_blank" rel="noopener noreferrer" class="ft-social-btn dc" title="Dream Career IT BD">
                <svg class="ft-social-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                  <path d="M2 12h20"/>
                </svg>
              </a>
            </div>

            <div class="ft-pill-row">
              <a href="https://dreamcartbd.com/education" target="_blank" rel="noopener noreferrer" class="ft-action-pill ft-pill-career">🎓 ক্যারিয়ার গড়ুন</a>
              <a href="https://dreamcartbd.com/dcitbd" target="_blank" rel="noopener noreferrer" class="ft-action-pill ft-pill-support">💻 আইটি সাপোর্ট</a>
            </div>
          </div>

          <!-- Col 2: Quick Links -->
          <div class="ft-col">
            <h3 class="ft-col-title">🔗 প্রয়োজনীয় পেজ</h3>
            <div class="ft-links">
              <a href="/" class="ft-link">🏠 হোম পেজ</a>
              <a href="/products" class="ft-link">🛍️ সকল পণ্য</a>
              <a href="/categories" class="ft-link">📂 ক্যাটাগরি</a>
              <a href="/brands" class="ft-link">🏷️ ব্র্যান্ডসমূহ</a>
              <a href="/cart" class="ft-link">🛒 শপিং কার্ট</a>
              <a href="/favourite" class="ft-link">❤️ পছন্দের তালিকা</a>
              <a href="/checkout" class="ft-link">📝 চেকআউট</a>
              <a href="/track" class="ft-link">🚚 অর্ডার ট্র্যাকিং</a>
            </div>
          </div>

          <!-- Col 3: Portals & Services -->
          <div class="ft-col">
            <h3 class="ft-col-title">💼 পোর্টাল ও সার্ভিস</h3>
            <div class="ft-links">
              <a href="/offers" class="ft-link">🎁 বিশেষ অফার</a>
              <a href="/chat" class="ft-link">💬 লাইভ চ্যাট</a>
              <a href="/others-market" class="ft-link">🌐 মার্কেটপ্লেস</a>
              <a href="/landing" class="ft-link">🚀 ক্যাম্পেইন</a>
              <a href="/customer/login" class="ft-link">👤 কাস্টমার লগইন</a>
              <a href="/reseller/login" class="ft-link">💼 রিসেলার হাব</a>
              <a href="/wholesaler/login" class="ft-link">📦 হোলসেলার হাব</a>
              <a href="/admin/login" class="ft-link">⚙️ অ্যাডমিন প্যানেল</a>
              <button type="button" onclick="window.triggerDcbdAppInstall && window.triggerDcbdAppInstall()" class="ft-link dcbd-install-app-btn">📲 অ্যাপ ইনস্টল</button>
            </div>
          </div>

          <!-- Col 4: Contact -->
          <div class="ft-col">
            <h3 class="ft-col-title">📍 যোগাযোগ ও অফিস</h3>
            <div class="ft-contact-list">
              <div class="ft-contact-item">
                <div class="ft-contact-icon">📍</div>
                <span id="ft-live-address">${escapeHtml(cfg.address)}</span>
              </div>
              <div class="ft-contact-item">
                <div class="ft-contact-icon">📞</div>
                <span>
                  <a id="ft-live-hotline1" href="tel:${escapeHtml(cfg.hotline1)}" class="ft-contact-link">${escapeHtml(cfg.hotline1)}</a>,
                  <a id="ft-live-hotline2" href="tel:${escapeHtml(cfg.hotline2)}" class="ft-contact-link">${escapeHtml(cfg.hotline2)}</a>
                </span>
              </div>
              <div class="ft-contact-item">
                <div class="ft-contact-icon">✉️</div>
                <a id="ft-live-email" href="mailto:${escapeHtml(cfg.email)}" class="ft-contact-link">${escapeHtml(cfg.email)}</a>
              </div>
              <div class="ft-contact-item">
                <div class="ft-contact-icon">⏰</div>
                <span>
                  <span id="ft-live-hours">${escapeHtml(cfg.officeHours)}</span>
                  <span class="ft-open-badge">ওপেন</span>
                </span>
              </div>
            </div>
            <a id="ft-live-wa-cta" href="https://wa.me/${escapeHtml(cfg.waFull)}" target="_blank" rel="noopener noreferrer" class="ft-action-pill ft-pill-wa">💬 WhatsApp চ্যাট →</a>
          </div>

        </div>

        <!-- Compact Payment + Copyright Bar -->
        <div class="ft-bottom-wrap">
          <div class="ft-pay-badges">
            <span class="ft-pay-badge ft-pay-cod">COD</span>
            <span class="ft-pay-badge ft-pay-bkash">bKash</span>
            <span class="ft-pay-badge ft-pay-nagad">Nagad</span>
            <span class="ft-pay-badge ft-pay-rocket">Rocket</span>
            <span class="ft-pay-badge ft-pay-bank">Bank</span>
            <span class="ft-pay-badge ft-pay-card">Cards</span>
          </div>

          <div class="ft-bottom-bar">
            <div>
              &copy; ${currentYear} <strong id="ft-live-copy-name" style="color:#ffffff;">${escapeHtml(cfg.shopName)}</strong>. সর্বস্বত্ব সংরক্ষিত।
            </div>
            <div class="ft-bottom-legal">
              <a href="/terms">Terms &amp; Conditions</a>
              <span>•</span>
              <a href="/privacy">Privacy Policy</a>
            </div>
            <div class="ft-dev-credit">
              <span>Dev:</span>
              <a href="https://dcitbd.github.io/Jainal-Abedin/" target="_blank" rel="noopener noreferrer">Jainal Abedin</a>
              <span>(CEO,</span>
              <a href="https://dcitbd.github.io/dcitbd/" target="_blank" rel="noopener noreferrer">Dream Career IT BD</a>
              <span>)</span>
            </div>
          </div>
        </div>

      </div>
    </footer>
  `;
}
