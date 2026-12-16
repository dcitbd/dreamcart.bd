/**
 * DREAM CART BD — OFFERS & CUSTOMER BENEFITS HUB (OffersPage.js)
 * Features:
 * - Ultra-fast 0ms render from global stores + Live Admin Panel Sync status & instant Refresh button
 * - Dynamically synced with Admin Panel: Free Delivery threshold, Online Payment Discount %, Active Coupons, Payment Numbers & Delivery Zones
 * - Modern cards with crisp images, staggered entrance animations, generous padding, margins & explicit CSS gaps
 * - Animated Shimmer Buttons across all CTAs, Coupon Copy/Apply, Partner Portals & Live Refresh
 * - Balanced responsive layout across Mobile, Tablet & Desktop in Light & Dark mode (zero crowding or overflow)
 */

import {
  apiClient,
  getGlobalOffers,
  getGlobalSiteSettings,
  getGlobalDeliveryMethods,
  getGlobalPaymentMethods
} from "../../api/client.js";
import { cartStore } from "../../store/cartStore.js";
import { toast } from "../../components/Toast.js";
import { escapeHtml } from "../../utils/security.js";

const OFFER_IMGS = {
  freeDelivery: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=700&auto=format&fit=crop&q=80",
  onlinePay: "https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=700&auto=format&fit=crop&q=80",
  reseller: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=700&auto=format&fit=crop&q=80",
  wholesaler: "https://images.unsplash.com/photo-1553413077-190dd305871c?w=700&auto=format&fit=crop&q=80",
  promoFallback: "https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=600&auto=format&fit=crop&q=80"
};

if (typeof window !== "undefined") {
  window.copyAndApplyOfferCode = function(code, btnEl) {
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    const res = cartStore.validateAndApplyCoupon ? cartStore.validateAndApplyCoupon(code) : { success: true };
    const isOk = Boolean(res && (res.success || res.valid));
    if (btnEl) {
      const orig = btnEl.innerHTML;
      btnEl.innerHTML = isOk ? `<span>✓ "${escapeHtml(code)}" এপ্লাই হয়েছে!</span>` : `<span>📋 কপি হয়েছে (${escapeHtml(code)})</span>`;
      setTimeout(() => { btnEl.innerHTML = orig; }, 2200);
    }
    if (toast && toast.success) {
      toast.success(
        (res && res.message) || `কুপন কোড "${code}" কপি ও এপ্লাই হয়েছে! চেকআউট পেজে এটি দেখতে পাবেন।`
      );
    }
  };

  window.refreshLiveOffers = async function() {
    const btn = document.getElementById("btn-offers-live-refresh");
    if (btn) {
      btn.disabled = true;
      btn.classList.add("is-spinning");
    }
    try {
      if (apiClient && typeof apiClient.loadSiteSettings === "function") {
        await apiClient.loadSiteSettings(true);
      } else if (apiClient && typeof apiClient.request === "function") {
        await apiClient.request("settings/list").catch(() => {});
      }
      if (window.router && typeof window.router.resolve === "function") {
        await window.router.resolve();
      }
      if (toast && toast.info) {
        toast.info("এডমিন প্যানেল থেকে সর্বশেষ অফার ও কুপন আপডেট হয়েছে।", "লাইভ আপডেট ✓");
      }
    } catch (e) {
    } finally {
      const btnAfter = document.getElementById("btn-offers-live-refresh");
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove("is-spinning");
      }
    }
  };
}

export function renderOffersPage() {
  const activeCoupons = getGlobalOffers(true) || [];
  const siteSettings = getGlobalSiteSettings() || {};
  const deliveryMethods = getGlobalDeliveryMethods(true) || [];
  const paymentMethods = getGlobalPaymentMethods(true) || [];

  const freeMin = Number(siteSettings.free_delivery_min_amount ?? siteSettings.freeDeliveryThreshold ?? 2000);
  const onlineDiscPct = Number(siteSettings.online_payment_discount_percent ?? siteSettings.onlineDiscountPct ?? 5);
  const lastSyncTime = new Date().toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" });

  const dhakaDel = deliveryMethods.find(d => String(d.id || d.zone || "").toLowerCase().includes("dhaka"));
  const outsideDel = deliveryMethods.find(d => String(d.id || d.zone || "").toLowerCase().includes("outside"));
  const dhakaFee = dhakaDel ? Number(dhakaDel.charge || 70) : 70;
  const outsideFee = outsideDel ? Number(outsideDel.charge || 130) : 130;

  const merchantPm = paymentMethods.find(p => String(p.code || "").toUpperCase().includes("BKASH_PAYMENT"));
  const personalPm = paymentMethods.find(p => String(p.code || "").toUpperCase().includes("BKASH_PERSONAL"));
  const personalNum = (personalPm && personalPm.number) || "01879653143";

  return `
    <style id="dc-offers-styles">
      .of-wrapper,
      .of-wrapper * {
        box-sizing: border-box;
      }
      .of-wrapper {
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        max-width: 1180px;
        width: 100%;
        margin: 0 auto;
        padding: 18px 14px 80px;
        display: flex;
        flex-direction: column;
        gap: 32px;
        overflow-x: hidden;
      }
      @media (min-width: 640px) {
        .of-wrapper {
          padding: 28px 20px 92px;
          gap: 38px;
        }
      }

      @keyframes ofFadeUp {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes ofLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.42; transform: scale(0.82); }
      }
      @keyframes ofBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes ofSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .of-spin-icon {
        display: inline-block;
        animation: ofSpin 0.8s linear infinite;
      }

      /* Top Hero Header */
      .of-header-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 52%, #ffffff 100%);
        border: 1.5px solid #a7f3d0;
        border-radius: 24px;
        padding: 24px 18px;
        box-shadow: 0 12px 32px -14px rgba(16, 185, 129, 0.22);
        animation: ofFadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 640px) {
        .of-header-card {
          padding: 32px 32px;
        }
      }
      .dark .of-header-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.45) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.3);
        box-shadow: 0 14px 36px -12px rgba(0, 0, 0, 0.5);
      }

      .of-breadcrumbs {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 12px;
        color: #64748b;
      }
      .of-breadcrumbs a {
        color: #64748b;
        text-decoration: none;
        font-weight: 600;
        transition: color 0.15s ease;
      }
      .of-breadcrumbs a:hover {
        color: #10b981;
      }
      .dark .of-breadcrumbs,
      .dark .of-breadcrumbs a {
        color: #94a3b8;
      }
      .dark .of-breadcrumbs a:hover {
        color: #34d399;
      }

      .of-title-row {
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 768px) {
        .of-title-row {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
        }
      }
      .of-title-left {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        min-width: 0;
      }
      .of-main-title {
        font-size: 1.55rem;
        font-weight: 900;
        color: #0f172a;
        line-height: 1.28;
        margin: 0;
      }
      @media (min-width: 640px) {
        .of-main-title {
          font-size: 1.95rem;
        }
      }
      .dark .of-main-title {
        color: #f8fafc;
      }
      .of-subtitle {
        font-size: 13.5px;
        color: #475569;
        margin: 0;
        line-height: 1.6;
      }
      .dark .of-subtitle {
        color: #cbd5e1;
      }

      .of-status-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        flex-shrink: 0;
      }
      .of-live-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: #ffffff;
        color: #047857;
        border: 1px solid #a7f3d0;
        padding: 9px 15px;
        border-radius: 13px;
        font-size: 12px;
        font-weight: 800;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
      }
      .dark .of-live-badge {
        background: #1e293b;
        color: #6ee7b7;
        border-color: rgba(16, 185, 129, 0.32);
      }
      .of-live-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
        display: inline-block;
        animation: ofLiveDot 1.6s infinite;
      }

      /* Animated Shimmer Button System */
      .of-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 44px;
        padding: 11px 20px;
        border-radius: 13px;
        font-size: 13px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease;
      }
      .of-anim-btn::after {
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
      .of-anim-btn:hover::after {
        animation: ofBtnShine 0.72s ease forwards;
      }
      .of-anim-btn:hover {
        transform: translateY(-2px);
      }
      .of-anim-btn:active {
        transform: scale(0.98);
      }
      .of-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .of-anim-btn:hover .of-btn-arrow {
        transform: translateX(4px);
      }

      .of-refresh-btn {
        background: #0f172a;
        color: #ffffff;
        box-shadow: 0 6px 16px -6px rgba(15, 23, 42, 0.45);
      }
      .dark .of-refresh-btn {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
      }

      /* Hero Highlights: 2-Column High-Impact Cards with Images */
      .of-hero-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 22px;
      }
      @media (min-width: 768px) {
        .of-hero-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 26px;
        }
      }
      .of-hero-card {
        border-radius: 24px;
        color: #ffffff;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        position: relative;
        overflow: hidden;
        box-shadow: 0 14px 32px -10px rgba(0, 0, 0, 0.22);
        transition: transform 0.25s ease, box-shadow 0.25s ease;
        animation: ofFadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
        min-width: 0;
      }
      .of-hero-card:hover {
        transform: translateY(-4px);
        box-shadow: 0 20px 40px -12px rgba(0, 0, 0, 0.3);
      }
      .of-hero-green {
        background: linear-gradient(145deg, #059669 0%, #0d9488 55%, #047857 100%);
      }
      .of-hero-blue {
        background: linear-gradient(145deg, #4f46e5 0%, #3b82f6 55%, #2563eb 100%);
      }

      .of-hero-media {
        position: relative;
        width: 100%;
        height: 170px;
        overflow: hidden;
      }
      .of-hero-media img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.45s ease;
      }
      .of-hero-card:hover .of-hero-media img {
        transform: scale(1.07);
      }
      .of-hero-media-overlay {
        position: absolute;
        inset: 0;
        background: linear-gradient(to top, rgba(0, 0, 0, 0.65) 0%, rgba(0, 0, 0, 0.1) 60%, transparent 100%);
      }
      .of-hero-top-badge {
        position: absolute;
        top: 14px;
        left: 16px;
        right: 16px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        z-index: 2;
      }
      .of-hero-pill {
        background: #fbbf24;
        color: #78350f;
        font-size: 11px;
        font-weight: 800;
        padding: 6px 13px;
        border-radius: 9999px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18);
      }
      .of-hero-icon-pill {
        width: 40px;
        height: 40px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.92);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      }

      .of-hero-body {
        padding: 22px 22px 26px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 18px;
        flex: 1;
      }
      @media (min-width: 640px) {
        .of-hero-body {
          padding: 26px 28px 28px;
        }
      }
      .of-hero-title {
        font-size: 20px;
        font-weight: 900;
        line-height: 1.35;
        margin: 0 0 10px;
        color: #ffffff;
      }
      @media (min-width: 640px) {
        .of-hero-title {
          font-size: 23px;
        }
      }
      .of-hero-desc {
        font-size: 13.5px;
        line-height: 1.65;
        color: rgba(255, 255, 255, 0.92);
        margin: 0;
      }
      .of-hero-bullets {
        border-top: 1px solid rgba(255, 255, 255, 0.22);
        padding-top: 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .of-bullet-item {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        font-size: 12.5px;
        line-height: 1.5;
        color: rgba(255, 255, 255, 0.96);
      }
      .of-bullet-check {
        color: #a7f3d0;
        font-weight: 900;
        flex-shrink: 0;
      }
      .of-hero-btn {
        background: #ffffff;
        color: #065f46 !important;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.16);
        width: 100%;
      }
      @media (min-width: 640px) {
        .of-hero-btn {
          width: auto;
          align-self: flex-start;
        }
      }
      .of-hero-blue .of-hero-btn {
        color: #3730a3 !important;
      }

      /* Sections & Headers */
      .of-section {
        display: flex;
        flex-direction: column;
        gap: 20px;
      }
      .of-section-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
      }
      .of-section-title-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .of-section-icon {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 18px;
        flex-shrink: 0;
      }
      .dark .of-section-icon {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.3);
      }
      .of-section-title {
        font-size: 18px;
        font-weight: 900;
        color: #0f172a;
        margin: 0;
      }
      @media (min-width: 640px) {
        .of-section-title {
          font-size: 21px;
        }
      }
      .dark .of-section-title {
        color: #f8fafc;
      }

      /* Active Coupons Grid */
      .of-coupons-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }
      @media (min-width: 640px) {
        .of-coupons-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }
      }
      @media (min-width: 1024px) {
        .of-coupons-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 20px;
        }
      }
      .of-coupon-card {
        background: #ffffff;
        border: 2px dashed #34d399;
        border-radius: 20px;
        padding: 20px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 16px;
        box-shadow: 0 8px 22px -10px rgba(16, 185, 129, 0.16);
        transition: transform 0.22s ease, box-shadow 0.22s ease;
        min-width: 0;
      }
      .of-coupon-card:hover {
        transform: translateY(-3px);
        box-shadow: 0 14px 28px -10px rgba(16, 185, 129, 0.25);
      }
      .dark .of-coupon-card {
        background: #0f172a;
        border-color: #059669;
      }
      .of-coupon-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 10px;
      }
      .of-coupon-code {
        padding: 5px 12px;
        border-radius: 9999px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #047857;
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 900;
        font-size: 12.5px;
      }
      .dark .of-coupon-code {
        background: rgba(16, 185, 129, 0.18);
        border-color: rgba(16, 185, 129, 0.35);
        color: #6ee7b7;
      }
      .of-coupon-btn {
        width: 100%;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        box-shadow: 0 6px 16px -6px rgba(16, 185, 129, 0.5);
      }

      /* Partner Cards with Images */
      .of-partner-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 22px;
      }
      @media (min-width: 768px) {
        .of-partner-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 26px;
        }
      }
      .of-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 22px;
        overflow: hidden;
        box-shadow: 0 6px 22px -8px rgba(15, 23, 42, 0.08);
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        min-width: 0;
      }
      .dark .of-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 26px -8px rgba(0, 0, 0, 0.45);
      }
      .of-card:hover {
        transform: translateY(-3px);
        border-color: #10b981;
        box-shadow: 0 16px 32px -12px rgba(16, 185, 129, 0.18);
      }
      .of-card-media {
        position: relative;
        width: 100%;
        height: 155px;
        overflow: hidden;
        background: #f1f5f9;
      }
      .of-card-media img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.4s ease;
      }
      .of-card:hover .of-card-media img {
        transform: scale(1.06);
      }
      .of-card-body {
        padding: 22px 22px 24px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 18px;
        flex: 1;
      }
      .of-card-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        margin-bottom: 12px;
      }
      .of-card-badge {
        font-size: 11px;
        font-weight: 800;
        padding: 6px 13px;
        border-radius: 9999px;
      }
      .of-badge-emerald {
        background: #ecfdf5;
        color: #047857;
      }
      .dark .of-badge-emerald {
        background: rgba(16, 185, 129, 0.16);
        color: #34d399;
      }
      .of-badge-indigo {
        background: #eef2ff;
        color: #4338ca;
      }
      .dark .of-badge-indigo {
        background: rgba(99, 102, 241, 0.16);
        color: #818cf8;
      }
      .of-card-title {
        font-size: 18px;
        font-weight: 900;
        color: #0f172a;
        line-height: 1.4;
        margin: 0 0 10px;
      }
      .dark .of-card-title {
        color: #f8fafc;
      }
      .of-card-desc {
        font-size: 13px;
        line-height: 1.65;
        color: #64748b;
        margin: 0 0 16px;
      }
      .dark .of-card-desc {
        color: #94a3b8;
      }
      .of-card-bullets {
        border-top: 1px solid #f1f5f9;
        padding-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .dark .of-card-bullets {
        border-top-color: rgba(255, 255, 255, 0.08);
      }
      .of-card-bullet {
        display: flex;
        align-items: flex-start;
        gap: 8px;
        font-size: 12.5px;
        line-height: 1.5;
        color: #334155;
      }
      .dark .of-card-bullet {
        color: #cbd5e1;
      }
      .of-btn-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
      }
      .of-btn-main {
        flex: 1;
        min-width: 190px;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 18px -6px rgba(16, 185, 129, 0.5);
      }
      .of-btn-indigo {
        background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
        box-shadow: 0 8px 18px -6px rgba(79, 70, 229, 0.5);
      }
      .of-btn-alt {
        background: #f8fafc;
        color: #1e293b !important;
        border: 1.5px solid #cbd5e1 !important;
      }
      .dark .of-btn-alt {
        background: #1e293b;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.16) !important;
      }

      /* 6 Platform Guarantee Cards */
      .of-benefits-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 18px;
      }
      @media (min-width: 640px) {
        .of-benefits-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
        }
      }
      @media (min-width: 1024px) {
        .of-benefits-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 22px;
        }
      }
      .of-benefit-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 22px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 14px;
        box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.06);
        transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        min-width: 0;
      }
      .dark .of-benefit-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 6px 20px -6px rgba(0, 0, 0, 0.4);
      }
      .of-benefit-card:hover {
        border-color: #10b981;
        transform: translateY(-3px);
        box-shadow: 0 12px 24px -8px rgba(16, 185, 129, 0.18);
      }
      .of-icon-box {
        width: 46px;
        height: 46px;
        border-radius: 13px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 22px;
        margin-bottom: 14px;
      }
      .of-icon-green { background: #ecfdf5; }
      .dark .of-icon-green { background: rgba(16, 185, 129, 0.15); }
      .of-icon-amber { background: #fef3c7; }
      .dark .of-icon-amber { background: rgba(245, 158, 11, 0.15); }
      .of-icon-teal { background: #ccfbf1; }
      .dark .of-icon-teal { background: rgba(20, 184, 166, 0.15); }
      .of-icon-blue { background: #dbeafe; }
      .dark .of-icon-blue { background: rgba(59, 130, 246, 0.15); }
      .of-icon-rose { background: #ffe4e6; }
      .dark .of-icon-rose { background: rgba(244, 63, 94, 0.15); }
      .of-icon-purple { background: #f3e8ff; }
      .dark .of-icon-purple { background: rgba(168, 85, 247, 0.15); }

      .of-benefit-title {
        font-size: 15.5px;
        font-weight: 800;
        color: #0f172a;
        margin: 0 0 8px;
        line-height: 1.4;
      }
      .dark .of-benefit-title {
        color: #f8fafc;
      }
      .of-benefit-desc {
        font-size: 12.5px;
        line-height: 1.6;
        color: #64748b;
        margin: 0;
      }
      .dark .of-benefit-desc {
        color: #94a3b8;
      }
      .of-benefit-tag {
        font-size: 11.5px;
        font-weight: 700;
        color: #059669;
        padding-top: 12px;
        border-top: 1px solid #f1f5f9;
      }
      .dark .of-benefit-tag {
        color: #34d399;
        border-top-color: rgba(255, 255, 255, 0.08);
      }

      /* Bottom CTA Banner */
      .of-cta-banner {
        background: linear-gradient(135deg, #059669 0%, #0d9488 55%, #047857 100%);
        border-radius: 24px;
        padding: 28px 22px;
        color: #ffffff;
        display: flex;
        flex-direction: column;
        gap: 22px;
        box-shadow: 0 14px 30px -8px rgba(5, 150, 105, 0.35);
      }
      @media (min-width: 768px) {
        .of-cta-banner {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          padding: 34px 34px;
        }
      }
      .of-cta-title {
        font-size: 20px;
        font-weight: 900;
        line-height: 1.35;
        margin: 0 0 10px;
        color: #ffffff;
      }
      @media (min-width: 640px) {
        .of-cta-title {
          font-size: 23px;
        }
      }
      .of-cta-desc {
        font-size: 13.5px;
        color: rgba(255, 255, 255, 0.92);
        margin: 0;
        line-height: 1.6;
        max-width: 580px;
      }
      .of-cta-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        flex-shrink: 0;
      }
      .of-cta-btn-white {
        background: #ffffff;
        color: #065f46 !important;
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.16);
      }
      .of-cta-btn-glass {
        background: rgba(0, 0, 0, 0.24);
        color: #ffffff !important;
        border: 1.5px solid rgba(255, 255, 255, 0.36) !important;
      }
    </style>

    <div class="of-wrapper">
      
      <!-- Top Page Header with Live Admin Sync -->
      <div class="of-header-card">
        <div class="of-breadcrumbs">
          <a href="/">হোম</a>
          <span>/</span>
          <span class="text-slate-800 dark:text-slate-200 font-bold">অফার ও সুবিধাসমূহ</span>
        </div>

        <div class="of-title-row">
          <div class="of-title-left">
            <h1 class="of-main-title">
              🎁 ড্রিম কার্ট বিডি বিশেষ অফার ও সুবিধাসমূহ
            </h1>
            <p class="of-subtitle">
              ফ্রি ডেলিভারি, অনলাইন পেমেন্টে তাৎক্ষণিক ডিসকাউন্ট, প্রোমো কুপন এবং এক্সক্লুসিভ বিজনেস পার্টনার সুবিধা।
            </p>
          </div>

          <div class="of-status-actions">
            <div class="of-live-badge">
              <span class="of-live-dot"></span>
              <span>এডমিন প্যানেল লাইভ সিঙ্কড • ${escapeHtml(lastSyncTime)}</span>
            </div>
            <button
              type="button"
              id="btn-offers-live-refresh"
              onclick="window.refreshLiveOffers()"
              class="of-anim-btn of-refresh-btn"
            >
              <span class="of-spin-icon">↻</span>
              <span>লাইভ রিফ্রেশ</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Prime Hero Benefits: 2-Column High-Impact Cards with Images -->
      <div class="of-hero-grid">
        
        <!-- Benefit 1: Dynamic Free Delivery Threshold -->
        <div class="of-hero-card of-hero-green">
          <div class="of-hero-media">
            <img
              src="${OFFER_IMGS.freeDelivery}"
              alt="ফ্রি হোম ডেলিভারি"
              loading="lazy"
              onerror="this.onerror=null;this.src='${OFFER_IMGS.promoFallback}'"
            />
            <div class="of-hero-media-overlay"></div>
            <div class="of-hero-top-badge">
              <span class="of-hero-pill">🔥 সবার প্রিয় অফার</span>
              <span class="of-hero-icon-pill">🚚</span>
            </div>
          </div>

          <div class="of-hero-body">
            <div>
              <h2 class="of-hero-title">
                ৳${freeMin.toLocaleString('en-US')}+ কেনাকাটায় সম্পূর্ণ ফ্রি ডেলিভারি!
              </h2>
              <p class="of-hero-desc">
                যেকোনো পণ্য মিলিয়ে মোট ৳${freeMin.toLocaleString('en-US')} বা তার বেশি অর্ডার করলেই সারা বাংলাদেশে ডেলিভারি চার্জ সম্পূর্ণ ফ্রি (৳০)!
              </p>
            </div>

            <div class="of-hero-bullets">
              <div class="of-bullet-item">
                <span class="of-bullet-check">✓</span>
                <span>ঢাকার ভেতরে ৳${dhakaFee} এবং ঢাকার বাইরে ৳${outsideFee} সম্পূর্ণ সাশ্রয়</span>
              </div>
              <div class="of-bullet-item">
                <span class="of-bullet-check">✓</span>
                <span>কোনো কুপন ছাড়াই কার্ট ও চেকআউটে স্বয়ংক্রিয়ভাবে কার্যকর</span>
              </div>
              <div class="of-bullet-item">
                <span class="of-bullet-check">✓</span>
                <span>একাধিক ক্যাটাগরির পণ্য একসাথে কার্টে যোগ করলেও অফার প্রযোজ্য</span>
              </div>
            </div>

            <div>
              <a href="/products" class="of-anim-btn of-hero-btn">
                <span>🛍️ এখনই শপিং শুরু করুন</span>
                <span class="of-btn-arrow">→</span>
              </a>
            </div>
          </div>
        </div>

        <!-- Benefit 2: Dynamic Online Prepayment Discount -->
        <div class="of-hero-card of-hero-blue">
          <div class="of-hero-media">
            <img
              src="${OFFER_IMGS.onlinePay}"
              alt="অনলাইন পেমেন্ট ডিসকাউন্ট"
              loading="lazy"
              onerror="this.onerror=null;this.src='${OFFER_IMGS.promoFallback}'"
            />
            <div class="of-hero-media-overlay"></div>
            <div class="of-hero-top-badge">
              <span class="of-hero-pill">⚡ ডিজিটাল পেমেন্ট অফার</span>
              <span class="of-hero-icon-pill">💳</span>
            </div>
          </div>

          <div class="of-hero-body">
            <div>
              <h2 class="of-hero-title">
                অনলাইন পেমেন্টে ইনস্ট্যান্ট ${onlineDiscPct}% সরাসরি ছাড়!
              </h2>
              <p class="of-hero-desc">
                বিকাশ (মার্চেন্ট/পার্সোনাল), নগদ বা ব্যাংক পেমেন্টে অগ্রিম মূল্য পরিশোধ করলেই সাথে সাথে মোট মূল্যের ওপর অতিরিক্ত ${onlineDiscPct}% ডিসকাউন্ট।
              </p>
            </div>

            <div class="of-hero-bullets">
              <div class="of-bullet-item">
                <span class="of-bullet-check">✓</span>
                <span>বিকাশ মার্চেন্ট: <strong style="font-family: monospace;">${merchantPm ? 'পেমেন্ট গেটওয়ে সক্রিয়' : '01581703822'}</strong></span>
              </div>
              <div class="of-bullet-item">
                <span class="of-bullet-check">✓</span>
                <span>বিকাশ পার্সোনাল: <strong style="font-family: monospace;">${escapeHtml(personalNum)}</strong> (সেন্ড মানি)</span>
              </div>
              <div class="of-bullet-item">
                <span class="of-bullet-check">✓</span>
                <span>চেকআউটে অনলাইন পেমেন্ট সিলেক্ট করলেই স্বয়ংক্রিয় ${onlineDiscPct}% কমে যাবে</span>
              </div>
            </div>

            <div>
              <a href="/checkout" class="of-anim-btn of-hero-btn">
                <span>💳 পেমেন্ট ও চেকআউট দেখুন</span>
                <span class="of-btn-arrow">→</span>
              </a>
            </div>
          </div>
        </div>

      </div>

      <!-- Dynamic Active Promo & Coupon Codes from Admin Panel -->
      ${activeCoupons.length > 0 ? `
      <div class="of-section">
        <div class="of-section-header">
          <div class="of-section-title-wrap">
            <span class="of-section-icon">🎟️</span>
            <h2 class="of-section-title">
              সক্রিয় প্রোমো ও ডিসকাউন্ট কুপন সমূহ
            </h2>
          </div>
          <span class="text-xs font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-3 py-1.5 rounded-full border border-emerald-200 dark:border-emerald-800">
            মোট ${activeCoupons.length} টি সক্রিয় কুপন
          </span>
        </div>

        <div class="of-coupons-grid">
          ${activeCoupons.map(c => {
            const code = String(c.code || "").trim();
            const isPct = String(c.type || "").includes("%") || String(c.type || "").toLowerCase().includes("percent");
            const discLabel = isPct ? `${c.discount}% ছাড়` : `৳${c.discount} ছাড়`;
            return `
              <div class="of-coupon-card">
                <div>
                  <div class="of-coupon-top">
                    <span class="of-coupon-code">${escapeHtml(code)}</span>
                    <span class="text-xs font-black text-amber-600 dark:text-amber-400">${escapeHtml(discLabel)}</span>
                  </div>
                  <h3 class="text-sm sm:text-base font-black text-slate-900 dark:text-white" style="margin:0 0 6px 0;">
                    ${escapeHtml(c.title || code)}
                  </h3>
                  <p class="text-xs text-slate-500 dark:text-slate-400" style="margin:0;line-height:1.5;">
                    সর্বনিম্ন অর্ডার: ৳${Number(c.min_order || 0)} ${c.expiry ? `• মেয়াদ: ${escapeHtml(c.expiry)}` : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onclick="window.copyAndApplyOfferCode('${escapeHtml(code)}', this)"
                  class="of-anim-btn of-coupon-btn"
                >
                  <span>📋 কোড কপি ও এপ্লাই করুন (${escapeHtml(code)})</span>
                </button>
              </div>
            `;
          }).join("")}
        </div>
      </div>
      ` : ""}

      <!-- Section: Partner Programs Grid (Reseller & Wholesaler Benefits) -->
      <div class="of-section">
        <div class="of-section-header">
          <div class="of-section-title-wrap">
            <span class="of-section-icon">🤝</span>
            <h2 class="of-section-title">
              বিজনেস পার্টনার ও পাইকারি বিশেষ সুবিধা
            </h2>
          </div>
        </div>

        <div class="of-partner-grid">
          
          <!-- Benefit 3: Reseller Partner Benefits -->
          <div class="of-card">
            <div class="of-card-media">
              <img
                src="${OFFER_IMGS.reseller}"
                alt="রিসেলার পার্টনার প্রোগ্রাম"
                loading="lazy"
                onerror="this.onerror=null;this.src='${OFFER_IMGS.promoFallback}'"
              />
            </div>

            <div class="of-card-body">
              <div>
                <div class="of-card-top">
                  <span class="of-card-badge of-badge-emerald">
                    জিরো ইনভেস্টমেন্টে ড্রপশিপিং
                  </span>
                  <span style="font-size: 22px;">💼</span>
                </div>

                <h3 class="of-card-title">
                  রিসেলার পার্টনার প্রোগ্রাম (১০% পর্যন্ত কমিশন)
                </h3>

                <p class="of-card-desc">
                  কোনো নিজস্ব স্টক বা ইনভেস্টমেন্ট ছাড়াই ঘরে বসে নিজের ফেসবুক পেজ বা শপের মাধ্যমে ড্রিম কার্ট বিডি-র পণ্য রিসেলিং করুন।
                </p>

                <div class="of-card-bullets">
                  <div class="of-card-bullet">
                    <span style="color: #10b981; font-weight: 800;">✓</span>
                    <span>প্রতিটি সফল ডেলিভারিতে ১০% পর্যন্ত নিশ্চিত প্রফিট মার্জিন</span>
                  </div>
                  <div class="of-card-bullet">
                    <span style="color: #10b981; font-weight: 800;">✓</span>
                    <span>কুরিয়ার প্যাকিং, ইনভয়েস ও কাস্টমার ডেলিভারি সরাসরি আমরা সামলাব</span>
                  </div>
                  <div class="of-card-bullet">
                    <span style="color: #10b981; font-weight: 800;">✓</span>
                    <span>ডেডিকেটেড রিসেলার ড্যাশবোর্ড ও নিয়মিত বিকাশ উইথড্র সুবিধা</span>
                  </div>
                </div>
              </div>

              <div class="of-btn-row">
                <a href="/reseller/register" class="of-anim-btn of-btn-main">
                  <span>রিসেলার অ্যাকাউন্ট খুলুন</span>
                  <span class="of-btn-arrow">→</span>
                </a>
                <a href="/reseller/login" class="of-anim-btn of-btn-alt">
                  লগইন
                </a>
              </div>
            </div>
          </div>

          <!-- Benefit 4: Wholesaler & Bulk Buying Benefits -->
          <div class="of-card">
            <div class="of-card-media">
              <img
                src="${OFFER_IMGS.wholesaler}"
                alt="হোলসেলার ও পাইকারি রেট সুবিধা"
                loading="lazy"
                onerror="this.onerror=null;this.src='${OFFER_IMGS.promoFallback}'"
              />
            </div>

            <div class="of-card-body">
              <div>
                <div class="of-card-top">
                  <span class="of-card-badge of-badge-indigo">
                    পাইকারি ক্রেতাদের জন্য
                  </span>
                  <span style="font-size: 22px;">🏬</span>
                </div>

                <h3 class="of-card-title">
                  হোলসেলার ও পাইকারি রেট সুবিধা
                </h3>

                <p class="of-card-desc">
                  দোকানদার, পাইকারি ব্যবসায়ী ও করপোরেট ক্লায়েন্টদের জন্য সরাসরি ইমপোর্টার রেটে সর্বনিম্ন পাইকারি মূল্যে পণ্য ক্রয়ের বিশেষ সুবিধা।
                </p>

                <div class="of-card-bullets">
                  <div class="of-card-bullet">
                    <span style="color: #6366f1; font-weight: 800;">✓</span>
                    <span>রিটেইল দামের চেয়ে অনেক কম আকর্ষণীয় পাইকারি রেট</span>
                  </div>
                  <div class="of-card-bullet">
                    <span style="color: #6366f1; font-weight: 800;">✓</span>
                    <span>স্বল্প মিনিমাম অর্ডার কোয়ান্টিটি (MOQ) দিয়ে শুরু করার সুযোগ</span>
                  </div>
                  <div class="of-card-bullet">
                    <span style="color: #6366f1; font-weight: 800;">✓</span>
                    <span>অফিশিয়াল ভেন্ডর ক্যাশ মেমো ও ফাস্ট ট্র্যাক কুরিয়ার ডেলিভারি</span>
                  </div>
                </div>
              </div>

              <div class="of-btn-row">
                <a href="/wholesaler/register" class="of-anim-btn of-btn-main of-btn-indigo">
                  <span>হোলসেলার অ্যাকাউন্ট খুলুন</span>
                  <span class="of-btn-arrow">→</span>
                </a>
                <a href="/wholesaler/login" class="of-anim-btn of-btn-alt">
                  লগইন
                </a>
              </div>
            </div>
          </div>

        </div>
      </div>

      <!-- Section: Platform Core Advantages & Guarantee Grid -->
      <div class="of-section">
        <div class="of-section-header">
          <div class="of-section-title-wrap">
            <span class="of-section-icon">🛡️</span>
            <h2 class="of-section-title">
              ড্রিম কার্ট বিডি-র সার্বক্ষণিক গ্রাহক সুবিধাসমূহ
            </h2>
          </div>
        </div>

        <div class="of-benefits-grid">
          
          <div class="of-benefit-card">
            <div>
              <div class="of-icon-box of-icon-green">🛡️</div>
              <h3 class="of-benefit-title">১০০% জেনুইন ও ১ বছরের অফিশিয়াল ওয়ারেন্টি</h3>
              <p class="of-benefit-desc">
                আমাদের প্রতিটি ব্র্যান্ডেড গ্যাজেট ও স্মার্টওয়াচ সম্পূর্ণ আসল ও অথেনটিক। পাচ্ছেন ১ বছরের ব্র্যান্ড ওয়ারেন্টি।
              </p>
            </div>
            <div class="of-benefit-tag">✓ অরিজিনাল সিকিউরিটি সিল নিশ্চিত</div>
          </div>

          <div class="of-benefit-card">
            <div>
              <div class="of-icon-box of-icon-amber">🔄</div>
              <h3 class="of-benefit-title">৭ দিনের সহজ রিপ্লেসমেন্ট গ্যারান্টি</h3>
              <p class="of-benefit-desc">
                পণ্য হাতে পাওয়ার পর কোনো ত্রুটি বা সমস্যা পরিলক্ষিত হলে ৭ দিনের মধ্যে দ্রুততম সময়ে ফ্রি রিপ্লেসমেন্ট সুবিধা।
              </p>
            </div>
            <div class="of-benefit-tag" style="color: #d97706;">✓ কোনো লুকায়িত শর্ত বা অতিরিক্ত ফি নেই</div>
          </div>

          <div class="of-benefit-card">
            <div>
              <div class="of-icon-box of-icon-teal">💵</div>
              <h3 class="of-benefit-title">সারা দেশে ক্যাশ অন ডেলিভারি (COD)</h3>
              <p class="of-benefit-desc">
                কোনো অগ্রিম জামানত ছাড়াই পণ্য হাতে পেয়ে যাচাই করে সম্পূর্ণ মূল্য পরিশোধের ১০০% নিরাপদ ও নির্ভরযোগ্য ব্যবস্থা।
              </p>
            </div>
            <div class="of-benefit-tag" style="color: #0d9488;">✓ ৬৪ জেলার সকল উপজেলা ও থানায় প্রযোজ্য</div>
          </div>

          <div class="of-benefit-card">
            <div>
              <div class="of-icon-box of-icon-blue">🚀</div>
              <h3 class="of-benefit-title">পদুয়ার বাজার হাব থেকে এক্সপ্রেস ডিসপ্যাচ</h3>
              <p class="of-benefit-desc">
                নিজস্ব ওয়্যারহাউস থেকে অর্ডার গ্রহণের সাথে সাথে মান পরীক্ষা ও প্যাকিং করে দ্রুততম কুরিয়ার নেটওয়ার্কে হস্তান্তর।
              </p>
            </div>
            <div class="of-benefit-tag" style="color: #2563eb;">✓ Steadfast / Pathao লাইভ ট্র্যাকিং সহ</div>
          </div>

          <div class="of-benefit-card">
            <div>
              <div class="of-icon-box of-icon-rose">💬</div>
              <h3 class="of-benefit-title">হোয়াটসঅ্যাপ ও সরাসরি হটলাইন সাপোর্ট</h3>
              <p class="of-benefit-desc">
                যেকোনো পণ্য বা অর্ডার সংক্রান্ত তথ্যে প্রতিদিন সকাল ৮:০০ থেকে রাত ১০:০০ টা পর্যন্ত লাইভ কাস্টমার কেয়ার সাপোর্ট।
              </p>
            </div>
            <div class="of-benefit-tag" style="color: #e11d48;">✓ হটলাইন: 01581703822, 01818273838</div>
          </div>

          <div class="of-benefit-card">
            <div>
              <div class="of-icon-box of-icon-purple">🏢</div>
              <h3 class="of-benefit-title">সরাসরি শোরুম ভিজিট করে কেনার সুযোগ</h3>
              <p class="of-benefit-desc">
                অনলাইনের পাশাপাশি আমাদের অফিশিয়াল শোরুমে এসে নিজে দেখে পণ্য পরীক্ষা করে সরাসরি ক্রয়ের সুবর্ণ সুযোগ।
              </p>
            </div>
            <div class="of-benefit-tag" style="color: #9333ea;">✓ চৌধুরী প্লাজা, পদুয়ার বাজার বিশ্বরোড, কুমিল্লা</div>
          </div>

        </div>
      </div>

      <!-- Bottom Interactive Call to Action Banner -->
      <div class="of-cta-banner">
        <div>
          <h3 class="of-cta-title">
            পছন্দের পণ্যটি আজই অর্ডার করুন এবং সকল সুবিধা উপভোগ করুন!
          </h3>
          <p class="of-cta-desc">
            স্মার্টওয়াচ, অর্গানিক হেলথ ফুড, ট্যাকটিক্যাল লাইট কিংবা কিচেন সেফটি এক্সেসরিজ — সেরা মূল্যে ১০০% জেনুইন পণ্য পেতে ড্রিম কার্ট বিডি-র সাথেই থাকুন।
          </p>
        </div>

        <div class="of-cta-actions">
          <a href="/products" class="of-anim-btn of-cta-btn-white">
            <span>🛍️ শপ ব্রাউজ করুন</span>
            <span class="of-btn-arrow">→</span>
          </a>
          <a href="/chat" class="of-anim-btn of-cta-btn-glass">
            <span>💬 লাইভ চ্যাট</span>
          </a>
        </div>
      </div>

    </div>
  `;
}
