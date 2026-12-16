/**
 * DREAM CART BD — ORDER CHECKOUT PAGE (CheckoutPage.js)
 * Features:
 * - Modern Card UI, Staggered Animations, Generous Padding & Margins
 * - Fast O(N) Instant Render + Live Admin Panel Sync Status & Refresh
 * - Animated Shimmer Buttons (Confirm Order, Apply Coupon, Copy, Payment Link)
 * - Product Images with Fallback, Color & Size Badges in Order Summary
 * - Fully Responsive across Mobile, Tablet, and Desktop (No horizontal overflow)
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
      ? '<span class="text-emerald-600 dark:text-emerald-400 font-bold">ফ্রি (৳০)</span>'
      : formatCurrency(delFee);
  }

  if (discRow && discAmt) {
    if (onlineDisc > 0) {
      discRow.classList.remove('hidden');
      discAmt.textContent = '-' + formatCurrency(onlineDisc);
    } else {
      discRow.classList.add('hidden');
    }
  }

  if (coupRow && coupAmt) {
    if (couponDisc > 0) {
      coupRow.classList.remove('hidden');
      coupAmt.textContent = '-' + formatCurrency(couponDisc);
    } else {
      coupRow.classList.add('hidden');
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
        p.style.display = 'block';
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
        trxContainer.style.display = 'block';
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
        msgEl.className = 'text-[11px] font-bold text-slate-500 mt-1.5';
        msgEl.textContent = 'কুপন কোড মুছে ফেলা হয়েছে।';
      }
      refreshCheckoutTotalsDOM();
      return;
    }

    const res = cartStore.validateAndApplyCoupon(code);
    const isOk = Boolean(res && (res.success || res.valid));
    const msgText = (res && res.message) || (isOk ? 'কুপন সফলভাবে যুক্ত হয়েছে!' : 'সঠিক কুপন কোড দিন।');

    if (msgEl) {
      msgEl.className = `text-[11px] font-bold mt-1.5 ${isOk ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`;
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
      b.style.backgroundColor = '#059669';
      b.style.color = '#ffffff';
      setTimeout(() => {
        b.innerHTML = originalText;
        b.style.backgroundColor = '';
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
      <style>
        @keyframes coFadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .co-empty-card {
          animation: coFadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .co-anim-btn {
          position: relative;
          overflow: hidden;
          transition: transform 0.22s ease, box-shadow 0.22s ease;
        }
        .co-anim-btn::after {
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
        .co-anim-btn:hover::after { left: 140%; }
        .co-anim-btn:hover { transform: translateY(-2px); box-shadow: 0 12px 24px -8px rgba(16, 185, 129, 0.45); }
      </style>
      <div class="py-16 sm:py-24 px-4">
        <div class="co-empty-card max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-8 sm:p-10 text-center shadow-sm space-y-5">
          <div class="w-20 h-20 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-4xl shadow-inner">
            🛒
          </div>
          <div class="space-y-2">
            <h2 class="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">আপনার কার্ট খালি</h2>
            <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
              অর্ডার সম্পন্ন করার জন্য অনুগ্রহ করে প্রথমে আপনার পছন্দের পণ্য কার্টে যুক্ত করুন।
            </p>
          </div>
          <a href="/products" class="co-anim-btn inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-md">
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
    <style>
      .co-page-wrap, .co-page-wrap * {
        box-sizing: border-box;
      }
      .co-page-wrap {
        width: 100%;
        max-width: 1200px;
        margin: 0 auto;
        padding: 1rem 0.75rem 5rem;
        overflow-x: hidden;
      }
      @media (min-width: 640px) {
        .co-page-wrap {
          padding: 1.5rem 1.25rem 6rem;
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

      .co-hero {
        position: relative;
        border-radius: 1.5rem;
        padding: 1.35rem 1.25rem;
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 52%, #eff6ff 100%);
        border: 1px solid rgba(16, 185, 129, 0.22);
        box-shadow: 0 10px 30px -15px rgba(16, 185, 129, 0.18);
        animation: coFadeUp 0.4s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .dark .co-hero {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.42) 0%, rgba(15, 23, 42, 0.92) 60%, rgba(30, 41, 59, 0.9) 100%);
        border-color: rgba(16, 185, 129, 0.28);
      }
      @media (min-width: 640px) {
        .co-hero {
          padding: 1.75rem 2rem;
          border-radius: 1.75rem;
        }
      }

      .co-live-dot {
        width: 8px;
        height: 8px;
        border-radius: 9999px;
        background: #10b981;
        display: inline-block;
        animation: coPulseDot 1.8s ease-in-out infinite;
      }

      .co-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 1.5rem;
        align-items: start;
      }
      @media (min-width: 1024px) {
        .co-grid {
          grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
          gap: 2rem;
        }
      }

      .co-card {
        background: #ffffff;
        border: 1px solid rgba(226, 232, 240, 0.9);
        border-radius: 1.5rem;
        padding: 1.35rem;
        box-shadow: 0 4px 20px -10px rgba(15, 23, 42, 0.08);
        transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
        animation: coFadeUp 0.48s cubic-bezier(0.22, 1, 0.36, 1) both;
        min-width: 0;
      }
      @media (min-width: 640px) {
        .co-card {
          padding: 1.75rem;
          border-radius: 1.75rem;
        }
      }
      .co-card:hover {
        box-shadow: 0 14px 30px -14px rgba(15, 23, 42, 0.14);
        border-color: rgba(16, 185, 129, 0.35);
      }
      .dark .co-card {
        background: #0f172a;
        border-color: #1e293b;
        box-shadow: 0 8px 28px -12px rgba(0, 0, 0, 0.45);
      }
      .dark .co-card:hover {
        border-color: rgba(16, 185, 129, 0.4);
      }

      .co-delay-1 { animation-delay: 0.05s; }
      .co-delay-2 { animation-delay: 0.11s; }
      .co-delay-3 { animation-delay: 0.17s; }
      .co-delay-4 { animation-delay: 0.12s; }

      .co-step-badge {
        width: 1.85rem;
        height: 1.85rem;
        border-radius: 0.75rem;
        background: linear-gradient(135deg, #10b981, #0d9488);
        color: #ffffff;
        font-weight: 900;
        font-size: 0.8rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        box-shadow: 0 4px 10px -3px rgba(16, 185, 129, 0.5);
      }

      .co-input, .checkout-select {
        width: 100%;
        padding: 0.8rem 1rem;
        border-radius: 0.95rem;
        font-size: 0.875rem;
        font-weight: 500;
        outline: none;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
        background-color: #f8fafc;
        color: #0f172a;
        border: 1.5px solid #e2e8f0;
      }
      .checkout-select {
        font-weight: 700;
        cursor: pointer;
        background-color: #ffffff;
      }
      .co-input:focus, .checkout-select:focus {
        border-color: #10b981;
        background-color: #ffffff;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.14);
      }
      .dark .co-input, .dark .checkout-select {
        background-color: #1e293b !important;
        color: #f8fafc !important;
        border-color: #334155 !important;
      }
      .dark .co-input:focus, .dark .checkout-select:focus {
        border-color: #10b981 !important;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.2);
      }
      .dark .checkout-select option {
        background-color: #1e293b;
        color: #f8fafc;
      }

      .co-anim-btn {
        position: relative;
        overflow: hidden;
        transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease, filter 0.22s ease;
        cursor: pointer;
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
      .co-anim-btn:hover::after {
        left: 145%;
      }
      .co-anim-btn:hover {
        transform: translateY(-2px);
      }
      .co-anim-btn:active {
        transform: scale(0.98);
      }
      .co-anim-btn .co-arrow {
        display: inline-block;
        transition: transform 0.22s ease;
      }
      .co-anim-btn:hover .co-arrow {
        transform: translateX(3px);
      }

      .pm-detail-surface {
        background-color: #f8fafc;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-radius: 1.15rem;
        padding: 1.1rem;
      }
      .dark .pm-detail-surface {
        background-color: #1e293b !important;
        border-color: #334155 !important;
        color: #f8fafc !important;
      }

      .pm-num-chip {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.75rem 0.95rem;
        border-radius: 0.85rem;
        background-color: #ffffff;
        border: 1px solid #e2e8f0;
        color: #0f172a;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.03);
      }
      .dark .pm-num-chip {
        background-color: #0f172a !important;
        border-color: #334155 !important;
        color: #f8fafc !important;
      }

      .checkout-bank-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 0.5rem;
        font-size: 0.8125rem;
      }
      .checkout-bank-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.5rem;
        padding: 0.5rem 0.25rem;
        border-bottom: 1px dashed #e2e8f0;
      }
      .dark .checkout-bank-item {
        border-bottom-color: #334155 !important;
      }
      .checkout-bank-item:last-child {
        border-bottom: none;
      }
      .checkout-bank-lbl {
        color: #64748b;
        font-weight: 500;
        font-size: 0.75rem;
      }
      .dark .checkout-bank-lbl {
        color: #94a3b8 !important;
      }
      .checkout-bank-val {
        color: #0f172a;
        font-weight: 700;
        text-align: right;
      }
      .dark .checkout-bank-val {
        color: #f8fafc !important;
      }

      .co-item-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.85rem;
        padding: 0.85rem 0.5rem;
        border-radius: 1rem;
        transition: background-color 0.2s ease;
      }
      .co-item-row:hover {
        background-color: rgba(241, 245, 249, 0.75);
      }
      .dark .co-item-row:hover {
        background-color: rgba(30, 41, 59, 0.65);
      }
      .co-item-thumb {
        width: 3.35rem;
        height: 3.35rem;
        border-radius: 0.9rem;
        object-fit: cover;
        border: 1.5px solid #e2e8f0;
        background: #ffffff;
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
      }
      .dark .co-item-thumb {
        border-color: #334155;
        background: #1e293b;
      }
    </style>

    <div class="co-page-wrap space-y-6 sm:space-y-8">
      
      <!-- Modern Hero Header with Live Admin Sync Badge -->
      <div class="co-hero">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div class="space-y-1.5">
            <div class="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <a href="/" class="hover:text-emerald-600 transition">হোম</a>
              <span>/</span>
              <a href="/cart" class="hover:text-emerald-600 transition">কার্ট</a>
              <span>/</span>
              <span class="text-emerald-700 dark:text-emerald-400 font-bold">চেকআউট</span>
            </div>
            <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              নিরাপদ অর্ডার চেকআউট
            </h1>
            <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              সঠিক তথ্য দিয়ে মাত্র ১ মিনিটে আপনার অর্ডার সম্পন্ন করুন।
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <span class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shadow-xs">
              <span class="co-live-dot"></span>
              <span>এডমিন প্যানেল লাইভ সিঙ্কড</span>
            </span>
            <button
              type="button"
              onclick="window.refreshCheckoutConfig && window.refreshCheckoutConfig(this)"
              class="co-anim-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-[11px] font-bold shadow-sm hover:bg-emerald-700"
              title="এডমিন প্যানেল থেকে নতুন চার্জ ও পেমেন্ট তথ্য রিফ্রেশ করুন"
            >
              <span class="co-sync-spin inline-block">🔄</span>
              <span>লাইভ রিফ্রেশ</span>
            </button>
          </div>
        </div>
      </div>

      <form id="checkout-form" class="co-grid">
        
        <!-- Left Column: Customer Info, Delivery Zone & Payment Methods -->
        <div class="space-y-6 min-w-0">
          
          <!-- 1. Customer Personal & Delivery Information Card -->
          <div class="co-card co-delay-1 space-y-5">
            <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5 flex-wrap gap-2">
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
                <span class="co-step-badge">১</span>
                <span>গ্রাহকের তথ্য ও ঠিকানা</span>
              </h3>
              <span class="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                <span class="text-rose-500">*</span> চিহ্নিত ঘরগুলো আবশ্যক
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Customer Name -->
              <div>
                <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  আপনার নাম <span class="text-rose-500">*</span>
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
              <div>
                <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  মোবাইল নম্বর <span class="text-rose-500">*</span>
                </label>
                <input 
                  type="tel" 
                  id="checkout-phone" 
                  required 
                  pattern="[0-9]{11}" 
                  value="${escapeHtml(user.mobile || user.phone || '')}"
                  placeholder="০১XXXXXXXXX (১১ ডিজিট)" 
                  class="co-input font-mono"
                />
              </div>
            </div>

            <!-- Full Delivery Address -->
            <div>
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                সম্পূর্ণ ডেলিভারি ঠিকানা <span class="text-rose-500">*</span>
              </label>
              <textarea 
                id="checkout-address" 
                required 
                rows="3" 
                placeholder="বাসা নং, রোড নং, এলাকা/গ্রাম, থানা ও জেলা উল্লেখ করুন..." 
                class="co-input leading-relaxed"
              >${escapeHtml(user.address || '')}</textarea>
            </div>

            <!-- Special Instructions / Color & Size Note -->
            <div>
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                বিশেষ নোট (কালার/সাইজ বা নির্দেশনা — ঐচ্ছিক)
              </label>
              <textarea 
                id="checkout-note" 
                rows="2" 
                placeholder="কোনো নির্দিষ্ট কালার, সাইজ বা ডেলিভারি সংক্রান্ত নোট থাকলে লিখুন..." 
                class="co-input leading-relaxed"
              ></textarea>
            </div>
          </div>

          <!-- 2. Delivery Zone Selection -->
          <div class="co-card co-delay-2 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5 flex-wrap gap-2">
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
                <span class="co-step-badge">২</span>
                <span>ডেলিভারি এরিয়া</span>
              </h3>
              <span class="text-[11px] font-bold px-3 py-1 rounded-full ${isFreeDelivery ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-900 text-white dark:bg-slate-800'}">
                ${isFreeDelivery ? '🎉 ফ্রি শিপিং প্রযোজ্য' : '🚚 দ্রুত ডেলিভারি'}
              </span>
            </div>

            <div>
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

            <div id="delivery-zone-summary-text" class="text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 rounded-xl border border-slate-200/70 dark:border-slate-700/70">
              ${escapeHtml(currentZoneSummary)}
            </div>
          </div>

          <!-- 3. Payment Method Selection -->
          <div class="co-card co-delay-3 space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5 flex-wrap gap-2">
              <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5">
                <span class="co-step-badge">৩</span>
                <span>পেমেন্ট পদ্ধতি</span>
              </h3>
              <span class="text-[11px] font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-1 rounded-full shadow-xs">
                ✨ অনলাইন পেমেন্টে ${onlineDiscPct}% ছাড়
              </span>
            </div>

            <!-- Payment Method Dropdown -->
            <div>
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
            <div id="payment-instruction-container" class="space-y-3 pt-1">
              ${activePaymentMethods.map(pm => {
                const code = mapPaymentCode(pm);
                const isSelected = currentPayment === code;
                const safeName = escapeHtml(pm.name || code);
                const safeInstr = pm.instruction ? escapeHtml(pm.instruction) : '';

                if (code === 'COD') {
                  return `
                    <div id="payment-panel-COD" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface text-xs space-y-2">
                      <div class="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                        <span>🚚</span>
                        <span>${safeName}</span>
                      </div>
                      <p class="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                        ${safeInstr || 'পণ্য হাতে পেয়ে দেখে ডেলিভারি ম্যানের কাছে মূল্য পরিশোধ করুন। কোনো প্রকার অগ্রিম পেমেন্ট বা TrxID-এর প্রয়োজন নেই।'}
                      </p>
                    </div>
                  `;
                }

                if (code === 'BKASH_PAYMENT' || String(pm.number || '').startsWith('http')) {
                  const payUrl = String(pm.number || 'https://shop.bkash.com/j-a-sagor-computer01581703822/paymentlink').trim();
                  return `
                    <div id="payment-panel-${escapeHtml(code)}" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface text-xs space-y-3">
                      <div class="flex items-center justify-between pb-1.5 flex-wrap gap-1.5">
                        <div class="flex items-center gap-2 font-bold text-pink-600 dark:text-pink-400 text-sm">
                          <span>💳</span>
                          <span>${safeName}</span>
                        </div>
                        <span class="text-[10px] font-bold bg-pink-100 dark:bg-pink-950 text-pink-700 dark:text-pink-300 px-2.5 py-0.5 rounded-md">${pm.discount || onlineDiscPct}% ছাড়</span>
                      </div>
                      <div class="space-y-2 text-center">
                        <a href="${escapeHtml(payUrl)}" target="_blank" rel="noopener noreferrer" class="co-anim-btn inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-gradient-to-r from-pink-600 to-rose-600 text-white font-black text-xs shadow-md">
                          <span>👉 অনলাইন পেমেন্ট গেটওয়ে ওপেন করুন (${safeName})</span>
                          <span class="co-arrow">↗</span>
                        </a>
                      </div>
                      <div class="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        ${safeInstr || 'পেমেন্ট সফল হওয়ার পর পাওয়া TrxID নিচের বক্সে লিখে অর্ডার কনফার্ম করুন।'}
                      </div>
                    </div>
                  `;
                }

                if (code === 'BANK') {
                  const accNum = String(pm.number || '20508070200030208').trim();
                  return `
                    <div id="payment-panel-BANK" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface text-xs space-y-3">
                      <div class="flex items-center justify-between pb-1.5 flex-wrap gap-1.5">
                        <div class="flex items-center gap-2 font-bold text-blue-600 dark:text-blue-400 text-sm">
                          <span>🏦</span>
                          <span>${safeName}</span>
                        </div>
                        <span class="text-[10px] font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 px-2.5 py-0.5 rounded-md">${pm.discount || onlineDiscPct}% ছাড়</span>
                      </div>
                      <div class="bg-white dark:bg-slate-900 rounded-xl p-3.5 border border-slate-200/80 dark:border-slate-700 space-y-1.5">
                        <div class="checkout-bank-grid">
                          <div class="checkout-bank-item">
                            <span class="checkout-bank-lbl">ব্যাংক / মেথড:</span>
                            <span class="checkout-bank-val">${safeName}</span>
                          </div>
                          <div class="checkout-bank-item bg-blue-50/70 dark:bg-slate-800/80 px-2.5 rounded-lg">
                            <span class="checkout-bank-lbl font-bold">একাউন্ট নম্বর:</span>
                            <div class="flex items-center gap-2 flex-wrap">
                              <span class="font-black font-mono text-blue-700 dark:text-blue-400 text-sm">${escapeHtml(accNum)}</span>
                              <button type="button" onclick="window.copyCheckoutText('${escapeHtml(accNum)}', this)" class="co-anim-btn px-3 py-1 rounded-lg bg-blue-600 text-white text-[10px] font-bold shadow-xs">
                                📋 কপি
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 pt-0.5">
                        ${safeInstr || 'টাকা পাঠিয়ে ডিপোজিট স্লিপ নম্বর বা TrxID নিচের বক্সে লিখুন।'}
                      </div>
                    </div>
                  `;
                }

                // Mobile Banking (bKash, Nagad, Rocket, or custom)
                const numbers = String(pm.number || '01879653143').split(/[,|/]/).map(s => s.trim()).filter(Boolean);
                return `
                  <div id="payment-panel-${escapeHtml(code)}" class="payment-method-panel ${isSelected ? '' : 'hidden'} pm-detail-surface text-xs space-y-3">
                    <div class="flex items-center justify-between pb-1.5 flex-wrap gap-1.5">
                      <div class="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                        <span>📱</span>
                        <span>${safeName} (${escapeHtml(pm.type || 'Personal')})</span>
                      </div>
                      <span class="text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 rounded-md">${pm.discount || onlineDiscPct}% ছাড়</span>
                    </div>
                    <div class="space-y-2">
                      ${numbers.map((num, nIdx) => `
                        <div class="pm-num-chip">
                          <div class="flex flex-col min-w-0">
                            <span class="text-[10px] text-slate-500 dark:text-slate-400">${safeName} নম্বর ${numbers.length > 1 ? (nIdx + 1) : ''}:</span>
                            <span class="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400 break-all">${escapeHtml(num)}</span>
                          </div>
                          <button type="button" onclick="window.copyCheckoutText('${escapeHtml(num.replace(/[^0-9]/g, ''))}', this)" class="co-anim-btn flex-shrink-0 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-xs">
                            📋 কপি
                          </button>
                        </div>
                      `).join('')}
                    </div>
                    <div class="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 pt-0.5">
                      ${safeInstr || 'টাকা পাঠানো শেষে পাওয়া TrxID নিচের বক্সে লিখুন।'}
                    </div>
                  </div>
                `;
              }).join('')}

              <!-- Transaction ID Input (Hidden for COD, visible for online payments) -->
              <div id="checkout-trxid-container" class="${currentPayment === 'COD' ? 'hidden' : ''} pt-2 space-y-1.5" style="${currentPayment === 'COD' ? 'display: none;' : 'display: block;'}">
                <label class="block font-bold text-slate-800 dark:text-slate-200 text-xs">
                  পেমেন্ট ট্রানজেকশন আইডি (TrxID) <span class="text-rose-500">*</span>
                </label>
                <input 
                  type="text" 
                  id="checkout-trxid" 
                  placeholder="যেমন: 9K2840FJA2" 
                  class="co-input font-mono uppercase"
                />
              </div>
            </div>
          </div>

        </div>

        <!-- Right Column: Order Summary with Product Images, Coupon & Animated Confirm Button -->
        <div class="space-y-5 lg:sticky lg:top-20 min-w-0">
          <div class="co-card co-delay-4 space-y-5">
            
            <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3.5 gap-2">
              <div class="flex items-center gap-2">
                <h3 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">অর্ডারের পণ্যসমূহ</h3>
                <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
                  ${totalUnits} টি
                </span>
              </div>
              <a href="/cart" class="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline flex-shrink-0">
                সম্পাদনা ✎
              </a>
            </div>

            <!-- Itemized Product List with Clear Thumbnails -->
            <div class="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto pr-1">
              ${items.map(it => {
                const imgSrc = it.thumbnail || it.image || FALLBACK_IMG;
                const itemName = escapeHtml(it.name || 'পণ্য');
                const lineTotal = Number(it.price || 0) * Number(it.quantity || 1);
                return `
                  <div class="co-item-row">
                    <div class="flex items-center gap-3 min-w-0">
                      <img
                        src="${escapeHtml(imgSrc)}"
                        alt="${itemName}"
                        loading="lazy"
                        onerror="this.onerror=null;this.src='${FALLBACK_IMG}'"
                        class="co-item-thumb"
                      />
                      <div class="min-w-0 space-y-1">
                        <div class="font-bold text-slate-900 dark:text-slate-100 text-xs sm:text-sm truncate">${itemName}</div>
                        <div class="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                          <span>পরিমাণ: <strong class="text-slate-700 dark:text-slate-200">${Number(it.quantity || 1)}</strong> × ${formatCurrency(it.price)}</span>
                          ${it.color ? `<span class="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-emerald-200 dark:border-emerald-800">🎨 ${escapeHtml(it.color)}</span>` : ''}
                          ${it.size ? `<span class="bg-teal-50 dark:bg-teal-950 text-teal-700 dark:text-teal-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-teal-200 dark:border-teal-800">📏 ${escapeHtml(it.size)}</span>` : ''}
                        </div>
                      </div>
                    </div>
                    <div class="font-black text-slate-900 dark:text-white flex-shrink-0 text-xs sm:text-sm font-mono">
                      ${formatCurrency(lineTotal)}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>

            <!-- Coupon / Promo Code Box -->
            <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <label class="block text-xs font-bold text-slate-700 dark:text-slate-300">
                🎟️ কুপন কোড (যদি থাকে):
              </label>
              <div class="flex gap-2">
                <input 
                  type="text" 
                  id="checkout-coupon-input" 
                  value="${escapeHtml(appliedCouponCode)}" 
                  placeholder="যেমন: DREAM10" 
                  class="co-input font-mono uppercase flex-1 !py-2.5 !px-3.5 text-xs"
                />
                <button 
                  type="button" 
                  onclick="window.applyCheckoutCouponCode()" 
                  class="co-anim-btn px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white font-bold text-xs shadow-sm flex-shrink-0"
                >
                  এপ্লাই
                </button>
              </div>
              <div id="checkout-coupon-msg" class="text-[11px] font-bold ${couponDiscount > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}">
                ${couponDiscount > 0
                  ? `✓ "${escapeHtml(appliedCouponCode)}" কুপনে ${formatCurrency(couponDiscount)} ছাড় যুক্ত হয়েছে!`
                  : (activeOffers.length > 0 ? `উপলব্ধ কুপন: ${activeOffers.slice(0, 2).map(o => escapeHtml(o.code)).join(', ')}` : '')}
              </div>
            </div>

            <!-- Price Breakdown Calculation -->
            <div class="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-4">
              <div class="flex justify-between items-center">
                <span>পণ্যের মূল্য:</span>
                <span id="summary-subtotal" class="font-bold text-slate-900 dark:text-white font-mono">${formatCurrency(subtotal)}</span>
              </div>

              <div class="flex justify-between items-center">
                <span>ডেলিভারি চার্জ:</span>
                <span id="summary-delivery-charge" class="font-bold text-slate-900 dark:text-white font-mono">
                  ${isFreeDelivery ? '<span class="text-emerald-600 dark:text-emerald-400 font-bold">ফ্রি (৳০)</span>' : formatCurrency(deliveryFee)}
                </span>
              </div>

              <div id="summary-online-discount-row" class="flex justify-between items-center text-emerald-600 dark:text-emerald-400 font-bold ${onlineDiscount > 0 ? '' : 'hidden'}">
                <span>অনলাইন পেমেন্ট ${onlineDiscPct}% ছাড়:</span>
                <span id="summary-online-discount-amount" class="font-mono">-${formatCurrency(onlineDiscount)}</span>
              </div>

              <div id="summary-coupon-discount-row" class="flex justify-between items-center text-amber-600 dark:text-amber-400 font-bold ${couponDiscount > 0 ? '' : 'hidden'}">
                <span>কুপন ডিসকাউন্ট:</span>
                <span id="summary-coupon-discount-amount" class="font-mono">-${formatCurrency(couponDiscount)}</span>
              </div>

              <div class="border-t border-slate-200 dark:border-slate-700 pt-3.5 flex justify-between items-baseline text-base font-black text-slate-900 dark:text-white">
                <span>সর্বমোট প্রদেয়:</span>
                <span id="summary-grand-total" class="text-emerald-600 dark:text-emerald-400 font-black text-xl sm:text-2xl font-mono">${formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <!-- Animated Order Submission Button -->
            <button 
              type="submit" 
              id="btn-confirm-order" 
              class="co-anim-btn w-full py-4 px-5 rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-600 text-white text-center text-sm sm:text-base font-black shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5"
            >
              <span>✓</span>
              <span id="btn-confirm-order-text">অর্ডার নিশ্চিত করুন (${formatCurrency(grandTotal)})</span>
              <span class="co-arrow">→</span>
            </button>

            <div class="flex items-center justify-center gap-4 pt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex-wrap">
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
