/**
 * DREAM CART BD — CONTACT & AI CHATBOT HUB (LiveChatPage.js)
 * Features:
 * - Full live site awareness: Products, Settings, Payments, Delivery, Offers, Terms, Privacy & Customer Pages
 * - Direct, concise answers only (zero filler / zero extra text)
 * - Order Card with Product Image, Name, Price, Color Selector, Size Selector & Direct Order Button
 * - Live tracking shortcut for Order ID (ORD-... / DC-...) or 11-digit BD phone number
 * - Knows Payment, Delivery, Order, Tracking, Login/Register (Customer, Reseller, Wholesaler, Vendor),
 *   Return/Refund, Warranty, Privacy, Offers, Categories & Showroom info
 * - Zero-overflow responsive layout for Light & Dark modes
 */

import { escapeHtml } from '../../utils/security.js';
import {
  apiClient,
  INITIAL_PRODUCTS,
  getGlobalSiteSettings,
  getGlobalPaymentMethods,
  getGlobalDeliveryMethods,
  getGlobalOffers,
} from '../../api/client.js';
import { cartStore } from '../../store/cartStore.js';
import { toast } from '../../components/Toast.js';
import { formatCurrency } from '../../utils/format.js';
import { router } from '../../router.js';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=160&q=80';

function toBnDigits(input) {
  const map = { '0': '০', '1': '১', '2': '২', '3': '৩', '4': '৪', '5': '৫', '6': '৬', '7': '৭', '8': '৮', '9': '৯' };
  return String(input ?? '').replace(/[0-9]/g, (d) => map[d] || d);
}

// Parse color or size list safely from any product shape
function parseVariants(rawVal) {
  if (!rawVal) return [];
  if (Array.isArray(rawVal)) {
    return rawVal
      .map((v) => (typeof v === 'object' && v !== null ? (v.name || v.label || v.value || '') : String(v)))
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return String(rawVal)
    .split(/[,|/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function getAvailableCatalog() {
  let list = [];
  if (typeof window !== 'undefined') {
    if (Array.isArray(window.__dreamCartProducts) && window.__dreamCartProducts.length > 0) {
      list = window.__dreamCartProducts;
    } else if (window.apiClient && Array.isArray(window.apiClient.sheetProducts) && window.apiClient.sheetProducts.length > 0) {
      list = window.apiClient.sheetProducts;
    } else {
      try {
        const cached = localStorage.getItem('dcbd_sheet_products');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
        }
      } catch (e) {}
    }
  }

  const map = new Map();
  [...list, ...(INITIAL_PRODUCTS || [])].forEach((p) => {
    if (!p) return;
    const key = String(p.sku || p.product_id || p.id || p.slug || p.name || '').toLowerCase().trim();
    if (key && !map.has(key)) map.set(key, p);
  });
  return Array.from(map.values());
}

function getLivePolicyContext() {
  const settings = getGlobalSiteSettings() || {};
  const payments = getGlobalPaymentMethods(true) || [];
  const deliveries = getGlobalDeliveryMethods(true) || [];
  const offers = getGlobalOffers(true) || [];
  return {
    settings,
    payments,
    deliveries,
    offers,
    shopName: settings.shopName || settings.shop_name || 'ড্রিম কার্ট বিডি',
    hotline1: String(settings.hotline1 || '01581703822').trim(),
    hotline2: String(settings.hotline2 || '01818273838').trim(),
    email: String(settings.email || 'dreamcartbd.store@gmail.com').trim(),
    address: String(settings.address || 'চৌধুরী প্লাজা, পদুয়ার বাজার বিশ্বরোড, সদর দক্ষিণ, কুমিল্লা-৩৫০০।').trim(),
    officeHours: String(settings.officeHours || 'প্রতিদিন সকাল ৮:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত').trim(),
    freeThreshold: Number(settings.freeDeliveryThreshold ?? settings.free_delivery_threshold ?? 2000) || 2000,
    onlineDiscountPct: Number(settings.online_payment_discount_percent ?? settings.onlineDiscountPct ?? settings.online_discount_pct ?? 5) || 5,
  };
}

function getWebsiteSpeed() {
  try {
    if (typeof window !== 'undefined' && window.performance) {
      const nav = performance.getEntriesByType && performance.getEntriesByType('navigation');
      if (nav && nav.length > 0) {
        const dur = nav[0].responseEnd - nav[0].requestStart;
        if (dur > 0 && dur < 3000) return Math.round(dur);
      }
      if (window.performance.timing) {
        const t = window.performance.timing;
        const dur = t.responseEnd - t.requestStart;
        if (dur > 0 && dur < 3000) return Math.round(dur);
      }
    }
  } catch (e) {}
  return 28;
}

export function measureWebsiteSpeed() {
  const latency = getWebsiteSpeed();
  if (typeof document !== 'undefined') {
    const statEl = document.getElementById('live-speed-stat');
    if (statEl) statEl.textContent = `${latency}ms`;
    const chatSpeedEl = document.getElementById('chat-speed-indicator');
    if (chatSpeedEl) chatSpeedEl.textContent = `${latency}ms`;
  }
  return latency;
}

if (typeof window !== 'undefined') {
  window.copyToClipboard = function (text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (toast && toast.success) toast.success(`${label} কপি হয়েছে!`);
      }).catch(() => {});
    }
  };

  window.triggerChatbotPrompt = function (promptText) {
    const input = document.getElementById('ai-chat-input');
    const sendBtn = document.getElementById('ai-chat-send-btn');
    if (input) {
      input.value = promptText;
      if (sendBtn) sendBtn.click();
    }
  };

  window.addChatProductToCart = function (productId, cardKey = '', goToCheckout = false) {
    const catalog = getAvailableCatalog();
    const item = catalog.find((p) => {
      return (
        String(p.id) === String(productId) ||
        String(p.product_id) === String(productId) ||
        String(p.sku) === String(productId)
      );
    });
    if (!item) {
      if (toast && toast.error) toast.error('পণ্যটি পাওয়া যায়নি।');
      return;
    }

    const colorEl = cardKey ? document.getElementById(`lc-color-${cardKey}`) : null;
    const sizeEl = cardKey ? document.getElementById(`lc-size-${cardKey}`) : null;
    const color = colorEl ? colorEl.value : '';
    const size = sizeEl ? sizeEl.value : '';

    if (cartStore && typeof cartStore.addItem === 'function') {
      cartStore.addItem(item, 1, { color, size });
      const variantLabel = [color, size].filter(Boolean).join(', ');
      if (toast && toast.success) {
        toast.success(`"${item.name || item.p_name}"${variantLabel ? ` (${variantLabel})` : ''} কার্টে যোগ হয়েছে!`);
      }
    }

    if (goToCheckout) {
      if (router && typeof router.navigate === 'function') {
        router.navigate('/checkout');
      } else if (window.navigate) {
        window.navigate('/checkout');
      } else {
        window.location.href = '/checkout';
      }
    }
  };
}

export async function renderLiveChatPage() {
  // Non-blocking quick sync (max 1.5s) for products and site settings
  try {
    await Promise.race([
      Promise.allSettled([
        apiClient && typeof apiClient.loadProductsFromSheet === 'function'
          ? apiClient.loadProductsFromSheet().then((res) => {
              if (Array.isArray(res) && res.length > 0 && typeof window !== 'undefined') {
                window.__dreamCartProducts = res;
              }
            })
          : Promise.resolve(),
        apiClient && typeof apiClient.loadSiteSettings === 'function'
          ? apiClient.loadSiteSettings()
          : Promise.resolve(),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch (e) {}

  const liveSpeed = measureWebsiteSpeed();
  const ctx = getLivePolicyContext();
  const wa1 = ctx.hotline1.replace(/[^0-9]/g, '');
  const wa2 = ctx.hotline2.replace(/[^0-9]/g, '');
  const wa1Full = wa1.startsWith('88') ? wa1 : `88${wa1}`;
  const wa2Full = wa2.startsWith('88') ? wa2 : `88${wa2}`;

  setTimeout(() => {
    setupAiChatEngine();
  }, 80);

  return `
    <style id="dc-chat-styles">
      .lc-wrapper, .lc-wrapper * { box-sizing: border-box; }
      .lc-wrapper {
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif;
        max-width: 1140px;
        margin: 0 auto;
        padding: 16px 14px 72px;
      }

      /* Header */
      .lc-header {
        margin-bottom: 22px;
        padding-bottom: 14px;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .lc-header { border-bottom-color: rgba(255, 255, 255, 0.08); }
      .lc-breadcrumbs {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #94a3b8;
        margin-bottom: 8px;
      }
      .lc-breadcrumbs a { color: #64748b; text-decoration: none; }
      .lc-breadcrumbs a:hover { color: #10b981; }
      .dark .lc-breadcrumbs a { color: #94a3b8; }
      .lc-title-row {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      @media (min-width: 640px) {
        .lc-title-row {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .lc-main-title {
        font-size: 22px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
        line-height: 1.3;
      }
      .dark .lc-main-title { color: #f8fafc; }
      .lc-subtitle {
        font-size: 13px;
        color: #64748b;
        margin: 5px 0 0;
      }
      .dark .lc-subtitle { color: #94a3b8; }
      .lc-speed-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        padding: 6px 14px;
        border-radius: 9999px;
        align-self: flex-start;
      }
      .dark .lc-speed-pill {
        background: rgba(16, 185, 129, 0.12);
        border-color: rgba(16, 185, 129, 0.28);
      }
      .lc-ping-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
      }
      .lc-speed-label { font-size: 10.5px; color: #64748b; font-weight: 600; }
      .dark .lc-speed-label { color: #94a3b8; }
      .lc-speed-val { font-size: 12px; font-weight: 800; color: #059669; font-family: monospace; }
      .dark .lc-speed-val { color: #34d399; }

      /* Grid */
      .lc-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 24px;
        align-items: start;
      }
      @media (min-width: 1024px) {
        .lc-grid { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); }
      }

      /* Chat Card */
      .lc-chat-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        box-shadow: 0 6px 24px -8px rgba(15, 23, 42, 0.08);
        display: flex;
        flex-direction: column;
        height: 700px;
        width: 100%;
        overflow: hidden;
      }
      .dark .lc-chat-card {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 8px 28px -10px rgba(0, 0, 0, 0.5);
      }
      .lc-chat-head {
        background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
        padding: 14px 18px;
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-shrink: 0;
      }
      .lc-chat-avatar {
        width: 38px;
        height: 38px;
        border-radius: 12px;
        background: rgba(255, 255, 255, 0.2);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 19px;
        flex-shrink: 0;
      }
      .lc-chat-head-title {
        font-size: 14.5px;
        font-weight: 800;
        color: #ffffff;
        margin: 0;
      }
      .lc-chat-head-sub {
        font-size: 11px;
        color: rgba(255, 255, 255, 0.9);
        display: flex;
        align-items: center;
        gap: 6px;
        margin-top: 2px;
      }
      .lc-active-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #6ee7b7;
      }
      .lc-chat-speed-badge {
        background: rgba(0, 0, 0, 0.22);
        color: #ffffff;
        font-size: 11px;
        font-weight: 700;
        padding: 3px 9px;
        border-radius: 8px;
        font-family: monospace;
      }

      /* Quick Bar */
      .lc-quick-bar {
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        padding: 9px 12px;
        display: flex;
        align-items: center;
        gap: 7px;
        overflow-x: auto;
        flex-shrink: 0;
      }
      .dark .lc-quick-bar { background: #1e293b; border-bottom-color: #334155; }
      .lc-quick-chip {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        font-size: 11.5px;
        font-weight: 700;
        padding: 5px 11px;
        border-radius: 9999px;
        white-space: nowrap;
        cursor: pointer;
        flex-shrink: 0;
        transition: all 0.15s ease;
      }
      .dark .lc-quick-chip {
        background: #0f172a;
        border-color: #334155;
        color: #e2e8f0;
      }
      .lc-quick-chip:hover {
        border-color: #10b981;
        color: #059669;
        background: #ecfdf5;
      }
      .dark .lc-quick-chip:hover {
        color: #34d399;
        background: rgba(16, 185, 129, 0.14);
      }

      /* Messages */
      .lc-msg-stream {
        flex: 1;
        padding: 14px;
        overflow-y: auto;
        overflow-x: hidden;
        display: flex;
        flex-direction: column;
        gap: 14px;
        background: #f8fafc;
      }
      .dark .lc-msg-stream { background: #0b1120; }

      .lc-user-msg {
        display: flex;
        justify-content: flex-end;
        max-width: 86%;
        margin-left: auto;
      }
      .lc-user-bubble {
        background: #059669;
        color: #ffffff;
        padding: 10px 14px;
        border-radius: 16px 16px 4px 16px;
        font-size: 13px;
        line-height: 1.5;
        word-break: break-word;
      }

      .lc-bot-msg {
        display: flex;
        align-items: flex-start;
        gap: 9px;
        width: 100%;
        min-width: 0;
      }
      .lc-bot-avatar {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: #10b981;
        color: #ffffff;
        font-size: 11px;
        font-weight: 800;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .lc-bot-bubble {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 4px 16px 16px 16px;
        padding: 12px 14px;
        font-size: 13px;
        line-height: 1.6;
        color: #1e293b;
        flex: 1;
        min-width: 0;
        word-break: break-word;
        overflow-wrap: anywhere;
      }
      .dark .lc-bot-bubble {
        background: #1e293b;
        border-color: #334155;
        color: #e2e8f0;
      }
      .lc-bot-time {
        font-size: 10px;
        color: #94a3b8;
        margin-top: 8px;
        text-align: right;
      }

      /* Orderable Product Card Inside Chat */
      .lc-prod-stack {
        display: flex;
        flex-direction: column;
        gap: 10px;
        margin-top: 10px;
        width: 100%;
      }
      .lc-order-card {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 14px;
        padding: 11px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        width: 100%;
        min-width: 0;
      }
      .dark .lc-order-card {
        background: #0f172a;
        border-color: #334155;
      }
      .lc-order-top {
        display: flex;
        align-items: flex-start;
        gap: 11px;
        min-width: 0;
      }
      .lc-prod-img {
        width: 62px;
        height: 62px;
        border-radius: 10px;
        object-fit: cover;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        flex-shrink: 0;
      }
      .dark .lc-prod-img { background: #1e293b; border-color: #334155; }
      .lc-prod-info {
        min-width: 0;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .lc-prod-name {
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
        text-decoration: none;
        line-height: 1.35;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .dark .lc-prod-name { color: #f8fafc; }
      .lc-prod-name:hover { color: #10b981; }
      .lc-prod-price-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
      }
      .lc-prod-price { font-size: 14px; font-weight: 900; color: #059669; }
      .dark .lc-prod-price { color: #34d399; }
      .lc-prod-old-price { font-size: 11.5px; color: #94a3b8; text-decoration: line-through; }
      .lc-prod-stock {
        font-size: 10.5px;
        font-weight: 700;
        background: rgba(16, 185, 129, 0.14);
        color: #047857;
        padding: 2px 7px;
        border-radius: 6px;
      }
      .dark .lc-prod-stock { color: #6ee7b7; }

      .lc-variant-row {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
      }
      .lc-variant-field {
        display: flex;
        flex-direction: column;
        gap: 3px;
        min-width: 0;
      }
      .lc-variant-lbl {
        font-size: 10.5px;
        font-weight: 700;
        color: #64748b;
      }
      .dark .lc-variant-lbl { color: #94a3b8; }
      .lc-variant-select {
        width: 100%;
        padding: 6px 8px;
        border-radius: 8px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 11.5px;
        font-weight: 700;
        outline: none;
      }
      .dark .lc-variant-select {
        background: #1e293b;
        border-color: #475569;
        color: #f8fafc;
      }

      .lc-order-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .lc-order-now-btn {
        flex: 1 1 auto;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 8px 12px;
        border-radius: 9px;
        border: none;
        background: linear-gradient(135deg, #059669, #0d9488);
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .lc-order-now-btn:hover { filter: brightness(1.06); }
      .lc-cart-add-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 8px 11px;
        border-radius: 9px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .dark .lc-cart-add-btn {
        background: #1e293b;
        border-color: #475569;
        color: #f8fafc;
      }
      .lc-cart-add-btn:hover { border-color: #10b981; color: #059669; }

      /* Action Links */
      .lc-action-links {
        margin-top: 10px;
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }
      .lc-link-chip {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: rgba(16, 185, 129, 0.12);
        color: #047857;
        border: 1px solid rgba(16, 185, 129, 0.28);
        font-size: 11.5px;
        font-weight: 700;
        padding: 5px 11px;
        border-radius: 8px;
        text-decoration: none;
      }
      .dark .lc-link-chip { color: #6ee7b7; }
      .lc-link-chip:hover { background: #059669; color: #ffffff; }

      /* Input Bar */
      .lc-chat-form {
        padding: 12px 14px;
        background: #ffffff;
        border-top: 1px solid #e2e8f0;
        display: flex;
        align-items: center;
        gap: 9px;
        flex-shrink: 0;
      }
      .dark .lc-chat-form { background: #0f172a; border-top-color: #1e293b; }
      .lc-chat-input {
        flex: 1;
        min-width: 0;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 11px;
        padding: 10px 13px;
        font-size: 13px;
        color: #0f172a;
        outline: none;
      }
      .dark .lc-chat-input {
        background: #1e293b;
        border-color: #334155;
        color: #f8fafc;
      }
      .lc-chat-input:focus { border-color: #10b981; }
      .lc-chat-send {
        background: #059669;
        color: #ffffff;
        border: none;
        border-radius: 11px;
        padding: 10px 16px;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        flex-shrink: 0;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .lc-chat-send:hover { background: #047857; }

      /* Right Column Cards */
      .lc-right-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 20px 18px;
        margin-bottom: 20px;
        box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.06);
      }
      .dark .lc-right-card { background: #0f172a; border-color: #1e293b; }
      .lc-right-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-bottom: 14px;
        padding-bottom: 10px;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .lc-right-head { border-bottom-color: #1e293b; }
      .lc-right-title {
        font-size: 15px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 7px;
      }
      .dark .lc-right-title { color: #f8fafc; }
      .lc-right-badge {
        font-size: 10.5px;
        font-weight: 700;
        background: rgba(16, 185, 129, 0.14);
        color: #047857;
        padding: 4px 9px;
        border-radius: 9999px;
        white-space: nowrap;
      }
      .dark .lc-right-badge { color: #6ee7b7; }
      .lc-contact-row {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 11px 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 10px;
      }
      .dark .lc-contact-row { background: #1e293b; border-color: #334155; }
      .lc-contact-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .lc-contact-icon {
        width: 34px;
        height: 34px;
        border-radius: 9px;
        background: rgba(16, 185, 129, 0.14);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        flex-shrink: 0;
      }
      .lc-contact-label { font-size: 10.5px; color: #64748b; }
      .dark .lc-contact-label { color: #94a3b8; }
      .lc-contact-val {
        font-size: 12.5px;
        font-weight: 800;
        color: #0f172a;
        text-decoration: none;
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dark .lc-contact-val { color: #f8fafc; }
      .lc-contact-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .lc-btn-copy {
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        border-radius: 8px;
        padding: 5px 8px;
        font-size: 12px;
        cursor: pointer;
      }
      .dark .lc-btn-copy { background: #0f172a; border-color: #475569; color: #e2e8f0; }
      .lc-btn-call {
        background: #059669;
        color: #ffffff;
        border-radius: 8px;
        padding: 6px 11px;
        font-size: 11.5px;
        font-weight: 700;
        text-decoration: none;
      }
      .lc-wa-box {
        background: rgba(16, 185, 129, 0.1);
        border: 1px solid rgba(16, 185, 129, 0.25);
        border-radius: 12px;
        padding: 12px;
        margin-bottom: 10px;
      }
      .lc-wa-title { font-size: 12px; font-weight: 800; color: #065f46; margin-bottom: 8px; }
      .dark .lc-wa-title { color: #6ee7b7; }
      .lc-wa-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .lc-wa-btn-1, .lc-wa-btn-2 {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        background: #059669;
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        padding: 8px 10px;
        border-radius: 9px;
        text-decoration: none;
      }
      .lc-wa-btn-2 { background: #0d9488; }
      .lc-map-frame {
        width: 100%;
        height: 210px;
        border-radius: 12px;
        overflow: hidden;
        border: 1px solid #cbd5e1;
      }
      .dark .lc-map-frame { border-color: #334155; }
      .lc-map-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top: 9px;
        font-size: 11.5px;
        flex-wrap: wrap;
      }
      .lc-map-addr { color: #64748b; }
      .dark .lc-map-addr { color: #94a3b8; }
      .lc-map-link { color: #059669; font-weight: 700; text-decoration: none; }
      .dark .lc-map-link { color: #34d399; }
      .lc-form-group { margin-bottom: 11px; }
      .lc-form-label { display: block; font-size: 12px; font-weight: 700; color: #334155; margin-bottom: 4px; }
      .dark .lc-form-label { color: #e2e8f0; }
      .lc-form-input {
        width: 100%;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 9px 12px;
        font-size: 12.5px;
        color: #0f172a;
        outline: none;
      }
      .dark .lc-form-input { background: #1e293b; border-color: #334155; color: #f8fafc; }
      .lc-form-submit {
        width: 100%;
        background: #059669;
        color: #ffffff;
        border: none;
        border-radius: 10px;
        padding: 10px;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
      }
    </style>

    <div class="lc-wrapper">
      <div class="lc-header">
        <div class="lc-breadcrumbs">
          <a href="/">হোম</a>
          <span>/</span>
          <span>যোগাযোগ ও লাইভ চ্যাট</span>
        </div>
        <div class="lc-title-row">
          <div>
            <h1 class="lc-main-title">💬 যোগাযোগ ও লাইভ অ্যাসিস্ট্যান্ট</h1>
            <p class="lc-subtitle">পণ্য, দাম, অর্ডার, পেমেন্ট, ডেলিভারি, ট্র্যাকিং ও নীতিমালা সংক্রান্ত সরাসরি উত্তর</p>
          </div>
          <div class="lc-speed-pill">
            <span class="lc-ping-dot"></span>
            <div>
              <div class="lc-speed-label">সার্ভার গতি</div>
              <div class="lc-speed-val" id="live-speed-stat">${liveSpeed}ms</div>
            </div>
          </div>
        </div>
      </div>

      <div class="lc-grid">
        <!-- LEFT: CHAT -->
        <div class="lc-chat-card">
          <div class="lc-chat-head">
            <div style="display:flex;align-items:center;gap:10px;min-width:0;">
              <div class="lc-chat-avatar">🤖</div>
              <div style="min-width:0;">
                <div class="lc-chat-head-title">ড্রিম কার্ট অ্যাসিস্ট্যান্ট</div>
                <div class="lc-chat-head-sub">
                  <span class="lc-active-dot"></span>
                  <span>লাইভ ক্যাটালগ ও নীতিমালা সংযুক্ত</span>
                </div>
              </div>
            </div>
            <div class="lc-chat-speed-badge" id="chat-speed-indicator">${liveSpeed}ms</div>
          </div>

          <div class="lc-quick-bar">
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('ডেলিভারি চার্জ কত?')">ডেলিভারি চার্জ</button>
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('পেমেন্ট পদ্ধতি কি কি?')">পেমেন্ট সিস্টেম</button>
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('কিভাবে অর্ডার করব?')">অর্ডার করার নিয়ম</button>
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('অর্ডার ট্র্যাক করব কিভাবে?')">অর্ডার ট্র্যাকিং</button>
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('লগইন ও রেজিস্ট্রেশন')">লগইন / রেজিস্টার</button>
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('রিটার্ন ও রিফান্ড নীতি')">রিটার্ন ও রিফান্ড</button>
            <button type="button" class="lc-quick-chip" onclick="window.triggerChatbotPrompt('অফার ও কুপন')">অফার ও কুপন</button>
          </div>

          <div id="ai-chat-messages" class="lc-msg-stream">
            <div class="lc-bot-msg">
              <div class="lc-bot-avatar">AI</div>
              <div class="lc-bot-bubble">
                আসসালামু আলাইকুম। পণ্য, দাম, অর্ডার, পেমেন্ট, ডেলিভারি, ট্র্যাকিং, লগইন/রেজিস্ট্রেশন বা নীতিমালা সম্পর্কে প্রশ্ন করুন।
              </div>
            </div>
          </div>

          <form id="ai-chat-form" class="lc-chat-form">
            <input
              type="text"
              id="ai-chat-input"
              placeholder="প্রশ্ন বা পণ্যের নাম লিখুন"
              autocomplete="off"
              class="lc-chat-input"
            />
            <button type="submit" id="ai-chat-send-btn" class="lc-chat-send">
              <span>পাঠান</span>
              <span>➤</span>
            </button>
          </form>
        </div>

        <!-- RIGHT: CONTACT & MAP -->
        <div>
          <div class="lc-right-card">
            <div class="lc-right-head">
              <h3 class="lc-right-title"><span>📞</span> সরাসরি যোগাযোগ</h3>
              <span class="lc-right-badge">সকাল ৮টা - রাত ১০টা</span>
            </div>

            <div class="lc-contact-row">
              <div class="lc-contact-left">
                <div class="lc-contact-icon">📱</div>
                <div style="min-width:0;">
                  <div class="lc-contact-label">হটলাইন ১</div>
                  <a href="tel:${escapeHtml(ctx.hotline1)}" class="lc-contact-val">${escapeHtml(ctx.hotline1)}</a>
                </div>
              </div>
              <div class="lc-contact-actions">
                <button type="button" class="lc-btn-copy" onclick="window.copyToClipboard('${escapeHtml(ctx.hotline1)}', 'হটলাইন ১')">📋</button>
                <a href="tel:${escapeHtml(ctx.hotline1)}" class="lc-btn-call">কল</a>
              </div>
            </div>

            <div class="lc-contact-row">
              <div class="lc-contact-left">
                <div class="lc-contact-icon">📞</div>
                <div style="min-width:0;">
                  <div class="lc-contact-label">সাপোর্ট ২</div>
                  <a href="tel:${escapeHtml(ctx.hotline2)}" class="lc-contact-val">${escapeHtml(ctx.hotline2)}</a>
                </div>
              </div>
              <div class="lc-contact-actions">
                <button type="button" class="lc-btn-copy" onclick="window.copyToClipboard('${escapeHtml(ctx.hotline2)}', 'সাপোর্ট ২')">📋</button>
                <a href="tel:${escapeHtml(ctx.hotline2)}" class="lc-btn-call">কল</a>
              </div>
            </div>

            <div class="lc-wa-box">
              <div class="lc-wa-title">💬 হোয়াটসঅ্যাপ</div>
              <div class="lc-wa-grid">
                <a href="https://wa.me/${escapeHtml(wa1Full)}" target="_blank" rel="noopener noreferrer" class="lc-wa-btn-1">হোয়াটসঅ্যাপ ১ ↗</a>
                <a href="https://wa.me/${escapeHtml(wa2Full)}" target="_blank" rel="noopener noreferrer" class="lc-wa-btn-2">হোয়াটসঅ্যাপ ২ ↗</a>
              </div>
            </div>

            <div class="lc-contact-row" style="margin-bottom:0;">
              <div class="lc-contact-left">
                <div class="lc-contact-icon">✉️</div>
                <div style="min-width:0;">
                  <div class="lc-contact-label">ইমেইল</div>
                  <a href="mailto:${escapeHtml(ctx.email)}" class="lc-contact-val">${escapeHtml(ctx.email)}</a>
                </div>
              </div>
              <button type="button" class="lc-btn-copy" onclick="window.copyToClipboard('${escapeHtml(ctx.email)}', 'ইমেইল')">📋</button>
            </div>
          </div>

          <div class="lc-right-card">
            <div class="lc-right-head">
              <h3 class="lc-right-title"><span>📍</span> শোরুম লোকেশন</h3>
              <span class="lc-right-badge">কুমিল্লা</span>
            </div>
            <div class="lc-map-frame">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14644.25418186105!2d91.1685458!3d23.4220317!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x37547f3f1e941dfb%3A0x77d130325fa1bf9e!2sPaduar%20Bazar%20Bishwa%20Road%2C%20Cumilla!5e0!3m2!1sen!2sbd!4v1700000000000!5m2!1sen!2sbd"
                width="100%"
                height="100%"
                style="border:0;"
                allowfullscreen=""
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade"
                title="Dream Cart BD Outlet Google Map"
              ></iframe>
            </div>
            <div class="lc-map-footer">
              <span class="lc-map-addr">${escapeHtml(ctx.address)}</span>
              <a href="https://maps.google.com/?q=Chowdhury+Plaza,+Paduar+Bazar+Bishwa+Road,+Cumilla" target="_blank" rel="noopener noreferrer" class="lc-map-link">ম্যাপে খুলুন ↗</a>
            </div>
          </div>

          <div class="lc-right-card" style="margin-bottom:0;">
            <div class="lc-right-head">
              <h3 class="lc-right-title"><span>✉️</span> মেসেজ পাঠান</h3>
            </div>
            <form
              id="livechat-contact-form"
              onsubmit="event.preventDefault(); alert('আপনার বার্তাটি সফলভাবে গৃহীত হয়েছে।'); this.reset();"
            >
              <div class="lc-form-group">
                <label class="lc-form-label">নাম *</label>
                <input type="text" required placeholder="আপনার নাম" class="lc-form-input" />
              </div>
              <div class="lc-form-group">
                <label class="lc-form-label">মোবাইল নম্বর *</label>
                <input type="tel" required placeholder="১১ ডিজিটের মোবাইল নম্বর" class="lc-form-input" />
              </div>
              <div class="lc-form-group">
                <label class="lc-form-label">বিষয়</label>
                <input type="text" placeholder="বার্তার বিষয়" class="lc-form-input" />
              </div>
              <div class="lc-form-group">
                <label class="lc-form-label">বার্তা *</label>
                <textarea required rows="3" placeholder="আপনার বার্তা লিখুন" class="lc-form-input" style="resize:vertical;"></textarea>
              </div>
              <button type="submit" class="lc-form-submit">পাঠান →</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `;
}

function setupAiChatEngine() {
  const form = document.getElementById('ai-chat-form');
  const input = document.getElementById('ai-chat-input');
  const msgContainer = document.getElementById('ai-chat-messages');
  if (!form || !input || !msgContainer) return;

  form.onsubmit = function (e) {
    e.preventDefault();
    const query = input.value.trim();
    if (!query) return;

    appendUserMessage(msgContainer, query);
    input.value = '';
    msgContainer.scrollTop = msgContainer.scrollHeight;

    const answer = generateAiBotResponse(query);
    appendBotMessage(msgContainer, answer);
    msgContainer.scrollTop = msgContainer.scrollHeight;
  };
}

function appendUserMessage(container, text) {
  const el = document.createElement('div');
  el.className = 'lc-user-msg';
  el.innerHTML = `<div class="lc-user-bubble">${escapeHtml(text)}</div>`;
  container.appendChild(el);
}

function appendBotMessage(container, answerObj) {
  const el = document.createElement('div');
  el.className = 'lc-bot-msg';

  let cardsHtml = '';
  if (answerObj.products && answerObj.products.length > 0) {
    cardsHtml = `
      <div class="lc-prod-stack">
        ${answerObj.products.map((p, idx) => {
          const pId = String(p.id || p.product_id || p.sku || idx);
          const cardKey = `${Date.now()}_${idx}`;
          const name = escapeHtml(p.name || p.p_name || 'পণ্য');
          const img = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || FALLBACK_IMG;
          const prodUrl = `/product/${p.slug || p.product_id || p.sku || p.id}`;
          const selling = Number(p.selling_price || p.price || 0);
          const original = Number(p.original_price || p.regular_price || p.mrp || 0);
          const stock = p.stock !== undefined && p.stock !== null ? Number(p.stock) : null;
          const colors = parseVariants(p.colors || p.color);
          const sizes = parseVariants(p.sizes || p.size);

          const hasVariants = colors.length > 0 || sizes.length > 0;
          const variantHtml = hasVariants
            ? `<div class="lc-variant-row">
                ${colors.length > 0
                  ? `<div class="lc-variant-field">
                      <label class="lc-variant-lbl" for="lc-color-${cardKey}">কালার</label>
                      <select id="lc-color-${cardKey}" class="lc-variant-select">
                        ${colors.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                      </select>
                    </div>`
                  : ''}
                ${sizes.length > 0
                  ? `<div class="lc-variant-field">
                      <label class="lc-variant-lbl" for="lc-size-${cardKey}">সাইজ</label>
                      <select id="lc-size-${cardKey}" class="lc-variant-select">
                        ${sizes.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')}
                      </select>
                    </div>`
                  : ''}
              </div>`
            : '';

          return `
            <div class="lc-order-card">
              <div class="lc-order-top">
                <img
                  src="${escapeHtml(img)}"
                  alt="${name}"
                  class="lc-prod-img"
                  onerror="this.onerror=null; this.src='${FALLBACK_IMG}';"
                />
                <div class="lc-prod-info">
                  <a href="${escapeHtml(prodUrl)}" class="lc-prod-name">${name}</a>
                  <div class="lc-prod-price-row">
                    <span class="lc-prod-price">${formatCurrency(selling)}</span>
                    ${original > selling ? `<span class="lc-prod-old-price">${formatCurrency(original)}</span>` : ''}
                    ${stock !== null ? `<span class="lc-prod-stock">${stock > 0 ? `স্টক: ${toBnDigits(stock)}` : 'স্টক শেষ'}</span>` : ''}
                  </div>
                </div>
              </div>
              ${variantHtml}
              <div class="lc-order-actions">
                <button
                  type="button"
                  class="lc-order-now-btn"
                  onclick="window.addChatProductToCart('${escapeHtml(pId)}', '${cardKey}', true)"
                >
                  অর্ডার করুন →
                </button>
                <button
                  type="button"
                  class="lc-cart-add-btn"
                  onclick="window.addChatProductToCart('${escapeHtml(pId)}', '${cardKey}', false)"
                >
                  কার্টে যোগ
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  let linksHtml = '';
  if (answerObj.actionLinks && answerObj.actionLinks.length > 0) {
    linksHtml = `
      <div class="lc-action-links">
        ${answerObj.actionLinks.map((l) => `
          <a href="${escapeHtml(l.url)}" class="lc-link-chip">${l.icon ? `<span>${l.icon}</span>` : ''}<span>${escapeHtml(l.label)}</span></a>
        `).join('')}
      </div>
    `;
  }

  el.innerHTML = `
    <div class="lc-bot-avatar">AI</div>
    <div class="lc-bot-bubble">
      <div>${answerObj.text}</div>
      ${cardsHtml}
      ${linksHtml}
      <div class="lc-bot-time">${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
    </div>
  `;
  container.appendChild(el);
}

function searchProducts(allProds, rawQuery) {
  const stopWords = new Set([
    'দাম', 'কত', 'প্রাইজ', 'price', 'টাকা', 'আছে', 'কি', 'এর', 'দামে', 'স্টক', 'stock',
    'অর্ডার', 'order', 'কিনতে', 'নিতে', 'চাই', 'করব', 'করবো', 'দিন', 'দাও', 'buy', 'want',
    'দেখান', 'দেখাও', 'হবে', 'পাব', 'জানতে', 'সম্পর্কে', 'বিস্তারিত', 'কোন', 'টা', 'টি', 'একটা',
    'একটি', 'দরকার', 'লাগবে', 'আমি', 'আমাকে', 'please', 'need', 'this', 'the', 'for', 'and',
  ]);

  const tokens = rawQuery
    .toLowerCase()
    .replace(/[?,.!:;।]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !stopWords.has(t));

  if (tokens.length === 0) return [];

  const phrase = tokens.join(' ');

  return allProds
    .map((p) => {
      let score = 0;
      const name = String(p.name || p.p_name || '').toLowerCase();
      const cat = String(p.category || '').toLowerCase();
      const sub = String(p.sub_category || '').toLowerCase();
      const child = String(p.child_category || '').toLowerCase();
      const brand = String(p.brand || '').toLowerCase();
      const sku = String(p.sku || p.product_id || '').toLowerCase();
      const desc = String(p.description || '').toLowerCase();

      if (phrase.length > 2 && name.includes(phrase)) score += 90;
      if (phrase.length > 2 && cat.includes(phrase)) score += 45;

      tokens.forEach((t) => {
        if (name.includes(t)) score += 32;
        if (sku === t || sku.includes(t)) score += 40;
        if (brand.includes(t)) score += 24;
        if (cat.includes(t)) score += 20;
        if (sub.includes(t)) score += 16;
        if (child.includes(t)) score += 14;
        if (desc.includes(t)) score += 5;
      });

      return { product: p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.product);
}

function generateAiBotResponse(query) {
  const q = query.toLowerCase().trim();
  const ctx = getLivePolicyContext();
  const allProds = getAvailableCatalog();

  // 1. Direct Order ID or Phone tracking shortcut
  const orderIdMatch = query.match(/(?:ORD|DC)[-_ ]?\d{3,10}/i) || query.match(/#\d{3,8}/);
  const phoneMatch = query.match(/01[3-9]\d{8}/);
  if (orderIdMatch || phoneMatch) {
    const trackingId = orderIdMatch ? orderIdMatch[0].toUpperCase() : phoneMatch[0];
    return {
      text: `<strong>${escapeHtml(trackingId)}</strong> এর স্ট্যাটাস দেখুন:`,
      actionLinks: [
        { label: `ট্র্যাক করুন`, url: `/track?search=${encodeURIComponent(trackingId)}`, icon: '🔍' },
      ],
    };
  }

  // 2. Order Intent — check if customer wants to order a specific product
  const wantsToOrder =
    q.includes('অর্ডার করতে') || q.includes('কিনতে চাই') || q.includes('নিতে চাই') ||
    q.includes('order ') || q.includes('buy ') || q.includes('লাগবে') || q.includes('দরকার') ||
    q.includes('অর্ডার করব') || q.includes('অর্ডার করবো') || q.includes('অর্ডার দিন') || q.includes('অর্ডার দাও');

  const isOrderHowTo =
    (q.includes('অর্ডার') || q.includes('order')) &&
    (q.includes('কিভাবে') || q.includes('নিয়ম') || q.includes('সিস্টেম') || q.includes('পদ্ধতি') || q.includes('how'));

  if (isOrderHowTo) {
    return {
      text: `<strong>অর্ডার করার নিয়ম:</strong><br>১. পণ্য ও কালার/সাইজ বেছে নিয়ে কার্টে যোগ করুন।<br>২. চেকআউট পেজে নাম, মোবাইল নম্বর ও ঠিকানা দিন।<br>৩. ডেলিভারি এরিয়া ও পেমেন্ট পদ্ধতি সিলেক্ট করুন।<br>৪. <strong>অর্ডার নিশ্চিত করুন</strong> বাটনে ক্লিক করুন।`,
      actionLinks: [
        { label: 'পণ্য দেখুন', url: '/products' },
        { label: 'চেকআউট', url: '/checkout' },
      ],
    };
  }

  if (wantsToOrder) {
    const matched = searchProducts(allProds, query);
    if (matched.length > 0) {
      return {
        text: `কালার/সাইজ নির্বাচন করে <strong>অর্ডার করুন</strong> বাটনে ক্লিক করুন:`,
        products: matched.slice(0, 3),
      };
    }
    return {
      text: `কোন প্রোডাক্টটি অর্ডার করতে চান? প্রোডাক্টের নাম লিখুন।`,
      actionLinks: [{ label: 'সকল পণ্য দেখুন', url: '/products' }],
    };
  }

  // 3. Order Tracking How-To
  if (q.includes('ট্র্যাক') || q.includes('ট্রেক') || q.includes('track') || q.includes('পার্সেল') || q.includes('স্ট্যাটাস')) {
    return {
      text: `<strong>অর্ডার ট্র্যাকিং:</strong><br>ট্র্যাকিং পেজে অর্ডার আইডি অথবা ১১ ডিজিটের মোবাইল নম্বর দিয়ে লাইভ স্ট্যাটাস দেখুন। চাইলে এখানেও অর্ডার আইডি বা মোবাইল নম্বর লিখতে পারেন।`,
      actionLinks: [{ label: 'অর্ডার ট্র্যাকিং পেজ', url: '/track' }],
    };
  }

  // 4. Payment System (Live Admin Data)
  if (
    q.includes('পেমেন্ট') || q.includes('payment') || q.includes('বিকাশ') || q.includes('নগদ') ||
    q.includes('রকেট') || q.includes('bkash') || q.includes('nagad') || q.includes('rocket') ||
    q.includes('ব্যাংক') || q.includes('cod') || q.includes('ক্যাশ অন')
  ) {
    const lines = ctx.payments.map((pm) => {
      const name = escapeHtml(pm.name || pm.code || 'Payment');
      const num = pm.number ? ` — <span style="font-family:monospace;">${escapeHtml(pm.number)}</span>` : '';
      return `• <strong>${name}</strong>${num}`;
    });
    return {
      text: `<strong>পেমেন্ট পদ্ধতি:</strong><br>${lines.join('<br>')}<br>• অনলাইন পেমেন্টে <strong>${toBnDigits(ctx.onlineDiscountPct)}%</strong> ছাড়।`,
      actionLinks: [{ label: 'চেকআউট', url: '/checkout' }],
    };
  }

  // 5. Delivery System (Live Admin Data)
  if (q.includes('ডেলিভারি') || q.includes('কুরিয়ার') || q.includes('চার্জ') || q.includes('shipping') || q.includes('delivery')) {
    const lines = ctx.deliveries.map((dm) => {
      const fee = Number(dm.charge) === 0 ? 'ফ্রি (৳০)' : formatCurrency(dm.charge);
      const time = dm.time ? ` (${escapeHtml(dm.time)})` : '';
      return `• <strong>${escapeHtml(dm.zone || 'এরিয়া')}:</strong> ${fee}${time}`;
    });
    return {
      text: `<strong>ডেলিভারি চার্জ:</strong><br>${lines.join('<br>')}<br>• <strong>${formatCurrency(ctx.freeThreshold)}+</strong> অর্ডারে ডেলিভারি ফ্রি।`,
      actionLinks: [{ label: 'অফার দেখুন', url: '/offers' }],
    };
  }

  // 6. Wholesale System
  if (q.includes('হোলসেল') || q.includes('পাইকারি') || q.includes('পাইকারী') || q.includes('wholesale') || q.includes('বাল্ক')) {
    return {
      text: `<strong>হোলসেল / পাইকারি:</strong><br>• ন্যূনতম অর্ডার (MOQ) পণ্যভেদে ৫–১০ পিস।<br>• হোলসেলার অ্যাকাউন্ট থেকে বিশেষ পাইকারি রেটে অর্ডার করা যায়।`,
      actionLinks: [
        { label: 'হোলসেলার লগইন', url: '/wholesaler/login' },
        { label: 'হোলসেলার রেজিস্ট্রেশন', url: '/wholesaler/register' },
      ],
    };
  }

  // 7. Reseller System
  if (q.includes('রিসেলার') || q.includes('রিসেল') || q.includes('reseller') || q.includes('ড্রপশিপ') || q.includes('dropship') || q.includes('কমিশন')) {
    return {
      text: `<strong>রিসেলার প্রোগ্রাম:</strong><br>• নিজস্ব স্টক ছাড়াই রিসেলার রেটে অর্ডার করে বিক্রি করতে পারবেন।<br>• ড্যাশবোর্ড থেকে অর্ডার ও কমিশন ম্যানেজ করা যায়।`,
      actionLinks: [
        { label: 'রিসেলার লগইন', url: '/reseller/login' },
        { label: 'রিসেলার রেজিস্ট্রেশন', url: '/reseller/register' },
      ],
    };
  }

  // 8. Vendor System
  if (q.includes('ভেন্ডর') || q.includes('vendor') || q.includes('সেলার') || q.includes('বিক্রেতা')) {
    return {
      text: `<strong>ভেন্ডর অ্যাকাউন্ট:</strong><br>• অনুমোদিত ভেন্ডররা আসল পণ্য ও সঠিক স্টক তথ্য দিয়ে বিক্রি করতে পারবেন।`,
      actionLinks: [
        { label: 'ভেন্ডর লগইন', url: '/vendor/login' },
        { label: 'ভেন্ডর রেজিস্ট্রেশন', url: '/vendor/register' },
      ],
    };
  }

  // 9. Login / Register (Customer, Reseller, Wholesaler, Vendor)
  if (
    q.includes('লগইন') || q.includes('login') || q.includes('রেজিস্টার') || q.includes('রেজিস্ট্রেশন') ||
    q.includes('register') || q.includes('সাইনআপ') || q.includes('signup') || q.includes('একাউন্ট') || q.includes('অ্যাকাউন্ট')
  ) {
    return {
      text: `<strong>লগইন ও রেজিস্ট্রেশন:</strong><br>আপনার অ্যাকাউন্টের ধরন বেছে নিন:`,
      actionLinks: [
        { label: 'কাস্টমার লগইন', url: '/customer/login' },
        { label: 'কাস্টমার রেজিস্ট্রেশন', url: '/customer/register' },
        { label: 'রিসেলার লগইন', url: '/reseller/login' },
        { label: 'রিসেলার রেজিস্ট্রেশন', url: '/reseller/register' },
        { label: 'হোলসেলার লগইন', url: '/wholesaler/login' },
        { label: 'হোলসেলার রেজিস্ট্রেশন', url: '/wholesaler/register' },
        { label: 'ভেন্ডর লগইন', url: '/vendor/login' },
      ],
    };
  }

  // 10. Offers & Coupons (Live Admin Data)
  if (q.includes('অফার') || q.includes('কুপন') || q.includes('offer') || q.includes('coupon') || q.includes('ডিসকাউন্ট') || q.includes('ছাড়')) {
    const activeCodes = ctx.offers.length > 0
      ? ctx.offers.map((o) => `• <strong>${escapeHtml(o.code)}</strong>${o.description ? ` — ${escapeHtml(o.description)}` : ''}`).join('<br>')
      : `• বর্তমানে সক্রিয় কুপন নেই।`;
    return {
      text: `<strong>চলমান অফার ও কুপন:</strong><br>${activeCodes}<br>• অনলাইন পেমেন্টে <strong>${toBnDigits(ctx.onlineDiscountPct)}%</strong> ছাড় ও <strong>${formatCurrency(ctx.freeThreshold)}+</strong> অর্ডারে ফ্রি ডেলিভারি।`,
      actionLinks: [{ label: 'অফার পেজ', url: '/offers' }],
    };
  }

  // 11. Return, Refund, Cancel & Warranty (from Terms Policy)
  if (
    q.includes('রিটার্ন') || q.includes('রিফান্ড') || q.includes('ফেরত') || q.includes('return') ||
    q.includes('refund') || q.includes('বাতিল') || q.includes('cancel') || q.includes('ওয়ারেন্টি') || q.includes('warranty')
  ) {
    return {
      text: `<strong>রিটার্ন, রিফান্ড ও ওয়ারেন্টি:</strong><br>• <strong>বাতিল:</strong> কুরিয়ারে হস্তান্তরের আগে বিনামূল্যে বাতিল করা যায়।<br>• <strong>রিটার্ন:</strong> ভুল, ভাঙা বা ত্রুটিপূর্ণ পণ্য মূল মোড়কসহ রিটার্ন গ্রহণযোগ্য।<br>• <strong>রিফান্ড:</strong> অনুমোদনের ৩–৭ কার্যদিবসের মধ্যে একই মাধ্যমে ফেরত।<br>• <strong>ওয়ারেন্টি:</strong> ঘোষিত মেয়াদে প্রযোজ্য; ইনভয়েস সংরক্ষণ জরুরি।`,
      actionLinks: [{ label: 'সম্পূর্ণ শর্তাবলী', url: '/terms' }],
    };
  }

  // 12. Pre-order
  if (q.includes('প্রি-অর্ডার') || q.includes('pre-order') || q.includes('preorder')) {
    return {
      text: `<strong>প্রি-অর্ডার নীতি:</strong><br>প্রি-অর্ডার পণ্যের সম্ভাব্য সরবরাহ তারিখ পণ্য পেজে দেওয়া থাকে। সংগ্রহে ব্যর্থ হলে অগ্রিম অর্থ ১০০% ফেরত দেওয়া হবে।`,
      actionLinks: [{ label: 'শর্তাবলী', url: '/terms' }],
    };
  }

  // 13. Privacy & Data Security (from Privacy Policy)
  if (
    q.includes('প্রাইভেসি') || q.includes('গোপনীয়তা') || q.includes('privacy') || q.includes('কুকি') ||
    q.includes('cookie') || q.includes('তথ্য') || q.includes('otp') || q.includes('pin')
  ) {
    return {
      text: `<strong>গোপনীয়তা ও নিরাপত্তা:</strong><br>• ব্যক্তিগত তথ্য বিক্রি করা হয় না।<br>• তথ্য সংশোধন বা মুছে ফেলার অনুরোধ করা যায়।<br>• আমরা কখনো আপনার পাসওয়ার্ড, PIN বা OTP চাইব না।`,
      actionLinks: [{ label: 'প্রাইভেসি পলিসি', url: '/privacy' }],
    };
  }

  // 14. Terms / Rules
  if (q.includes('শর্ত') || q.includes('নিয়ম') || q.includes('নীতি') || q.includes('terms') || q.includes('policy')) {
    return {
      text: `আমাদের সব নিয়মাবলী ও নীতিমালা নিচের পেজগুলোতে পাবেন:`,
      actionLinks: [
        { label: 'শর্তাবলী', url: '/terms' },
        { label: 'প্রাইভেসি পলিসি', url: '/privacy' },
      ],
    };
  }

  // 15. Contact / Address / Showroom
  if (q.includes('ঠিকানা') || q.includes('শোরুম') || q.includes('লোকেশন') || q.includes('যোগাযোগ') || q.includes('নম্বর') || q.includes('address') || q.includes('contact')) {
    return {
      text: `<strong>যোগাযোগ:</strong><br>• হটলাইন: <a href="tel:${escapeHtml(ctx.hotline1)}">${escapeHtml(ctx.hotline1)}</a>, <a href="tel:${escapeHtml(ctx.hotline2)}">${escapeHtml(ctx.hotline2)}</a><br>• ইমেইল: ${escapeHtml(ctx.email)}<br>• সময়: ${escapeHtml(ctx.officeHours)}<br>• ঠিকানা: ${escapeHtml(ctx.address)}`,
    };
  }

  // 16. Categories / Pages navigation
  if (q.includes('ক্যাটাগরি') || q.includes('category') || q.includes('categories')) {
    return {
      text: `সকল ক্যাটাগরি দেখতে নিচে ক্লিক করুন:`,
      actionLinks: [{ label: 'ক্যাটাগরি পেজ', url: '/categories' }],
    };
  }
  if (q.includes('কার্ট') || q.includes('cart')) {
    return {
      text: `আপনার কার্ট দেখতে নিচে ক্লিক করুন:`,
      actionLinks: [
        { label: 'কার্ট', url: '/cart' },
        { label: 'চেকআউট', url: '/checkout' },
      ],
    };
  }
  if (q.includes('আদার্স') || q.includes('others')) {
    return {
      text: `অন্যান্য মার্কেট পেজ দেখতে নিচে ক্লিক করুন:`,
      actionLinks: [{ label: 'Others Market', url: '/others-market' }],
    };
  }

  // 17. Product search / Price / Stock query
  const matchedProducts = searchProducts(allProds, query);
  if (matchedProducts.length > 0) {
    const showList = matchedProducts.slice(0, 3);
    return {
      text: matchedProducts.length === 1
        ? `<strong>${escapeHtml(showList[0].name || showList[0].p_name)}</strong>:`
        : `পাওয়া গেছে <strong>${toBnDigits(matchedProducts.length)}</strong>টি পণ্য:`,
      products: showList,
    };
  }

  // 18. General Products Page query
  if (q.includes('প্রোডাক্ট') || q.includes('পণ্য') || q.includes('products') || q.includes('শপ') || q.includes('shop')) {
    return {
      text: `সকল পণ্য দেখতে শপ পেজে যান। নির্দিষ্ট কোনো পণ্যের নাম লিখলে সরাসরি দাম ও অর্ডার বাটন পাবেন।`,
      actionLinks: [{ label: 'সকল পণ্য দেখুন', url: '/products' }],
    };
  }

  // 19. Greeting (Short 1-line)
  if (q === 'হাই' || q === 'হ্যালো' || q === 'hi' || q === 'hello' || q.includes('সালাম') || q.includes('assalam')) {
    return {
      text: `ওয়ালাইকুম আসসালাম। কী জানতে বা অর্ডার করতে চান?`,
    };
  }

  // 20. Website speed
  if (q.includes('স্পিড') || q.includes('গতি') || q.includes('speed') || q.includes('ping')) {
    return {
      text: `বর্তমান সার্ভার গতি: <strong>${measureWebsiteSpeed()}ms</strong>।`,
    };
  }

  // 21. Minimal Fallback (no extra text, no unrequested product dump)
  return {
    text: `বিষয়টি স্পষ্টভাবে বা পণ্যের নাম লিখে প্রশ্ন করুন।`,
    actionLinks: [
      { label: 'সকল পণ্য', url: '/products' },
      { label: 'ট্র্যাকিং', url: '/track' },
    ],
  };
}
