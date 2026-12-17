/**
 * DREAM CART BD — ORDER TRACKING PAGE (TrackOrderPage.js)
 * Implements user requirements:
 * - Customer Privacy First: NO default order or other customer's info is ever displayed by default!
 * - Live Admin Sync: Always fetches fresh order status from backend (orders/get & orders/list) with local cache fallback + auto-polling & manual live refresh
 * - Explicit .tr-* CSS spacing, margins, paddings & gaps (zero uncompiled Tailwind collapse or crowded buttons)
 * - Embedded Google Map: Shows delivery address map for tracked orders (and outlet pickup hub map by default)
 * - Balanced Responsive Design across Mobile, Tablet, and Desktop in Light & Dark mode
 * - Authentic White Paper Invoice Voucher & isolated printing
 */

import { apiClient } from '../../api/client.js';
import { formatCurrency } from '../../utils/format.js';
import { escapeHtml } from '../../utils/security.js';
import { renderVoucher } from '../../components/Voucher.js';

// Global helpers for clipboard copy, voucher toggle, and live refresh
if (typeof window !== 'undefined') {

  // Copy Order ID helper
  window.copyOrderIdToClipboard = function(orderId, btnEl) {
    if (!orderId) return;
    const markCopied = () => {
      if (btnEl) {
        const original = btnEl.innerHTML;
        btnEl.innerHTML = '<span style="color:#059669;font-weight:800;">কপি হয়েছে ✓</span>';
        setTimeout(() => { btnEl.innerHTML = original; }, 2000);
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

  // Toggle Voucher Section with smooth scroll
  window.toggleTrackVoucherSection = function() {
    const sec = document.getElementById('track-voucher-section');
    if (!sec) return;
    const isHidden = sec.classList.contains('hidden');
    if (isHidden) {
      sec.classList.remove('hidden');
      sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      sec.classList.add('hidden');
    }
  };

  // Manual & Auto Live Refresh for current tracked order
  window.refreshLiveTrackOrder = async function(silent = false) {
    const query = window.__dcbdTrackQuery;
    if (!query) return;
    const btn = document.getElementById('btn-track-live-refresh');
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
      const btnAfter = document.getElementById('btn-track-live-refresh');
      if (btnAfter) {
        btnAfter.disabled = false;
        btnAfter.classList.remove('is-spinning');
      }
    }
  };
}

/**
 * Standardize and normalize raw order rows from backend / Google Sheets 'Orders' tab
 * or localStorage into a consistent Dream Cart BD order object.
 */
function normalizeSheetOrder(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const orderId = String(
    raw.order_id || raw.orderId || raw.orderid || raw.OrderID || raw.col_1 || ''
  ).trim();
  if (!orderId && !raw.phone && !raw.col_4 && !raw.customer_name) return null;

  const customerName = String(
    raw.customer_name || raw.customerName || raw.name || raw.CustomerName || raw.col_3 || 'সম্মানিত গ্রাহক'
  ).trim();

  const phone = String(
    raw.phone || raw.Phone || raw.customer_phone || raw.col_4 || ''
  ).trim();

  const address = String(
    raw.address || raw.Address || raw.delivery_address || raw.col_5 || 'বাংলাদেশ'
  ).trim();

  const productsText = String(
    raw.products || raw.Products || raw.product_name || raw.items_name || raw.col_6 || ''
  ).trim();

  const color = String(raw.color || raw.Color || raw.col_7 || '').trim();
  const size = String(raw.size || raw.Size || raw.col_8 || '').trim();
  const quantity = Math.max(1, parseInt(raw.quantity || raw.Quantity || raw.col_9 || 1, 10) || 1);

  const totalAmount = parseFloat(
    raw.total_amount !== undefined ? raw.total_amount :
    (raw.totalAmount !== undefined ? raw.totalAmount :
    (raw.total !== undefined ? raw.total :
    (raw.col_10 !== undefined ? raw.col_10 : 0)))
  ) || 0;

  const deliveryCharge = parseFloat(
    raw.delivery_charge !== undefined ? raw.delivery_charge :
    (raw.deliveryCharge !== undefined ? raw.deliveryCharge :
    (raw.delivery_fee !== undefined ? raw.delivery_fee :
    (raw.deliveryFee !== undefined ? raw.deliveryFee : 0)))
  ) || 0;

  const paymentMethod = String(
    raw.payment_method || raw.paymentMethod || raw.PaymentMethod || raw.method || raw.col_11 || 'Cash On Delivery (COD)'
  ).trim();

  const transactionId = String(
    raw.transaction_id || raw.transactionId || raw.trx_id || raw.col_12 || 'N/A'
  ).trim();

  const paymentStatus = String(
    raw.payment_status || raw.paymentStatus || raw.PaymentStatus || raw.col_13 ||
    (paymentMethod.toLowerCase().includes('cod') || paymentMethod.toLowerCase().includes('cash') ? 'COD' : 'Paid')
  ).trim();

  const orderStatus = String(
    raw.order_status || raw.orderStatus || raw.OrderStatus || raw.status || raw.col_14 || 'Order Placed'
  ).trim();

  let dateStr = raw.date || raw.created_at || raw.createdAt || raw.timestamp || raw.col_0 || '';
  if (!dateStr) {
    dateStr = new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" });
  }

  const courier = String(
    raw.courier || raw.courier_name || raw.courierName || raw.consignment_id || raw.col_17 || 'Steadfast / Pathao Express'
  ).trim();

  const updatedAt = raw.updated_at || raw.updatedAt || raw.last_updated || '';

  let items = [];
  if (Array.isArray(raw.items) && raw.items.length > 0) {
    items = raw.items.map(it => ({
      name: it.name || it.title || 'পণ্য',
      quantity: Math.max(1, parseInt(it.quantity || 1, 10) || 1),
      price: parseFloat(it.price || it.unit_price || 0) || 0,
      color: it.color || '',
      size: it.size || '',
      thumbnail: it.thumbnail || it.image || ''
    }));
  } else if (productsText) {
    const unitPrice = quantity > 0 && totalAmount > 0
      ? Math.round(Math.max(0, totalAmount - deliveryCharge) / quantity)
      : totalAmount;
    items = [{
      name: productsText,
      quantity: quantity,
      price: unitPrice,
      color: color,
      size: size
    }];
  }

  return {
    order_id: orderId || ("ORD-" + Math.floor(100000 + Math.random() * 900000)),
    customer_name: customerName,
    phone: phone,
    address: address,
    products: productsText,
    color: color,
    size: size,
    quantity: quantity,
    total_amount: totalAmount,
    delivery_charge: deliveryCharge,
    payment_method: paymentMethod,
    transaction_id: transactionId,
    payment_status: paymentStatus,
    order_status: orderStatus,
    courier: courier,
    date: dateStr,
    updated_at: updatedAt,
    items: items,
    account_type: raw.account_type || raw.col_2 || 'Customer',
    reseller_commission: raw.reseller_commission || raw.col_15 || 0,
    commission_status: raw.commission_status || raw.col_16 || 'Pending'
  };
}

/**
 * Main render function for Order Tracking Page
 */
export async function renderTrackOrderPage(orderIdOrPhone = "") {
  let searchVal = "";
  if (typeof orderIdOrPhone === 'object' && orderIdOrPhone !== null) {
    searchVal = orderIdOrPhone.orderId || orderIdOrPhone.order_id || orderIdOrPhone.phone || orderIdOrPhone.query || "";
  } else {
    searchVal = (orderIdOrPhone || "").toString();
  }

  if (!searchVal && typeof window !== 'undefined' && window.location) {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      searchVal = urlParams.get('orderId') || urlParams.get('order_id') || urlParams.get('phone') || urlParams.get('q') || '';
    } catch (e) {}
  }

  const queryStr = searchVal.trim();
  const queryStrLower = queryStr.toLowerCase();
  const isSearched = !!queryStr;

  if (typeof window !== 'undefined') {
    window.__dcbdTrackQuery = isSearched ? queryStr : '';
  }

  let matchedOrder = null;
  let isNotFound = false;
  let isLiveSynced = false;

  // Perform search ONLY IF user explicitly requested a search (Privacy First)
  if (isSearched) {
    const cleanQuery = queryStrLower.replace(/[^0-9]/g, '');

    // 1. ALWAYS query live backend FIRST so Admin Panel status updates appear immediately
    try {
      try {
        const getPromise = apiClient.request("orders/get", { orderId: queryStr, phone: queryStr });
        const timeoutPromise = new Promise(r => setTimeout(() => r(null), 4000));
        const res = await Promise.race([getPromise, timeoutPromise]);
        if (res && res.data && (res.data.order_id || res.data.orderId || res.data.phone)) {
          matchedOrder = normalizeSheetOrder(res.data);
          isLiveSynced = true;
        }
      } catch (e) {}

      if (!matchedOrder) {
        const listPromise = apiClient.request("orders/list");
        const timeoutPromise = new Promise(r => setTimeout(() => r(null), 4500));
        const listRes = await Promise.race([listPromise, timeoutPromise]);

        if (listRes && listRes.data && Array.isArray(listRes.data.items) && listRes.data.items.length > 0) {
          const sheetOrdersList = listRes.data.items;
          const matches = sheetOrdersList.filter(r => {
            const rId = String(r.orderid || r.order_id || r.orderId || r.col_1 || '').trim().toLowerCase();
            const rPhone = String(r.phone || r.customer_phone || r.col_4 || '').replace(/[^0-9]/g, '');
            return (rId && (rId === queryStrLower || rId.includes(queryStrLower))) ||
                   (cleanQuery.length >= 6 && rPhone && (rPhone === cleanQuery || rPhone.includes(cleanQuery)));
          });
          if (matches.length > 0) {
            const exact = matches.find(r => String(r.orderid || r.order_id || r.orderId || r.col_1 || '').trim().toLowerCase() === queryStrLower);
            matchedOrder = normalizeSheetOrder(exact || matches[0]);
            isLiveSynced = true;
          }
        }
      }
    } catch (e) {}

    // 2. Fallback to local cache ONLY if live backend returned nothing
    if (!matchedOrder) {
      let localOrders = [];
      try {
        const rawLocal = localStorage.getItem('dcbd_sheet_orders');
        if (rawLocal) {
          const parsed = JSON.parse(rawLocal);
          if (Array.isArray(parsed)) localOrders = parsed;
        }
      } catch (e) {}

      if (apiClient && Array.isArray(apiClient.sheetOrders) && apiClient.sheetOrders.length > 0) {
        apiClient.sheetOrders.forEach(so => {
          const soId = String(so.order_id || so.orderId || '').trim().toLowerCase();
          if (soId && !localOrders.some(lo => String(lo.order_id || lo.orderId || '').trim().toLowerCase() === soId)) {
            localOrders.push(so);
          }
        });
      }

      try {
        const lastOrder = JSON.parse(localStorage.getItem('dcbd_last_order') || 'null');
        if (lastOrder) {
          const loId = String(lastOrder.order_id || lastOrder.orderId || '').trim().toLowerCase();
          if (loId && !localOrders.some(o => String(o.order_id || o.orderId || '').trim().toLowerCase() === loId)) {
            localOrders.unshift(lastOrder);
          }
        }
      } catch (e) {}

      if (localOrders.length > 0) {
        const localMatch = localOrders.find(o => {
          const oId = String(o.order_id || o.orderId || o.orderid || o.col_1 || '').trim().toLowerCase();
          const oPhone = String(o.phone || o.customer_phone || o.col_4 || '').replace(/[^0-9]/g, '');
          return (oId && (oId === queryStrLower || oId.includes(queryStrLower))) ||
                 (cleanQuery.length >= 6 && oPhone && (oPhone === cleanQuery || oPhone.includes(cleanQuery)));
        });
        if (localMatch) {
          matchedOrder = normalizeSheetOrder(localMatch);
        }
      }
    }

    if (!matchedOrder) {
      isNotFound = true;
    }
  }

  // Setup automatic live polling every 20s while viewing an active order
  if (typeof window !== 'undefined') {
    if (window.__dcbdTrackPollTimer) {
      clearInterval(window.__dcbdTrackPollTimer);
      window.__dcbdTrackPollTimer = null;
    }
    if (matchedOrder) {
      window.__dcbdTrackPollTimer = setInterval(() => {
        const path = window.location ? window.location.pathname : '';
        if (!path.includes('/track')) {
          clearInterval(window.__dcbdTrackPollTimer);
          window.__dcbdTrackPollTimer = null;
          return;
        }
        const inp = document.getElementById('track-input');
        if (document.activeElement === inp) return;
        const vSec = document.getElementById('track-voucher-section');
        if (vSec && !vSec.classList.contains('hidden')) return;
        if (window.refreshLiveTrackOrder) {
          window.refreshLiveTrackOrder(true);
        }
      }, 20000);
    }
  }

  // Pre-calculate properties only if an order was matched
  let status = "";
  let isCancelled = false;
  let items = [];
  let subtotal = 0;
  let totalAmount = 0;
  let deliveryFee = 0;
  let displayOrderId = "";
  let dateStr = "";
  let steps = [];
  let activeCount = 0;
  let progressPercent = 0;
  let isDelivered = false;
  let isInTransit = false;
  let isConfirmed = false;
  let mapQuery = encodeURIComponent('Chowdhury Plaza, Paduar Bazar Bishwa Road, Cumilla 3500, Bangladesh');

  if (matchedOrder) {
    status = matchedOrder.order_status || "Order Placed";
    const statusLower = status.toLowerCase();
    isCancelled = ["cancelled", "canceled", "বাতিল", "rejected", "returned"].some(c => statusLower.includes(c));

    items = Array.isArray(matchedOrder.items) && matchedOrder.items.length > 0 ? matchedOrder.items : (
      matchedOrder.products ? [{
        name: matchedOrder.products,
        sku: matchedOrder.color ? `${matchedOrder.color} / ${matchedOrder.size || 'Std'}` : "DCBD-ITEM",
        quantity: matchedOrder.quantity || 1,
        price: matchedOrder.total_amount || 0
      }] : []
    );

    subtotal = items.reduce((s, it) => s + (Number(it.price) * Number(it.quantity || 1)), 0);
    totalAmount = Number(matchedOrder.total_amount !== undefined ? matchedOrder.total_amount : subtotal);
    deliveryFee = matchedOrder.delivery_charge !== undefined
      ? Number(matchedOrder.delivery_charge)
      : (matchedOrder.delivery_fee !== undefined
          ? Number(matchedOrder.delivery_fee)
          : (subtotal >= 2000 ? 0 : Math.max(0, totalAmount - subtotal)));

    displayOrderId = matchedOrder.order_id;
    dateStr = matchedOrder.date || new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" });

    const s2Keys = ["confirmed", "processing", "packing", "packed", "ready", "shipped", "transit", "hub", "out for delivery", "delivered", "completed", "কনফার্মড", "প্রসেসিং", "প্যাকিং"];
    const s3Keys = ["shipped", "transit", "hub", "courier", "out for delivery", "delivered", "completed", "অন ট্রানজিট", "কুরিয়ার"];
    const s4Keys = ["out for delivery", "rider", "delivered", "completed", "রাইডার পথে"];
    const s5Keys = ["delivered", "completed", "ডেলিভারি সম্পন্ন"];

    steps = [
      { stepNum: 1, titleBn: "অর্ডার গ্রহণ করা হয়েছে", descBn: "আপনার অর্ডারটি আমাদের সিস্টেমে যুক্ত হয়েছে", active: !isCancelled },
      { stepNum: 2, titleBn: "অর্ডার নিশ্চিত ও প্যাকিং", descBn: "এডমিন টিম অর্ডার যাচাই করে প্যাকিং করছে", active: !isCancelled && s2Keys.some(s => statusLower.includes(s)) },
      { stepNum: 3, titleBn: "কুরিয়ারে হস্তান্তর", descBn: "পার্সেলটি কুরিয়ার সার্ভিসে পাঠানো হয়েছে", active: !isCancelled && s3Keys.some(s => statusLower.includes(s)) },
      { stepNum: 4, titleBn: "ডেলিভারি রাইডার পথে", descBn: "রাইডার আপনার ঠিকানায় পৌঁছে দিচ্ছে", active: !isCancelled && s4Keys.some(s => statusLower.includes(s)) },
      { stepNum: 5, titleBn: "ডেলিভারি সম্পন্ন", descBn: "পার্সেলটি সফলভাবে ডেলিভারি হয়েছে", active: !isCancelled && s5Keys.some(s => statusLower.includes(s)) }
    ];

    activeCount = steps.filter(s => s.active).length;
    progressPercent = activeCount > 1 ? Math.min(100, Math.round(((activeCount - 1) / (steps.length - 1)) * 100)) : 0;

    isDelivered = statusLower.includes("deliver") || statusLower.includes("completed") || statusLower.includes("সম্পন্ন");
    isInTransit = statusLower.includes("transit") || statusLower.includes("shipped") || statusLower.includes("courier") || statusLower.includes("hub") || statusLower.includes("out for");
    isConfirmed = statusLower.includes("confirm") || statusLower.includes("pack") || statusLower.includes("process") || statusLower.includes("ready");

    if (matchedOrder.address && matchedOrder.address.trim() && matchedOrder.address.trim() !== 'বাংলাদেশ') {
      mapQuery = encodeURIComponent(matchedOrder.address.trim() + ', Bangladesh');
    }
  }

  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const mapDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const lastSyncTime = new Date().toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' });

  let statusClass = 'tr-status-amber';
  let statusDotColor = '#f59e0b';
  if (isCancelled) {
    statusClass = 'tr-status-rose';
    statusDotColor = '#e11d48';
  } else if (isDelivered) {
    statusClass = 'tr-status-emerald';
    statusDotColor = '#10b981';
  } else if (isInTransit) {
    statusClass = 'tr-status-blue';
    statusDotColor = '#3b82f6';
  } else if (isConfirmed) {
    statusClass = 'tr-status-indigo';
    statusDotColor = '#6366f1';
  }

  return `
    <style id="dc-track-page-styles">
      .dc-track-container,
      .dc-track-container * {
        box-sizing: border-box;
      }
      .dc-track-container {
        font-family: 'Plus Jakarta Sans', 'Hind Siliguri', system-ui, -apple-system, sans-serif;
        max-width: 1080px;
        width: 100%;
        margin: 0 auto;
        padding: 18px 14px 88px;
        display: flex;
        flex-direction: column;
        gap: 24px;
        overflow-x: hidden;
      }
      @media (min-width: 640px) {
        .dc-track-container {
          padding: 26px 22px 96px;
          gap: 26px;
        }
      }

      @keyframes dcFadeUp {
        from { opacity: 0; transform: translateY(14px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes dcBeaconWave {
        0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.58); }
        70% { box-shadow: 0 0 0 10px rgba(16, 185, 129, 0); }
        100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
      }
      @keyframes dcLiveDot {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.4; transform: scale(0.82); }
      }
      @keyframes dcBtnShine {
        0% { left: -80%; }
        100% { left: 130%; }
      }
      @keyframes dcSpin {
        to { transform: rotate(360deg); }
      }
      .is-spinning .tr-spin-icon {
        display: inline-block;
        animation: dcSpin 0.8s linear infinite;
      }

      .tr-anim-in {
        animation: dcFadeUp 0.48s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .tr-delay-1 { animation-delay: 0.06s; }
      .tr-delay-2 { animation-delay: 0.12s; }

      /* Hero Search Card */
      .tr-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 55%, #ffffff 100%);
        border: 1px solid #a7f3d0;
        border-radius: 24px;
        padding: 24px 20px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        box-shadow: 0 12px 32px -12px rgba(16, 185, 129, 0.2);
      }
      @media (min-width: 640px) {
        .tr-hero-card {
          padding: 34px 32px;
          gap: 18px;
        }
      }
      .dark .tr-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.46) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.28);
        box-shadow: 0 14px 34px -10px rgba(0, 0, 0, 0.48);
      }

      .tr-breadcrumb {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        font-size: 12px;
        color: #64748b;
      }
      .dark .tr-breadcrumb {
        color: #94a3b8;
      }
      .tr-breadcrumb a {
        color: inherit;
        text-decoration: none;
        font-weight: 600;
      }
      .tr-breadcrumb a:hover {
        color: #10b981;
      }
      .tr-breadcrumb-current {
        color: #0f172a;
        font-weight: 800;
      }
      .dark .tr-breadcrumb-current {
        color: #f1f5f9;
      }

      .tr-live-pill {
        display: inline-flex;
        align-items: center;
        align-self: flex-start;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(16, 185, 129, 0.35);
        color: #047857;
        font-size: 12px;
        font-weight: 800;
        line-height: 1.2;
      }
      .dark .tr-live-pill {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(52, 211, 153, 0.4);
        color: #6ee7b7;
      }
      .tr-live-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
        flex-shrink: 0;
        animation: dcLiveDot 1.6s infinite;
      }

      .tr-hero-heading-group {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .tr-hero-title {
        font-size: 24px;
        line-height: 1.28;
        font-weight: 900;
        color: #0f172a;
        margin: 0;
        letter-spacing: -0.015em;
      }
      @media (min-width: 640px) {
        .tr-hero-title {
          font-size: 32px;
        }
      }
      .dark .tr-hero-title {
        color: #ffffff;
      }
      .tr-hero-subtitle {
        font-size: 13.5px;
        line-height: 1.6;
        color: #475569;
        margin: 0;
      }
      .dark .tr-hero-subtitle {
        color: #cbd5e1;
      }

      /* Search Form */
      .tr-search-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-top: 4px;
      }
      @media (min-width: 640px) {
        .tr-search-form {
          flex-direction: row;
          align-items: center;
          gap: 14px;
        }
      }
      .tr-search-input-wrap {
        position: relative;
        flex: 1 1 auto;
        min-width: 0;
        width: 100%;
      }
      .tr-search-icon {
        position: absolute;
        left: 15px;
        top: 50%;
        transform: translateY(-50%);
        font-size: 16px;
        line-height: 1;
        pointer-events: none;
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 2;
      }
      .track-search-input {
        width: 100%;
        height: 50px;
        background-color: #ffffff;
        border: 1.5px solid #cbd5e1;
        color: #0f172a;
        border-radius: 14px;
        font-size: 14px;
        font-weight: 600;
        padding: 0 16px 0 46px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      }
      .track-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.16);
        outline: none;
      }
      .dark .track-search-input {
        background-color: #1e293b;
        border-color: rgba(255, 255, 255, 0.16);
        color: #f8fafc;
      }
      .dark .track-search-input:focus {
        border-color: #34d399;
      }

      /* Hero Footer Strip */
      .tr-hero-footer {
        padding-top: 16px;
        margin-top: 4px;
        border-top: 1px solid rgba(16, 185, 129, 0.28);
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px 20px;
        font-size: 12.5px;
        color: #475569;
      }
      .dark .tr-hero-footer {
        border-top-color: rgba(255, 255, 255, 0.14);
        color: #94a3b8;
      }
      .tr-hero-contacts {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .tr-contact-chip {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 6px 12px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.28);
        color: #047857;
        font-weight: 700;
        font-size: 12px;
        text-decoration: none;
        transition: transform 0.18s ease, border-color 0.18s ease;
      }
      .tr-contact-chip:hover {
        transform: translateY(-1px);
        border-color: #10b981;
      }
      .dark .tr-contact-chip {
        background: rgba(16, 185, 129, 0.14);
        border-color: rgba(52, 211, 153, 0.35);
        color: #6ee7b7;
      }

      /* Cards & Surfaces */
      .track-card {
        background-color: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-radius: 24px;
        padding: 22px 18px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        box-shadow: 0 8px 28px -10px rgba(15, 23, 42, 0.07);
        min-width: 0;
      }
      @media (min-width: 640px) {
        .track-card {
          padding: 28px;
          gap: 22px;
        }
      }
      .dark .track-card {
        background-color: #0f172a;
        color: #f8fafc;
        border-color: rgba(255, 255, 255, 0.09);
        box-shadow: 0 12px 30px -10px rgba(0, 0, 0, 0.48);
      }

      .track-surface {
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        min-width: 0;
      }
      .dark .track-surface {
        background-color: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
      }

      /* Animated Shimmer Buttons */
      .tr-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        border-radius: 14px;
        font-weight: 800;
        cursor: pointer;
        text-decoration: none;
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease;
        white-space: nowrap;
      }
      .tr-anim-btn::after {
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
      .tr-anim-btn:hover::after {
        animation: dcBtnShine 0.75s ease forwards;
      }
      .tr-anim-btn:hover {
        transform: translateY(-2px);
      }
      .tr-anim-btn:active {
        transform: scale(0.98);
      }

      .btn-track-search {
        height: 50px;
        padding: 0 28px;
        background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        color: #ffffff !important;
        border: none;
        font-size: 14px;
        box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.55);
      }
      .btn-track-search:hover {
        box-shadow: 0 12px 26px -6px rgba(16, 185, 129, 0.72);
      }
      .btn-track-sm {
        height: 42px;
        padding: 0 18px;
        font-size: 12.5px;
      }
      .tr-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .tr-anim-btn:hover .tr-btn-arrow {
        transform: translateX(4px);
      }

      .btn-track-action {
        background-color: #f8fafc;
        color: #0f172a !important;
        border: 1.5px solid #cbd5e1;
        padding: 10px 18px;
        font-size: 12.5px;
      }
      .btn-track-action:hover {
        border-color: #10b981;
        background-color: #ecfdf5;
        color: #047857 !important;
      }
      .dark .btn-track-action {
        background-color: #1e293b;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.16);
      }
      .dark .btn-track-action:hover {
        border-color: #34d399;
        background-color: rgba(16, 185, 129, 0.16);
        color: #6ee7b7 !important;
      }

      .btn-copy-id {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 9px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        font-size: 11.5px;
        font-weight: 700;
        color: #334155;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .btn-copy-id:hover {
        background: #ecfdf5;
        border-color: #10b981;
        color: #059669;
      }
      .dark .btn-copy-id {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #e2e8f0;
      }

      /* Order Header */
      .tr-order-head {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding-bottom: 18px;
        border-bottom: 1px solid #e2e8f0;
      }
      @media (min-width: 640px) {
        .tr-order-head {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .dark .tr-order-head {
        border-bottom-color: rgba(255, 255, 255, 0.1);
      }
      .tr-order-id-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .tr-order-id-val {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        color: #059669;
        font-weight: 900;
        font-size: 20px;
      }
      .dark .tr-order-id-val {
        color: #34d399;
      }
      .tr-order-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 18px;
        margin-top: 8px;
        font-size: 12px;
        color: #64748b;
      }
      .dark .tr-order-meta {
        color: #94a3b8;
      }
      .tr-status-col {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 8px;
      }
      @media (min-width: 640px) {
        .tr-status-col {
          align-items: flex-end;
        }
      }
      .tr-status-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
      }
      .tr-status-badge {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 7px 14px;
        border-radius: 9999px;
        font-size: 12px;
        font-weight: 900;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        border: 1px solid transparent;
      }
      .tr-status-emerald { background: #d1fae5; color: #065f46; border-color: #6ee7b7; }
      .tr-status-blue { background: #dbeafe; color: #1e40af; border-color: #93c5fd; }
      .tr-status-indigo { background: #e0e7ff; color: #3730a3; border-color: #a5b4fc; }
      .tr-status-amber { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
      .tr-status-rose { background: #ffe4e6; color: #9f1239; border-color: #fda4af; }
      .dark .tr-status-emerald { background: rgba(16, 185, 129, 0.2); color: #6ee7b7; border-color: rgba(52, 211, 153, 0.45); }
      .dark .tr-status-blue { background: rgba(59, 130, 246, 0.2); color: #93c5fd; border-color: rgba(96, 165, 250, 0.45); }
      .dark .tr-status-indigo { background: rgba(99, 102, 241, 0.2); color: #c7d2fe; border-color: rgba(129, 140, 248, 0.45); }
      .dark .tr-status-amber { background: rgba(245, 158, 11, 0.2); color: #fcd34d; border-color: rgba(251, 191, 36, 0.45); }
      .dark .tr-status-rose { background: rgba(244, 63, 94, 0.2); color: #fda4af; border-color: rgba(251, 113, 133, 0.45); }

      /* Timeline */
      .track-progress-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-size: 12.5px;
        font-weight: 800;
        color: #334155;
      }
      .dark .track-progress-head {
        color: #e2e8f0;
      }
      .track-progress-bar {
        width: 100%;
        height: 8px;
        border-radius: 9999px;
        background: #e2e8f0;
        overflow: hidden;
      }
      .dark .track-progress-bar {
        background: #334155;
      }
      .track-progress-fill {
        height: 100%;
        border-radius: 9999px;
        background: linear-gradient(90deg, #10b981 0%, #14b8a6 100%);
        transition: width 0.5s ease;
      }
      .track-timeline {
        position: relative;
        padding-left: 42px;
        padding-top: 6px;
      }
      .track-timeline-track {
        position: absolute;
        left: 14px;
        top: 20px;
        bottom: 20px;
        width: 3px;
        background-color: #e2e8f0;
        border-radius: 9999px;
      }
      .dark .track-timeline-track {
        background-color: #334155;
      }
      .track-timeline-progress {
        position: absolute;
        left: 0;
        top: 0;
        width: 100%;
        background: linear-gradient(180deg, #10b981 0%, #059669 100%);
        border-radius: 9999px;
        transition: height 0.5s ease;
      }
      .track-step-node {
        position: relative;
        padding-bottom: 20px;
      }
      .track-step-node:last-child {
        padding-bottom: 0;
      }
      .track-step-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .track-step-bullet {
        position: absolute;
        left: -42px;
        top: 0;
        width: 30px;
        height: 30px;
        border-radius: 9999px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 800;
        z-index: 3;
      }
      .track-step-bullet.active {
        background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        color: #ffffff;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.22);
      }
      .track-step-bullet.current-pulse {
        animation: dcBeaconWave 2s infinite;
      }
      .track-step-bullet.inactive {
        background-color: #f1f5f9;
        color: #94a3b8;
        border: 1.5px solid #cbd5e1;
      }
      .dark .track-step-bullet.inactive {
        background-color: #1e293b;
        color: #64748b;
        border-color: #334155;
      }

      /* Info Grid */
      .tr-info-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 16px;
      }
      @media (min-width: 768px) {
        .tr-info-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }
      }
      .tr-surface-head {
        font-size: 12.5px;
        font-weight: 900;
        color: #059669;
        padding-bottom: 10px;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .tr-surface-head {
        color: #34d399;
        border-bottom-color: rgba(255, 255, 255, 0.1);
      }
      .tr-kv-list {
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-size: 12.5px;
      }
      .tr-kv-row {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 12px;
      }

      /* Cancelled Alert */
      .tr-alert-rose {
        padding: 16px;
        border-radius: 16px;
        background: #fff1f2;
        border: 1px solid #fecdd3;
        color: #9f1239;
        font-size: 13px;
        display: flex;
        align-items: center;
        gap: 12px;
      }
      .dark .tr-alert-rose {
        background: rgba(159, 18, 57, 0.22);
        border-color: rgba(251, 113, 133, 0.35);
        color: #fecdd3;
      }

      /* Action Toolbar */
      .tr-action-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding-top: 6px;
      }

      /* Guide Cards (Idle State) */
      .tr-guide-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }
      @media (min-width: 640px) {
        .tr-guide-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
      }
      .tr-guide-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 22px 20px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.05);
        transition: transform 0.22s ease, border-color 0.22s ease;
      }
      .tr-guide-card:hover {
        transform: translateY(-3px);
        border-color: #10b981;
      }
      .dark .tr-guide-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.09);
      }

      /* Map Header & Box */
      .tr-map-header {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      @media (min-width: 640px) {
        .tr-map-header {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
        }
      }
      .tr-map-wrap {
        width: 100%;
        height: 260px;
        border-radius: 18px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
        background: #f1f5f9;
      }
      @media (min-width: 640px) {
        .tr-map-wrap {
          height: 320px;
        }
      }
      .dark .tr-map-wrap {
        border-color: rgba(255, 255, 255, 0.1);
        background: #1e293b;
      }

      /* Not Found State */
      .tr-not-found {
        align-items: center;
        text-align: center;
        border-color: #fecdd3;
      }
      .dark .tr-not-found {
        border-color: rgba(244, 63, 94, 0.35);
      }
      .tr-nf-icon {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: #ffe4e6;
        color: #e11d48;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 26px;
      }
      .dark .tr-nf-icon {
        background: rgba(244, 63, 94, 0.2);
        color: #fda4af;
      }

      /* Table */
      .tr-table-wrap {
        overflow-x: auto;
      }
      .tr-table {
        width: 100%;
        min-width: 340px;
        border-collapse: collapse;
        font-size: 12.5px;
        text-align: left;
      }
      .tr-table th {
        padding: 8px 6px;
        color: #64748b;
        font-weight: 700;
        border-bottom: 1px solid #e2e8f0;
      }
      .dark .tr-table th {
        color: #94a3b8;
        border-bottom-color: rgba(255, 255, 255, 0.1);
      }
      .tr-table td {
        padding: 10px 6px;
        border-bottom: 1px solid #f1f5f9;
      }
      .dark .tr-table td {
        border-bottom-color: rgba(255, 255, 255, 0.06);
      }
      .tr-totals {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 12px;
        border-top: 1px solid #e2e8f0;
        font-size: 12.5px;
      }
      .dark .tr-totals {
        border-top-color: rgba(255, 255, 255, 0.1);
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
        #track-main-container > div:not(#track-voucher-section) {
          display: none !important;
        }
        #track-voucher-section {
          display: block !important;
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

    <div id="track-main-container" class="dc-track-container">

      <!-- Hero Search Card -->
      <div class="tr-hero-card tr-anim-in print-hide">
        <div class="tr-breadcrumb">
          <a href="/">হোম</a>
          <span>/</span>
          <span class="tr-breadcrumb-current">অর্ডার ট্র্যাকিং</span>
        </div>

        <div class="tr-live-pill">
          <span class="tr-live-dot"></span>
          <span>রিয়েল-টাইম লাইভ অর্ডার ট্র্যাকিং</span>
        </div>

        <div class="tr-hero-heading-group">
          <h1 class="tr-hero-title">আপনার পার্সেল ট্র্যাক করুন</h1>
          <p class="tr-hero-subtitle">
            অর্ডার আইডি অথবা ১১ ডিজিটের মোবাইল নম্বর দিয়ে পার্সেলের লাইভ অবস্থা ও ডেলিভারি ম্যাপ দেখুন।
          </p>
        </div>

        <form
          id="tracking-search-form"
          class="tr-search-form"
          onsubmit="event.preventDefault(); const val = document.getElementById('track-input').value.trim(); if(val) { if(window.router && window.router.navigate) { window.router.navigate('/track?orderId=' + encodeURIComponent(val)); } else { window.location.href='/track?orderId=' + encodeURIComponent(val); } }"
        >
          <div class="tr-search-input-wrap">
            <span class="tr-search-icon" aria-hidden="true">🔍</span>
            <input
              type="text"
              id="track-input"
              placeholder="অর্ডার আইডি (ORD-XXXXXX) বা মোবাইল নম্বর"
              value="${escapeHtml(queryStr)}"
              required
              autocomplete="off"
              class="track-search-input"
            />
          </div>
          <button type="submit" class="tr-anim-btn btn-track-search">
            <span>ট্র্যাক করুন</span>
            <span class="tr-btn-arrow">→</span>
          </button>
        </form>

        <div class="tr-hero-footer">
          <span>🔒 আপনার অর্ডারের তথ্য সম্পূর্ণ সুরক্ষিত</span>
          <div class="tr-hero-contacts">
            <a href="https://wa.me/8801581703822" target="_blank" rel="noopener noreferrer" class="tr-contact-chip">
              <span>💬</span>
              <span>WhatsApp: 01581703822</span>
            </a>
            <a href="tel:01818273838" class="tr-contact-chip">
              <span>📞</span>
              <span>01818273838</span>
            </a>
          </div>
        </div>
      </div>

      ${!isSearched ? `
        <!-- Default Guide Cards + Pickup Hub Map -->
        <div class="tr-guide-grid tr-anim-in tr-delay-1 print-hide">
          <div class="tr-guide-card">
            <div style="font-size:26px;">🧾</div>
            <h3 style="font-size:14px;font-weight:800;margin:0;">১. অর্ডার আইডি বা নম্বর দিন</h3>
            <p style="font-size:12px;opacity:0.75;margin:0;line-height:1.6;">এসএমএস বা ইনভয়েসে পাওয়া অর্ডার আইডি অথবা মোবাইল নম্বর লিখে সার্চ করুন।</p>
          </div>
          <div class="tr-guide-card">
            <div style="font-size:26px;">📡</div>
            <h3 style="font-size:14px;font-weight:800;margin:0;">২. লাইভ স্ট্যাটাস দেখুন</h3>
            <p style="font-size:12px;opacity:0.75;margin:0;line-height:1.6;">এডমিন প্যানেল থেকে আপডেট করার সাথে সাথেই লাইভ অগ্রগতি দেখতে পাবেন।</p>
          </div>
          <div class="tr-guide-card">
            <div style="font-size:26px;">🗺️</div>
            <h3 style="font-size:14px;font-weight:800;margin:0;">৩. ম্যাপ ও ইনভয়েস পান</h3>
            <p style="font-size:12px;opacity:0.75;margin:0;line-height:1.6;">ডেলিভারি লোকেশন ম্যাপে দেখুন এবং এক ক্লিকে অফিশিয়াল ভাউচার প্রিন্ট করুন।</p>
          </div>
        </div>

        <div class="track-card tr-anim-in tr-delay-2 print-hide">
          <div class="tr-map-header">
            <div style="display:flex;flex-direction:column;gap:4px;">
              <h2 style="font-size:17px;font-weight:800;margin:0;">🗺️ আমাদের ডেলিভারি হাব ও শোরুম লোকেশন</h2>
              <p style="font-size:12.5px;opacity:0.75;margin:0;">চৌধুরী প্লাজা, নিচতলা, রুম #০৩, পদুয়ার বাজার বিশ্বরোড, কুমিল্লা-৩৫০০</p>
            </div>
            <a href="${escapeHtml(mapDirectionsUrl)}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-action">
              <span>🧭</span>
              <span>ম্যাপে খুলুন</span>
              <span class="tr-btn-arrow">↗</span>
            </a>
          </div>
          <div class="tr-map-wrap">
            <iframe src="${escapeHtml(mapEmbedUrl)}" style="width:100%;height:100%;border:0;display:block;" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Dream Cart BD Delivery Hub Map"></iframe>
          </div>
        </div>
      ` : (isNotFound ? `
        <!-- NOT FOUND CARD -->
        <div class="track-card tr-not-found tr-anim-in print-hide">
          <div class="tr-nf-icon">⚠️</div>
          <h3 style="font-size:19px;font-weight:900;margin:0;">কোনো অর্ডার পাওয়া যায়নি</h3>
          <p style="font-size:13px;opacity:0.78;max-width:460px;margin:0;line-height:1.65;">
            <strong style="color:#e11d48;font-family:monospace;">"${escapeHtml(queryStr)}"</strong> অনুযায়ী কোনো অর্ডার পাওয়া যায়নি। সঠিক অর্ডার আইডি বা ১১ ডিজিটের মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন।
          </p>
          <div class="tr-action-toolbar">
            <a href="https://wa.me/8801581703822?text=${encodeURIComponent('আসসালামু আলাইকুম, আমি আমার অর্ডার #' + queryStr + ' ট্র্যাক করতে পারছি না।')}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-search btn-track-sm">
              <span>💬</span>
              <span>WhatsApp সহায়তা</span>
            </a>
            <a href="/track" class="tr-anim-btn btn-track-action">
              <span>🔄</span>
              <span>নতুন সার্চ</span>
            </a>
          </div>
        </div>
      ` : `
        <!-- LIVE ORDER TRACKING DETAILS CARD -->
        <div class="track-card tr-anim-in print-hide">

          <!-- Top Order Header & Live Status -->
          <div class="tr-order-head">
            <div style="min-width:0;">
              <div class="tr-order-id-row">
                <span style="font-size:12.5px;opacity:0.72;font-weight:700;">অর্ডার আইডি:</span>
                <span class="tr-order-id-val">#${escapeHtml(displayOrderId)}</span>
                <button type="button" class="btn-copy-id" onclick="window.copyOrderIdToClipboard('${escapeHtml(displayOrderId)}', this)" title="কপি করুন">📋 কপি</button>
              </div>
              <div class="tr-order-meta">
                <span>📅 তারিখ: <strong>${escapeHtml(dateStr)}</strong></span>
                <span>🔄 আপডেট: <strong>${escapeHtml(lastSyncTime)}</strong> ${isLiveSynced ? '<span style="color:#10b981;font-weight:800;">(লাইভ সিঙ্ক)</span>' : ''}</span>
              </div>
            </div>

            <div class="tr-status-col">
              <div class="tr-status-actions">
                <span class="tr-status-badge ${statusClass}">
                  <span style="width:8px;height:8px;border-radius:50%;background:${statusDotColor};animation:dcLiveDot 1.6s infinite;flex-shrink:0;"></span>
                  <span>${escapeHtml(status)}</span>
                </span>
                <button type="button" id="btn-track-live-refresh" class="btn-copy-id" onclick="window.refreshLiveTrackOrder(false)" title="লাইভ স্ট্যাটাস রিফ্রেশ করুন">
                  <span class="tr-spin-icon">↻</span>
                  <span>রিফ্রেশ</span>
                </button>
              </div>
              <span style="font-size:12px;opacity:0.78;">কুরিয়ার: <strong>${escapeHtml(matchedOrder.courier || 'Steadfast / Pathao Express')}</strong></span>
            </div>
          </div>

          ${isCancelled ? `
            <div class="tr-alert-rose">
              <span style="font-size:24px;flex-shrink:0;">⚠️</span>
              <div><strong>এই অর্ডারটি বাতিল করা হয়েছে।</strong> যেকোনো সহায়তার জন্য হটলাইন: <a href="tel:01581703822" style="font-family:monospace;font-weight:800;text-decoration:underline;color:inherit;">01581703822</a></div>
            </div>
          ` : `
            <!-- VISUAL TIMELINE STEPPER -->
            <div class="track-surface">
              <div class="track-progress-head">
                <span>📦 পার্সেল অগ্রগতি (লাইভ স্ট্যাটাস)</span>
                <span style="color:#10b981;font-family:monospace;font-size:14px;">${progressPercent}%</span>
              </div>

              <div class="track-progress-bar">
                <div class="track-progress-fill" style="width:${progressPercent}%;"></div>
              </div>

              <div class="track-timeline">
                <div class="track-timeline-track">
                  <div class="track-timeline-progress" style="height:${progressPercent}%;"></div>
                </div>
                ${steps.map((st, idx) => {
                  const isCurrent = st.active && (!steps[idx + 1] || !steps[idx + 1].active);
                  return `
                    <div class="track-step-node">
                      <div class="track-step-bullet ${st.active ? 'active' : 'inactive'} ${isCurrent ? 'current-pulse' : ''}">
                        ${st.active ? '✓' : st.stepNum}
                      </div>
                      <div class="track-step-row">
                        <div style="display:flex;flex-direction:column;gap:2px;">
                          <div style="font-size:13.5px;font-weight:800;opacity:${st.active ? '1' : '0.45'};">${st.titleBn}</div>
                          <div style="font-size:11.5px;opacity:${st.active ? '0.72' : '0.38'};">${st.descBn}</div>
                        </div>
                        <span style="font-size:11px;font-weight:800;padding:4px 10px;border-radius:9999px;white-space:nowrap;${
                          st.active
                            ? (isCurrent ? 'background:#059669;color:#ffffff;' : 'background:rgba(16,185,129,0.16);color:#059669;')
                            : 'background:rgba(148,163,184,0.16);color:#94a3b8;'
                        }">
                          ${st.active ? (isCurrent ? 'চলমান ●' : 'সম্পন্ন ✓') : 'অপেক্ষমাণ'}
                        </span>
                      </div>
                    </div>
                  `;
                }).join("")}
              </div>
            </div>
          `}

          <!-- Customer & Payment Info Grid -->
          <div class="tr-info-grid">
            <div class="track-surface">
              <div class="tr-surface-head">📍 ডেলিভারি ও গ্রাহক তথ্য</div>
              <div class="tr-kv-list">
                <div class="tr-kv-row"><span style="opacity:0.68;">নাম:</span><span style="font-weight:800;text-align:right;word-break:break-word;">${escapeHtml(matchedOrder.customer_name || "সম্মানিত গ্রাহক")}</span></div>
                <div class="tr-kv-row"><span style="opacity:0.68;">মোবাইল:</span><a href="tel:${escapeHtml(matchedOrder.phone)}" style="font-family:monospace;font-weight:800;color:#10b981;text-decoration:none;">${escapeHtml(matchedOrder.phone || "")}</a></div>
                <div class="tr-kv-row"><span style="opacity:0.68;white-space:nowrap;">ঠিকানা:</span><span style="font-weight:600;text-align:right;word-break:break-word;">${escapeHtml(matchedOrder.address || "বাংলাদেশ")}</span></div>
              </div>
            </div>

            <div class="track-surface">
              <div class="tr-surface-head">💳 পেমেন্ট বিবরণী</div>
              <div class="tr-kv-list">
                <div class="tr-kv-row"><span style="opacity:0.68;">মেথড:</span><span style="font-weight:800;text-align:right;">${escapeHtml(matchedOrder.payment_method || "Cash On Delivery (COD)")}</span></div>
                <div class="tr-kv-row">
                  <span style="opacity:0.68;">স্ট্যাটাস:</span>
                  <span style="padding:3px 10px;border-radius:9999px;font-weight:800;font-size:11px;${matchedOrder.payment_status === 'Paid' ? 'background:rgba(16,185,129,0.18);color:#059669;' : 'background:rgba(245,158,11,0.18);color:#d97706;'}">${escapeHtml(matchedOrder.payment_status || "COD")}</span>
                </div>
                <div class="tr-kv-row" style="padding-top:10px;border-top:1px solid rgba(148,163,184,0.28);">
                  <span style="opacity:0.75;font-weight:800;">সর্বমোট:</span>
                  <span style="font-family:monospace;font-weight:900;color:#10b981;font-size:15px;">${formatCurrency(totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- Itemized Order Products Table -->
          <div class="track-surface">
            <div class="tr-surface-head">📦 পণ্যের তালিকা (${items.length} টি)</div>
            <div class="tr-table-wrap">
              <table class="tr-table">
                <thead>
                  <tr>
                    <th>পণ্য</th>
                    <th style="text-align:center;">পরিমাণ</th>
                    <th style="text-align:right;">দর</th>
                    <th style="text-align:right;">মোট</th>
                  </tr>
                </thead>
                <tbody>
                  ${items.map((it) => `
                    <tr>
                      <td style="font-weight:600;">
                        <div>${escapeHtml(it.name)}</div>
                        ${(it.color || it.size) ? `<div style="font-size:11px;color:#10b981;margin-top:2px;">${[it.color, it.size].filter(Boolean).map(escapeHtml).join(' / ')}</div>` : ''}
                      </td>
                      <td style="text-align:center;font-family:monospace;font-weight:800;">${it.quantity}</td>
                      <td style="text-align:right;font-family:monospace;opacity:0.8;">${formatCurrency(it.price)}</td>
                      <td style="text-align:right;font-family:monospace;font-weight:800;">${formatCurrency(Number(it.price) * Number(it.quantity || 1))}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div class="tr-totals">
              <div class="tr-kv-row"><span style="opacity:0.72;">সাবটোটাল:</span><span style="font-family:monospace;font-weight:700;">${formatCurrency(subtotal)}</span></div>
              <div class="tr-kv-row"><span style="opacity:0.72;">ডেলিভারি চার্জ:</span><span style="font-family:monospace;font-weight:700;color:#10b981;">${deliveryFee === 0 ? 'ফ্রি' : formatCurrency(deliveryFee)}</span></div>
              <div class="tr-kv-row" style="font-size:14.5px;font-weight:900;padding-top:10px;border-top:1px solid rgba(148,163,184,0.3);">
                <span>সর্বমোট পরিশোধযোগ্য:</span>
                <span style="font-family:monospace;color:#10b981;">${formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>

          <!-- Action Toolbar with Animated Buttons -->
          <div class="tr-action-toolbar">
            <button type="button" class="tr-anim-btn btn-track-action" onclick="window.toggleTrackVoucherSection()">
              <span>📄</span>
              <span>ইনভয়েস ভাউচার দেখুন / লুকান</span>
            </button>
            <button type="button" class="tr-anim-btn btn-track-action" onclick="window.printVoucherOnly ? window.printVoucherOnly() : window.print()">
              <span>🖨️</span>
              <span>ভাউচার প্রিন্ট</span>
            </button>
            <a href="https://wa.me/8801581703822?text=${encodeURIComponent('হ্যালো Dream Cart BD, আমার অর্ডার #' + displayOrderId + ' সম্পর্কে জানতে চাই।')}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-search btn-track-sm">
              <span>💬</span>
              <span>WhatsApp সহায়তা</span>
              <span class="tr-btn-arrow">→</span>
            </a>
          </div>

        </div>

        <!-- Delivery Location Google Map Card -->
        <div class="track-card tr-anim-in tr-delay-1 print-hide">
          <div class="tr-map-header">
            <div style="display:flex;flex-direction:column;gap:4px;">
              <h3 style="font-size:16.5px;font-weight:800;margin:0;">🗺️ ডেলিভারি লোকেশন ম্যাপ</h3>
              <p style="font-size:12.5px;opacity:0.75;margin:0;word-break:break-word;">${escapeHtml(matchedOrder.address || 'বাংলাদেশ')}</p>
            </div>
            <a href="${escapeHtml(mapDirectionsUrl)}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-action">
              <span>🧭</span>
              <span>ম্যাপে দেখুন</span>
              <span class="tr-btn-arrow">↗</span>
            </a>
          </div>
          <div class="tr-map-wrap">
            <iframe src="${escapeHtml(mapEmbedUrl)}" style="width:100%;height:100%;border:0;display:block;" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Delivery Location Map"></iframe>
          </div>
        </div>

        <!-- Collapsible Official Invoice Voucher Section -->
        <div id="track-voucher-section" class="hidden" style="padding-top:8px;">
          ${renderVoucher(matchedOrder, { items, subtotal, deliveryFee, totalAmount, displayOrderId, dateStr })}
        </div>
      `)}

    </div>
  `;
}
