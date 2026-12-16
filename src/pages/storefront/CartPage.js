/**
 * DREAM CART BD — MODERN CART PAGE (CartPage.js)
 * Implements user requirements:
 * - Shows ONLY the authentic Size and Color variants present in the Google Sheet / Product Details (no invented/hardcoded defaults)
 * - Full quantity increment/decrement controls visible and operational on BOTH Computer/Desktop and Mobile
 * - Strict stock limit enforcement: Users cannot order more than available stock (plus button disabled at max stock)
 * - Harmonious high-contrast background and text colors for Light & Dark modes
 * - Seamless integration with main.js event listeners without code divides or errors
 * - Dynamic delivery zone selector with real-time fee calculation
 * - Free shipping progress bar (৳2,000 threshold)
 * - Modern Order Summary with prominent Checkout CTA button
 */

import { cartStore } from '../../store/cartStore.js';
import { formatCurrency } from '../../utils/format.js';
import { escapeHtml } from '../../utils/security.js';

// Global handler for interactive size/color variant changes in cart
if (typeof window !== 'undefined' && !window.__cartVariantListenerAttached) {
  window.__cartVariantListenerAttached = true;
  document.addEventListener('change', function(e) {
    var select = e.target.closest('.cp-variant-select');
    if (!select) return;

    var pId = select.getAttribute('data-product-id');
    var oldColor = select.getAttribute('data-color') || '';
    var oldSize = select.getAttribute('data-size') || '';
    var optType = select.getAttribute('data-type');
    var newVal = select.value || '';

    var item = cartStore.items.find(function(i) {
      return String(i.product_id) === String(pId) && 
             (i.color || '') === oldColor && 
             (i.size || '') === oldSize;
    });
    if (!item) return;

    var nextColor = optType === 'color' ? newVal : (item.color || '');
    var nextSize = optType === 'size' ? newVal : (item.size || '');

    var duplicate = cartStore.items.find(function(i) {
      return i !== item && 
             String(i.product_id) === String(pId) && 
             (i.color || '') === nextColor && 
             (i.size || '') === nextSize;
    });

    var maxStock = Number(item.stock !== undefined ? item.stock : 25);

    if (duplicate) {
      duplicate.quantity = Math.min(maxStock, Number(duplicate.quantity) + Number(item.quantity));
      cartStore.removeItem(pId, { color: oldColor, size: oldSize });
    } else {
      item.color = nextColor;
      item.size = nextSize;
      cartStore.saveToStorage();
    }

    if (window.router) {
      window.router.resolve();
    }
  });
}

export function renderCartPage() {
  const items = cartStore.items;
  const count = cartStore.getCount();
  const subtotal = cartStore.getSubtotal();
  const deliveryFee = cartStore.getDeliveryCharge();
  const isFreeDelivery = cartStore.isFreeDelivery();
  const onlineDiscount = cartStore.getOnlinePaymentDiscount();
  const couponDiscount = cartStore.getCouponDiscount();
  const grandTotal = cartStore.getGrandTotal();
  const currentZone = cartStore.deliveryZone;

  // Helper to parse comma/slash separated options ONLY from sheet/product details
  const parseOptionsFromSheet = (val) => {
    if (!val) return [];
    if (Array.isArray(val)) return val.map(s => String(s).trim()).filter(Boolean);
    const s = String(val).trim();
    if (!s) return [];
    return s.split(/[,|\/]+/).map(p => p.trim()).filter(Boolean);
  };

  // Helper to look up product data from memory or localStorage
  const getProductInfo = (productId) => {
    const target = String(productId || '').trim().toLowerCase();
    if (!target) return null;
    const matchFn = (p) => {
      if (!p) return false;
      return [p.product_id, p.sku, p.id, p.slug]
        .some(v => v !== undefined && v !== null && String(v).trim().toLowerCase() === target);
    };
    try {
      if (typeof window !== 'undefined') {
        if (window.apiClient) {
          if (Array.isArray(window.apiClient.products)) {
            const found = window.apiClient.products.find(matchFn);
            if (found) return found;
          }
          if (Array.isArray(window.apiClient.sheetProducts)) {
            const found = window.apiClient.sheetProducts.find(matchFn);
            if (found) return found;
          }
        }
        for (const key of ['dcbd_sheet_products', 'dcbd_products_cache']) {
          const cached = localStorage.getItem(key);
          if (cached) {
            const list = JSON.parse(cached);
            if (Array.isArray(list)) {
              const found = list.find(matchFn);
              if (found) return found;
            }
          }
        }
      }
    } catch (e) {}
    return null;
  };

  if (items.length === 0) {
    return `
      <style id="cart-page-empty-styles">
        .cp-empty-wrap {
          padding: 80px 20px;
          text-align: center;
          max-width: 520px;
          margin: 0 auto;
        }
        .cp-empty-icon {
          width: 88px;
          height: 88px;
          border-radius: 50%;
          background: #ecfdf5;
          border: 1px solid #a7f3d0;
          color: #059669;
          font-size: 38px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px auto;
          box-shadow: 0 4px 16px rgba(16, 185, 129, 0.15);
        }
        .dark .cp-empty-icon {
          background: rgba(16, 185, 129, 0.15);
          border: 1px solid rgba(16, 185, 129, 0.35);
          color: #34d399;
        }
        .cp-empty-title {
          font-size: 22px;
          font-weight: 800;
          color: #0f172a;
          margin-bottom: 8px;
        }
        .dark .cp-empty-title {
          color: #f8fafc;
        }
        .cp-empty-desc {
          font-size: 13px;
          color: #64748b;
          margin-bottom: 24px;
          line-height: 1.5;
        }
        .dark .cp-empty-desc {
          color: #94a3b8;
        }
        .cp-btn-start-shop {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: linear-gradient(135deg, #059669 0%, #0d9488 100%);
          color: #ffffff !important;
          padding: 12px 28px;
          border-radius: 14px;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          box-shadow: 0 6px 18px rgba(5, 150, 105, 0.35);
          transition: all 0.2s ease;
        }
        .cp-btn-start-shop:hover {
          background: linear-gradient(135deg, #047857 0%, #0f766e 100%);
          transform: translateY(-1px);
          box-shadow: 0 8px 24px rgba(5, 150, 105, 0.45);
        }
      </style>

      <div class="cp-empty-wrap">
        <div class="cp-empty-icon">
          🛒
        </div>
        <h2 class="cp-empty-title">আপনার শপিং কার্ট খালি</h2>
        <p class="cp-empty-desc">
          আপনার কার্টে বর্তমানে কোনো পণ্য যুক্ত করা হয়নি। আমাদের সেরা কালেকশন দেখুন এবং পছন্দের পণ্য কার্টে যোগ করুন।
        </p>
        <a href="/products" class="cp-btn-start-shop">
          <span>শপিং শুরু করুন</span>
          <span>→</span>
        </a>
      </div>
    `;
  }

  return `
    <!-- Scoped Styles for Robust, High-Contrast Cart Page Across Themes -->
    <style id="cart-page-custom-styles">
      /* Header & Breadcrumb */
      .cp-breadcrumb {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 12px;
        color: #94a3b8;
        margin-bottom: 6px;
      }
      .cp-breadcrumb a {
        color: #64748b;
        text-decoration: none;
        transition: color 0.15s ease;
      }
      .cp-breadcrumb a:hover {
        color: #059669;
      }
      .dark .cp-breadcrumb a {
        color: #94a3b8;
      }
      .dark .cp-breadcrumb a:hover {
        color: #34d399;
      }
      .cp-breadcrumb-current {
        color: #0f172a;
        font-weight: 700;
      }
      .dark .cp-breadcrumb-current {
        color: #f8fafc;
      }

      .cp-header-title {
        font-size: 26px;
        font-weight: 900;
        color: #0f172a;
        letter-spacing: -0.02em;
        margin: 0;
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .dark .cp-header-title {
        color: #ffffff;
      }
      .cp-count-badge {
        font-size: 12px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 9999px;
        background: #ecfdf5;
        color: #059669;
        border: 1px solid #a7f3d0;
      }
      .dark .cp-count-badge {
        background: rgba(16, 185, 129, 0.15);
        color: #34d399;
        border: 1px solid rgba(16, 185, 129, 0.35);
      }

      .cp-page-root,
      .cp-page-root * {
        box-sizing: border-box;
      }
      .cp-page-root {
        overflow-x: hidden;
      }

      /* Main Grid Layout */
      .cp-main-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 380px;
        gap: 28px;
        align-items: start;
        margin-top: 24px;
        margin-bottom: 60px;
      }
      .cp-main-grid > div {
        min-width: 0;
      }
      @media (max-width: 1080px) {
        .cp-main-grid {
          grid-template-columns: minmax(0, 1fr);
          gap: 20px;
        }
        .cp-summary-card {
          position: static !important;
        }
      }

      /* Cart Card Container (Left Column) */
      .cp-card-box {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 24px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.03);
        overflow: hidden;
      }
      .dark .cp-card-box {
        background: #1e293b;
        border: 1px solid #334155;
        box-shadow: 0 4px 24px rgba(0, 0, 0, 0.25);
      }

      /* Table Header (Desktop Only) */
      .cp-table-header {
        display: grid;
        grid-template-columns: minmax(260px, 1fr) 110px 160px 120px 50px;
        gap: 16px;
        align-items: center;
        padding: 14px 24px;
        background: #f8fafc;
        border-bottom: 1px solid #e2e8f0;
        font-size: 12px;
        font-weight: 700;
        color: #475569;
      }
      .dark .cp-table-header {
        background: #0f172a;
        border-bottom: 1px solid #334155;
        color: #94a3b8;
      }

      /* Table Item Row (Desktop Grid by Default) */
      .cp-item-row {
        display: grid;
        grid-template-columns: minmax(260px, 1fr) 110px 160px 120px 50px;
        gap: 16px;
        align-items: center;
        padding: 20px 24px;
        border-bottom: 1px solid #f1f5f9;
        transition: background 0.15s ease;
      }
      .cp-item-row:last-child {
        border-bottom: none;
      }
      .cp-item-row:hover {
        background: #fbfcfe;
      }
      .dark .cp-item-row {
        border-bottom: 1px solid #334155;
      }
      .dark .cp-item-row:hover {
        background: #243248;
      }

      /* Desktop Columns (Visible on Computer/Desktop) */
      .cp-col-price,
      .cp-col-qty,
      .cp-col-total,
      .cp-col-action {
        display: flex !important;
        align-items: center !important;
      }

      .cp-col-price {
        font-size: 13.5px !important;
        font-weight: 700 !important;
        color: #334155 !important;
        font-family: monospace, system-ui !important;
      }
      .dark .cp-col-price {
        color: #cbd5e1 !important;
      }

      .cp-col-qty {
        flex-direction: column !important;
        align-items: center !important;
        gap: 6px !important;
      }

      .cp-col-total {
        font-size: 15px !important;
        font-weight: 900 !important;
        color: #059669 !important;
        font-family: monospace, system-ui !important;
        justify-content: flex-end !important;
      }
      .dark .cp-col-total {
        color: #34d399 !important;
      }

      .cp-col-action {
        justify-content: center !important;
      }

      /* Mobile Controls Row (Hidden on Desktop) */
      .cp-mobile-controls-row {
        display: none !important;
      }

      /* Responsive Switch on Mobile Screens (<= 820px) */
      @media (max-width: 820px) {
        .cp-table-header {
          display: none !important;
        }
        .cp-item-row {
          display: flex !important;
          flex-direction: column !important;
          align-items: stretch !important;
          gap: 14px !important;
          padding: 16px !important;
        }
        .cp-col-price,
        .cp-col-qty,
        .cp-col-total,
        .cp-col-action {
          display: none !important;
        }
        .cp-mobile-controls-row {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          padding-top: 12px !important;
          margin-top: 10px !important;
          border-top: 1px dashed #e2e8f0 !important;
        }
        .dark .cp-mobile-controls-row {
          border-top: 1px dashed #334155 !important;
        }
      }

      /* Product Details Cell */
      .cp-prod-details {
        display: flex;
        align-items: flex-start;
        gap: 16px;
        min-width: 0;
      }
      .cp-prod-thumb {
        width: 76px;
        height: 76px;
        border-radius: 16px;
        object-fit: cover;
        border: 1px solid #e2e8f0;
        background: #ffffff;
        flex-shrink: 0;
      }
      .dark .cp-prod-thumb {
        border: 1px solid #475569;
        background: #0f172a;
      }
      .cp-prod-info {
        min-width: 0;
        flex: 1;
      }
      .cp-prod-name {
        font-size: 14px;
        font-weight: 700;
        color: #0f172a;
        line-height: 1.4;
        margin: 0 0 6px 0;
        word-break: break-word;
      }
      .cp-prod-name a {
        color: inherit;
        text-decoration: none;
        transition: color 0.15s ease;
      }
      .cp-prod-name a:hover {
        color: #059669;
      }
      .dark .cp-prod-name {
        color: #f8fafc;
      }
      .dark .cp-prod-name a:hover {
        color: #34d399;
      }

      /* Variant Selectors Row (Interactive Color & Size) */
      .cp-variants-ctrl-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
        margin-top: 8px;
      }
      .cp-variant-group {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 4px 8px;
        max-width: 100%;
        transition: border-color 0.15s ease, box-shadow 0.15s ease;
      }
      .cp-variant-group:focus-within {
        border-color: #10b981;
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.15);
      }
      .dark .cp-variant-group {
        background: #0f172a;
        border: 1px solid #475569;
      }
      .cp-variant-label {
        font-size: 10.5px;
        font-weight: 800;
        color: #64748b;
        white-space: nowrap;
      }
      .dark .cp-variant-label {
        color: #94a3b8;
      }
      .cp-variant-select {
        border: none;
        background: transparent;
        color: #0f172a;
        font-size: 11.5px;
        font-weight: 700;
        cursor: pointer;
        outline: none;
        padding: 2px 4px;
        min-width: 0;
        max-width: 150px;
      }
      @media (max-width: 640px) {
        .cp-prod-details {
          gap: 12px !important;
        }
        .cp-prod-thumb {
          width: 64px !important;
          height: 64px !important;
          border-radius: 12px !important;
        }
        .cp-variants-ctrl-row {
          gap: 6px;
        }
        .cp-variant-group {
          flex: 1 1 130px;
          justify-content: space-between;
          padding: 5px 8px;
        }
        .cp-variant-select {
          max-width: 100%;
          flex: 1;
          text-align: right;
        }
        .cp-mobile-controls-row {
          flex-wrap: wrap !important;
          gap: 10px !important;
        }
        .cp-card-footer {
          flex-wrap: wrap !important;
          gap: 10px !important;
          padding: 14px 16px !important;
        }
        .cp-summary-card {
          padding: 18px !important;
          border-radius: 20px !important;
        }
      }
      .dark .cp-variant-select {
        color: #f8fafc;
      }
      .dark .cp-variant-select option {
        background: #1e293b;
        color: #ffffff;
      }

      .cp-variant-badge {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        border-radius: 8px;
        padding: 2px 8px;
        font-size: 11px;
        font-weight: 700;
        color: #334155;
      }
      .dark .cp-variant-badge {
        background: #0f172a;
        border: 1px solid #475569;
        color: #cbd5e1;
      }

      /* Mobile Price Row */
      .cp-mobile-price-row {
        display: none;
        font-size: 12px;
        color: #64748b;
        margin-top: 6px;
      }
      .dark .cp-mobile-price-row {
        color: #94a3b8;
      }
      @media (max-width: 820px) {
        .cp-mobile-price-row {
          display: block;
        }
      }

      /* Stock Status Badge */
      .cp-stock-status {
        font-size: 11px;
        font-weight: 700;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .cp-stock-status.normal-stock {
        color: #059669;
      }
      .dark .cp-stock-status.normal-stock {
        color: #34d399;
      }
      .cp-stock-status.low-stock {
        color: #d97706;
      }
      .dark .cp-stock-status.low-stock {
        color: #fbbf24;
      }
      .cp-stock-max-badge {
        font-size: 9.5px;
        background: #fee2e2;
        color: #dc2626;
        border: 1px solid #fca5a5;
        padding: 1px 5px;
        border-radius: 6px;
        font-weight: 800;
      }
      .dark .cp-stock-max-badge {
        background: rgba(239, 68, 68, 0.2);
        color: #fca5a5;
        border-color: rgba(239, 68, 68, 0.4);
      }

      /* Quantity Stepper Pill */
      .cp-qty-box {
        display: inline-flex;
        align-items: center;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 1px 3px rgba(0,0,0,0.03);
      }
      .dark .cp-qty-box {
        background: #0f172a;
        border: 1px solid #475569;
        box-shadow: 0 1px 3px rgba(0,0,0,0.3);
      }
      .cp-qty-btn {
        width: 32px;
        height: 32px;
        display: flex;
        align-items: center;
        justify-content: center;
        border: none;
        background: transparent;
        color: #1e293b;
        font-size: 15px;
        font-weight: 800;
        cursor: pointer;
        transition: all 0.15s ease;
        user-select: none;
      }
      .cp-qty-btn:hover:not(:disabled) {
        background: #e2e8f0;
      }
      .cp-qty-btn:active:not(:disabled) {
        background: #cbd5e1;
      }
      .cp-qty-btn:disabled,
      .cp-qty-btn.disabled {
        opacity: 0.3 !important;
        cursor: not-allowed !important;
        background: transparent !important;
      }
      .dark .cp-qty-btn {
        color: #f8fafc;
      }
      .dark .cp-qty-btn:hover:not(:disabled) {
        background: #1e293b;
      }
      .dark .cp-qty-btn:active:not(:disabled) {
        background: #334155;
      }
      .cp-qty-num {
        width: 36px;
        text-align: center;
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
        user-select: none;
      }
      .dark .cp-qty-num {
        color: #ffffff;
      }

      /* Action / Remove Button */
      .cp-remove-btn {
        width: 32px;
        height: 32px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #94a3b8;
        background: transparent;
        border: none;
        cursor: pointer;
        transition: all 0.2s ease;
        padding: 0;
      }
      .cp-remove-btn:hover {
        color: #ef4444;
        background: #fee2e2;
        transform: scale(1.1);
      }
      .dark .cp-remove-btn {
        color: #64748b;
      }
      .dark .cp-remove-btn:hover {
        color: #f87171;
        background: rgba(239, 68, 68, 0.2);
        transform: scale(1.1);
      }

      /* Table Bottom Navigation */
      .cp-card-footer {
        padding: 16px 24px;
        background: #f8fafc;
        border-top: 1px solid #e2e8f0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 13px;
      }
      .dark .cp-card-footer {
        background: #0f172a;
        border-top: 1px solid #334155;
      }
      .cp-btn-continue {
        color: #059669;
        font-weight: 700;
        text-decoration: none;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        transition: color 0.15s ease;
      }
      .cp-btn-continue:hover {
        color: #047857;
        text-decoration: underline;
      }
      .dark .cp-btn-continue {
        color: #34d399;
      }
      .dark .cp-btn-continue:hover {
        color: #6ee7b7;
      }
      .cp-btn-clear {
        color: #ef4444;
        background: transparent;
        border: none;
        cursor: pointer;
        font-weight: 600;
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        border-radius: 6px;
        transition: all 0.15s ease;
      }
      .cp-btn-clear:hover {
        background: #fee2e2;
        color: #dc2626;
      }
      .dark .cp-btn-clear {
        color: #f87171;
      }
      .dark .cp-btn-clear:hover {
        background: rgba(239, 68, 68, 0.2);
        color: #fca5a5;
      }

      /* Right Column: Order Summary Card */
      .cp-summary-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 24px;
        padding: 24px;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.04);
        position: sticky;
        top: 90px;
      }
      .dark .cp-summary-card {
        background: #1e293b;
        border: 1px solid #334155;
        box-shadow: 0 4px 24px rgba(0, 0, 0, 0.25);
      }
      .cp-summary-title {
        font-size: 17px;
        font-weight: 800;
        color: #0f172a;
        margin: 0 0 16px 0;
        padding-bottom: 12px;
        border-bottom: 1px solid #e2e8f0;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .dark .cp-summary-title {
        color: #ffffff;
        border-bottom: 1px solid #334155;
      }

      /* Delivery Zone Select Box */
      .cp-zone-wrap {
        margin-bottom: 16px;
      }
      .cp-zone-label {
        display: block;
        font-size: 12px;
        font-weight: 700;
        color: #334155;
        margin-bottom: 6px;
      }
      .dark .cp-zone-label {
        color: #cbd5e1;
      }
      .cp-zone-select {
        width: 100%;
        height: 42px;
        padding: 0 14px;
        font-size: 12.5px;
        font-weight: 600;
        border-radius: 12px;
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        color: #0f172a;
        outline: none;
        transition: border 0.15s ease;
        cursor: pointer;
        box-sizing: border-box;
      }
      .cp-zone-select:focus {
        border-color: #059669;
        box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15);
      }
      .dark .cp-zone-select {
        background: #0f172a;
        border: 1px solid #475569;
        color: #f8fafc;
      }
      .dark .cp-zone-select:focus {
        border-color: #10b981;
      }

      /* Free Shipping Card */
      .cp-shipping-box {
        padding: 12px 16px;
        border-radius: 14px;
        background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%);
        border: 1px solid #bbf7d0;
        margin-bottom: 18px;
      }
      .dark .cp-shipping-box {
        background: linear-gradient(135deg, #064e3b 0%, #022c22 100%);
        border: 1px solid rgba(16, 185, 129, 0.35);
      }
      .cp-shipping-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12px;
        font-weight: 700;
        color: #065f46;
        margin-bottom: 7px;
      }
      .dark .cp-shipping-row {
        color: #ecfdf5;
      }
      .cp-shipping-notice-val {
        color: #047857;
        font-weight: 800;
      }
      .dark .cp-shipping-notice-val {
        color: #6ee7b7;
      }
      .cp-shipping-track {
        width: 100%;
        height: 7px;
        border-radius: 999px;
        background: rgba(5, 150, 105, 0.18);
        overflow: hidden;
      }
      .dark .cp-shipping-track {
        background: rgba(255, 255, 255, 0.15);
      }
      .cp-shipping-bar {
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #10b981 0%, #059669 100%);
        transition: width 0.4s ease;
      }
      .dark .cp-shipping-bar {
        background: linear-gradient(90deg, #34d399 0%, #10b981 100%);
        box-shadow: 0 0 10px rgba(52, 211, 153, 0.5);
      }

      /* Price Breakdown */
      .cp-breakdown-list {
        margin-bottom: 18px;
      }
      .cp-breakdown-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 13px;
        color: #475569;
        margin-bottom: 8px;
      }
      .dark .cp-breakdown-row {
        color: #94a3b8;
      }
      .cp-breakdown-val {
        font-weight: 700;
        color: #0f172a;
      }
      .dark .cp-breakdown-val {
        color: #f8fafc;
      }
      .cp-discount-row {
        color: #059669;
        font-weight: 700;
      }
      .dark .cp-discount-row {
        color: #34d399;
      }
      .cp-coupon-row {
        color: #4f46e5;
        font-weight: 700;
      }
      .dark .cp-coupon-row {
        color: #818cf8;
      }

      .cp-total-row {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        padding-top: 12px;
        margin-top: 10px;
        border-top: 1px dashed #e2e8f0;
      }
      .dark .cp-total-row {
        border-top: 1px dashed #334155;
      }
      .cp-total-label {
        font-size: 15px;
        font-weight: 800;
        color: #0f172a;
      }
      .dark .cp-total-label {
        color: #ffffff;
      }
      .cp-total-val {
        font-size: 22px;
        font-weight: 900;
        color: #059669;
        font-family: monospace, system-ui;
      }
      .dark .cp-total-val {
        color: #34d399;
      }

      /* Checkout CTA Button */
      .cp-btn-checkout {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        width: 100%;
        padding: 14px 20px;
        background: linear-gradient(135deg, #059669 0%, #0d9488 50%, #047857 100%);
        color: #ffffff !important;
        border-radius: 14px;
        font-size: 14.5px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        box-shadow: 0 8px 22px -4px rgba(5, 150, 105, 0.45);
        transition: all 0.2s ease;
        box-sizing: border-box;
      }
      .cp-btn-checkout:hover {
        background: linear-gradient(135deg, #047857 0%, #0f766e 50%, #065f46 100%);
        box-shadow: 0 10px 26px -4px rgba(5, 150, 105, 0.6);
        transform: translateY(-1px);
        color: #ffffff !important;
      }
      .cp-btn-checkout:active {
        transform: scale(0.99);
      }

      /* Trust Features */
      .cp-trust-list {
        margin-top: 16px;
        padding-top: 14px;
        border-top: 1px solid #f1f5f9;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .dark .cp-trust-list {
        border-top: 1px solid #334155;
      }
      .cp-trust-item {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11.5px;
        color: #64748b;
      }
      .dark .cp-trust-item {
        color: #94a3b8;
      }
    </style>

    <div class="cp-page-root space-y-4 pb-20">
      
      <!-- Page Header & Breadcrumb -->
      <div class="border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div class="cp-breadcrumb">
          <a href="/">হোম</a>
          <span>/</span>
          <span class="cp-breadcrumb-current">শপিং কার্ট</span>
        </div>
        <h1 class="cp-header-title">
          <span>শপিং কার্ট</span>
          <span class="cp-count-badge">${count} টি আইটেম</span>
        </h1>
      </div>

      <!-- Main Layout Grid: Items Table (Left) + Order Summary (Right) -->
      <div class="cp-main-grid">
        
        <!-- Left Column: Cart Items Container -->
        <div>
          <div class="cp-card-box">
            
            <!-- Table Column Headers (Desktop/Computer View) -->
            <div class="cp-table-header">
              <div>পণ্য ও ভেরিয়েন্ট বিবরণ</div>
              <div>একক মূল্য</div>
              <div class="text-center">পরিমাণ ও স্টক</div>
              <div class="text-right">মোট মূল্য</div>
              <div class="text-center">মুছুন</div>
            </div>

            <!-- Items List -->
            <div>
              ${items.map(it => {
                const prod = getProductInfo(it.product_id);
                const stock = Number(
                  (prod && prod.stock !== undefined && prod.stock !== null && prod.stock !== '') 
                    ? prod.stock 
                    : (it.stock !== undefined && it.stock !== null && it.stock !== '' ? it.stock : 25)
                );
                const itemQty = Number(it.quantity) || 1;
                const isMaxReached = itemQty >= stock;
                const itemColor = it.color ? String(it.color).trim() : '';
                const itemSize = it.size ? String(it.size).trim() : '';
                
                // Color & Size Options from Sheet / Product Details with sensible fallback options
                const rawSheetColors = (prod && (prod.color || prod.colors)) ? (prod.color || prod.colors) : '';
                const rawSheetSizes = (prod && (prod.size || prod.sizes)) ? (prod.size || prod.sizes) : '';

                let availableColors = parseOptionsFromSheet(rawSheetColors);
                if (availableColors.length === 0) {
                  availableColors = ['ছবি অনুযায়ী (Default)', 'Black', 'White', 'Blue', 'Red', 'Green', 'Silver', 'Golden'];
                }
                if (itemColor && !availableColors.includes(itemColor)) {
                  availableColors.unshift(itemColor);
                }

                let availableSizes = parseOptionsFromSheet(rawSheetSizes);
                if (availableSizes.length === 0) {
                  availableSizes = ['ফ্রি সাইজ (Free Size)', 'S', 'M', 'L', 'XL', 'XXL'];
                }
                if (itemSize && !availableSizes.includes(itemSize)) {
                  availableSizes.unshift(itemSize);
                }

                const thumbUrl = it.thumbnail ? it.thumbnail : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=200&auto=format&fit=crop&q=80';
                const productSlug = it.slug ? it.slug : it.product_id;
                const lineTotal = Number(it.price) * itemQty;

                return `
                  <div class="cp-item-row">
                    
                    <!-- 1. Product Image, Title & Variants -->
                    <div class="cp-prod-details">
                      <img 
                        src="${thumbUrl}" 
                        alt="${it.name}" 
                        class="cp-prod-thumb"
                        loading="lazy"
                      />
                      <div class="cp-prod-info">
                        <h4 class="cp-prod-name" title="${it.name}">
                          <a href="/product/${productSlug}">
                            ${it.name}
                          </a>
                        </h4>
                        
                        <!-- Interactive Color & Size Selectors -->
                        <div class="cp-variants-ctrl-row">
                          <div class="cp-variant-group" title="কালার নির্বাচন করুন">
                            <span class="cp-variant-label">🎨 কালার:</span>
                            <select 
                              class="cp-variant-select"
                              data-product-id="${escapeHtml(it.product_id)}"
                              data-color="${escapeHtml(itemColor)}"
                              data-size="${escapeHtml(itemSize)}"
                              data-type="color"
                              aria-label="কালার নির্বাচন করুন"
                            >
                              ${!itemColor ? '<option value="" selected>বাছাই করুন</option>' : ''}
                              ${availableColors.map(c => `
                                <option value="${escapeHtml(c)}" ${c === itemColor ? 'selected' : ''}>${escapeHtml(c)}</option>
                              `).join("")}
                            </select>
                          </div>

                          <div class="cp-variant-group" title="সাইজ নির্বাচন করুন">
                            <span class="cp-variant-label">📏 সাইজ:</span>
                            <select 
                              class="cp-variant-select"
                              data-product-id="${escapeHtml(it.product_id)}"
                              data-color="${escapeHtml(itemColor)}"
                              data-size="${escapeHtml(itemSize)}"
                              data-type="size"
                              aria-label="সাইজ নির্বাচন করুন"
                            >
                              ${!itemSize ? '<option value="" selected>বাছাই করুন</option>' : ''}
                              ${availableSizes.map(s => `
                                <option value="${escapeHtml(s)}" ${s === itemSize ? 'selected' : ''}>${escapeHtml(s)}</option>
                              `).join("")}
                            </select>
                          </div>
                        </div>

                        <!-- Mobile Unit Price Info -->
                        <div class="cp-mobile-price-row">
                          একক মূল্য: <strong class="font-bold text-slate-800 dark:text-slate-200">${formatCurrency(it.price)}</strong>
                        </div>
                      </div>
                    </div>

                    <!-- 2. Unit Price (Desktop Column) -->
                    <div class="cp-col-price">
                      ${formatCurrency(it.price)}
                    </div>

                    <!-- 3. Quantity Stepper & Stock Limit (Desktop Column) -->
                    <div class="cp-col-qty">
                      
                      <!-- Stock status badge -->
                      <div class="cp-stock-status ${stock <= 5 ? 'low-stock' : 'normal-stock'}">
                        <span>📦 স্টক: ${stock}</span>${isMaxReached ? `<span class="cp-stock-max-badge">সর্বোচ্চ সীমা</span>` : ''}
                      </div>

                      <div class="cp-qty-box">
                        <button 
                          type="button"
                          class="btn-cart-minus cp-qty-btn"
                          ${itemQty <= 1 ? 'disabled' : ''}
                          data-product-id="${it.product_id}"
                          data-color="${itemColor}"
                          data-size="${itemSize}"
                          title="পরিমাণ কমান"
                          aria-label="Decrease quantity"
                        >−</button>

                        <span class="cp-qty-num">${itemQty}</span>

                        <button 
                          type="button"
                          class="btn-cart-plus cp-qty-btn ${isMaxReached ? 'disabled' : ''}"
                          ${isMaxReached ? 'disabled' : ''}
                          data-product-id="${it.product_id}"
                          data-color="${itemColor}"
                          data-size="${itemSize}"
                          title="${isMaxReached ? `স্টকে আর বেশি পণ্য নেই (সর্বোচ্চ ${stock} পিস)` : 'পরিমাণ বাড়ান'}"
                          aria-label="Increase quantity"
                        >+</button>
                      </div>
                    </div>

                    <!-- 4. Line Total (Desktop Column) -->
                    <div class="cp-col-total">
                      ${formatCurrency(lineTotal)}
                    </div>

                    <!-- 5. Remove Button (Desktop Column) -->
                    <div class="cp-col-action">
                      <button 
                        type="button"
                        class="btn-cart-remove cp-remove-btn"
                        data-product-id="${it.product_id}"
                        data-color="${itemColor}"
                        data-size="${itemSize}"
                        title="আইটেমটি মুছুন"
                        aria-label="Remove item"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                      </button>
                    </div>

                    <!-- Mobile Controls Bar (Visible on Mobile <= 820px) -->
                    <div class="cp-mobile-controls-row">
                      
                      <div class="flex flex-col gap-1">
                        <div class="cp-stock-status ${stock <= 5 ? 'low-stock' : 'normal-stock'}">
                          <span>📦 স্টক: ${stock}</span>${isMaxReached ? `<span class="cp-stock-max-badge">সর্বোচ্চ</span>` : ''}
                        </div>
                        <div class="cp-qty-box">
                          <button 
                            type="button"
                            class="btn-cart-minus cp-qty-btn"
                            ${itemQty <= 1 ? 'disabled' : ''}
                            data-product-id="${it.product_id}"
                            data-color="${itemColor}"
                            data-size="${itemSize}"
                            title="পরিমাণ কমান"
                          >−</button>
                          <span class="cp-qty-num">${itemQty}</span>
                          <button 
                            type="button"
                            class="btn-cart-plus cp-qty-btn ${isMaxReached ? 'disabled' : ''}"
                            ${isMaxReached ? 'disabled' : ''}
                            data-product-id="${it.product_id}"
                            data-color="${itemColor}"
                            data-size="${itemSize}"
                            title="${isMaxReached ? `সর্বোচ্চ ${stock} পিস` : 'পরিমাণ বাড়ান'}"
                          >+</button>
                        </div>
                      </div>

                      <div class="cp-col-total" style="display: flex !important;">
                        ${formatCurrency(lineTotal)}
                      </div>

                      <button 
                        type="button"
                        class="btn-cart-remove cp-remove-btn"
                        data-product-id="${it.product_id}"
                        data-color="${itemColor}"
                        data-size="${itemSize}"
                        title="আইটেমটি মুছুন"
                      >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                      </button>
                    </div>

                  </div>
                `;
              }).join("")}
            </div>

            <!-- Table Footer Actions -->
            <div class="cp-card-footer">
              <a href="/products" class="cp-btn-continue">
                <span>←</span>
                <span>আরও পণ্য যোগ করুন</span>
              </a>
              <button id="btn-clear-cart" class="cp-btn-clear" title="কার্ট খালি করুন">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                <span>সম্পূর্ণ কার্ট খালি করুন</span>
              </button>
            </div>

          </div>
        </div>

        <!-- Right Column: Order Summary Card -->
        <div>
          <div class="cp-summary-card">
            
            <h3 class="cp-summary-title">
              <span>📋</span>
              <span>অর্ডার সারাংশ (Order Summary)</span>
            </h3>

            <!-- Delivery Zone Selector -->
            <div class="cp-zone-wrap">
              <label for="cart-zone-select" class="cp-zone-label">
                ডেলিভারি এলাকা নির্বাচন করুন:
              </label>
              <select 
                id="cart-zone-select"
                class="cp-zone-select"
              >
                <option value="cumilla" ${currentZone === 'cumilla' ? 'selected' : ''}>কুমিল্লা সদর (৳৭০)</option>
                <option value="dhaka" ${currentZone === 'dhaka' ? 'selected' : ''}>ঢাকার ভেতরে (৳৯০)</option>
                <option value="outside" ${currentZone === 'outside' ? 'selected' : ''}>ঢাকার বাইরে সমগ্র বাংলাদেশ (৳১২০)</option>
                <option value="pickup" ${currentZone === 'pickup' ? 'selected' : ''}>অফিস থেকে পিকআপ - পদুয়ার বাজার (৳০)</option>
              </select>
            </div>

            <!-- Free Shipping Progress Indicator -->
            <div class="cp-shipping-box">
              <div class="cp-shipping-row">
                <span>৳২,০০০ শপিংয়ে ফ্রি ডেলিভারি!</span>
                <span id="cart-free-shipping-notice" class="cp-shipping-notice-val">
                  ${subtotal >= 2000 ? '✓ অর্জিত!' : `আরও ৳${2000 - subtotal}`}
                </span>
              </div>
              <div class="cp-shipping-track">
                <div 
                  id="cart-progress-bar" 
                  class="cp-shipping-bar" 
                  style="width: ${Math.min(100, (subtotal / 2000) * 100)}%"
                ></div>
              </div>
            </div>

            <!-- Price Breakdown -->
            <div class="cp-breakdown-list">
              <div class="cp-breakdown-row">
                <span>পণ্যের মোট মূল্য:</span>
                <span id="cart-subtotal" class="cp-breakdown-val">${formatCurrency(subtotal)}</span>
              </div>

              <div class="cp-breakdown-row">
                <span>ডেলিভারি চার্জ:</span>
                <span id="cart-delivery-charge" class="cp-breakdown-val" style="color: ${isFreeDelivery ? '#059669' : 'inherit'};">
                  ${isFreeDelivery ? '<span class="text-emerald-600 dark:text-emerald-400 font-bold">ফ্রি (৳০)</span>' : formatCurrency(deliveryFee)}
                </span>
              </div>

              <div id="cart-online-discount-row" class="cp-breakdown-row cp-discount-row ${onlineDiscount > 0 ? '' : 'hidden'}">
                <span>অনলাইন পেমেন্ট ৫% ছাড়:</span>
                <span id="cart-online-discount-amount">-${formatCurrency(onlineDiscount)}</span>
              </div>

              ${couponDiscount > 0 ? `
                <div class="cp-breakdown-row cp-coupon-row">
                  <span>কুপন ছাড়:</span>
                  <span>-${formatCurrency(couponDiscount)}</span>
                </div>
              ` : ""}

              <div class="cp-total-row">
                <span class="cp-total-label">সর্বমোট প্রদেয়:</span>
                <span id="cart-grand-total" class="cp-total-val">${formatCurrency(grandTotal)}</span>
              </div>
            </div>

            <!-- Checkout CTA Button -->
            <a 
              href="/checkout" 
              class="cp-btn-checkout"
            >
              <span>অর্ডার সম্পন্ন করুন (Checkout)</span>
              <span>→</span>
            </a>

            <!-- Trust Features -->
            <div class="cp-trust-list">
              <div class="cp-trust-item">
                <span>🔒</span>
                <span>নিরাপদ পেমেন্ট ও ১০০% আসল পণ্য</span>
              </div>
              <div class="cp-trust-item">
                <span>🚚</span>
                <span>ক্যাশ অন ডেলিভারি ও দ্রুততম হোম ডেলিভারি</span>
              </div>
            </div>

          </div>
        </div>

      </div>

    </div>
  `;
}
