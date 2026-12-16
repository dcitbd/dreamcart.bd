/**
 * DREAM CART BD — MODERN ANIMATED FOOTER COMPONENT (Footer.js)
 * Implements:
 * - Card-based responsive 4-column layout with explicit .ft-* CSS spacing (zero crowded buttons/text)
 * - Live Admin Panel sync status bar + 1.5s-capped non-blocking refresh (window.refreshLiveFooter)
 * - Visual storefront/delivery banner image with automatic logo fallback
 * - Animated shimmer CTA buttons, floating social icons, and trust highlight cards
 * - Dynamic sync of shop info, hotlines, email, address, office hours, free delivery & online discount
 * - Balanced mobile bottom navigation clearance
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
  const promoVisualUrl =
    "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=640&auto=format&fit=crop&q=80";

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
      setText("ft-live-discount-sub", `বিকাশ/নগদ/কার্ডে ${toBnDigits(live.onlineDiscountPct)}% ছাড়`);
      setText("ft-live-delivery-sub", `৳${toBnDigits(live.freeThreshold)}+ অর্ডারে ফ্রি ডেলিভারি`);
      setText(
        "ft-live-promo-pill",
        `৳${toBnDigits(live.freeThreshold)}+ ফ্রি শিপিং • ${toBnDigits(live.onlineDiscountPct)}% অনলাইন ছাড়`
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
        if (label) label.textContent = "লাইভ রিফ্রেশ";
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
        padding: 28px 0 84px 0 !important;
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif !important;
        box-sizing: border-box !important;
      }
      @media (min-width: 640px) {
        .site-footer {
          padding: 36px 0 30px 0 !important;
        }
      }

      .ft-container {
        max-width: 1240px;
        margin: 0 auto;
        padding: 0 16px;
        display: flex;
        flex-direction: column;
        gap: 22px;
        box-sizing: border-box;
      }
      @media (min-width: 640px) {
        .ft-container {
          padding: 0 24px;
          gap: 24px;
        }
      }

      @keyframes ftPulseDot {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.35); opacity: 0.65; }
      }
      @keyframes ftSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
      @keyframes ftSocialFloat {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-2px); }
      }
      @keyframes ftShimmer {
        0% { transform: translateX(-120%) skewX(-18deg); }
        100% { transform: translateX(220%) skewX(-18deg); }
      }

      /* Glowing Neon Accent Top Line */
      .ft-top-glow {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 2px;
        background: linear-gradient(90deg, #10b981 0%, #06b6d4 50%, #6366f1 85%, #10b981 100%);
        box-shadow: 0 0 12px rgba(16, 185, 129, 0.45);
      }

      /* Live Admin Status Strip */
      .ft-live-bar {
        background: rgba(15, 23, 42, 0.78);
        border: 1px solid rgba(16, 185, 129, 0.25);
        border-radius: 16px;
        padding: 12px 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      .ft-live-left {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .ft-sync-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 12px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.35);
        color: #6ee7b7;
        font-size: 11.5px;
        font-weight: 700;
      }
      .ft-sync-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 8px #10b981;
        animation: ftPulseDot 1.8s infinite ease-in-out;
        flex-shrink: 0;
      }
      .ft-promo-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 9999px;
        background: rgba(56, 189, 248, 0.12);
        border: 1px solid rgba(56, 189, 248, 0.3);
        color: #bae6fd;
        font-size: 11.5px;
        font-weight: 700;
      }
      .ft-btn-refresh {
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
      .ft-btn-refresh:hover {
        background: rgba(16, 185, 129, 0.24);
        border-color: #34d399;
        transform: translateY(-1px);
      }
      .ft-btn-refresh.ft-refreshing .ft-refresh-icon {
        animation: ftSpin 0.8s linear infinite;
      }

      /* Trust Highlights Strip */
      .ft-trust-wrap {
        display: grid;
        grid-template-columns: 1fr;
        gap: 12px;
      }
      @media (min-width: 540px) {
        .ft-trust-wrap {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      @media (min-width: 1024px) {
        .ft-trust-wrap {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
        }
      }
      .ft-trust-card {
        background: rgba(15, 23, 42, 0.68);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        padding: 12px 14px;
        display: flex;
        align-items: center;
        gap: 12px;
        transition: all 0.22s ease;
      }
      .ft-trust-card:hover {
        background: rgba(30, 41, 59, 0.75);
        border-color: rgba(16, 185, 129, 0.45);
        transform: translateY(-2px);
        box-shadow: 0 10px 22px -8px rgba(16, 185, 129, 0.25);
      }
      .ft-trust-icon {
        width: 38px;
        height: 38px;
        border-radius: 10px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 17px;
        flex-shrink: 0;
      }
      .ft-trust-title {
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        line-height: 1.3;
        margin-bottom: 3px;
      }
      .ft-trust-sub {
        color: #94a3b8;
        font-size: 11px;
        line-height: 1.35;
      }

      /* Main 4-Column Card Grid */
      .ft-main-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 18px;
      }
      @media (min-width: 720px) {
        .ft-main-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }
      }
      @media (min-width: 1080px) {
        .ft-main-grid {
          grid-template-columns: 1.15fr 0.9fr 0.9fr 1.05fr;
          gap: 20px;
        }
      }

      .ft-col-card {
        background: rgba(15, 23, 42, 0.6);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 18px;
        padding: 20px 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        transition: border-color 0.22s ease, transform 0.22s ease, box-shadow 0.22s ease;
      }
      .ft-col-card:hover {
        border-color: rgba(16, 185, 129, 0.35);
        box-shadow: 0 12px 26px -10px rgba(0, 0, 0, 0.5);
      }

      .ft-col-title {
        color: #ffffff;
        font-size: 14px;
        font-weight: 800;
        letter-spacing: 0.01em;
        margin: 0;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        align-items: center;
        gap: 8px;
      }

      /* Links */
      .ft-links {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .ft-link {
        color: #cbd5e1;
        font-size: 12.5px;
        font-weight: 500;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 4px 0;
        transition: all 0.18s ease;
        line-height: 1.4;
        background: none;
        border: none;
        text-align: left;
        cursor: pointer;
      }
      .ft-link:hover {
        color: #34d399;
        transform: translateX(4px);
      }
      .ft-link-emoji {
        font-size: 13px;
        width: 18px;
        text-align: center;
        flex-shrink: 0;
      }

      /* Brand Column */
      .ft-logo-wrap {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        text-decoration: none;
      }
      .ft-logo-box {
        width: 44px;
        height: 44px;
        border-radius: 12px;
        background: #ffffff;
        padding: 4px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
        flex-shrink: 0;
      }
      .ft-logo-box img {
        width: 100%;
        height: 100%;
        object-fit: contain;
        border-radius: 8px;
      }
      .ft-brand-title {
        font-size: 19px;
        font-weight: 900;
        color: #ffffff;
        letter-spacing: -0.02em;
        line-height: 1.15;
      }
      .ft-brand-accent {
        color: #34d399;
      }
      .ft-brand-tagline {
        font-size: 9.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: #34d399;
        margin-top: 2px;
      }
      .ft-brand-desc {
        color: #94a3b8;
        font-size: 12px;
        line-height: 1.65;
        margin: 0;
      }
      .ft-brand-slogan {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        align-self: flex-start;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.28);
        color: #6ee7b7;
        font-size: 11px;
        font-weight: 700;
        padding: 5px 12px;
        border-radius: 9999px;
      }

      /* Social Buttons */
      .ft-social-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .ft-social-btn {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: rgba(30, 41, 59, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
        animation: ftSocialFloat 4s ease-in-out infinite;
      }
      .ft-social-btn:nth-child(2) { animation-delay: 0.5s; }
      .ft-social-btn:nth-child(3) { animation-delay: 1s; }
      .ft-social-btn:nth-child(4) { animation-delay: 1.5s; }
      .ft-social-svg {
        width: 16px;
        height: 16px;
      }
      .ft-social-btn.fb:hover {
        background: #1877f2;
        border-color: #60a5fa;
        color: #ffffff;
        transform: translateY(-3px) scale(1.1);
        box-shadow: 0 6px 16px rgba(24, 119, 242, 0.45);
      }
      .ft-social-btn.wa:hover {
        background: #16a34a;
        border-color: #4ade80;
        color: #ffffff;
        transform: translateY(-3px) scale(1.1);
        box-shadow: 0 6px 16px rgba(34, 197, 94, 0.45);
      }
      .ft-social-btn.yt:hover {
        background: #dc2626;
        border-color: #f87171;
        color: #ffffff;
        transform: translateY(-3px) scale(1.1);
        box-shadow: 0 6px 16px rgba(239, 68, 68, 0.45);
      }
      .ft-social-btn.dc:hover {
        background: #059669;
        border-color: #34d399;
        color: #ffffff;
        transform: translateY(-3px) scale(1.1);
        box-shadow: 0 6px 16px rgba(16, 185, 129, 0.45);
      }

      /* Animated Shimmer Action Buttons */
      .ft-action-buttons-wrap {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .ft-action-btn {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 10px 14px;
        border-radius: 13px;
        text-decoration: none;
        transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
        position: relative;
        overflow: hidden;
      }
      .ft-action-btn::after {
        content: "";
        position: absolute;
        top: 0;
        left: 0;
        width: 45%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.25), transparent);
        transform: translateX(-140%) skewX(-18deg);
        pointer-events: none;
      }
      .ft-action-btn:hover::after {
        animation: ftShimmer 0.75s ease forwards;
      }
      .ft-action-btn:hover {
        transform: translateY(-2px);
      }
      .ft-btn-career {
        background: linear-gradient(135deg, #059669 0%, #047857 100%);
        border: 1px solid rgba(52, 211, 153, 0.45);
        box-shadow: 0 6px 18px -4px rgba(5, 150, 105, 0.45);
      }
      .ft-btn-support {
        background: linear-gradient(135deg, #0284c7 0%, #1d4ed8 100%);
        border: 1px solid rgba(56, 189, 248, 0.45);
        box-shadow: 0 6px 18px -4px rgba(2, 132, 199, 0.45);
      }
      .ft-btn-wa {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        border: 1px solid rgba(110, 231, 183, 0.45);
        box-shadow: 0 6px 18px -4px rgba(16, 185, 129, 0.45);
      }
      .ft-btn-icon-box {
        width: 32px;
        height: 32px;
        border-radius: 9px;
        background: rgba(255, 255, 255, 0.18);
        border: 1px solid rgba(255, 255, 255, 0.26);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 15px;
        flex-shrink: 0;
      }
      .ft-btn-content {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-width: 0;
        gap: 2px;
      }
      .ft-btn-text {
        color: #ffffff;
        font-size: 12.5px;
        font-weight: 800;
        line-height: 1.25;
      }
      .ft-btn-sub {
        color: rgba(255, 255, 255, 0.82);
        font-size: 10px;
        font-weight: 500;
        line-height: 1.25;
      }
      .ft-btn-arrow {
        color: #ffffff;
        font-size: 14px;
        font-weight: 900;
        transition: transform 0.2s ease;
      }
      .ft-action-btn:hover .ft-btn-arrow {
        transform: translateX(4px);
      }

      /* Visual Storefront Card inside Column 4 */
      .ft-visual-banner {
        position: relative;
        border-radius: 13px;
        overflow: hidden;
        height: 108px;
        border: 1px solid rgba(52, 211, 153, 0.25);
        background: #0f172a;
      }
      .ft-visual-banner img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.4s ease;
      }
      .ft-visual-banner:hover img {
        transform: scale(1.05);
      }
      .ft-visual-overlay {
        position: absolute;
        inset: 0;
        background: linear-gradient(180deg, rgba(2, 6, 23, 0.1) 0%, rgba(2, 6, 23, 0.85) 100%);
        display: flex;
        align-items: flex-end;
        padding: 10px 12px;
      }
      .ft-visual-caption {
        color: #f8fafc;
        font-size: 11px;
        font-weight: 800;
        display: flex;
        align-items: center;
        gap: 6px;
      }

      /* Contact Info */
      .ft-contact-list {
        display: flex;
        flex-direction: column;
        gap: 11px;
      }
      .ft-contact-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 12px;
        color: #cbd5e1;
        line-height: 1.5;
      }
      .ft-contact-icon {
        width: 28px;
        height: 28px;
        border-radius: 8px;
        background: rgba(16, 185, 129, 0.14);
        color: #34d399;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 13px;
        flex-shrink: 0;
        border: 1px solid rgba(16, 185, 129, 0.25);
      }
      .ft-contact-label {
        display: block;
        color: #ffffff;
        font-weight: 800;
        font-size: 11.5px;
        margin-bottom: 1px;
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
        border: 1px solid rgba(16, 185, 129, 0.4);
        color: #34d399;
        font-size: 10px;
        font-weight: 800;
        padding: 1px 7px;
        border-radius: 9999px;
        margin-left: 6px;
      }

      /* Payment Methods Strip */
      .ft-payment-strip {
        padding: 14px 16px;
        background: rgba(15, 23, 42, 0.55);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      }
      @media (min-width: 768px) {
        .ft-payment-strip {
          flex-direction: row;
        }
      }
      .ft-payment-title {
        font-size: 12px;
        font-weight: 800;
        color: #e2e8f0;
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .ft-pay-badges {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 8px;
      }
      .ft-pay-badge {
        padding: 5px 10px;
        border-radius: 8px;
        font-size: 11px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        border: 1px solid;
        transition: transform 0.15s ease;
      }
      .ft-pay-badge:hover {
        transform: translateY(-2px);
      }
      .ft-pay-cod { background: rgba(16, 185, 129, 0.14); color: #34d399; border-color: rgba(16, 185, 129, 0.35); }
      .ft-pay-bkash { background: rgba(226, 19, 110, 0.14); color: #f472b6; border-color: rgba(226, 19, 110, 0.35); }
      .ft-pay-nagad { background: rgba(247, 148, 29, 0.14); color: #fb923c; border-color: rgba(247, 148, 29, 0.35); }
      .ft-pay-rocket { background: rgba(140, 52, 148, 0.16); color: #c084fc; border-color: rgba(140, 52, 148, 0.38); }
      .ft-pay-bank { background: rgba(2, 132, 199, 0.14); color: #38bdf8; border-color: rgba(2, 132, 199, 0.35); }
      .ft-pay-card { background: rgba(245, 158, 11, 0.14); color: #fbbf24; border-color: rgba(245, 158, 11, 0.35); }

      /* Bottom Bar */
      .ft-bottom-bar {
        padding-top: 12px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        font-size: 11.5px;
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
        gap: 12px;
      }
      .ft-bottom-legal a {
        color: #cbd5e1;
        text-decoration: none;
        font-weight: 600;
        transition: color 0.15s ease;
      }
      .ft-bottom-legal a:hover {
        color: #34d399;
      }
      .ft-dev-credit {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 5px;
        background: rgba(15, 23, 42, 0.8);
        border: 1px solid rgba(255, 255, 255, 0.1);
        padding: 5px 12px;
        border-radius: 9999px;
        font-size: 11px;
      }
      .ft-dev-credit a {
        color: #34d399;
        font-weight: 700;
        text-decoration: none;
      }
      .ft-dev-credit a:hover {
        color: #6ee7b7;
        text-decoration: underline;
      }
    </style>

    <footer class="site-footer">
      <div class="ft-top-glow"></div>

      <div class="ft-container">

        <!-- 0. Live Admin Sync Status Strip -->
        <div class="ft-live-bar">
          <div class="ft-live-left">
            <div class="ft-sync-badge">
              <span class="ft-sync-dot"></span>
              <span>এডমিন প্যানেল লাইভ সিঙ্কড • <span id="ft-sync-time">${escapeHtml(syncTimeStr)}</span></span>
            </div>
            <div class="ft-promo-pill">
              <span>🎁</span>
              <span id="ft-live-promo-pill">৳${escapeHtml(toBnDigits(cfg.freeThreshold))}+ ফ্রি শিপিং • ${escapeHtml(toBnDigits(cfg.onlineDiscountPct))}% অনলাইন ছাড়</span>
            </div>
          </div>

          <button type="button" id="ft-refresh-btn" class="ft-btn-refresh" onclick="window.refreshLiveFooter(event)">
            <span class="ft-refresh-icon">🔄</span>
            <span id="ft-refresh-label">লাইভ রিফ্রেশ</span>
          </button>
        </div>

        <!-- 1. Compact Trust Highlights Strip -->
        <div class="ft-trust-wrap">
          <div class="ft-trust-card">
            <div class="ft-trust-icon">🚚</div>
            <div>
              <div class="ft-trust-title">দ্রুততম হোম ডেলিভারি</div>
              <div class="ft-trust-sub" id="ft-live-delivery-sub">৳${escapeHtml(toBnDigits(cfg.freeThreshold))}+ অর্ডারে ফ্রি ডেলিভারি</div>
            </div>
          </div>

          <div class="ft-trust-card">
            <div class="ft-trust-icon">🛡️</div>
            <div>
              <div class="ft-trust-title">১০০% আসল প্রোডাক্ট</div>
              <div class="ft-trust-sub">আমদানিকারকদের থেকে সরাসরি</div>
            </div>
          </div>

          <div class="ft-trust-card">
            <div class="ft-trust-icon">💳</div>
            <div>
              <div class="ft-trust-title">নিরাপদ পেমেন্ট</div>
              <div class="ft-trust-sub" id="ft-live-discount-sub">বিকাশ/নগদ/কার্ডে ${escapeHtml(toBnDigits(cfg.onlineDiscountPct))}% ছাড়</div>
            </div>
          </div>

          <div class="ft-trust-card">
            <div class="ft-trust-icon">💬</div>
            <div>
              <div class="ft-trust-title">সার্বক্ষণিক কাস্টমার কেয়ার</div>
              <div class="ft-trust-sub">সরাসরি কল ও চ্যাট সাপোর্ট</div>
            </div>
          </div>
        </div>

        <!-- 2. Main 4-Column Card Grid -->
        <div class="ft-main-grid">

          <!-- Column 1: Brand Info, Socials & Animated CTA Buttons -->
          <div class="ft-col-card">
            <a href="/" class="ft-logo-wrap">
              <div class="ft-logo-box">
                <img
                  src="${escapeHtml(cfg.shopLogo)}"
                  alt="${escapeHtml(cfg.shopName)} Logo"
                  loading="lazy"
                  onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/public/icon/logo.png');"
                />
              </div>
              <div>
                <div class="ft-brand-title">${brandTitleHtml}</div>
                <div class="ft-brand-tagline" id="ft-live-tagline">${escapeHtml(cfg.shopTagline)}</div>
              </div>
            </a>

            <p class="ft-brand-desc" id="ft-live-desc">
              ${escapeHtml(cfg.shopDesc)}
            </p>

            <div class="ft-brand-slogan">
              <span>✨</span>
              <span>Smart Commerce for Modern Living</span>
            </div>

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

            <div class="ft-action-buttons-wrap">
              <a
                href="https://dreamcartbd.com/education"
                target="_blank"
                rel="noopener noreferrer"
                class="ft-action-btn ft-btn-career"
                title="শিখুন ও ক্যারিয়ার গড়ুন"
              >
                <div class="ft-btn-icon-box">🎓</div>
                <div class="ft-btn-content">
                  <span class="ft-btn-text">শিখুন ও ক্যারিয়ার গড়ুন</span>
                  <span class="ft-btn-sub">ডিজিটাল স্কিল ও ক্যারিয়ার ডেভেলপমেন্ট</span>
                </div>
                <span class="ft-btn-arrow">→</span>
              </a>

              <a
                href="https://dreamcartbd.com/dcitbd"
                target="_blank"
                rel="noopener noreferrer"
                class="ft-action-btn ft-btn-support"
                title="আইটি সাপোর্ট"
              >
                <div class="ft-btn-icon-box">💻</div>
                <div class="ft-btn-content">
                  <span class="ft-btn-text">আইটি সাপোর্ট</span>
                  <span class="ft-btn-sub">২৪/৭ টেকনিক্যাল সাপোর্ট ও সফটওয়্যার</span>
                </div>
                <span class="ft-btn-arrow">→</span>
              </a>
            </div>
          </div>

          <!-- Column 2: Quick Links -->
          <div class="ft-col-card">
            <h3 class="ft-col-title">
              <span>🔗</span>
              <span>প্রয়োজনীয় পেজ</span>
            </h3>
            <div class="ft-links">
              <a href="/" class="ft-link"><span class="ft-link-emoji">🏠</span> হোম পেজ (Home)</a>
              <a href="/products" class="ft-link"><span class="ft-link-emoji">🛍️</span> সকল পণ্য (Products)</a>
              <a href="/categories" class="ft-link"><span class="ft-link-emoji">📂</span> ক্যাটাগরি (Categories)</a>
              <a href="/brands" class="ft-link"><span class="ft-link-emoji">🏷️</span> ব্র্যান্ড সমূহ (Brands)</a>
              <a href="/cart" class="ft-link"><span class="ft-link-emoji">🛒</span> শপিং কার্ট (Cart)</a>
              <a href="/favourite" class="ft-link"><span class="ft-link-emoji">❤️</span> পছন্দের তালিকা (Wishlist)</a>
              <a href="/checkout" class="ft-link"><span class="ft-link-emoji">📝</span> চেকআউট (Checkout)</a>
              <a href="/track" class="ft-link"><span class="ft-link-emoji">🚚</span> অর্ডার ট্র্যাকিং (Tracking)</a>
            </div>
          </div>

          <!-- Column 3: Portals & Hubs -->
          <div class="ft-col-card">
            <h3 class="ft-col-title">
              <span>💼</span>
              <span>পোর্টাল ও সার্ভিস</span>
            </h3>
            <div class="ft-links">
              <a href="/offers" class="ft-link"><span class="ft-link-emoji">🎁</span> বিশেষ অফার (Offers)</a>
              <a href="/chat" class="ft-link"><span class="ft-link-emoji">💬</span> লাইভ চ্যাট সাপোর্ট</a>
              <a href="/others-market" class="ft-link"><span class="ft-link-emoji">🌐</span> অন্যান্য মার্কেটপ্লেস</a>
              <a href="/landing" class="ft-link"><span class="ft-link-emoji">🚀</span> ক্যাম্পেইন ল্যান্ডিং</a>
              <a href="/customer/login" class="ft-link"><span class="ft-link-emoji">👤</span> কাস্টমার লগইন</a>
              <a href="/reseller/login" class="ft-link"><span class="ft-link-emoji">💼</span> রিসেলার হাব</a>
              <a href="/wholesaler/login" class="ft-link"><span class="ft-link-emoji">📦</span> হোলসেলার হাব</a>
              <a href="/admin/login" class="ft-link"><span class="ft-link-emoji">⚙️</span> অ্যাডমিন প্যানেল</a>
              <button
                type="button"
                onclick="window.triggerDcbdAppInstall && window.triggerDcbdAppInstall()"
                class="ft-link dcbd-install-app-btn"
              >
                <span class="ft-link-emoji">📲</span> অ্যাপ ইনস্টল (Mobile/PC)
              </button>
            </div>
          </div>

          <!-- Column 4: Contact, Visual Card & Direct WhatsApp CTA -->
          <div class="ft-col-card">
            <h3 class="ft-col-title">
              <span>📍</span>
              <span>যোগাযোগ ও অফিস</span>
            </h3>

            <div class="ft-visual-banner">
              <img
                src="${escapeHtml(promoVisualUrl)}"
                alt="${escapeHtml(cfg.shopName)} Express Store"
                loading="lazy"
                onerror="this.onerror=null; this.src='${escapeHtml(cfg.shopLogo)}';"
              />
              <div class="ft-visual-overlay">
                <div class="ft-visual-caption">
                  <span>✨</span>
                  <span>সারা বাংলাদেশে দ্রুতগতির ক্যাশ অন ডেলিভারি</span>
                </div>
              </div>
            </div>

            <div class="ft-contact-list">
              <div class="ft-contact-item">
                <div class="ft-contact-icon">📍</div>
                <div>
                  <span class="ft-contact-label">অফিস:</span>
                  <span id="ft-live-address">${escapeHtml(cfg.address)}</span>
                </div>
              </div>

              <div class="ft-contact-item">
                <div class="ft-contact-icon">📞</div>
                <div>
                  <span class="ft-contact-label">হটলাইন:</span>
                  <a id="ft-live-hotline1" href="tel:${escapeHtml(cfg.hotline1)}" class="ft-contact-link">${escapeHtml(cfg.hotline1)}</a>,
                  <a id="ft-live-hotline2" href="tel:${escapeHtml(cfg.hotline2)}" class="ft-contact-link">${escapeHtml(cfg.hotline2)}</a>
                </div>
              </div>

              <div class="ft-contact-item">
                <div class="ft-contact-icon">✉️</div>
                <div>
                  <span class="ft-contact-label">ইমেইল:</span>
                  <a id="ft-live-email" href="mailto:${escapeHtml(cfg.email)}" class="ft-contact-link">${escapeHtml(cfg.email)}</a>
                </div>
              </div>

              <div class="ft-contact-item">
                <div class="ft-contact-icon">⏰</div>
                <div>
                  <span class="ft-contact-label">সময়সূচি:</span>
                  <span id="ft-live-hours">${escapeHtml(cfg.officeHours)}</span>
                  <span class="ft-open-badge">ওপেন</span>
                </div>
              </div>
            </div>

            <a
              id="ft-live-wa-cta"
              href="https://wa.me/${escapeHtml(cfg.waFull)}"
              target="_blank"
              rel="noopener noreferrer"
              class="ft-action-btn ft-btn-wa"
            >
              <div class="ft-btn-icon-box">💬</div>
              <div class="ft-btn-content">
                <span class="ft-btn-text">সরাসরি হোয়াটসঅ্যাপ চ্যাট</span>
                <span class="ft-btn-sub">তাৎক্ষণিক অর্ডার ও সহায়তা পান</span>
              </div>
              <span class="ft-btn-arrow">→</span>
            </a>
          </div>

        </div>

        <!-- 3. Payment Methods Micro-Strip -->
        <div class="ft-payment-strip">
          <div class="ft-payment-title">
            <span>🛡️</span>
            <span>নিরাপদ পেমেন্ট পার্টনার:</span>
          </div>

          <div class="ft-pay-badges">
            <span class="ft-pay-badge ft-pay-cod">💵 ক্যাশ অন ডেলিভারি</span>
            <span class="ft-pay-badge ft-pay-bkash">📱 bKash</span>
            <span class="ft-pay-badge ft-pay-nagad">🟠 Nagad</span>
            <span class="ft-pay-badge ft-pay-rocket">🟣 Rocket</span>
            <span class="ft-pay-badge ft-pay-bank">🏦 Bank Transfer</span>
            <span class="ft-pay-badge ft-pay-card">💳 Cards</span>
          </div>
        </div>

        <!-- 4. Bottom Copyright & Developer Bar -->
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
            <a href="https://dcitbd.github.io/Jainal-Abedin/" target="_blank" rel="noopener noreferrer">
              Jainal Abedin
            </a>
            <span>(CEO,</span>
            <a href="https://dcitbd.github.io/dcitbd/" target="_blank" rel="noopener noreferrer">
              Dream Career IT BD
            </a>
            <span>)</span>
          </div>
        </div>

      </div>
    </footer>
  `;
}
