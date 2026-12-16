/**
 * DREAM CART BD — ORDER SUCCESS PAGE (OrderSuccessPage.js)
 * Implements user requirements:
 * - Live Admin Sync: Fetches latest order status from backend (1.8s timeout) with instant localStorage fallback + live refresh & auto-polling
 * - Modern card design with explicit generous padding/margins/gaps, entrance & pulse animations, and animated shimmer buttons
 * - High-contrast Light & Dark mode WhatsApp quick-confirm panel & spaced action toolbar
 * - Copyable Order ID, live 5-step status progress bar, and balanced responsive design for Mobile, Tablet, and Desktop
 * - Authentic White Paper Invoice Voucher & isolated @media print
 */

import { apiClient } from '../../api/client.js';
import { formatCurrency } from '../../utils/format.js';
import { escapeHtml } from '../../utils/security.js';
import { renderVoucher } from '../../components/Voucher.js';

if (typeof window !== 'undefined') {
  window.copyOrderSuccessId = function(orderId, btnEl) {
    if (!orderId) return;
    const markCopied = () => {
      if (btnEl) {
        const orig = btnEl.innerHTML;
        btnEl.innerHTML = '<span style="color:#059669;font-weight:800;">কপি হয়েছে ✓</span>';
        setTimeout(() => { btnEl.innerHTML = orig; }, 2000);
      }
      if (window.toast && window.toast.success) {
        window.toast.success(`অর্ডার আইডি #${orderId} কপি হয়েছে!`, 'কপি সম্পন্ন ✓');
      }
    };
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(orderId).then(markCopied).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = orderId;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        markCopied();
      } catch (e) {}
      document.body.removeChild(ta);
    }
  };

  window.refreshOrderSuccessStatus = async function(silent = false) {
    const btn = document.getElementById('btn-os-live-refresh');
    if (btn && !silent) {
      btn.disabled = true;
      btn.classList.add('is-spinning');
    }
    try {
      if (window.router && window.router.resolve) {
        await window.router.resolve();
      }
      if (!silent && window.toast && window.toast.info) {
        window.toast.info('সর্বশেষ অর্ডার স্ট্যাটাস আপডেট করা হয়েছে।', 'লাইভ আপডেট ✓');
      }
    } catch (e) {
    } finally {
      const btnAfter = document.getElementById('btn-os-live-refresh');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove('is-spinning');
      }
    }
  };
}

export async function renderOrderSuccessPage(orderId = "ORD-2609-8472") {
  let order = null;
  let isLiveSynced = false;
  const targetId = String(orderId || '').trim().toLowerCase();

  // 1. Try live backend first (capped at 1.8s) so Admin Panel updates show immediately
  try {
    const fetchPromise = apiClient.request("orders/get", { orderId: orderId });
    const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(null), 1800));
    const res = await Promise.race([fetchPromise, timeoutPromise]);
    if (res && res.data && (res.data.order_id || res.data.orderId || res.data.phone)) {
      order = res.data;
      isLiveSynced = true;
    }
  } catch (e) {}

  // 2. Fallback to localStorage cache (0ms) if live fetch returned nothing/timed out
  if (!order) {
    try {
      const localOrders = JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
      if (Array.isArray(localOrders) && localOrders.length > 0) {
        order = localOrders.find(o => {
          const oId = (o.order_id || o.orderId || '').toString().trim().toLowerCase();
          return oId === targetId;
        });
        if (!order && localOrders[0]) {
          const firstId = (localOrders[0].order_id || localOrders[0].orderId || '').toString().trim().toLowerCase();
          if (firstId === targetId) order = localOrders[0];
        }
      }
    } catch (e) {}
  }

  // 3. Fallback default order data if network/storage is empty
  if (!order) {
    order = {
      order_id: orderId,
      customer_name: "সম্মানিত গ্রাহক",
      phone: "01700000000",
      address: "বাংলাদেশ",
      payment_method: "Cash On Delivery (COD)",
      payment_status: "COD",
      order_status: "Order Placed",
      total_amount: 0,
      date: new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }),
      items: []
    };
  }

  // Setup automatic live polling every 20s while viewing Order Success page
  if (typeof window !== 'undefined') {
    if (window.__dcbdOsPollTimer) {
      clearInterval(window.__dcbdOsPollTimer);
      window.__dcbdOsPollTimer = null;
    }
    window.__dcbdOsPollTimer = setInterval(() => {
      const path = window.location ? window.location.pathname : '';
      if (!path.includes('/order-success')) {
        clearInterval(window.__dcbdOsPollTimer);
        window.__dcbdOsPollTimer = null;
        return;
      }
      if (window.refreshOrderSuccessStatus) {
        window.refreshOrderSuccessStatus(true);
      }
    }, 20000);
  }

  const items = Array.isArray(order.items) && order.items.length > 0 ? order.items : (
    order.products ? [{
      name: order.products,
      sku: order.color ? `${order.color} / ${order.size || 'Std'}` : "DCBD-ITEM",
      quantity: order.quantity || 1,
      price: order.total_amount || 0
    }] : []
  );

  const subtotal = items.reduce((s, it) => s + (Number(it.price) * Number(it.quantity || 1)), 0);
  const totalAmount = Number(order.total_amount !== undefined ? order.total_amount : subtotal);
  const deliveryFee = order.delivery_fee !== undefined
    ? Number(order.delivery_fee)
    : (order.delivery_charge !== undefined
        ? Number(order.delivery_charge)
        : (subtotal >= 2000 ? 0 : Math.max(0, totalAmount - subtotal)));

  const displayOrderId = order.order_id || order.orderId || orderId;
  try {
    if (typeof window !== 'undefined' && window.__dcbdTrackAdEvent && totalAmount > 0 && !window.__dcbdOsPurchaseTracked) {
      window.__dcbdOsPurchaseTracked = displayOrderId;
      window.__dcbdTrackAdEvent('Purchase', {
        ...order,
        order_id: displayOrderId,
        total_amount: totalAmount,
        items: items
      });
    }
  } catch (e) {}

  const dateStr = order.date || new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" });
  const status = String(order.order_status || order.status || 'Order Placed').trim();
  const statusLower = status.toLowerCase();
  const isCancelled = ["cancelled", "canceled", "বাতিল", "rejected", "returned"].some(c => statusLower.includes(c));
  const isDelivered = statusLower.includes("deliver") || statusLower.includes("completed") || statusLower.includes("সম্পন্ন");
  const isInTransit = statusLower.includes("transit") || statusLower.includes("shipped") || statusLower.includes("courier") || statusLower.includes("hub") || statusLower.includes("out for");
  const isConfirmed = statusLower.includes("confirm") || statusLower.includes("pack") || statusLower.includes("process") || statusLower.includes("ready");

  const s2Keys = ["confirmed", "processing", "packing", "packed", "ready", "shipped", "transit", "hub", "out for delivery", "delivered", "completed", "কনফার্মড", "প্রসেসিং", "প্যাকিং"];
  const s3Keys = ["shipped", "transit", "hub", "courier", "out for delivery", "delivered", "completed", "অন ট্রানজিট", "কুরিয়ার"];
  const s4Keys = ["out for delivery", "rider", "delivered", "completed", "রাইডার পথে"];
  const s5Keys = ["delivered", "completed", "ডেলিভারি সম্পন্ন"];

  const steps = [
    { label: "অর্ডার গ্রহণ", active: !isCancelled },
    { label: "নিশ্চিত ও প্যাকিং", active: !isCancelled && s2Keys.some(s => statusLower.includes(s)) },
    { label: "কুরিয়ারে হস্তান্তর", active: !isCancelled && s3Keys.some(s => statusLower.includes(s)) },
    { label: "রাইডার পথে", active: !isCancelled && s4Keys.some(s => statusLower.includes(s)) },
    { label: "ডেলিভারি সম্পন্ন", active: !isCancelled && s5Keys.some(s => statusLower.includes(s)) }
  ];
  const activeCount = steps.filter(s => s.active).length;
  const progressPercent = activeCount > 1 ? Math.min(100, Math.round(((activeCount - 1) / (steps.length - 1)) * 100)) : 0;
  const lastSyncTime = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });

  const waReminder1 = `https://wa.me/8801581703822?text=${encodeURIComponent(`Hello Dream Cart BD, I placed order ${displayOrderId} (${formatCurrency(totalAmount)}). Please confirm shipment.`)}`;
  const waReminder2 = `https://wa.me/8801818273838?text=${encodeURIComponent(`Hello Dream Cart BD, I placed order ${displayOrderId} (${formatCurrency(totalAmount)}). Please confirm shipment.`)}`;

  return `
    <style id="dc-order-success-styles">
      .os-wrapper,
      .os-wrapper * {
        box-sizing: border-box;
      }
      .os-wrapper {
        max-width: 960px;
        width: 100%;
        margin: 0 auto;
        padding: 18px 14px 80px;
        display: flex;
        flex-direction: column;
        gap: 24px;
        overflow-x: hidden;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      }
      @media (min-width: 640px) {
        .os-wrapper {
          padding: 30px 22px 92px;
          gap: 28px;
        }
      }

      @keyframes osFadeUp {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes osCheckPop {
        0% { transform: scale(0.5); opacity: 0; }
        70% { transform: scale(1.12); opacity: 1; }
        100% { transform: scale(1); opacity: 1; }
      }
      @keyframes osRingPulse {
        0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.45); }
        70% { box-shadow: 0 0 0 14px rgba(16, 185, 129, 0); }
        100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }
      @keyframes osLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.82); }
      }
      @keyframes osBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes osSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .os-spin-icon {
        display: inline-block;
        animation: osSpin 0.8s linear infinite;
      }

      .os-anim-in {
        animation: osFadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .os-delay-1 { animation-delay: 0.08s; }
      .os-delay-2 { animation-delay: 0.14s; }

      .os-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 52%, #ffffff 100%);
        color: #0f172a;
        border: 1.5px solid #a7f3d0;
        border-radius: 26px;
        padding: 28px 18px;
        box-shadow: 0 14px 36px -14px rgba(16, 185, 129, 0.25);
        display: flex;
        flex-direction: column;
        gap: 24px;
        text-align: center;
      }
      @media (min-width: 640px) {
        .os-hero-card {
          padding: 38px 34px;
          gap: 28px;
        }
      }
      .dark .os-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.45) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%) !important;
        color: #f8fafc !important;
        border-color: rgba(16, 185, 129, 0.32) !important;
        box-shadow: 0 14px 36px -12px rgba(0, 0, 0, 0.5) !important;
      }

      .os-hero-head {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }

      .os-check-circle {
        width: 72px;
        height: 72px;
        border-radius: 50%;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 6px;
        font-size: 34px;
        font-weight: 900;
        animation: osCheckPop 0.55s cubic-bezier(0.16, 1, 0.3, 1) both, osRingPulse 2.2s infinite 0.5s;
      }

      .os-hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 16px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.34);
        color: #065f46;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.03em;
      }
      .dark .os-hero-badge {
        color: #6ee7b7 !important;
        background: rgba(16, 185, 129, 0.16) !important;
      }

      .os-hero-title {
        margin: 0;
        font-size: 1.5rem;
        line-height: 1.25;
        font-weight: 900;
        color: #0f172a;
      }
      @media (min-width: 640px) {
        .os-hero-title {
          font-size: 1.95rem;
        }
      }
      .dark .os-hero-title {
        color: #ffffff !important;
      }

      .os-order-id-row {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 4px;
      }
      .os-order-id-chip {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 900;
        font-size: 1rem;
        color: #047857;
        background: #ffffff;
        padding: 7px 14px;
        border-radius: 12px;
        border: 1px solid #a7f3d0;
      }
      .dark .os-order-id-chip {
        background: #1e293b !important;
        color: #34d399 !important;
        border-color: rgba(16, 185, 129, 0.35) !important;
      }
      .os-copy-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 11px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 0.2s ease, transform 0.2s ease;
      }
      .os-copy-btn:hover {
        border-color: #10b981;
        transform: translateY(-1px);
      }
      .dark .os-copy-btn {
        background: #1e293b !important;
        border-color: #334155 !important;
        color: #e2e8f0 !important;
      }

      .os-summary-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (min-width: 768px) {
        .os-summary-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
      }
      .os-mini-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 15px 16px;
        text-align: left;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .dark .os-mini-card {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
      }

      /* WhatsApp Quick Confirm Panel */
      .os-wa-box {
        width: 100%;
        max-width: 640px;
        margin: 0 auto;
        padding: 18px 16px;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.92);
        border: 1px solid #a7f3d0;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      @media (min-width: 640px) {
        .os-wa-box {
          padding: 20px 24px;
          gap: 16px;
        }
      }
      .dark .os-wa-box {
        background: rgba(15, 23, 42, 0.85) !important;
        border-color: rgba(16, 185, 129, 0.32) !important;
      }
      .os-wa-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }
      @media (min-width: 640px) {
        .os-wa-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
      }

      /* Bottom Action Toolbar */
      .os-actions-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding-top: 4px;
      }

      .os-card {
        background-color: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-radius: 22px;
        padding: 20px;
        box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.06);
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 640px) {
        .os-card {
          padding: 24px 28px;
        }
      }
      .dark .os-card {
        background-color: #0f172a !important;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.08) !important;
      }

      /* 5-Step Responsive Progress Row */
      .os-steps-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 560px) {
        .os-steps-grid {
          grid-template-columns: minmax(0, 1fr);
          gap: 10px;
        }
      }
      .os-step-pill {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 9px 11px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 700;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #64748b;
      }
      .os-step-pill.is-done {
        background: #ecfdf5;
        border-color: #a7f3d0;
        color: #047857;
      }
      .os-step-pill.is-current {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        border-color: #059669;
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
      }
      .dark .os-step-pill {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
        color: #94a3b8;
      }
      .dark .os-step-pill.is-done {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.35);
        color: #6ee7b7;
      }

      /* Animated Shimmer Buttons */
      .os-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 44px;
        padding: 12px 22px;
        border-radius: 14px;
        font-size: 13px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease;
      }
      @media (max-width: 520px) {
        .os-actions-bar .os-anim-btn {
          width: 100%;
        }
      }
      .os-anim-btn::after {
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
      .os-anim-btn:hover::after {
        animation: osBtnShine 0.75s ease forwards;
      }
      .os-anim-btn:hover {
        transform: translateY(-2px);
      }
      .os-anim-btn:active {
        transform: scale(0.98);
      }

      .os-btn-primary {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.55);
      }
      .os-btn-wa {
        background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 20px -6px rgba(37, 211, 102, 0.45);
      }
      .os-btn-outline {
        background: #ffffff;
        color: #0f172a !important;
        border: 1.5px solid #cbd5e1;
      }
      .os-btn-outline:hover {
        border-color: #10b981;
        color: #047857 !important;
      }
      .dark .os-btn-outline {
        background: #1e293b !important;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.16) !important;
      }
      .os-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .os-anim-btn:hover .os-btn-arrow {
        transform: translateX(4px);
      }

      /* VOUCHER CARD STYLING */
      .voucher-paper-container {
        background-color: #ffffff !important;
        color: #0f172a !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 18px !important;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08) !important;
        position: relative !important;
        overflow: hidden !important;
      }
      .voucher-paper-container * {
        color: inherit;
      }

      @media print {
        header, footer, nav, #header-mount, #footer-mount, #mobilenav-mount, #floatingactions-mount, #cartdrawer-mount, #fraudmodal-mount, .print-hide {
          display: none !important;
        }
        body, #app-content {
          background: #ffffff !important;
          color: #000000 !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        #order-success-top-banner,
        #os-live-status-card {
          display: none !important;
        }
        #voucher-container-wrapper {
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        #official-invoice-voucher {
          display: block !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 20px !important;
          background: #ffffff !important;
          color: #000000 !important;
          border: 1px solid #cbd5e1 !important;
          box-shadow: none !important;
        }
      }
    </style>

    <div class="os-wrapper">

      <!-- Top Success Announcement Card -->
      <div id="order-success-top-banner" class="os-hero-card os-anim-in print-hide">
        <div class="os-hero-head">
          <div class="os-check-circle">✓</div>
          <span class="os-hero-badge">
            অর্ডার সফলভাবে সম্পন্ন হয়েছে
          </span>
          <h1 class="os-hero-title">
            ধন্যবাদ! আপনার অর্ডারটি গৃহীত হয়েছে
          </h1>
          <div class="os-order-id-row">
            <span class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-semibold">অর্ডার আইডি:</span>
            <strong class="os-order-id-chip">#${escapeHtml(displayOrderId)}</strong>
            <button type="button" onclick="window.copyOrderSuccessId('${escapeHtml(displayOrderId)}', this)" class="os-copy-btn">
              📋 কপি
            </button>
          </div>
        </div>

        <!-- 4 Mini Info Cards -->
        <div class="os-summary-grid">
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">গ্রাহক</div>
            <div class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(order.customer_name || 'সম্মানিত গ্রাহক')}</div>
          </div>
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">মোবাইল</div>
            <div class="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(order.phone || '')}</div>
          </div>
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">পেমেন্ট</div>
            <div class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(order.payment_method || 'COD')}</div>
          </div>
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">সর্বমোট মূল্য</div>
            <div class="text-sm sm:text-base font-mono font-black text-emerald-600 dark:text-emerald-400">${formatCurrency(totalAmount)}</div>
          </div>
        </div>

        <!-- WhatsApp Quick Confirm Panel -->
        <div class="os-wa-box">
          <div class="text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-2 flex-wrap">
            <span>💬</span>
            <span>দ্রুত কনফার্মেশন ও ডেলিভারির জন্য হোয়াটসঅ্যাপে মেসেজ পাঠান:</span>
          </div>
          <div class="os-wa-grid">
            <a href="${waReminder1}" target="_blank" rel="noopener noreferrer" class="os-anim-btn os-btn-wa">
              <span>💬 WhatsApp 1: 01581703822</span>
              <span class="os-btn-arrow">→</span>
            </a>
            <a href="${waReminder2}" target="_blank" rel="noopener noreferrer" class="os-anim-btn os-btn-outline">
              <span>💬 WhatsApp 2: 01818273838</span>
            </a>
          </div>
        </div>

        <!-- Animated Action Toolbar -->
        <div class="os-actions-bar">
          <button
            type="button"
            class="os-anim-btn os-btn-primary"
            onclick="window.printVoucherOnly ? window.printVoucherOnly() : window.print()"
          >
            <span>🖨️</span>
            <span>ভাউচার প্রিন্ট / ডাউনলোড</span>
          </button>
          <a href="/track?orderId=${encodeURIComponent(displayOrderId)}" class="os-anim-btn os-btn-outline">
            <span>🚚</span>
            <span>পার্সেল ট্র্যাক করুন</span>
            <span class="os-btn-arrow">→</span>
          </a>
          <a href="/products" class="os-anim-btn os-btn-outline">
            <span>🛍️</span>
            <span>আরও শপিং করুন</span>
          </a>
        </div>
      </div>

      <!-- Live Order Status Card (Synced with Admin Panel) -->
      <div id="os-live-status-card" class="os-card os-anim-in os-delay-1 print-hide">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div class="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span style="width:8px;height:8px;border-radius:50%;background:${isCancelled ? '#e11d48' : '#10b981'};animation:osLiveDot 1.6s infinite;"></span>
              <span>অর্ডার লাইভ স্ট্যাটাস (এডমিন সিঙ্কড)</span>
            </div>
            <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">
              সর্বশেষ আপডেট: <strong>${escapeHtml(lastSyncTime)}</strong> ${isLiveSynced ? '<span class="text-emerald-600 dark:text-emerald-400 font-bold">(লাইভ)</span>' : ''} • কুরিয়ার: <strong>${escapeHtml(order.courier || 'Steadfast / Pathao')}</strong>
            </div>
          </div>

          <div class="flex items-center gap-2.5 flex-wrap">
            <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black uppercase ${
              isCancelled ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300' :
              isDelivered ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300' :
              isInTransit ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300' :
              isConfirmed ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300' :
              'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
            }">
              <span>${escapeHtml(status)}</span>
            </span>
            <button
              type="button"
              id="btn-os-live-refresh"
              onclick="window.refreshOrderSuccessStatus(false)"
              class="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
            >
              <span class="os-spin-icon">↻</span> রিফ্রেশ
            </button>
          </div>
        </div>

        ${isCancelled ? `
          <div class="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs font-bold">
            ⚠️ এই অর্ডারটি বাতিল করা হয়েছে। প্রয়োজনে হটলাইন: 01581703822
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
              <span>অগ্রগতি</span>
              <span class="text-emerald-600 dark:text-emerald-400 font-mono">${progressPercent}%</span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500" style="width: ${progressPercent}%;"></div>
            </div>
            <div class="os-steps-grid">
              ${steps.map((st, idx) => {
                const isCurrent = st.active && (!steps[idx + 1] || !steps[idx + 1].active);
                const cls = isCurrent ? 'is-current' : (st.active ? 'is-done' : '');
                return `
                  <div class="os-step-pill ${cls}">
                    <span>${st.active ? '✓' : (idx + 1)}</span>
                    <span class="truncate">${st.label}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `}
      </div>

      <!-- Official Digital Voucher Container (Prints Exclusively) -->
      <div id="voucher-container-wrapper" class="os-anim-in os-delay-2" style="display:flex;flex-direction:column;gap:14px;">
        <div class="text-center print-hide">
          <span class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            অফিশিয়াল ডিজিটাল ইনভয়েস ভাউচার
          </span>
        </div>

        <div class="overflow-x-auto">
          ${renderVoucher(order, { items, subtotal, deliveryFee, totalAmount, displayOrderId, dateStr })}
        </div>
      </div>

    </div>
  `;
}/**
 * DREAM CART BD — ORDER SUCCESS PAGE (OrderSuccessPage.js)
 * Implements user requirements:
 * - Live Admin Sync: Fetches latest order status from backend (1.8s timeout) with instant localStorage fallback + live refresh & auto-polling
 * - Modern card design with explicit generous padding/margins/gaps, entrance & pulse animations, and animated shimmer buttons
 * - High-contrast Light & Dark mode WhatsApp quick-confirm panel & spaced action toolbar
 * - Copyable Order ID, live 5-step status progress bar, and balanced responsive design for Mobile, Tablet, and Desktop
 * - Authentic White Paper Invoice Voucher & isolated @media print
 */

import { apiClient } from '../../api/client.js';
import { formatCurrency } from '../../utils/format.js';
import { escapeHtml } from '../../utils/security.js';
import { renderVoucher } from '../../components/Voucher.js';

if (typeof window !== 'undefined') {
  window.copyOrderSuccessId = function(orderId, btnEl) {
    if (!orderId) return;
    const markCopied = () => {
      if (btnEl) {
        const orig = btnEl.innerHTML;
        btnEl.innerHTML = '<span style="color:#059669;font-weight:800;">কপি হয়েছে ✓</span>';
        setTimeout(() => { btnEl.innerHTML = orig; }, 2000);
      }
      if (window.toast && window.toast.success) {
        window.toast.success(`অর্ডার আইডি #${orderId} কপি হয়েছে!`, 'কপি সম্পন্ন ✓');
      }
    };
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(orderId).then(markCopied).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = orderId;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        markCopied();
      } catch (e) {}
      document.body.removeChild(ta);
    }
  };

  window.refreshOrderSuccessStatus = async function(silent = false) {
    const btn = document.getElementById('btn-os-live-refresh');
    if (btn && !silent) {
      btn.disabled = true;
      btn.classList.add('is-spinning');
    }
    try {
      if (window.router && window.router.resolve) {
        await window.router.resolve();
      }
      if (!silent && window.toast && window.toast.info) {
        window.toast.info('সর্বশেষ অর্ডার স্ট্যাটাস আপডেট করা হয়েছে।', 'লাইভ আপডেট ✓');
      }
    } catch (e) {
    } finally {
      const btnAfter = document.getElementById('btn-os-live-refresh');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove('is-spinning');
      }
    }
  };
}

export async function renderOrderSuccessPage(orderId = "ORD-2609-8472") {
  let order = null;
  let isLiveSynced = false;
  const targetId = String(orderId || '').trim().toLowerCase();

  // 1. Try live backend first (capped at 1.8s) so Admin Panel updates show immediately
  try {
    const fetchPromise = apiClient.request("orders/get", { orderId: orderId });
    const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(null), 1800));
    const res = await Promise.race([fetchPromise, timeoutPromise]);
    if (res && res.data && (res.data.order_id || res.data.orderId || res.data.phone)) {
      order = res.data;
      isLiveSynced = true;
    }
  } catch (e) {}

  // 2. Fallback to localStorage cache (0ms) if live fetch returned nothing/timed out
  if (!order) {
    try {
      const localOrders = JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
      if (Array.isArray(localOrders) && localOrders.length > 0) {
        order = localOrders.find(o => {
          const oId = (o.order_id || o.orderId || '').toString().trim().toLowerCase();
          return oId === targetId;
        });
        if (!order && localOrders[0]) {
          const firstId = (localOrders[0].order_id || localOrders[0].orderId || '').toString().trim().toLowerCase();
          if (firstId === targetId) order = localOrders[0];
        }
      }
    } catch (e) {}
  }

  // 3. Fallback default order data if network/storage is empty
  if (!order) {
    order = {
      order_id: orderId,
      customer_name: "সম্মানিত গ্রাহক",
      phone: "01700000000",
      address: "বাংলাদেশ",
      payment_method: "Cash On Delivery (COD)",
      payment_status: "COD",
      order_status: "Order Placed",
      total_amount: 0,
      date: new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }),
      items: []
    };
  }

  // Setup automatic live polling every 20s while viewing Order Success page
  if (typeof window !== 'undefined') {
    if (window.__dcbdOsPollTimer) {
      clearInterval(window.__dcbdOsPollTimer);
      window.__dcbdOsPollTimer = null;
    }
    window.__dcbdOsPollTimer = setInterval(() => {
      const path = window.location ? window.location.pathname : '';
      if (!path.includes('/order-success')) {
        clearInterval(window.__dcbdOsPollTimer);
        window.__dcbdOsPollTimer = null;
        return;
      }
      if (window.refreshOrderSuccessStatus) {
        window.refreshOrderSuccessStatus(true);
      }
    }, 20000);
  }

  const items = Array.isArray(order.items) && order.items.length > 0 ? order.items : (
    order.products ? [{
      name: order.products,
      sku: order.color ? `${order.color} / ${order.size || 'Std'}` : "DCBD-ITEM",
      quantity: order.quantity || 1,
      price: order.total_amount || 0
    }] : []
  );

  const subtotal = items.reduce((s, it) => s + (Number(it.price) * Number(it.quantity || 1)), 0);
  const totalAmount = Number(order.total_amount !== undefined ? order.total_amount : subtotal);
  const deliveryFee = order.delivery_fee !== undefined
    ? Number(order.delivery_fee)
    : (order.delivery_charge !== undefined
        ? Number(order.delivery_charge)
        : (subtotal >= 2000 ? 0 : Math.max(0, totalAmount - subtotal)));

  const displayOrderId = order.order_id || order.orderId || orderId;
  try {
    if (typeof window !== 'undefined' && window.__dcbdTrackAdEvent && totalAmount > 0 && !window.__dcbdOsPurchaseTracked) {
      window.__dcbdOsPurchaseTracked = displayOrderId;
      window.__dcbdTrackAdEvent('Purchase', {
        ...order,
        order_id: displayOrderId,
        total_amount: totalAmount,
        items: items
      });
    }
  } catch (e) {}

  const dateStr = order.date || new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" });
  const status = String(order.order_status || order.status || 'Order Placed').trim();
  const statusLower = status.toLowerCase();
  const isCancelled = ["cancelled", "canceled", "বাতিল", "rejected", "returned"].some(c => statusLower.includes(c));
  const isDelivered = statusLower.includes("deliver") || statusLower.includes("completed") || statusLower.includes("সম্পন্ন");
  const isInTransit = statusLower.includes("transit") || statusLower.includes("shipped") || statusLower.includes("courier") || statusLower.includes("hub") || statusLower.includes("out for");
  const isConfirmed = statusLower.includes("confirm") || statusLower.includes("pack") || statusLower.includes("process") || statusLower.includes("ready");

  const s2Keys = ["confirmed", "processing", "packing", "packed", "ready", "shipped", "transit", "hub", "out for delivery", "delivered", "completed", "কনফার্মড", "প্রসেসিং", "প্যাকিং"];
  const s3Keys = ["shipped", "transit", "hub", "courier", "out for delivery", "delivered", "completed", "অন ট্রানজিট", "কুরিয়ার"];
  const s4Keys = ["out for delivery", "rider", "delivered", "completed", "রাইডার পথে"];
  const s5Keys = ["delivered", "completed", "ডেলিভারি সম্পন্ন"];

  const steps = [
    { label: "অর্ডার গ্রহণ", active: !isCancelled },
    { label: "নিশ্চিত ও প্যাকিং", active: !isCancelled && s2Keys.some(s => statusLower.includes(s)) },
    { label: "কুরিয়ারে হস্তান্তর", active: !isCancelled && s3Keys.some(s => statusLower.includes(s)) },
    { label: "রাইডার পথে", active: !isCancelled && s4Keys.some(s => statusLower.includes(s)) },
    { label: "ডেলিভারি সম্পন্ন", active: !isCancelled && s5Keys.some(s => statusLower.includes(s)) }
  ];
  const activeCount = steps.filter(s => s.active).length;
  const progressPercent = activeCount > 1 ? Math.min(100, Math.round(((activeCount - 1) / (steps.length - 1)) * 100)) : 0;
  const lastSyncTime = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });

  const waReminder1 = `https://wa.me/8801581703822?text=${encodeURIComponent(`Hello Dream Cart BD, I placed order ${displayOrderId} (${formatCurrency(totalAmount)}). Please confirm shipment.`)}`;
  const waReminder2 = `https://wa.me/8801818273838?text=${encodeURIComponent(`Hello Dream Cart BD, I placed order ${displayOrderId} (${formatCurrency(totalAmount)}). Please confirm shipment.`)}`;

  return `
    <style id="dc-order-success-styles">
      .os-wrapper,
      .os-wrapper * {
        box-sizing: border-box;
      }
      .os-wrapper {
        max-width: 960px;
        width: 100%;
        margin: 0 auto;
        padding: 18px 14px 80px;
        display: flex;
        flex-direction: column;
        gap: 24px;
        overflow-x: hidden;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      }
      @media (min-width: 640px) {
        .os-wrapper {
          padding: 30px 22px 92px;
          gap: 28px;
        }
      }

      @keyframes osFadeUp {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes osCheckPop {
        0% { transform: scale(0.5); opacity: 0; }
        70% { transform: scale(1.12); opacity: 1; }
        100% { transform: scale(1); opacity: 1; }
      }
      @keyframes osRingPulse {
        0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.45); }
        70% { box-shadow: 0 0 0 14px rgba(16, 185, 129, 0); }
        100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }
      @keyframes osLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.82); }
      }
      @keyframes osBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes osSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .os-spin-icon {
        display: inline-block;
        animation: osSpin 0.8s linear infinite;
      }

      .os-anim-in {
        animation: osFadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .os-delay-1 { animation-delay: 0.08s; }
      .os-delay-2 { animation-delay: 0.14s; }

      .os-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 52%, #ffffff 100%);
        color: #0f172a;
        border: 1.5px solid #a7f3d0;
        border-radius: 26px;
        padding: 28px 18px;
        box-shadow: 0 14px 36px -14px rgba(16, 185, 129, 0.25);
        display: flex;
        flex-direction: column;
        gap: 24px;
        text-align: center;
      }
      @media (min-width: 640px) {
        .os-hero-card {
          padding: 38px 34px;
          gap: 28px;
        }
      }
      .dark .os-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.45) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%) !important;
        color: #f8fafc !important;
        border-color: rgba(16, 185, 129, 0.32) !important;
        box-shadow: 0 14px 36px -12px rgba(0, 0, 0, 0.5) !important;
      }

      .os-hero-head {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }

      .os-check-circle {
        width: 72px;
        height: 72px;
        border-radius: 50%;
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 6px;
        font-size: 34px;
        font-weight: 900;
        animation: osCheckPop 0.55s cubic-bezier(0.16, 1, 0.3, 1) both, osRingPulse 2.2s infinite 0.5s;
      }

      .os-hero-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 6px 16px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.34);
        color: #065f46;
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.03em;
      }
      .dark .os-hero-badge {
        color: #6ee7b7 !important;
        background: rgba(16, 185, 129, 0.16) !important;
      }

      .os-hero-title {
        margin: 0;
        font-size: 1.5rem;
        line-height: 1.25;
        font-weight: 900;
        color: #0f172a;
      }
      @media (min-width: 640px) {
        .os-hero-title {
          font-size: 1.95rem;
        }
      }
      .dark .os-hero-title {
        color: #ffffff !important;
      }

      .os-order-id-row {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-wrap: wrap;
        gap: 10px;
        margin-top: 4px;
      }
      .os-order-id-chip {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 900;
        font-size: 1rem;
        color: #047857;
        background: #ffffff;
        padding: 7px 14px;
        border-radius: 12px;
        border: 1px solid #a7f3d0;
      }
      .dark .os-order-id-chip {
        background: #1e293b !important;
        color: #34d399 !important;
        border-color: rgba(16, 185, 129, 0.35) !important;
      }
      .os-copy-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 11px;
        background: #ffffff;
        border: 1px solid #cbd5e1;
        color: #334155;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
        transition: border-color 0.2s ease, transform 0.2s ease;
      }
      .os-copy-btn:hover {
        border-color: #10b981;
        transform: translateY(-1px);
      }
      .dark .os-copy-btn {
        background: #1e293b !important;
        border-color: #334155 !important;
        color: #e2e8f0 !important;
      }

      .os-summary-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
      @media (min-width: 768px) {
        .os-summary-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 16px;
        }
      }
      .os-mini-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 15px 16px;
        text-align: left;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .dark .os-mini-card {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
      }

      /* WhatsApp Quick Confirm Panel */
      .os-wa-box {
        width: 100%;
        max-width: 640px;
        margin: 0 auto;
        padding: 18px 16px;
        border-radius: 18px;
        background: rgba(255, 255, 255, 0.92);
        border: 1px solid #a7f3d0;
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      @media (min-width: 640px) {
        .os-wa-box {
          padding: 20px 24px;
          gap: 16px;
        }
      }
      .dark .os-wa-box {
        background: rgba(15, 23, 42, 0.85) !important;
        border-color: rgba(16, 185, 129, 0.32) !important;
      }
      .os-wa-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }
      @media (min-width: 640px) {
        .os-wa-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
      }

      /* Bottom Action Toolbar */
      .os-actions-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 14px;
        padding-top: 4px;
      }

      .os-card {
        background-color: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-radius: 22px;
        padding: 20px;
        box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.06);
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 18px;
      }
      @media (min-width: 640px) {
        .os-card {
          padding: 24px 28px;
        }
      }
      .dark .os-card {
        background-color: #0f172a !important;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.08) !important;
      }

      /* 5-Step Responsive Progress Row */
      .os-steps-grid {
        display: grid;
        grid-template-columns: repeat(5, minmax(0, 1fr));
        gap: 8px;
      }
      @media (max-width: 560px) {
        .os-steps-grid {
          grid-template-columns: minmax(0, 1fr);
          gap: 10px;
        }
      }
      .os-step-pill {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 9px 11px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 700;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #64748b;
      }
      .os-step-pill.is-done {
        background: #ecfdf5;
        border-color: #a7f3d0;
        color: #047857;
      }
      .os-step-pill.is-current {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        border-color: #059669;
        color: #ffffff;
        box-shadow: 0 4px 12px rgba(16, 185, 129, 0.35);
      }
      .dark .os-step-pill {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
        color: #94a3b8;
      }
      .dark .os-step-pill.is-done {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.35);
        color: #6ee7b7;
      }

      /* Animated Shimmer Buttons */
      .os-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        min-height: 44px;
        padding: 12px 22px;
        border-radius: 14px;
        font-size: 13px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease;
      }
      @media (max-width: 520px) {
        .os-actions-bar .os-anim-btn {
          width: 100%;
        }
      }
      .os-anim-btn::after {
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
      .os-anim-btn:hover::after {
        animation: osBtnShine 0.75s ease forwards;
      }
      .os-anim-btn:hover {
        transform: translateY(-2px);
      }
      .os-anim-btn:active {
        transform: scale(0.98);
      }

      .os-btn-primary {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.55);
      }
      .os-btn-wa {
        background: linear-gradient(135deg, #25D366 0%, #128C7E 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 20px -6px rgba(37, 211, 102, 0.45);
      }
      .os-btn-outline {
        background: #ffffff;
        color: #0f172a !important;
        border: 1.5px solid #cbd5e1;
      }
      .os-btn-outline:hover {
        border-color: #10b981;
        color: #047857 !important;
      }
      .dark .os-btn-outline {
        background: #1e293b !important;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.16) !important;
      }
      .os-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .os-anim-btn:hover .os-btn-arrow {
        transform: translateX(4px);
      }

      /* VOUCHER CARD STYLING */
      .voucher-paper-container {
        background-color: #ffffff !important;
        color: #0f172a !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 18px !important;
        box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08) !important;
        position: relative !important;
        overflow: hidden !important;
      }
      .voucher-paper-container * {
        color: inherit;
      }

      @media print {
        header, footer, nav, #header-mount, #footer-mount, #mobilenav-mount, #floatingactions-mount, #cartdrawer-mount, #fraudmodal-mount, .print-hide {
          display: none !important;
        }
        body, #app-content {
          background: #ffffff !important;
          color: #000000 !important;
          padding: 0 !important;
          margin: 0 !important;
        }
        #order-success-top-banner,
        #os-live-status-card {
          display: none !important;
        }
        #voucher-container-wrapper {
          width: 100% !important;
          margin: 0 !important;
          padding: 0 !important;
        }
        #official-invoice-voucher {
          display: block !important;
          width: 100% !important;
          max-width: 100% !important;
          margin: 0 !important;
          padding: 20px !important;
          background: #ffffff !important;
          color: #000000 !important;
          border: 1px solid #cbd5e1 !important;
          box-shadow: none !important;
        }
      }
    </style>

    <div class="os-wrapper">

      <!-- Top Success Announcement Card -->
      <div id="order-success-top-banner" class="os-hero-card os-anim-in print-hide">
        <div class="os-hero-head">
          <div class="os-check-circle">✓</div>
          <span class="os-hero-badge">
            অর্ডার সফলভাবে সম্পন্ন হয়েছে
          </span>
          <h1 class="os-hero-title">
            ধন্যবাদ! আপনার অর্ডারটি গৃহীত হয়েছে
          </h1>
          <div class="os-order-id-row">
            <span class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-semibold">অর্ডার আইডি:</span>
            <strong class="os-order-id-chip">#${escapeHtml(displayOrderId)}</strong>
            <button type="button" onclick="window.copyOrderSuccessId('${escapeHtml(displayOrderId)}', this)" class="os-copy-btn">
              📋 কপি
            </button>
          </div>
        </div>

        <!-- 4 Mini Info Cards -->
        <div class="os-summary-grid">
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">গ্রাহক</div>
            <div class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(order.customer_name || 'সম্মানিত গ্রাহক')}</div>
          </div>
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">মোবাইল</div>
            <div class="text-xs sm:text-sm font-mono font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(order.phone || '')}</div>
          </div>
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">পেমেন্ট</div>
            <div class="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">${escapeHtml(order.payment_method || 'COD')}</div>
          </div>
          <div class="os-mini-card">
            <div class="text-[11px] text-slate-400 font-bold">সর্বমোট মূল্য</div>
            <div class="text-sm sm:text-base font-mono font-black text-emerald-600 dark:text-emerald-400">${formatCurrency(totalAmount)}</div>
          </div>
        </div>

        <!-- WhatsApp Quick Confirm Panel -->
        <div class="os-wa-box">
          <div class="text-xs sm:text-sm font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-2 flex-wrap">
            <span>💬</span>
            <span>দ্রুত কনফার্মেশন ও ডেলিভারির জন্য হোয়াটসঅ্যাপে মেসেজ পাঠান:</span>
          </div>
          <div class="os-wa-grid">
            <a href="${waReminder1}" target="_blank" rel="noopener noreferrer" class="os-anim-btn os-btn-wa">
              <span>💬 WhatsApp 1: 01581703822</span>
              <span class="os-btn-arrow">→</span>
            </a>
            <a href="${waReminder2}" target="_blank" rel="noopener noreferrer" class="os-anim-btn os-btn-outline">
              <span>💬 WhatsApp 2: 01818273838</span>
            </a>
          </div>
        </div>

        <!-- Animated Action Toolbar -->
        <div class="os-actions-bar">
          <button
            type="button"
            class="os-anim-btn os-btn-primary"
            onclick="window.printVoucherOnly ? window.printVoucherOnly() : window.print()"
          >
            <span>🖨️</span>
            <span>ভাউচার প্রিন্ট / ডাউনলোড</span>
          </button>
          <a href="/track?orderId=${encodeURIComponent(displayOrderId)}" class="os-anim-btn os-btn-outline">
            <span>🚚</span>
            <span>পার্সেল ট্র্যাক করুন</span>
            <span class="os-btn-arrow">→</span>
          </a>
          <a href="/products" class="os-anim-btn os-btn-outline">
            <span>🛍️</span>
            <span>আরও শপিং করুন</span>
          </a>
        </div>
      </div>

      <!-- Live Order Status Card (Synced with Admin Panel) -->
      <div id="os-live-status-card" class="os-card os-anim-in os-delay-1 print-hide">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div class="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
              <span style="width:8px;height:8px;border-radius:50%;background:${isCancelled ? '#e11d48' : '#10b981'};animation:osLiveDot 1.6s infinite;"></span>
              <span>অর্ডার লাইভ স্ট্যাটাস (এডমিন সিঙ্কড)</span>
            </div>
            <div class="text-xs text-slate-500 dark:text-slate-400 mt-1">
              সর্বশেষ আপডেট: <strong>${escapeHtml(lastSyncTime)}</strong> ${isLiveSynced ? '<span class="text-emerald-600 dark:text-emerald-400 font-bold">(লাইভ)</span>' : ''} • কুরিয়ার: <strong>${escapeHtml(order.courier || 'Steadfast / Pathao')}</strong>
            </div>
          </div>

          <div class="flex items-center gap-2.5 flex-wrap">
            <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black uppercase ${
              isCancelled ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300' :
              isDelivered ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300' :
              isInTransit ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300' :
              isConfirmed ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300' :
              'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
            }">
              <span>${escapeHtml(status)}</span>
            </span>
            <button
              type="button"
              id="btn-os-live-refresh"
              onclick="window.refreshOrderSuccessStatus(false)"
              class="px-3.5 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer"
            >
              <span class="os-spin-icon">↻</span> রিফ্রেশ
            </button>
          </div>
        </div>

        ${isCancelled ? `
          <div class="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs font-bold">
            ⚠️ এই অর্ডারটি বাতিল করা হয়েছে। প্রয়োজনে হটলাইন: 01581703822
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="flex items-center justify-between text-xs font-bold text-slate-500 dark:text-slate-400">
              <span>অগ্রগতি</span>
              <span class="text-emerald-600 dark:text-emerald-400 font-mono">${progressPercent}%</span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500" style="width: ${progressPercent}%;"></div>
            </div>
            <div class="os-steps-grid">
              ${steps.map((st, idx) => {
                const isCurrent = st.active && (!steps[idx + 1] || !steps[idx + 1].active);
                const cls = isCurrent ? 'is-current' : (st.active ? 'is-done' : '');
                return `
                  <div class="os-step-pill ${cls}">
                    <span>${st.active ? '✓' : (idx + 1)}</span>
                    <span class="truncate">${st.label}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `}
      </div>

      <!-- Official Digital Voucher Container (Prints Exclusively) -->
      <div id="voucher-container-wrapper" class="os-anim-in os-delay-2" style="display:flex;flex-direction:column;gap:14px;">
        <div class="text-center print-hide">
          <span class="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            অফিশিয়াল ডিজিটাল ইনভয়েস ভাউচার
          </span>
        </div>

        <div class="overflow-x-auto">
          ${renderVoucher(order, { items, subtotal, deliveryFee, totalAmount, displayOrderId, dateStr })}
        </div>
      </div>

    </div>
  `;
}
