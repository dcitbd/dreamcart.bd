/**
 * DREAM CART BD — ORDER CHECKOUT PAGE (CheckoutPage.js)
 * Features:
 * - Explicit .co-* CSS layout (zero dependency on missing Tailwind utilities)
 * - Modern Card UI, Staggered Animations, Generous Padding, Margins & Gaps
 * - Fast O(N) Instant Render + Live Admin Panel Sync Status & Refresh
 * - Animated Shimmer Buttons (Confirm Order, Apply Coupon, Copy, Payment Link)
 * - Product Images with Fallback, Color & Size Badges in Order Summary
 * - Crisp Dark & Light Mode Contrast, Zero Horizontal Scrollbars
 * - Synced with Admin System Settings: Payment Methods, Delivery Zones, Offers & Coupons
 */

import { cartStore } from '../../store/cartStore.js';
import { authStore } from '../../store/authStore.js';
import { apiClient, getGlobalPaymentMethods, getGlobalDeliveryMethods, getGlobalOffers, getGlobalSiteSettings } from '../../api/client.js';
import { formatCurrency } from '../../utils/format.js';
import { escapeHtml } from '../../utils/security.js';
import { toast } from '../../components/Toast.js';
import { router } from '../../router.js';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=160&q=80';

function mapDeliveryKey(dm) {
  const id = String(dm.id || '').toLowerCase();
  const z = String(dm.zone || '').toLowerCase();
  if (id === 'dhaka' || (z.includes('dhaka') && !z.includes('outside'))) return 'dhaka';
  if (id === 'cumilla' || z.includes('cumilla') || z.includes('কুমিল্লা')) return 'cumilla';
  if (id === 'outside' || z.includes('outside') || z.includes('বাইরে')) return 'outside';
  if (id === 'pickup' || z.includes('pickup') || z.includes('পিকআপ')) return 'pickup';
  return dm.id || 'dhaka';
}

function mapPaymentCode(pm) {
  const code = String(pm.code || '').toUpperCase().trim();
  if (code) return code;
  const n = String(pm.name || '').toLowerCase();
  const t = String(pm.type || '').toLowerCase();
  if (n.includes('cash') || n.includes('cod') || n.includes('ক্যাশ')) return 'COD';
  if (n.includes('bkash') || n.includes('বিকাশ')) {
    return (t.includes('merchant') || t.includes('link') || n.includes('link') || n.includes('মার্চেন্ট')) ? 'BKASH_PAYMENT' : 'BKASH_PERSONAL';
  }
  if (n.includes('nagad') || n.includes('নগদ')) return 'NAGAD_PERSONAL';
  if (n.includes('rocket') || n.includes('রকেট')) return 'ROCKET_PERSONAL';
  if (n.includes('bank') || n.includes('ব্যাংক') || n.includes('islami')) return 'BANK';
  return String(pm.id || 'CUSTOM_PAY').toUpperCase();
}

function refreshCheckoutTotalsDOM() {
  const subtotal = cartStore.getSubtotal();
  const isFree = cartStore.isFreeDelivery();
  const delFee = cartStore.getDeliveryCharge();
  const onlineDisc = cartStore.getOnlinePaymentDiscount();
  const couponDisc = cartStore.getCouponDiscount ? cartStore.getCouponDiscount() : 0;
  const grandTotal = cartStore.getGrandTotal();

  const subEl = document.getElementById('summary-subtotal');
  const delEl = document.getElementById('summary-delivery-charge');
  const discRow = document.getElementById('summary-online-discount-row');
  const discAmt = document.getElementById('summary-online-discount-amount');
  const coupRow = document.getElementById('summary-coupon-discount-row');
  const coupAmt = document.getElementById('summary-coupon-discount-amount');
  const grandEl = document.getElementById('summary-grand-total');
  const btnText = document.getElementById('btn-confirm-order-text');

  if (subEl) subEl.textContent = formatCurrency(subtotal);
  if (delEl) {
    delEl.innerHTML = isFree
      ? '<span class="co-free-text">ফ্রি (৳০)</span>'
      : formatCurrency(delFee);
  }

  if (discRow && discAmt) {
    if (onlineDisc > 0) {
      discRow.classList.remove('hidden');
      discRow.style.display = 'flex';
      discAmt.textContent = '-' + formatCurrency(onlineDisc);
    } else {
      discRow.classList.add('hidden');
      discRow.style.display = 'none';
    }
  }

  if (coupRow && coupAmt) {
    if (couponDisc > 0) {
      coupRow.classList.remove('hidden');
      coupRow.style.display = 'flex';
      coupAmt.textContent = '-' + formatCurrency(couponDisc);
    } else {
      coupRow.classList.add('hidden');
      coupRow.style.display = 'none';
    }
  }

  if (grandEl) grandEl.textContent = formatCurrency(grandTotal);
  if (btnText) btnText.textContent = `অর্ডার নিশ্চিত করুন (${formatCurrency(grandTotal)})`;
}

if (typeof window !== 'undefined') {
  window.switchCheckoutPayment = function(method) {
    if (!method) return;
    if (cartStore && cartStore.setPaymentMethod) {
      cartStore.setPaymentMethod(method);
    }

    const panels = document.querySelectorAll('.payment-method-panel');
    panels.forEach(p => {
      if (p.id === 'payment-panel-' + method) {
        p.classList.remove('hidden');
        p.style.display = 'flex';
      } else {
        p.classList.add('hidden');
        p.style.display = 'none';
      }
    });

    const trxContainer = document.getElementById('checkout-trxid-container');
    if (trxContainer) {
      if (method === 'COD') {
        trxContainer.classList.add('hidden');
        trxContainer.style.display = 'none';
      } else {
        trxContainer.classList.remove('hidden');
        trxContainer.style.display = 'flex';
      }
    }

    const onlineBox = document.getElementById('online-payment-details');
    if (onlineBox) {
      if (method === 'COD') {
        onlineBox.classList.add('hidden');
        onlineBox.style.display = 'none';
      } else {
        onlineBox.classList.remove('hidden');
        onlineBox.style.display = 'block';
      }
    }

    refreshCheckoutTotalsDOM();
  };

  window.switchDeliveryZone = function(zone) {
    if (!zone) return;
    if (cartStore && cartStore.setDeliveryZone) {
      cartStore.setDeliveryZone(zone);
    }
    const zoneBadge = document.getElementById('delivery-zone-summary-text');
    if (zoneBadge) {
      const selectEl = document.getElementById('checkout-delivery-zone');
      const selectedLabel = selectEl?.selectedOptions?.[0]?.getAttribute('data-zone-name') || zone;
      const fee = cartStore.getDeliveryCharge();
      const isFree = cartStore.isFreeDelivery();
      const feeText = isFree ? 'ফ্রি (৳০)' : formatCurrency(fee);
      zoneBadge.textContent = `${selectedLabel} — চার্জ: ${feeText}`;
    }
    refreshCheckoutTotalsDOM();
  };

  window.applyCheckoutCouponCode = function() {
    const inp = document.getElementById('checkout-coupon-input');
    const msgEl = document.getElementById('checkout-coupon-msg');
    const code = (inp?.value || '').trim();
    if (!code) {
      if (typeof cartStore.removeCoupon === 'function') {
        cartStore.removeCoupon();
      } else if (typeof cartStore.clearCoupon === 'function') {
        cartStore.clearCoupon();
      }
      if (msgEl) {
        msgEl.className = 'co-coupon-msg co-msg-neutral';
        msgEl.textContent = 'কুপন কোড মুছে ফেলা হয়েছে।';
      }
      refreshCheckoutTotalsDOM();
      return;
    }

    const res = cartStore.validateAndApplyCoupon(code);
    const isOk = Boolean(res && (res.success || res.valid));
    const msgText = (res && res.message) || (isOk ? 'কুপন সফলভাবে যুক্ত হয়েছে!' : 'সঠিক কুপন কোড দিন।');

    if (msgEl) {
      msgEl.className = `co-coupon-msg ${isOk ? 'co-msg-ok' : 'co-msg-err'}`;
      msgEl.textContent = msgText;
    }
    if (isOk) {
      toast.success(msgText);
    } else {
      toast.error(msgText);
    }
    refreshCheckoutTotalsDOM();
  };

  window.copyCheckoutText = function(text, btn) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showSuccess(btn);
      }).catch(() => fallbackCopy(text, btn));
    } else {
      fallbackCopy(text, btn);
    }
    function fallbackCopy(str, b) {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showSuccess(b);
    }
    function showSuccess(b) {
      if (!b) return;
      const originalText = b.innerHTML;
      b.innerHTML = '✓ কপি হয়েছে!';
      b.style.background = '#059669';
      b.style.color = '#ffffff';
      setTimeout(() => {
        b.innerHTML = originalText;
        b.style.background = '';
        b.style.color = '';
      }, 2000);
    }
  };

  window.refreshCheckoutConfig = async function(btn) {
    const icon = btn ? btn.querySelector('.co-sync-spin') : null;
    if (icon) icon.style.animation = 'coSpin 0.8s linear infinite';
    if (btn) btn.disabled = true;
    try {
      if (apiClient && typeof apiClient.loadSiteSettings === 'function') {
        await apiClient.loadSiteSettings(true);
      } else if (apiClient && typeof apiClient.getSiteSettings === 'function') {
        await apiClient.getSiteSettings();
      }
      toast.success('এডমিন প্যানেল থেকে লাইভ কনফিগ আপডেট হয়েছে!');
      if (router && typeof router.resolve === 'function') {
        router.resolve();
      }
    } catch (err) {
      toast.info('বর্তমান লাইভ ক্যাশ থেকে তথ্য দেখানো হচ্ছে।');
    } finally {
      if (icon) icon.style.animation = '';
      if (btn) btn.disabled = false;
    }
  };
}

export function renderCheckoutPage() {
  try {
    if (typeof window !== 'undefined' && window.__dcbdTrackAdEvent && cartStore.items && cartStore.items.length > 0) {
      window.__dcbdTrackAdEvent('InitiateCheckout', {
        value: cartStore.getGrandTotal(),
        items: cartStore.items
      });
    }
  } catch (e) {}

  const items = cartStore.items || [];
  if (items.length === 0) {
    return `
      <style id="co-empty-styles">
        @keyframes coFadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .co-empty-wrap {
          padding: 4rem 1rem 5rem;
          display: flex;
          justify-content: center;
          align-items: center;
        }
        .co-empty-card {
          width: 100%;
          max-width: 440px;
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 1.75rem;
          padding: 2.5rem 2rem;
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 1.25rem;
          box-shadow: 0 12px 32px -16px rgba(15, 23, 42, 0.14);
          animation: coFadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .dark .co-empty-card {
          background: #0f172a;
          border-color: #1e293b;
        }
        .co-empty-icon {
          width: 5rem;
          height: 5rem;
          border-radius: 1.25rem;
          background: rgba(16, 185, 129, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2.35rem;
        }
        .co-empty-title {
          margin: 0;
          font-size: 1.45rem;
          font-weight: 900;
          color: #0f172a;
        }
        .dark .co-empty-title { color: #f8fafc; }
        .co-empty-desc {
          margin: 0;
          font-size: 0.9rem;
          line-height: 1.6;
          color: #64748b;
        }
        .dark .co-empty-desc { color: #94a3b8; }
        .co-empty-btn {
          position: relative;
          overflow: hidden;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.9rem 1.8rem;
          border-radius: 1rem;
          background: linear-gradient(135deg, #059669, #0d9488);
          color: #ffffff;
          font-weight: 800;
          font-size: 0.9rem;
          text-decoration: none;
          box-shadow: 0 10px 22px -8px rgba(16, 185, 129, 0.5);
          transition: transform 0.22s ease, box-shadow 0.22s ease;
        }
        .co-empty-btn::after {
          content: '';
          position: absolute;
          top: 0;
          left: -120%;
          width: 60%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent);
          transform: skewX(-20deg);
          transition: left 0.6s ease;
        }
        .co-empty-btn:hover::after { left: 140%; }
        .co-empty-btn:hover { transform: translateY(-2px); box-shadow: 0 14px 26px -8px rgba(16, 185, 129, 0.55); }
      </style>
      <div class="co-empty-wrap">
        <div class="co-empty-card">
          <div class="co-empty-icon">🛒</div>
          <div style="display:flex;flex-direction:column;gap:0.5rem;">
            <h2 class="co-empty-title">আপনার কার্ট খালি</h2>
            <p class="co-empty-desc">
              অর্ডার সম্পন্ন করার জন্য অনুগ্রহ করে প্রথমে আপনার পছন্দের পণ্য কার্টে যুক্ত করুন।
            </p>
          </div>
          <a href="/products" class="co-empty-btn">
            <span>🛍️ পণ্য দেখুন</span>
            <span>→</span>
          </a>
        </div>
      </div>
    `;
  }

  const user = authStore.user || {};
  const activeDeliveryMethods = getGlobalDeliveryMethods(true) || [];
  const activePaymentMethods = getGlobalPaymentMethods(true) || [];
  const activeOffers = getGlobalOffers(true) || [];
  const siteSettings = getGlobalSiteSettings() || {};
  const onlineDiscPct = Number(siteSettings.online_payment_discount_percent ?? siteSettings.onlineDiscountPct ?? 5);

  const currentZone = cartStore.deliveryZone || mapDeliveryKey(activeDeliveryMethods[0] || { id: 'dhaka' });
  const currentPayment = cartStore.paymentMethod || mapPaymentCode(activePaymentMethods[0] || { code: 'COD' });
  const subtotal = cartStore.getSubtotal();
  const deliveryFee = cartStore.getDeliveryCharge();
  const isFreeDelivery = cartStore.isFreeDelivery();
  const onlineDiscount = cartStore.getOnlinePaymentDiscount();
  const couponDiscount = cartStore.getCouponDiscount ? cartStore.getCouponDiscount() : 0;
  const grandTotal = cartStore.getGrandTotal();
  const appliedCouponCode = (cartStore.coupon && cartStore.coupon.code) || cartStore.couponCode || '';

  const currentZoneObj = activeDeliveryMethods.find(dm => mapDeliveryKey(dm) === currentZone) || activeDeliveryMethods[0] || { zone: 'ঢাকা সিটি', time: '২-৩ দিন' };
  const currentZoneSummary = `${currentZoneObj.zone || 'ঢাকা সিটি'} (${currentZoneObj.time || '২-৩ দিন'}) — চার্জ: ${isFreeDelivery ? 'ফ্রি (৳০)' : formatCurrency(deliveryFee)}`;

  const totalUnits = items.reduce((acc, it) => acc + Number(it.quantity || 1), 0);

  return `
    <style id="co-page-styles">
      .co-page-wrap, .co-page-wrap * {
        box-sizing: border-box;
      }
      .co-page-wrap {
        width: 100%;
        max-width: 1200px;
        margin: 0 auto;
        padding: 1.15rem 0.9rem 5.5rem;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        overflow-x: hidden;
      }
      @media (min-width: 640px) {
        .co-page-wrap {
          padding: 1.75rem 1.35rem 6rem;
          gap: 1.85rem;
        }
      }

      @keyframes coFadeUp {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes coPulseDot {
        0%, 100% { transform: scale(1); opacity: 1; }
        50% { transform: scale(1.45); opacity: 0.55; }
      }
      @keyframes coSpin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }

      /* ===== HERO ===== */
      .co-hero {
        position: relative;
        border-radius: 1.5rem;
        padding: 1.35rem 1.25rem;
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 52%, #eff6ff 100%);
        border: 1px solid rgba(16, 185, 129, 0.28);
        box-shadow: 0 10px 30px -15px rgba(16, 185, 129, 0.2);
        animation: coFadeUp 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
        overflow: hidden;
      }
      .dark .co-hero {
        background: linear-gradient(135deg, #06372c 0%, #0d1b2a 58%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.34);
        box-shadow: 0 12px 32px -18px rgba(0, 0, 0, 0.6);
      }
      @media (min-width: 640px) {
        .co-hero {
          padding: 1.75rem 2rem;
          border-radius: 1.75rem;
        }
      }
      .co-hero-inner {
        display: flex;
        flex-direction: column;
        gap: 1.15rem;
      }
      @media (min-width: 768px) {
        .co-hero-inner {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
        }
      }
      .co-hero-left {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
        min-width: 0;
      }
      .co-breadcrumb {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.45rem;
        font-size: 0.78rem;
        font-weight: 600;
        color: #64748b;
      }
      .dark .co-breadcrumb { color: #94a3b8; }
      .co-breadcrumb a {
        color: inherit;
        text-decoration: none;
        transition: color 0.18s ease;
      }
      .co-breadcrumb a:hover { color: #10b981; }
      .co-breadcrumb-active {
        color: #059669;
        font-weight: 800;
      }
      .dark .co-breadcrumb-active { color: #34d399; }
      .co-hero-title {
        margin: 0;
        font-size: 1.55rem;
        line-height: 1.25;
        font-weight: 900;
        letter-spacing: -0.02em;
        color: #0f172a;
      }
      .dark .co-hero-title { color: #f8fafc; }
      @media (min-width: 640px) {
        .co-hero-title { font-size: 2rem; }
      }
      .co-hero-subtitle {
        margin: 0;
        font-size: 0.875rem;
        line-height: 1.55;
        color: #475569;
      }
      .dark .co-hero-subtitle { color: #cbd5e1; }

      .co-hero-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.75rem;
        flex-shrink: 0;
      }
      .co-live-badge {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.55rem 0.95rem;
        border-radius: 0.85rem;
        background: #ffffff;
        border: 1px solid rgba(16, 185, 129, 0.38);
        color: #047857;
        font-size: 0.75rem;
        font-weight: 800;
        white-space: nowrap;
        box-shadow: 0 2px 10px -4px rgba(16, 185, 129, 0.25);
      }
      .dark .co-live-badge {
        background: rgba(6, 78, 59, 0.55);
        border-color: rgba(52, 211, 153, 0.42);
        color: #6ee7b7;
      }
      .co-live-dot {
        width: 8px;
        height: 8px;
        border-radius: 9999px;
        background: #10b981;
        display: inline-block;
        flex-shrink: 0;
        animation: coPulseDot 1.8s ease-in-out infinite;
      }
      .co-refresh-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.45rem;
        padding: 0.55rem 1rem;
        border-radius: 0.85rem;
        background: #0f172a;
        color: #ffffff;
        border: 1px solid #1e293b;
        font-size: 0.75rem;
        font-weight: 800;
        white-space: nowrap;
        box-shadow: 0 4px 14px -4px rgba(15, 23, 42, 0.35);
      }
      .co-refresh-btn:hover {
        background: #059669;
        border-color: #059669;
      }
      .dark .co-refresh-btn {
        background: linear-gradient(135deg, #059669, #0d9488);
        border-color: rgba(52, 211, 153, 0.45);
        color: #ffffff;
        box-shadow: 0 6px 16px -6px rgba(16, 185, 129, 0.45);
      }
      .dark .co-refresh-btn:hover {
        filter: brightness(1.08);
      }

      /* ===== MAIN GRID ===== */
      .co-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 1.5rem;
        align-items: start;
        width: 100%;
      }
      @media (min-width: 1024px) {
        .co-grid {
          grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
          gap: 1.85rem;
        }
      }
      .co-col-left {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        min-width: 0;
        width: 100%;
      }
      .co-col-right {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        min-width: 0;
        width: 100%;
      }
      @media (min-width: 1024px) {
        .co-col-right {
          position: sticky;
          top: 5rem;
        }
      }

      /* ===== CARDS ===== */
      .co-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 1.5rem;
        padding: 1.35rem;
        display: flex;
        flex-direction: column;
        gap: 1.2rem;
        box-shadow: 0 6px 24px -12px rgba(15, 23, 42, 0.1);
        transition: box-shadow 0.25s ease, border-color 0.25s ease;
        animation: coFadeUp 0.48s cubic-bezier(0.22, 1, 0.36, 1) both;
        min-width: 0;
        width: 100%;
        overflow: hidden;
      }
      @media (min-width: 640px) {
        .co-card {
          padding: 1.7rem;
          border-radius: 1.75rem;
          gap: 1.35rem;
        }
      }
      .co-card:hover {
        box-shadow: 0 14px 32px -14px rgba(15, 23, 42, 0.16);
        border-color: rgba(16, 185, 129, 0.38);
      }
      .dark .co-card {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 10px 30px -14px rgba(0, 0, 0, 0.55);
      }
      .dark .co-card:hover {
        border-color: rgba(16, 185, 129, 0.42);
      }
      .co-delay-1 { animation-delay: 0.05s; }
      .co-delay-2 { animation-delay: 0.1s; }
      .co-delay-3 { animation-delay: 0.15s; }
      .co-delay-4 { animation-delay: 0.12s; }

      .co-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.75rem;
        padding-bottom: 0.9rem;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .co-card-head {
        border-bottom-color: #1e293b;
      }
      .co-card-title {
        margin: 0;
        font-size: 1.05rem;
        line-height: 1.3;
        font-weight: 900;
        color: #0f172a;
        display: flex;
        align-items: center;
        gap: 0.65rem;
      }
      @media (min-width: 640px) {
        .co-card-title { font-size: 1.125rem; }
      }
      .dark .co-card-title { color: #f8fafc; }

      .co-step-badge {
        width: 2rem;
        height: 2rem;
        border-radius: 0.7rem;
        background: linear-gradient(135deg, #10b981, #0d9488);
        color: #ffffff;
        font-weight: 900;
        font-size: 0.85rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 4px 12px -3px rgba(16, 185, 129, 0.55);
      }

      .co-req-note {
        font-size: 0.72rem;
        font-weight: 700;
        color: #64748b;
      }
      .dark .co-req-note { color: #94a3b8; }
      .co-req-star { color: #f43f5e; }

      /* ===== FORM FIELDS ===== */
      .co-fields-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 1.1rem;
      }
      @media (min-width: 640px) {
        .co-fields-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.15rem;
        }
      }
      .co-field {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
        min-width: 0;
      }
      .co-label {
        display: block;
        margin: 0;
        font-size: 0.8rem;
        font-weight: 700;
        color: #334155;
      }
      .dark .co-label { color: #e2e8f0; }

      .co-input, .checkout-select {
        width: 100%;
        padding: 0.82rem 1rem;
        border-radius: 0.9rem;
        font-size: 0.875rem;
        font-weight: 500;
        line-height: 1.5;
        outline: none;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
        background-color: #f8fafc;
        color: #0f172a;
        border: 1.5px solid #cbd5e1;
      }
      .co-input::placeholder {
        color: #94a3b8;
      }
      .checkout-select {
        font-weight: 700;
        cursor: pointer;
        background-color: #ffffff;
      }
      .co-input:focus, .checkout-select:focus {
        border-color: #10b981;
        background-color: #ffffff;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.16);
      }
      .dark .co-input, .dark .checkout-select {
        background-color: #1e293b !important;
        color: #f8fafc !important;
        border-color: #334155 !important;
      }
      .dark .co-input::placeholder {
        color: #64748b !important;
      }
      .dark .co-input:focus, .dark .checkout-select:focus {
        border-color: #10b981 !important;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.22);
      }
      .dark .checkout-select option {
        background-color: #1e293b;
        color: #f8fafc;
      }
      .co-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .co-upper { text-transform: uppercase; }

      /* ===== BADGES & PILLS ===== */
      .co-pill {
        display: inline-flex;
        align-items: center;
        gap: 0.35rem;
        padding: 0.38rem 0.82rem;
        border-radius: 9999px;
        font-size: 0.72rem;
        font-weight: 800;
        white-space: nowrap;
      }
      .co-pill-dark {
        background: #0f172a;
        color: #f8fafc;
        border: 1px solid #334155;
      }
      .dark .co-pill-dark {
        background: #1e293b;
        color: #e2e8f0;
        border-color: #334155;
      }
      .co-pill-emerald {
        background: linear-gradient(135deg, #059669, #0d9488);
        color: #ffffff;
        box-shadow: 0 4px 12px -4px rgba(16, 185, 129, 0.5);
      }
      .co-pill-free {
        background: #d1fae5;
        color: #065f46;
        border: 1px solid #6ee7b7;
      }
      .dark .co-pill-free {
        background: rgba(6, 78, 59, 0.75);
        color: #6ee7b7;
        border-color: rgba(52, 211, 153, 0.45);
      }

      .co-zone-summary {
        padding: 0.82rem 1rem;
        border-radius: 0.9rem;
        font-size: 0.8rem;
        font-weight: 600;
        line-height: 1.5;
        background: #f1f5f9;
        color: #334155;
        border: 1px solid #cbd5e1;
      }
      .dark .co-zone-summary {
        background: rgba(30, 41, 59, 0.78);
        color: #e2e8f0;
        border-color: #334155;
      }

      /* ===== SHIMMER BUTTON BASE ===== */
      .co-anim-btn {
        position: relative;
        overflow: hidden;
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, filter 0.22s ease, background-color 0.22s ease;
        cursor: pointer;
        border: none;
        font-family: inherit;
      }
      .co-anim-btn::after {
        content: '';
        position: absolute;
        top: 0;
        left: -120%;
        width: 60%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.26), transparent);
        transform: skewX(-22deg);
        transition: left 0.65s ease;
        pointer-events: none;
      }
      .co-anim-btn:hover::after { left: 145%; }
      .co-anim-btn:hover { transform: translateY(-2px); }
      .co-anim-btn:active { transform: scale(0.98); }
      .co-anim-btn .co-arrow {
        display: inline-block;
        transition: transform 0.22s ease;
      }
      .co-anim-btn:hover .co-arrow { transform: translateX(3px); }

      /* ===== PAYMENT PANELS ===== */
      .co-pm-panels {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }
      .pm-detail-surface {
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
        background-color: #f8fafc;
        color: #0f172a;
        border: 1px solid #cbd5e1;
        border-radius: 1.15rem;
        padding: 1.1rem;
        font-size: 0.8rem;
      }
      .dark .pm-detail-surface {
        background-color: #1e293b !important;
        border-color: #334155 !important;
        color: #f8fafc !important;
      }
      .co-pm-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem;
      }
      .co-pm-title {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        font-weight: 800;
        font-size: 0.9rem;
      }
      .co-pm-cod { color: #059669; }
      .dark .co-pm-cod { color: #34d399; }
      .co-pm-pink { color: #db2777; }
      .dark .co-pm-pink { color: #f472b6; }
      .co-pm-blue { color: #2563eb; }
      .dark .co-pm-blue { color: #60a5fa; }

      .co-pm-disc {
        padding: 0.24rem 0.65rem;
        border-radius: 0.5rem;
        font-size: 0.68rem;
        font-weight: 800;
      }
      .co-pm-disc-pink { background: #fce7f3; color: #be185d; }
      .dark .co-pm-disc-pink { background: rgba(131, 24, 67, 0.55); color: #f9a8d4; }
      .co-pm-disc-blue { background: #dbeafe; color: #1d4ed8; }
      .dark .co-pm-disc-blue { background: rgba(30, 58, 138, 0.55); color: #93c5fd; }
      .co-pm-disc-emerald { background: #d1fae5; color: #047857; }
      .dark .co-pm-disc-emerald { background: rgba(6, 78, 59, 0.65); color: #6ee7b7; }

      .co-pm-desc {
        margin: 0;
        font-size: 0.78rem;
        line-height: 1.6;
        color: #475569;
      }
      .dark .co-pm-desc { color: #cbd5e1; }

      .co-gateway-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        width: 100%;
        padding: 0.85rem 1.1rem;
        border-radius: 0.9rem;
        background: linear-gradient(135deg, #db2777, #e11d48);
        color: #ffffff;
        font-weight: 800;
        font-size: 0.82rem;
        text-decoration: none;
        box-shadow: 0 8px 18px -6px rgba(219, 39, 119, 0.45);
      }

      .co-bank-box {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 0.9rem;
        padding: 0.85rem;
      }
      .dark .co-bank-box {
        background: #0f172a;
        border-color: #334155;
      }
      .pm-num-list {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }
      .pm-num-chip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.75rem 0.95rem;
        border-radius: 0.85rem;
        background-color: #ffffff;
        border: 1px solid #cbd5e1;
        color: #0f172a;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
      }
      .dark .pm-num-chip {
        background-color: #0f172a !important;
        border-color: #334155 !important;
        color: #f8fafc !important;
      }
      .co-copy-btn {
        flex-shrink: 0;
        padding: 0.48rem 0.9rem;
        border-radius: 0.7rem;
        background: #059669;
        color: #ffffff;
        font-size: 0.74rem;
        font-weight: 800;
        white-space: nowrap;
      }
      .co-copy-btn-blue {
        background: #2563eb;
      }

      .checkout-bank-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 0.55rem;
        font-size: 0.8125rem;
      }
      .checkout-bank-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0.55rem 0.5rem;
        border-bottom: 1px dashed #cbd5e1;
      }
      .dark .checkout-bank-item { border-bottom-color: #334155 !important; }
      .checkout-bank-item:last-child { border-bottom: none; }
      .checkout-bank-lbl {
        color: #64748b;
        font-weight: 600;
        font-size: 0.75rem;
      }
      .dark .checkout-bank-lbl { color: #94a3b8 !important; }
      .checkout-bank-val {
        color: #0f172a;
        font-weight: 800;
        text-align: right;
      }
      .dark .checkout-bank-val { color: #f8fafc !important; }

      /* ===== ORDER SUMMARY ===== */
      .co-summary-head-left {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        flex-wrap: wrap;
        min-width: 0;
      }
      .co-count-badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 0.25rem 0.7rem;
        border-radius: 9999px;
        font-size: 0.72rem;
        font-weight: 800;
        background: #d1fae5;
        color: #065f46;
        border: 1px solid #6ee7b7;
        white-space: nowrap;
      }
      .dark .co-count-badge {
        background: rgba(6, 78, 59, 0.75);
        color: #6ee7b7;
        border-color: rgba(52, 211, 153, 0.45);
      }
      .co-edit-link {
        font-size: 0.8rem;
        font-weight: 800;
        color: #059669;
        text-decoration: none;
        flex-shrink: 0;
        white-space: nowrap;
      }
      .dark .co-edit-link { color: #34d399; }
      .co-edit-link:hover { text-decoration: underline; }

      .co-items-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-height: 18rem;
        overflow-y: auto;
        overflow-x: hidden;
        padding-right: 0.2rem;
        width: 100%;
      }
      .co-item-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.7rem 0.6rem;
        border-radius: 0.95rem;
        border: 1px solid transparent;
        background: rgba(248, 250, 252, 0.75);
        transition: background-color 0.2s ease, border-color 0.2s ease;
        min-width: 0;
        width: 100%;
        overflow: hidden;
      }
      .co-item-row:hover {
        background-color: #f1f5f9;
        border-color: #e2e8f0;
      }
      .dark .co-item-row {
        background: rgba(30, 41, 59, 0.45);
      }
      .dark .co-item-row:hover {
        background-color: rgba(30, 41, 59, 0.85);
        border-color: #334155;
      }
      .co-item-left {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        min-width: 0;
        flex: 1 1 auto;
        overflow: hidden;
      }
      .co-item-thumb {
        width: 3.35rem;
        height: 3.35rem;
        border-radius: 0.85rem;
        object-fit: cover;
        border: 1.5px solid #cbd5e1;
        background: #ffffff;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
      }
      .dark .co-item-thumb {
        border-color: #334155;
        background: #1e293b;
      }
      .co-item-info {
        display: flex;
        flex-direction: column;
        gap: 0.28rem;
        min-width: 0;
        flex: 1 1 auto;
        overflow: hidden;
      }
      .co-item-name {
        font-size: 0.84rem;
        font-weight: 800;
        line-height: 1.35;
        color: #0f172a;
        overflow: hidden;
        text-overflow: ellipsis;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        word-break: break-word;
      }
      .dark .co-item-name { color: #f1f5f9; }
      .co-item-meta {
        font-size: 0.72rem;
        color: #64748b;
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.35rem;
      }
      .dark .co-item-meta { color: #94a3b8; }
      .co-variant-chip {
        padding: 0.14rem 0.45rem;
        border-radius: 0.4rem;
        font-size: 0.65rem;
        font-weight: 700;
        background: rgba(16, 185, 129, 0.12);
        color: #047857;
        border: 1px solid rgba(16, 185, 129, 0.3);
      }
      .dark .co-variant-chip {
        color: #6ee7b7;
        border-color: rgba(52, 211, 153, 0.35);
      }
      .co-item-price {
        font-size: 0.88rem;
        font-weight: 900;
        color: #0f172a;
        flex-shrink: 0;
        white-space: nowrap;
        padding-left: 0.25rem;
      }
      .dark .co-item-price { color: #f8fafc; }

      /* ===== COUPON BOX ===== */
      .co-coupon-section {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
        padding-top: 1.05rem;
        border-top: 1px solid #e2e8f0;
      }
      .dark .co-coupon-section { border-top-color: #1e293b; }
      .co-coupon-row {
        display: flex;
        align-items: stretch;
        gap: 0.65rem;
        width: 100%;
      }
      .co-coupon-input {
        flex: 1 1 auto;
        min-width: 0;
        padding: 0.72rem 0.9rem !important;
        font-size: 0.82rem !important;
      }
      .co-coupon-btn {
        flex-shrink: 0;
        padding: 0.72rem 1.35rem;
        border-radius: 0.9rem;
        background: #0f172a;
        color: #ffffff;
        border: 1px solid #334155;
        font-size: 0.82rem;
        font-weight: 800;
        white-space: nowrap;
        box-shadow: 0 4px 12px -4px rgba(15, 23, 42, 0.35);
      }
      .co-coupon-btn:hover { background: #059669; border-color: #059669; }
      .dark .co-coupon-btn {
        background: linear-gradient(135deg, #059669, #0d9488);
        border-color: rgba(52, 211, 153, 0.45);
        color: #ffffff;
      }
      .co-coupon-msg {
        font-size: 0.74rem;
        font-weight: 700;
        line-height: 1.45;
      }
      .co-msg-neutral { color: #64748b; }
      .dark .co-msg-neutral { color: #94a3b8; }
      .co-msg-ok { color: #059669; }
      .dark .co-msg-ok { color: #34d399; }
      .co-msg-err { color: #e11d48; }
      .dark .co-msg-err { color: #fb7185; }

      /* ===== TOTALS ===== */
      .co-totals {
        display: flex;
        flex-direction: column;
        gap: 0.72rem;
        padding-top: 1.05rem;
        border-top: 1px solid #e2e8f0;
        font-size: 0.88rem;
        color: #475569;
      }
      .dark .co-totals {
        border-top-color: #1e293b;
        color: #cbd5e1;
      }
      .co-total-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .co-total-val {
        font-weight: 800;
        color: #0f172a;
      }
      .dark .co-total-val { color: #f8fafc; }
      .co-free-text {
        color: #059669;
        font-weight: 800;
      }
      .dark .co-free-text { color: #34d399; }
      .co-disc-row {
        color: #059669;
        font-weight: 800;
      }
      .dark .co-disc-row { color: #34d399; }
      .co-coup-row {
        color: #d97706;
        font-weight: 800;
      }
      .dark .co-coup-row { color: #fbbf24; }
      .co-grand-row {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 0.75rem;
        padding-top: 0.9rem;
        margin-top: 0.15rem;
        border-top: 1px solid #cbd5e1;
        font-size: 1rem;
        font-weight: 900;
        color: #0f172a;
      }
      .dark .co-grand-row {
        border-top-color: #334155;
        color: #f8fafc;
      }
      .co-grand-val {
        font-size: 1.45rem;
        font-weight: 900;
        color: #059669;
      }
      .dark .co-grand-val { color: #34d399; }

      /* ===== CONFIRM BUTTON ===== */
      .co-confirm-btn {
        width: 100%;
        padding: 1rem 1.25rem;
        border-radius: 1rem;
        background: linear-gradient(135deg, #059669 0%, #10b981 52%, #0d9488 100%) !important;
        color: #ffffff !important;
        font-size: 0.98rem;
        font-weight: 900;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.6rem;
        box-shadow: 0 12px 24px -8px rgba(16, 185, 129, 0.55);
      }
      .co-confirm-btn:hover {
        filter: brightness(1.06);
        box-shadow: 0 16px 28px -8px rgba(16, 185, 129, 0.65);
      }
      .co-trust-row {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 0.65rem 1rem;
        padding-top: 0.2rem;
        font-size: 0.74rem;
        font-weight: 700;
        color: #64748b;
      }
      .dark .co-trust-row { color: #94a3b8; }

      .hidden { display: none; }
    </style>

    <div class="co-page-wrap">

      <!-- Modern Hero Header with Live Admin Sync Badge -->
      <div class="co-hero">
        <div class="co-hero-inner">
          <div class="co-hero-left">
            <div class="co-breadcrumb">
              <a href="/">হোম</a>
              <span>/</span>
              <a href="/cart">কার্ট</a>
              <span>/</span>
              <span class="co-breadcrumb-active">চেকআউট</span>
            </div>
            <h1 class="co-hero-title">নিরাপদ অর্ডার চেকআউট</h1>
            <p class="co-hero-subtitle">সঠিক তথ্য দিয়ে মাত্র ১ মিনিটে আপনার অর্ডার সম্পন্ন করুন।</p>
          </div>

          <div class="co-hero-actions">
            <span class="co-live-badge">
              <span class="co-live-dot"></span>
              <span>এডমিন প্যানেল লাইভ সিঙ্কড</span>
            </span>
            <button
              type="button"
              onclick="window.refreshCheckoutConfig && window.refreshCheckoutConfig(this)"
              class="co-anim-btn co-refresh-btn"
              title="এডমিন প্যানেল থেকে নতুন চার্জ ও পেমেন্ট তথ্য রিফ্রেশ করুন"
            >
              <span class="co-sync-spin" style="display:inline-block;">🔄</span>
              <span>লাইভ রিফ্রেশ</span>
            </button>
          </div>
        </div>
      </div>

      <form id="checkout-form" class="co-grid">

        <!-- Left Column: Customer Info, Delivery Zone & Payment Methods -->
        <div class="co-col-left">

          <!-- 1. Customer Personal & Delivery Information Card -->
          <div class="co-card co-delay-1">
            <div class="co-card-head">
              <h3 class="co-card-title">
                <span class="co-step-badge">১</span>
                <span>গ্রাহকের তথ্য ও ঠিকানা</span>
              </h3>
              <span class="co-req-note">
                <span class="co-req-star">*</span> চিহ্নিত ঘরগুলো আবশ্যক
              </span>
            </div>

            <div class="co-fields-grid">
              <!-- Customer Name -->
              <div class="co-field">
                <label class="co-label" for="checkout-name">
                  আপনার নাম <span class="co-req-star">*</span>
                </label>
                <input
                  type="text"
                  id="checkout-name"
                  required
                  value="${escapeHtml(user.name || user.shop_name || '')}"
                  placeholder="আপনার পূর্ণ নাম লিখুন"
                  class="co-input"
                />
              </div>

              <!-- Mobile Number -->
              <div class="co-field">
                <label class="co-label" for="checkout-phone">
                  মোবাইল নম্বর <span class="co-req-star">*</span>
                </label>
                <input
                  type="tel"
                  id="checkout-phone"
                  required
                  pattern="[0-9]{11}"
                  value="${escapeHtml(user.mobile || user.phone || '')}"
                  placeholder="০১XXXXXXXXX (১১ ডিজিট)"
                  class="co-input co-mono"
                />
              </div>
            </div>

            <!-- Full Delivery Address -->
            <div class="co-field">
              <label class="co-label" for="checkout-address">
                সম্পূর্ণ ডেলিভারি ঠিকানা <span class="co-req-star">*</span>
              </label>
              <textarea
                id="checkout-address"
                required
                rows="3"
                placeholder="বাসা নং, রোড নং, এলাকা/গ্রাম, থানা ও জেলা উল্লেখ করুন..."
                class="co-input"
              >${escapeHtml(user.address || '')}</textarea>
            </div>

            <!-- Special Instructions / Color & Size Note -->
            <div class="co-field">
              <label class="co-label" for="checkout-note">
                বিশেষ নোট (কালার/সাইজ বা নির্দেশনা — ঐচ্ছিক)
              </label>
              <textarea
                id="checkout-note"
                rows="2"
                placeholder="কোনো নির্দিষ্ট কালার, সাইজ বা ডেলিভারি সংক্রান্ত নোট থাকলে লিখুন..."
                class="co-input"
              ></textarea>
            </div>
          </div>

          <!-- 2. Delivery Zone Selection -->
          <div class="co-card co-delay-2">
            <div class="co-card-head">
              <h3 class="co-card-title">
                <span class="co-step-badge">২</span>
                <span>ডেলিভারি এরিয়া</span>
              </h3>
              <span class="co-pill ${isFreeDelivery ? 'co-pill-free' : 'co-pill-dark'}">
                ${isFreeDelivery ? '🎉 ফ্রি শিপিং প্রযোজ্য' : '🚚 দ্রুত ডেলিভারি'}
              </span>
            </div>

            <div class="co-field">
              <select
                id="checkout-delivery-zone"
                name="delivery_zone"
                onchange="window.switchDeliveryZone && window.switchDeliveryZone(this.value)"
                class="checkout-select"
              >
                ${activeDeliveryMethods.map(dm => {
                  const key = mapDeliveryKey(dm);
                  const chargeTxt = Number(dm.charge) === 0 ? 'ফ্রি ৳০' : `৳${dm.charge}`;
                  const zoneName = escapeHtml(dm.zone || 'ডেলিভারি এরিয়া');
                  const zoneTime = escapeHtml(dm.time || '২-৩ দিন');
                  return `
                    <option value="${escapeHtml(key)}" data-zone-name="${zoneName} (${zoneTime})" ${currentZone === key ? 'selected' : ''}>
                      ${zoneName} — ${chargeTxt} (${zoneTime})
                    </option>
                  `;
                }).join('')}
              </select>
            </div>

            <div id="delivery-zone-summary-text" class="co-zone-summary">
              ${escapeHtml(currentZoneSummary)}
            </div>
          </div>

          <!-- 3. Payment Method Selection -->
          <div class="co-card co-delay-3">
            <div class="co-card-head">
              <h3 class="co-card-title">
                <span class="co-step-badge">৩</span>
                <span>পেমেন্ট পদ্ধতি</span>
              </h3>
              <span class="co-pill co-pill-emerald">
                ✨ অনলাইন পেমেন্টে ${onlineDiscPct}% ছাড়
              </span>
            </div>

            <!-- Payment Method Dropdown -->
            <div class="co-field">
              <select
                id="checkout-payment-method"
                name="payment_method"
                onchange="window.switchCheckoutPayment && window.switchCheckoutPayment(this.value)"
                class="checkout-select"
              >
                ${activePaymentMethods.map(pm => {
                  const code = mapPaymentCode(pm);
                  const isCod = code === 'COD';
                  const discTag = !isCod && Number(pm.discount || onlineDiscPct) > 0 ? ` (${pm.discount || onlineDiscPct}% ছাড়)` : '';
                  const icon = isCod ? '💵' : (code.includes('BKASH') ? '🌸' : (code.includes('NAGAD') ? '🔥' : (code.includes('ROCKET') ? '🚀' : '🏦')));
                  return `<option value="${escapeHtml(code)}" ${currentPayment === code ? 'selected' : ''}>${icon} ${escapeHtml(pm.name)}${discTag}</option>`;
                }).join('')}
              </select>
            </div>

            <!-- Dynamic Method-Specific Payment Details Panels -->
            <div id="payment-instruction-container" class="co-pm-panels">
              ${activePaymentMethods.map(pm => {
                const code = mapPaymentCode(pm);
                const isSelected = currentPayment === code;
                const safeName = escapeHtml(pm.name || code);
                const safeInstr = pm.instruction ? escapeHtml(pm.instruction) : '';

                if (code === 'COD') {
                  return `
                    <div id="payment-panel-COD" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface" style="display:${isSelected ? 'flex' : 'none'};">
                      <div class="co-pm-title co-pm-cod">
                        <span>🚚</span>
                        <span>${safeName}</span>
                      </div>
                      <p class="co-pm-desc">
                        ${safeInstr || 'পণ্য হাতে পেয়ে দেখে ডেলিভারি ম্যানের কাছে মূল্য পরিশোধ করুন। কোনো প্রকার অগ্রিম পেমেন্ট বা TrxID-এর প্রয়োজন নেই।'}
                      </p>
                    </div>
                  `;
                }

                if (code === 'BKASH_PAYMENT' || String(pm.number || '').startsWith('http')) {
                  const payUrl = String(pm.number || 'https://shop.bkash.com/j-a-sagor-computer01581703822/paymentlink').trim();
                  return `
                    <div id="payment-panel-${escapeHtml(code)}" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface" style="display:${isSelected ? 'flex' : 'none'};">
                      <div class="co-pm-head">
                        <div class="co-pm-title co-pm-pink">
                          <span>💳</span>
                          <span>${safeName}</span>
                        </div>
                        <span class="co-pm-disc co-pm-disc-pink">${pm.discount || onlineDiscPct}% ছাড়</span>
                      </div>
                      <a href="${escapeHtml(payUrl)}" target="_blank" rel="noopener noreferrer" class="co-anim-btn co-gateway-btn">
                        <span>👉 অনলাইন পেমেন্ট গেটওয়ে ওপেন করুন (${safeName})</span>
                        <span class="co-arrow">↗</span>
                      </a>
                      <div class="co-pm-desc">
                        ${safeInstr || 'পেমেন্ট সফল হওয়ার পর পাওয়া TrxID নিচের বক্সে লিখে অর্ডার কনফার্ম করুন।'}
                      </div>
                    </div>
                  `;
                }

                if (code === 'BANK') {
                  const accNum = String(pm.number || '20508070200030208').trim();
                  return `
                    <div id="payment-panel-BANK" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface" style="display:${isSelected ? 'flex' : 'none'};">
                      <div class="co-pm-head">
                        <div class="co-pm-title co-pm-blue">
                          <span>🏦</span>
                          <span>${safeName}</span>
                        </div>
                        <span class="co-pm-disc co-pm-disc-blue">${pm.discount || onlineDiscPct}% ছাড়</span>
                      </div>
                      <div class="co-bank-box">
                        <div class="checkout-bank-grid">
                          <div class="checkout-bank-item">
                            <span class="checkout-bank-lbl">ব্যাংক / মেথড:</span>
                            <span class="checkout-bank-val">${safeName}</span>
                          </div>
                          <div class="checkout-bank-item">
                            <span class="checkout-bank-lbl">একাউন্ট নম্বর:</span>
                            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                              <span class="co-mono" style="font-weight:900;color:#2563eb;font-size:0.9rem;">${escapeHtml(accNum)}</span>
                              <button type="button" onclick="window.copyCheckoutText('${escapeHtml(accNum)}', this)" class="co-anim-btn co-copy-btn co-copy-btn-blue">
                                📋 কপি
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="co-pm-desc">
                        ${safeInstr || 'টাকা পাঠিয়ে ডিপোজিট স্লিপ নম্বর বা TrxID নিচের বক্সে লিখুন।'}
                      </div>
                    </div>
                  `;
                }

                // Mobile Banking (bKash, Nagad, Rocket, or custom)
                const numbers = String(pm.number || '01879653143').split(/[,|/]/).map(s => s.trim()).filter(Boolean);
                return `
                  <div id="payment-panel-${escapeHtml(code)}" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface" style="display:${isSelected ? 'flex' : 'none'};">
                    <div class="co-pm-head">
                      <div class="co-pm-title co-pm-cod">
                        <span>📱</span>
                        <span>${safeName} (${escapeHtml(pm.type || 'Personal')})</span>
                      </div>
                      <span class="co-pm-disc co-pm-disc-emerald">${pm.discount || onlineDiscPct}% ছাড়</span>
                    </div>
                    <div class="pm-num-list">
                      ${numbers.map((num, nIdx) => `
                        <div class="pm-num-chip">
                          <div style="display:flex;flex-direction:column;gap:0.15rem;min-width:0;">
                            <span style="font-size:0.68rem;color:#64748b;">${safeName} নম্বর ${numbers.length > 1 ? (nIdx + 1) : ''}:</span>
                            <span class="co-mono" style="font-size:0.92rem;font-weight:900;color:#059669;word-break:break-all;">${escapeHtml(num)}</span>
                          </div>
                          <button type="button" onclick="window.copyCheckoutText('${escapeHtml(num.replace(/[^0-9]/g, ''))}', this)" class="co-anim-btn co-copy-btn">
                            📋 কপি
                          </button>
                        </div>
                      `).join('')}
                    </div>
                    <div class="co-pm-desc">
                      ${safeInstr || 'টাকা পাঠানো শেষে পাওয়া TrxID নিচের বক্সে লিখুন।'}
                    </div>
                  </div>
                `;
              }).join('')}

              <!-- Transaction ID Input (Hidden for COD, visible for online payments) -->
              <div id="checkout-trxid-container" class="co-field ${currentPayment === 'COD' ? 'hidden' : ''}" style="display:${currentPayment === 'COD' ? 'none' : 'flex'};padding-top:0.25rem;">
                <label class="co-label" for="checkout-trxid">
                  পেমেন্ট ট্রানজেকশন আইডি (TrxID) <span class="co-req-star">*</span>
                </label>
                <input
                  type="text"
                  id="checkout-trxid"
                  placeholder="যেমন: 9K2840FJA2"
                  class="co-input co-mono co-upper"
                />
              </div>
            </div>
          </div>

        </div>

        <!-- Right Column: Order Summary with Product Images, Coupon & Animated Confirm Button -->
        <div class="co-col-right">
          <div class="co-card co-delay-4">

            <div class="co-card-head">
              <div class="co-summary-head-left">
                <h3 class="co-card-title">অর্ডারের পণ্যসমূহ</h3>
                <span class="co-count-badge">${totalUnits} টি</span>
              </div>
              <a href="/cart" class="co-edit-link">সম্পাদনা ✎</a>
            </div>

            <!-- Itemized Product List with Clear Thumbnails (No horizontal scrollbar) -->
            <div class="co-items-list">
              ${items.map(it => {
                const imgSrc = it.thumbnail || it.image || FALLBACK_IMG;
                const itemName = escapeHtml(it.name || 'পণ্য');
                const lineTotal = Number(it.price || 0) * Number(it.quantity || 1);
                return `
                  <div class="co-item-row">
                    <div class="co-item-left">
                      <img
                        src="${escapeHtml(imgSrc)}"
                        alt="${itemName}"
                        loading="lazy"
                        onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
                        class="co-item-thumb"
                      />
                      <div class="co-item-info">
                        <div class="co-item-name" title="${itemName}">${itemName}</div>
                        <div class="co-item-meta">
                          <span>পরিমাণ: <strong>${Number(it.quantity || 1)}</strong> × ${formatCurrency(it.price)}</span>
                          ${it.color ? `<span class="co-variant-chip">🎨 ${escapeHtml(it.color)}</span>` : ''}
                          ${it.size ? `<span class="co-variant-chip">📏 ${escapeHtml(it.size)}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    <div class="co-item-price co-mono">${formatCurrency(lineTotal)}</div>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Coupon / Promo Code Box -->
            <div class="co-coupon-section">
              <label class="co-label" for="checkout-coupon-input">
                🎟️ কুপন কোড (যদি থাকে):
              </label>
              <div class="co-coupon-row">
                <input
                  type="text"
                  id="checkout-coupon-input"
                  value="${escapeHtml(appliedCouponCode)}"
                  placeholder="যেমন: DREAM10"
                  class="co-input co-mono co-upper co-coupon-input"
                />
                <button
                  type="button"
                  onclick="window.applyCheckoutCouponCode()"
                  class="co-anim-btn co-coupon-btn"
                >
                  এপ্লাই
                </button>
              </div>
              <div id="checkout-coupon-msg" class="co-coupon-msg ${couponDiscount > 0 ? 'co-msg-ok' : 'co-msg-neutral'}">
                ${couponDiscount > 0
                  ? `✓ "${escapeHtml(appliedCouponCode)}" কুপনে ${formatCurrency(couponDiscount)} ছাড় যুক্ত হয়েছে!`
                  : (activeOffers.length > 0 ? `উপলব্ধ কুপন: ${activeOffers.slice(0, 2).map(o => escapeHtml(o.code)).join(', ')}` : '')}
              </div>
            </div>

            <!-- Price Breakdown Calculation -->
            <div class="co-totals">
              <div class="co-total-row">
                <span>পণ্যের মূল্য:</span>
                <span id="summary-subtotal" class="co-total-val co-mono">${formatCurrency(subtotal)}</span>
              </div>

              <div class="co-total-row">
                <span>ডেলিভারি চার্জ:</span>
                <span id="summary-delivery-charge" class="co-total-val co-mono">
                  ${isFreeDelivery ? '<span class="co-free-text">ফ্রি (৳০)</span>' : formatCurrency(deliveryFee)}
                </span>
              </div>

              <div id="summary-online-discount-row" class="co-total-row co-disc-row ${onlineDiscount > 0 ? '' : 'hidden'}" style="display:${onlineDiscount > 0 ? 'flex' : 'none'};">
                <span>অনলাইন পেমেন্ট ${onlineDiscPct}% ছাড়:</span>
                <span id="summary-online-discount-amount" class="co-mono">-${formatCurrency(onlineDiscount)}</span>
              </div>

              <div id="summary-coupon-discount-row" class="co-total-row co-coup-row ${couponDiscount > 0 ? '' : 'hidden'}" style="display:${couponDiscount > 0 ? 'flex' : 'none'};">
                <span>কুপন ডিসকাউন্ট:</span>
                <span id="summary-coupon-discount-amount" class="co-mono">-${formatCurrency(couponDiscount)}</span>
              </div>

              <div class="co-grand-row">
                <span>সর্বমোট প্রদেয়:</span>
                <span id="summary-grand-total" class="co-grand-val co-mono">${formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <!-- Animated Order Submission Button -->
            <button
              type="submit"
              id="btn-confirm-order"
              class="co-anim-btn co-confirm-btn"
            >
              <span>✓</span>
              <span id="btn-confirm-order-text">অর্ডার নিশ্চিত করুন (${formatCurrency(grandTotal)})</span>
              <span class="co-arrow">→</span>
            </button>

            <div class="co-trust-row">
              <span>🔒 ১০০% নিরাপদ চেকআউট</span>
              <span>•</span>
              <span>🚚 দ্রুত হোম ডেলিভারি</span>
            </div>

          </div>
        </div>

      </form>

    </div>
  `;
}
