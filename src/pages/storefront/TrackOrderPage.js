/**
 * DREAM CART BD — ORDER TRACKING PAGE (TrackOrderPage.js)
 * Implements user requirements:
 * - Customer Privacy First: NO default order or other customer's info is ever displayed by default!
 * - Live Admin Sync: Always fetches fresh order status from backend (orders/get & orders/list) with local cache fallback + auto-polling & manual live refresh
 * - Modern Card Layout: Generous padding/margins, smooth entrance & pulse animations, animated shimmer buttons
 * - Embedded Google Map: Shows delivery address map for tracked orders (and outlet pickup hub map by default)
 * - Balanced Responsive Design across Mobile, Tablet, and Desktop in Light & Dark mode
 * - Authentic White Paper Invoice Voucher & isolated printing
 */

import { apiClient } from '../../api/client.js';
import { formatCurrency, formatDate, formatPhone } from '../../utils/format.js';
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
            // Prefer exact ID match or most recent order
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

  return `
    <style id="dc-track-page-styles">
      .dc-track-container,
      .dc-track-container * {
        box-sizing: border-box;
      }
      .dc-track-container {
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        max-width: 1080px;
        width: 100%;
        margin: 0 auto;
        padding: 16px 14px 80px;
        overflow-x: hidden;
      }
      @media (min-width: 640px) {
        .dc-track-container {
          padding: 24px 20px 88px;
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
        animation: dcFadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .tr-delay-1 { animation-delay: 0.06s; }
      .tr-delay-2 { animation-delay: 0.12s; }

      /* Hero Search Card */
      .tr-hero-card {
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 55%, #ffffff 100%);
        border: 1px solid #a7f3d0;
        border-radius: 24px;
        padding: 22px 18px;
        margin-bottom: 24px;
        box-shadow: 0 10px 30px -12px rgba(16, 185, 129, 0.2);
      }
      @media (min-width: 640px) {
        .tr-hero-card {
          padding: 32px 30px;
          margin-bottom: 28px;
        }
      }
      .dark .tr-hero-card {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.42) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.28);
        box-shadow: 0 12px 32px -10px rgba(0, 0, 0, 0.45);
      }

      .track-card {
        background-color: #ffffff;
        color: #0f172a;
        border: 1px solid #e2e8f0;
        border-radius: 24px;
        padding: 20px;
        box-shadow: 0 8px 28px -10px rgba(15, 23, 42, 0.07);
        min-width: 0;
      }
      @media (min-width: 640px) {
        .track-card {
          padding: 28px;
        }
      }
      .dark .track-card {
        background-color: #0f172a !important;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.08) !important;
        box-shadow: 0 12px 30px -10px rgba(0, 0, 0, 0.48) !important;
      }

      .track-surface {
        background-color: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 18px;
        padding: 18px;
        min-width: 0;
      }
      .dark .track-surface {
        background-color: #1e293b !important;
        border-color: rgba(255, 255, 255, 0.07) !important;
      }

      .track-search-input {
        width: 100%;
        height: 48px;
        background-color: #ffffff;
        border: 1.5px solid #cbd5e1;
        color: #0f172a;
        border-radius: 14px;
        font-size: 13.5px;
        padding: 0 16px 0 42px;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .track-search-input:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.16);
        outline: none;
      }
      .dark .track-search-input {
        background-color: #1e293b !important;
        border-color: rgba(255, 255, 255, 0.12) !important;
        color: #f8fafc !important;
      }
      .dark .track-search-input:focus {
        border-color: #34d399 !important;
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
        height: 48px;
        padding: 0 26px;
        background: linear-gradient(135deg, #059669 0%, #10b981 100%);
        color: #ffffff !important;
        border: none;
        font-size: 13.5px;
        box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.55);
        white-space: nowrap;
      }
      .btn-track-search:hover {
        box-shadow: 0 12px 26px -6px rgba(16, 185, 129, 0.7);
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
        background-color: #1e293b !important;
        color: #f8fafc !important;
        border-color: rgba(255, 255, 255, 0.14) !important;
      }
      .dark .btn-track-action:hover {
        border-color: #34d399 !important;
        background-color: rgba(16, 185, 129, 0.16) !important;
        color: #6ee7b7 !important;
      }

      .btn-copy-id {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 10px;
        border-radius: 8px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        font-size: 11px;
        font-weight: 700;
        color: #475569;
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
        border-color: rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
      }

      /* Timeline */
      .track-timeline {
        position: relative;
        padding-left: 38px;
      }
      .track-timeline-track {
        position: absolute;
        left: 14px;
        top: 16px;
        bottom: 20px;
        width: 3px;
        background-color: #e2e8f0;
        border-radius: 9999px;
      }
      .dark .track-timeline-track {
        background-color: #334155 !important;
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
      .track-step-bullet {
        position: absolute;
        left: -38px;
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
        background-color: #1e293b !important;
        color: #64748b !important;
        border-color: #334155 !important;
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
        padding: 20px;
        box-shadow: 0 4px 16px -6px rgba(15, 23, 42, 0.05);
        transition: transform 0.22s ease, border-color 0.22s ease;
      }
      .tr-guide-card:hover {
        transform: translateY(-3px);
        border-color: #10b981;
      }
      .dark .tr-guide-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
      }

      /* Map Box */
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

    <div id="track-main-container" class="dc-track-container space-y-6">

      <!-- Hero Search Card -->
      <div class="tr-hero-card tr-anim-in print-hide">
        <div class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3 flex-wrap">
          <a href="/" class="hover:text-emerald-600 transition font-medium">হোম</a>
          <span>/</span>
          <span class="text-slate-800 dark:text-slate-200 font-bold">অর্ডার ট্র্যাকিং</span>
        </div>

        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold mb-3">
          <span style="width:8px;height:8px;border-radius:50%;background:#10b981;animation:dcLiveDot 1.6s infinite;"></span>
          <span>রিয়েল-টাইম লাইভ অর্ডার ট্র্যাকিং</span>
        </div>

        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight m-0">
          আপনার পার্সেল ট্র্যাক করুন
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 mb-5">
          অর্ডার আইডি অথবা ১১ ডিজিটের মোবাইল নম্বর দিয়ে পার্সেলের লাইভ অবস্থা ও ডেলিভারি ম্যাপ দেখুন।
        </p>

        <form
          id="tracking-search-form"
          class="flex flex-col sm:flex-row gap-3"
          onsubmit="event.preventDefault(); const val = document.getElementById('track-input').value.trim(); if(val) { if(window.router && window.router.navigate) { window.router.navigate('/track?orderId=' + encodeURIComponent(val)); } else { window.location.href='/track?orderId=' + encodeURIComponent(val); } }"
        >
          <div class="relative flex-1 min-w-0">
            <span class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-base">🔍</span>
            <input
              type="text"
              id="track-input"
              placeholder="অর্ডার আইডি (ORD-XXXXXX) বা মোবাইল নম্বর"
              value="${escapeHtml(queryStr)}"
              required
              autocomplete="off"
              class="track-search-input font-mono"
            />
          </div>
          <button type="submit" class="tr-anim-btn btn-track-search">
            <span>ট্র্যাক করুন</span>
            <span class="tr-btn-arrow">→</span>
          </button>
        </form>

        <div class="pt-4 mt-4 border-t border-emerald-200/60 dark:border-slate-700/80 flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-600 dark:text-slate-400">
          <span>🔒 আপনার অর্ডারের তথ্য সম্পূর্ণ সুরক্ষিত</span>
          <div class="flex items-center gap-4 font-bold flex-wrap">
            <a href="https://wa.me/8801581703822" target="_blank" rel="noopener noreferrer" class="text-emerald-700 dark:text-emerald-400 hover:underline">💬 WhatsApp: 01581703822</a>
            <a href="tel:01818273838" class="text-emerald-700 dark:text-emerald-400 hover:underline">📞 01818273838</a>
          </div>
        </div>
      </div>

      ${!isSearched ? `
        <!-- Default Guide Cards + Pickup Hub Map -->
        <div class="tr-guide-grid tr-anim-in tr-delay-1 print-hide">
          <div class="tr-guide-card">
            <div class="text-2xl mb-2">🧾</div>
            <h3 class="text-sm font-extrabold text-slate-900 dark:text-white m-0 mb-1">১. অর্ডার আইডি বা নম্বর দিন</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 m-0 leading-relaxed">এসএমএস বা ইনভয়েসে পাওয়া অর্ডার আইডি অথবা মোবাইল নম্বর লিখে সার্চ করুন।</p>
          </div>
          <div class="tr-guide-card">
            <div class="text-2xl mb-2">📡</div>
            <h3 class="text-sm font-extrabold text-slate-900 dark:text-white m-0 mb-1">২. লাইভ স্ট্যাটাস দেখুন</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 m-0 leading-relaxed">এডমিন প্যানেল থেকে আপডেট করার সাথে সাথেই লাইভ অগ্রগতি দেখতে পাবেন।</p>
          </div>
          <div class="tr-guide-card">
            <div class="text-2xl mb-2">🗺️</div>
            <h3 class="text-sm font-extrabold text-slate-900 dark:text-white m-0 mb-1">৩. ম্যাপ ও ইনভয়েস পান</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 m-0 leading-relaxed">ডেলিভারি লোকেশন ম্যাপে দেখুন এবং এক ক্লিকে অফিশিয়াল ভাউচার প্রিন্ট করুন।</p>
          </div>
        </div>

        <div class="track-card tr-anim-in tr-delay-2 print-hide space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white m-0">🗺️ আমাদের ডেলিভারি হাব ও শোরুম লোকেশন</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">চৌধুরী প্লাজা, নিচতলা, রুম #০৩, পদুয়ার বাজার বিশ্বরোড, কুমিল্লা-৩৫০০</p>
            </div>
            <a href="${escapeHtml(mapDirectionsUrl)}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-action self-start sm:self-auto">
              <span>🧭</span>
              <span>ম্যাপে খুলুন</span>
              <span class="tr-btn-arrow">↗</span>
            </a>
          </div>
          <div class="tr-map-wrap">
            <iframe src="${escapeHtml(mapEmbedUrl)}" class="w-full h-full border-0 block" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Dream Cart BD Delivery Hub Map"></iframe>
          </div>
        </div>
      ` : (isNotFound ? `
        <!-- NOT FOUND CARD -->
        <div class="track-card tr-anim-in text-center space-y-4 border-rose-200 dark:border-rose-900/60 print-hide">
          <div class="w-14 h-14 rounded-full bg-rose-100 dark:bg-rose-950/80 text-rose-600 dark:text-rose-400 flex items-center justify-center text-2xl mx-auto">⚠️</div>
          <h3 class="text-lg font-black text-slate-900 dark:text-white m-0">কোনো অর্ডার পাওয়া যায়নি</h3>
          <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            <strong class="text-rose-600 font-mono">"${escapeHtml(queryStr)}"</strong> অনুযায়ী কোনো অর্ডার পাওয়া যায়নি। সঠিক অর্ডার আইডি বা ১১ ডিজিটের মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন।
          </p>
          <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a href="https://wa.me/8801581703822?text=${encodeURIComponent('আসসালামু আলাইকুম, আমি আমার অর্ডার #' + queryStr + ' ট্র্যাক করতে পারছি না।')}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-search" style="height:42px;padding:0 18px;font-size:12.5px;">
              <span>💬</span> WhatsApp সহায়তা
            </a>
            <a href="/track" class="tr-anim-btn btn-track-action">
              <span>🔄</span> নতুন সার্চ
            </a>
          </div>
        </div>
      ` : `
        <!-- LIVE ORDER TRACKING DETAILS CARD -->
        <div class="track-card tr-anim-in space-y-6 print-hide">
          
          <!-- Top Order Header & Live Status -->
          <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-5 border-b border-slate-200/80 dark:border-slate-800 gap-4">
            <div class="space-y-1.5 min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-xs text-slate-500 dark:text-slate-400 font-semibold">অর্ডার আইডি:</span>
                <span class="font-mono text-emerald-600 dark:text-emerald-400 font-black text-lg sm:text-xl">#${escapeHtml(displayOrderId)}</span>
                <button type="button" class="btn-copy-id" onclick="window.copyOrderIdToClipboard('${escapeHtml(displayOrderId)}', this)" title="কপি করুন">📋 কপি</button>
              </div>
              <div class="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>📅 তারিখ: <strong>${escapeHtml(dateStr)}</strong></span>
                <span>🔄 আপডেট: <strong>${escapeHtml(lastSyncTime)}</strong> ${isLiveSynced ? '<span class="text-emerald-600 dark:text-emerald-400 font-bold">(লাইভ সিঙ্ক)</span>' : ''}</span>
              </div>
            </div>

            <div class="flex flex-col items-start sm:items-end gap-2">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider ${
                  isCancelled ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300' :
                  isDelivered ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300' :
                  isInTransit ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-300' :
                  isConfirmed ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 border border-indigo-300' :
                  'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                }">
                  <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:${isCancelled ? '#e11d48' : isDelivered ? '#10b981' : isInTransit ? '#3b82f6' : '#f59e0b'}; animation: dcLiveDot 1.6s infinite;"></span>
                  <span>${escapeHtml(status)}</span>
                </span>
                <button type="button" id="btn-track-live-refresh" class="btn-copy-id" onclick="window.refreshLiveTrackOrder(false)" title="লাইভ স্ট্যাটাস রিফ্রেশ করুন">
                  <span class="tr-spin-icon">↻</span> রিফ্রেশ
                </button>
              </div>
              <span class="text-xs text-slate-500 dark:text-slate-400">কুরিয়ার: <strong class="text-slate-800 dark:text-slate-200">${escapeHtml(matchedOrder.courier || 'Steadfast / Pathao Express')}</strong></span>
            </div>
          </div>

          ${isCancelled ? `
            <div class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-800 dark:text-rose-200 text-xs sm:text-sm flex items-center gap-3">
              <span class="text-2xl flex-shrink-0">⚠️</span>
              <div><strong>এই অর্ডারটি বাতিল করা হয়েছে।</strong> যেকোনো সহায়তার জন্য হটলাইন: <a href="tel:01581703822" class="font-mono font-bold underline">01581703822</a></div>
            </div>
          ` : `
            <!-- VISUAL TIMELINE STEPPER -->
            <div class="track-surface space-y-4">
              <div class="flex items-center justify-between text-xs font-extrabold text-slate-600 dark:text-slate-300">
                <span>📦 পার্সেল অগ্রগতি (লাইভ স্ট্যাটাস)</span>
                <span class="text-emerald-600 dark:text-emerald-400 font-mono text-sm">${progressPercent}%</span>
              </div>

              <div class="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                <div class="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500" style="width: ${progressPercent}%;"></div>
              </div>

              <div class="track-timeline pt-2">
                <div class="track-timeline-track">
                  <div class="track-timeline-progress" style="height: ${progressPercent}%;"></div>
                </div>
                ${steps.map((st, idx) => {
                  const isCurrent = st.active && (!steps[idx + 1] || !steps[idx + 1].active);
                  return `
                    <div class="track-step-node">
                      <div class="track-step-bullet ${st.active ? 'active' : 'inactive'} ${isCurrent ? 'current-pulse' : ''}">
                        ${st.active ? '✓' : st.stepNum}
                      </div>
                      <div class="flex items-center justify-between gap-2 flex-wrap">
                        <div>
                          <div class="text-xs sm:text-sm font-extrabold ${st.active ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-slate-500'}">${st.titleBn}</div>
                          <div class="text-[11px] ${st.active ? 'text-slate-500 dark:text-slate-400' : 'text-slate-400 dark:text-slate-600'} mt-0.5">${st.descBn}</div>
                        </div>
                        <span class="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full ${
                          st.active
                            ? (isCurrent ? 'bg-emerald-600 text-white shadow-xs' : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300')
                            : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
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
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="track-surface space-y-3">
              <div class="text-xs font-black text-emerald-600 dark:text-emerald-400 pb-2 border-b border-slate-200/80 dark:border-slate-700">📍 ডেলিভারি ও গ্রাহক তথ্য</div>
              <div class="space-y-2.5 text-xs">
                <div class="flex justify-between gap-3"><span class="text-slate-500">নাম:</span><span class="font-bold text-slate-900 dark:text-white text-right break-words">${escapeHtml(matchedOrder.customer_name || "সম্মানিত গ্রাহক")}</span></div>
                <div class="flex justify-between gap-3"><span class="text-slate-500">মোবাইল:</span><a href="tel:${escapeHtml(matchedOrder.phone)}" class="font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline">${escapeHtml(matchedOrder.phone || "")}</a></div>
                <div class="flex justify-between gap-3"><span class="text-slate-500 whitespace-nowrap">ঠিকানা:</span><span class="font-medium text-slate-800 dark:text-slate-200 text-right break-words">${escapeHtml(matchedOrder.address || "বাংলাদেশ")}</span></div>
              </div>
            </div>

            <div class="track-surface space-y-3">
              <div class="text-xs font-black text-emerald-600 dark:text-emerald-400 pb-2 border-b border-slate-200/80 dark:border-slate-700">💳 পেমেন্ট বিবরণী</div>
              <div class="space-y-2.5 text-xs">
                <div class="flex justify-between gap-3"><span class="text-slate-500">মেথড:</span><span class="font-bold text-slate-900 dark:text-white text-right">${escapeHtml(matchedOrder.payment_method || "Cash On Delivery (COD)")}</span></div>
                <div class="flex justify-between gap-3"><span class="text-slate-500">স্ট্যাটাস:</span><span class="px-2.5 py-0.5 rounded-full font-bold text-[10.5px] ${matchedOrder.payment_status === 'Paid' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'}">${escapeHtml(matchedOrder.payment_status || "COD")}</span></div>
                <div class="flex justify-between gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/80"><span class="text-slate-500 font-bold">সর্বমোট:</span><span class="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">${formatCurrency(totalAmount)}</span></div>
              </div>
            </div>
          </div>

          <!-- Itemized Order Products Table -->
          <div class="track-surface space-y-3">
            <div class="text-xs font-black text-slate-700 dark:text-slate-200 flex items-center justify-between pb-2 border-b border-slate-200/80 dark:border-slate-700">
              <span>📦 পণ্যের তালিকা (${items.length} টি)</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-xs text-left min-w-[340px]">
                <thead>
                  <tr class="text-slate-400 border-b border-slate-200/80 dark:border-slate-700">
                    <th class="py-2 font-semibold">পণ্য</th>
                    <th class="py-2 text-center font-semibold">পরিমাণ</th>
                    <th class="py-2 text-right font-semibold">দর</th>
                    <th class="py-2 text-right font-semibold">মোট</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-700/60">
                  ${items.map((it) => `
                    <tr>
                      <td class="py-2.5 pr-2 font-medium text-slate-900 dark:text-white">
                        <div>${escapeHtml(it.name)}</div>
                        ${(it.color || it.size) ? `<div class="text-[10.5px] text-emerald-600 dark:text-emerald-400 mt-0.5">${[it.color, it.size].filter(Boolean).map(escapeHtml).join(' / ')}</div>` : ''}
                      </td>
                      <td class="py-2.5 text-center font-mono font-bold">${it.quantity}</td>
                      <td class="py-2.5 text-right font-mono text-slate-600 dark:text-slate-400">${formatCurrency(it.price)}</td>
                      <td class="py-2.5 text-right font-mono font-bold">${formatCurrency(Number(it.price) * Number(it.quantity || 1))}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            <div class="pt-3 border-t border-slate-200/80 dark:border-slate-700 space-y-1.5 text-xs">
              <div class="flex justify-between text-slate-600 dark:text-slate-400"><span>সাবটোটাল:</span><span class="font-mono font-bold">${formatCurrency(subtotal)}</span></div>
              <div class="flex justify-between text-slate-600 dark:text-slate-400"><span>ডেলিভারি চার্জ:</span><span class="font-mono font-bold text-emerald-600">${deliveryFee === 0 ? 'ফ্রি' : formatCurrency(deliveryFee)}</span></div>
              <div class="flex justify-between text-sm font-black pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
                <span>সর্বমোট পরিশোধযোগ্য:</span>
                <span class="font-mono text-emerald-600 dark:text-emerald-400">${formatCurrency(totalAmount)}</span>
              </div>
            </div>
          </div>

          <!-- Action Toolbar with Animated Buttons -->
          <div class="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button type="button" class="tr-anim-btn btn-track-action" onclick="window.toggleTrackVoucherSection()">
              <span>📄</span> ইনভয়েস ভাউচার দেখুন / লুকান
            </button>
            <button type="button" class="tr-anim-btn btn-track-action" onclick="window.printVoucherOnly ? window.printVoucherOnly() : window.print()">
              <span>🖨️</span> ভাউচার প্রিন্ট
            </button>
            <a href="https://wa.me/8801581703822?text=${encodeURIComponent('হ্যালো Dream Cart BD, আমার অর্ডার #' + displayOrderId + ' সম্পর্কে জানতে চাই।')}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-search" style="height:40px;padding:0 18px;font-size:12.5px;">
              <span>💬</span> WhatsApp সহায়তা
              <span class="tr-btn-arrow">→</span>
            </a>
          </div>

        </div>

        <!-- Delivery Location Google Map Card -->
        <div class="track-card tr-anim-in tr-delay-1 print-hide space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 class="text-base font-extrabold text-slate-900 dark:text-white m-0">🗺️ ডেলিভারি লোকেশন ম্যাপ</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0 break-words">${escapeHtml(matchedOrder.address || 'বাংলাদেশ')}</p>
            </div>
            <a href="${escapeHtml(mapDirectionsUrl)}" target="_blank" rel="noopener noreferrer" class="tr-anim-btn btn-track-action self-start sm:self-auto">
              <span>🧭</span>
              <span>ম্যাপে দেখুন</span>
              <span class="tr-btn-arrow">↗</span>
            </a>
          </div>
          <div class="tr-map-wrap">
            <iframe src="${escapeHtml(mapEmbedUrl)}" class="w-full h-full border-0 block" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Delivery Location Map"></iframe>
          </div>
        </div>

        <!-- Collapsible Official Invoice Voucher Section -->
        <div id="track-voucher-section" class="hidden space-y-3 pt-2">
          ${renderVoucher(matchedOrder, { items, subtotal, deliveryFee, totalAmount, displayOrderId, dateStr })}
        </div>
      `)}

    </div>
  `;
}
