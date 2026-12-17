/**
 * DREAM CART BD — OFFICIAL INVOICE / VOUCHER COMPONENT (src/components/Voucher.js)
 * Single reusable component used across OrderSuccessPage.js, TrackOrderPage.js, and portals:
 * - Authentic White Paper Invoice (always solid #ffffff background & high-contrast dark text in Light & Dark modes)
 * - Faint centered watermark logo clearly visible behind text
 * - Resilient table-based layout (never collapses in print)
 * - Barcode tracker with high contrast
 * - Dedicated print helper (window.printVoucherOnly): prints ONLY the voucher via isolated iframe
 */

import { formatCurrency } from '../utils/format.js';
import { escapeHtml } from '../utils/security.js';

export function printVoucherOnly() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const voucherEl = document.getElementById('official-invoice-voucher');
  if (!voucherEl) {
    window.print();
    return;
  }

  const clone = voucherEl.cloneNode(true);
  clone.querySelectorAll('.print-hide, .btn-print, button, style').forEach(el => el.remove());
  const liveImgs = voucherEl.querySelectorAll('img');
  const clonedImgs = clone.querySelectorAll('img');
  clonedImgs.forEach((cImg, i) => {
    const resolvedSrc = (liveImgs[i] && liveImgs[i].src) ? liveImgs[i].src : (window.location.origin + ((window.__APP_BASE__ || '') + '/public/icon/logo.png'));
    cImg.setAttribute('src', resolvedSrc);
  });

  let printFrame = document.getElementById('voucher-print-iframe');
  if (printFrame) printFrame.remove();

  printFrame = document.createElement('iframe');
  printFrame.id = 'voucher-print-iframe';
  printFrame.style.position = 'fixed';
  printFrame.style.right = '0';
  printFrame.style.bottom = '0';
  printFrame.style.width = '0';
  printFrame.style.height = '0';
  printFrame.style.border = '0';
  document.body.appendChild(printFrame);

  const doc = printFrame.contentWindow.document;
  doc.open();
  doc.write(`
    <!DOCTYPE html>
    <html lang="bn">
    <head>
      <meta charset="UTF-8">
      <title>Official Invoice - Dream Cart BD</title>
      <style>
        @page { size: A4 portrait; margin: 10mm 15mm; }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif; }
        body { background: #ffffff !important; color: #0f172a !important; padding: 0; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        .voucher-paper { width: 100% !important; max-width: 100% !important; margin: 0 auto !important; padding: 24px !important; background: #ffffff !important; color: #0f172a !important; border: 1px solid #cbd5e1 !important; border-radius: 14px !important; position: relative; box-shadow: none !important; overflow: hidden; }
        table { width: 100%; border-collapse: collapse; }
        .print-hide { display: none !important; }
      </style>
    </head>
    <body>
      <div class="voucher-paper">
        ${clone.innerHTML}
      </div>
    </body>
    </html>
  `);
  doc.close();

  setTimeout(() => {
    printFrame.contentWindow.focus();
    printFrame.contentWindow.print();
    setTimeout(() => printFrame.remove(), 2500);
  }, 300);
}

if (typeof window !== 'undefined') {
  window.printVoucherOnly = printVoucherOnly;
}

export function renderVoucher(order, opts = {}) {
  if (!order) return "";

  const items = Array.isArray(opts.items)
    ? opts.items
    : (Array.isArray(order.items) && order.items.length > 0 ? order.items : (
        order.products ? [{
          name: order.products,
          color: order.color || '',
          size: order.size || '',
          sku: order.color ? `${order.color} / ${order.size || 'Std'}` : "DCBD-ITEM",
          quantity: order.quantity || 1,
          price: order.total_amount || 0
        }] : []
      ));

  const subtotal = opts.subtotal !== undefined
    ? Number(opts.subtotal)
    : items.reduce((s, it) => s + (Number(it.price) * Number(it.quantity || 1)), 0);

  const totalAmount = opts.totalAmount !== undefined
    ? Number(opts.totalAmount)
    : Number(order.total_amount !== undefined ? order.total_amount : subtotal);

  const deliveryFee = opts.deliveryFee !== undefined
    ? Number(opts.deliveryFee)
    : (order.delivery_fee !== undefined
        ? Number(order.delivery_fee)
        : (order.delivery_charge !== undefined
            ? Number(order.delivery_charge)
            : (subtotal >= 2000 ? 0 : Math.max(0, totalAmount - subtotal))));

  const displayOrderId = escapeHtml(opts.displayOrderId || order.order_id || order.orderId || ("ORD-" + Math.floor(100000 + Math.random() * 900000)));
  const dateStr = escapeHtml(opts.dateStr || order.date || new Date().toLocaleString("en-US", { timeZone: "Asia/Dhaka" }));

  return `
    <style id="dcbd-voucher-styles">
      #official-invoice-voucher,
      .dark #official-invoice-voucher {
        position: relative !important;
        width: 100% !important;
        max-width: 720px !important;
        margin: 0 auto !important;
        padding: 26px 28px !important;
        background-color: #ffffff !important;
        background: #ffffff !important;
        color: #0f172a !important;
        border: 1px solid #cbd5e1 !important;
        border-radius: 18px !important;
        box-shadow: 0 18px 40px -18px rgba(15, 23, 42, 0.35) !important;
        overflow: hidden !important;
        box-sizing: border-box !important;
        text-align: left !important;
      }
      #official-invoice-voucher * {
        box-sizing: border-box;
      }
      #official-invoice-voucher .dcbd-v-table-wrap {
        width: 100%;
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        margin-bottom: 16px;
      }
      #official-invoice-voucher .dcbd-v-print-wrap {
        margin-top: 18px;
        padding-top: 16px;
        border-top: 1px solid #e2e8f0;
        text-align: center;
      }
      #official-invoice-voucher .dcbd-v-print-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 24px;
        border-radius: 12px;
        border: none;
        background: linear-gradient(135deg, #059669 0%, #0d9488 100%) !important;
        color: #ffffff !important;
        font-size: 13px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 8px 18px -6px rgba(5, 150, 105, 0.48);
        transition: transform 0.2s ease, box-shadow 0.2s ease, filter 0.2s ease;
      }
      #official-invoice-voucher .dcbd-v-print-btn:hover {
        transform: translateY(-1px);
        filter: brightness(1.06);
        box-shadow: 0 12px 22px -6px rgba(5, 150, 105, 0.55);
      }
      @media (max-width: 560px) {
        #official-invoice-voucher,
        .dark #official-invoice-voucher {
          padding: 16px 14px !important;
          border-radius: 14px !important;
        }
      }
    </style>

    <!-- VOUCHER DOCUMENT (Always White Paper Receipt with High Contrast Text) -->
    <div id="official-invoice-voucher" data-order-id="${displayOrderId}" class="voucher-paper-container">

      <!-- Watermark Logo (Centered Faint Logo on White Background) -->
      <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; z-index: 0;">
        <img
          src="${(typeof window !== 'undefined' && window.getDcbdLogoUrl) ? window.getDcbdLogoUrl() : '/public/icon/logo.png'}"
          alt="Watermark"
          style="width: 240px; opacity: 0.06; filter: none; object-fit: contain;"
          onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');"
        />
      </div>

      <!-- Document Contents (Table-structured for 100% resilient layout in print and screen) -->
      <div style="position: relative; z-index: 2; color: #0f172a;">

        <!-- 1. Header Table -->
        <table style="width: 100%; border-collapse: collapse; border-bottom: 2px solid #059669; margin-bottom: 18px;">
          <tr>
            <td style="vertical-align: top; width: 62%; padding-bottom: 14px;">
              <table style="border-collapse: collapse;">
                <tr>
                  <td style="vertical-align: top; padding-right: 12px; width: 60px;">
                    <img
                      src="${(typeof window !== 'undefined' && window.getDcbdLogoUrl) ? window.getDcbdLogoUrl() : '/public/icon/logo.png'}"
                      alt="Logo"
                      style="width: 52px; height: 52px; object-fit: contain; border-radius: 12px; border: 1px solid #cbd5e1; padding: 2px; background: #ffffff; display: block;"
                      onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');"
                    />
                  </td>
                  <td style="vertical-align: top;">
                    <div style="font-size: 20px; font-weight: 900; color: #0f172a; line-height: 1.2;">
                      Dream Cart <span style="color: #059669;">BD</span>
                    </div>
                    <div style="font-size: 10px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 0.5px; margin-top: 3px;">
                      Smart Digital Commerce Platform
                    </div>
                    <div style="font-size: 11px; color: #334155; margin-top: 4px; line-height: 1.45;">
                      চৌধুরী প্লাজা, পদুয়ার বাজার বিশ্বরোড, সদর দক্ষিণ, কুমিল্লা।<br/>
                      হটলাইন: <strong style="color: #0f172a;">01581703822</strong>, <strong style="color: #0f172a;">01818273838</strong>
                    </div>
                  </td>
                </tr>
              </table>
            </td>
            <td style="vertical-align: top; text-align: right; width: 38%; padding-bottom: 14px;">
              <div style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 11px; font-weight: 800; padding: 5px 13px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
                Official Invoice
              </div>
              <div style="font-size: 12px; font-weight: 700; color: #334155;">
                Order ID: <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; font-weight: 900; color: #059669;">${displayOrderId}</span>
              </div>
              <div style="font-size: 11px; color: #475569; margin-top: 3px;">
                তারিখ: <span style="color: #0f172a; font-weight: 700;">${dateStr}</span>
              </div>
            </td>
          </tr>
        </table>

        <!-- 2. Customer & Payment Info Boxes (Side-by-side) -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px;">
          <tr>
            <td style="width: 50%; vertical-align: top; padding-right: 7px;">
              <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px 14px; height: 100%;">
                <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #059669; letter-spacing: 0.5px; margin-bottom: 5px;">
                  গ্রাহকের বিবরণ:
                </div>
                <div style="font-size: 13px; font-weight: 800; color: #0f172a; margin-bottom: 4px;">
                  ${escapeHtml(order.customer_name || "সম্মানিত গ্রাহক")}
                </div>
                <div style="font-size: 11px; color: #334155; margin-bottom: 3px;">
                  📞 মোবাইল: <strong style="color: #0f172a; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${escapeHtml(order.phone || "01700000000")}</strong>
                </div>
                <div style="font-size: 11px; color: #334155; line-height: 1.45;">
                  📍 ঠিকানা: <span style="color: #0f172a; font-weight: 600;">${escapeHtml(order.address || "বাংলাদেশ")}</span>
                </div>
              </div>
            </td>
            <td style="width: 50%; vertical-align: top; padding-left: 7px;">
              <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; border-radius: 12px; padding: 12px 14px; height: 100%;">
                <div style="font-size: 10px; font-weight: 800; text-transform: uppercase; color: #059669; letter-spacing: 0.5px; margin-bottom: 5px;">
                  পেমেন্ট বিবরণ:
                </div>
                <div style="font-size: 11px; color: #334155; margin-bottom: 5px;">
                  মেথড: <strong style="color: #0f172a;">${escapeHtml(order.payment_method || "Cash On Delivery (COD)")}</strong>
                </div>
                <div style="font-size: 11px; color: #334155; margin-bottom: 5px;">
                  পেমেন্ট স্ট্যাটাস: <span style="display: inline-block; padding: 2px 9px; border-radius: 6px; font-size: 10px; font-weight: 800; ${order.payment_status === 'Paid' ? 'background-color: #d1fae5; color: #065f46; border: 1px solid #6ee7b7;' : 'background-color: #fef3c7; color: #92400e; border: 1px solid #fcd34d;'}">${escapeHtml(order.payment_status || "COD")}</span>
                </div>
                <div style="font-size: 11px; color: #334155;">
                  অর্ডার স্ট্যাটাস: <strong style="color: #059669;">${escapeHtml(order.order_status || "Order Placed")}</strong>
                </div>
              </div>
            </td>
          </tr>
        </table>

        <!-- 3. Itemized Products Table -->
        <div class="dcbd-v-table-wrap">
          <table style="width: 100%; border-collapse: collapse; font-size: 11.5px; min-width: 440px;">
            <thead>
              <tr style="background-color: #e2e8f0; border-top: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8; color: #1e293b; font-size: 11px; text-transform: uppercase;">
                <th style="padding: 9px 10px; text-align: left; width: 6%; color: #1e293b; font-weight: 800;">নং</th>
                <th style="padding: 9px 10px; text-align: left; width: 54%; color: #1e293b; font-weight: 800;">পণ্য বিবরণ</th>
                <th style="padding: 9px 10px; text-align: center; width: 12%; color: #1e293b; font-weight: 800;">পরিমাণ</th>
                <th style="padding: 9px 10px; text-align: right; width: 14%; color: #1e293b; font-weight: 800;">দর</th>
                <th style="padding: 9px 10px; text-align: right; width: 14%; color: #1e293b; font-weight: 800;">মোট</th>
              </tr>
            </thead>
            <tbody>
              ${items.length > 0 ? items.map((it, idx) => `
                <tr style="border-bottom: 1px solid #cbd5e1; background-color: ${idx % 2 === 1 ? 'rgba(248,250,252,0.85)' : 'rgba(255,255,255,0.85)'};">
                  <td style="padding: 9px 10px; color: #334155; font-weight: 700;">${idx + 1}</td>
                  <td style="padding: 9px 10px; color: #0f172a; font-weight: 700; line-height: 1.4;">
                    ${escapeHtml(it.name || "পণ্য")}
                    ${(it.color || it.size) ? `<span style="font-size: 10px; color: #059669; font-weight: 700; margin-left: 4px;">(${[it.color, it.size].filter(Boolean).map(escapeHtml).join(', ')})</span>` : ''}
                  </td>
                  <td style="padding: 9px 10px; text-align: center; color: #0f172a; font-weight: 800;">${it.quantity || 1}</td>
                  <td style="padding: 9px 10px; text-align: right; color: #1e293b; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 600;">${formatCurrency(it.price)}</td>
                  <td style="padding: 9px 10px; text-align: right; color: #0f172a; font-weight: 900; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${formatCurrency(Number(it.price) * Number(it.quantity || 1))}</td>
                </tr>
              `).join("") : `
                <tr style="border-bottom: 1px solid #cbd5e1;">
                  <td colspan="5" style="padding: 12px; text-align: center; color: #475569; font-weight: 600;">অর্ডার বিবরণী তালিকাভুক্ত রয়েছে</td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <!-- 4. Barcode & Totals Table -->
        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
          <tr>
            <td style="width: 50%; vertical-align: top; padding-right: 10px;">
              <div style="font-size: 9.5px; font-weight: 800; color: #475569; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 5px;">
                BARCODE TRACKER
              </div>
              <div style="display: inline-flex; align-items: center; gap: 2px; padding: 5px 9px; background: #ffffff; border: 1px solid #94a3b8; border-radius: 6px;">
                ${Array.from({ length: 28 }).map((_, i) => `
                  <span style="display:inline-block; height:24px; width:${(i % 3 === 0) ? '3px' : '1.5px'}; background-color: #0f172a;"></span>
                `).join("")}
              </div>
              <div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; font-weight: 800; color: #0f172a; margin-top: 4px;">
                ${displayOrderId}
              </div>
            </td>
            <td style="width: 50%; vertical-align: top; padding-left: 10px;">
              <table style="width: 100%; border-collapse: collapse; font-size: 12.5px;">
                <tr>
                  <td style="padding: 5px 0; color: #334155; font-weight: 600;">সাবটোটাল:</td>
                  <td style="padding: 5px 0; text-align: right; font-weight: 800; color: #0f172a; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${formatCurrency(subtotal)}</td>
                </tr>
                <tr>
                  <td style="padding: 5px 0; color: #334155; font-weight: 600;">ডেলিভারি চার্জ:</td>
                  <td style="padding: 5px 0; text-align: right; font-weight: 800; color: #059669; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${deliveryFee === 0 ? 'ফ্রি (৳০)' : formatCurrency(deliveryFee)}</td>
                </tr>
                <tr style="border-top: 2px solid #94a3b8;">
                  <td style="padding: 8px 0 4px; font-size: 14px; font-weight: 900; color: #0f172a;">সর্বমোট:</td>
                  <td style="padding: 8px 0 4px; text-align: right; font-size: 17px; font-weight: 900; color: #059669; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;">${formatCurrency(totalAmount)}</td>
                </tr>
              </table>
            </td>
          </tr>
        </table>

        <!-- 5. Footer Note -->
        <div style="text-align: center; border-top: 1px dashed #94a3b8; padding-top: 12px; font-size: 11.5px; font-weight: 700; color: #059669;">
          ✨ ড্রিম কার্ট বিডি-র সাথে কেনাকাটা করার জন্য ধন্যবাদ!
        </div>

      </div>

      <!-- Print button inside voucher (hidden during actual print) -->
      <div class="print-hide dcbd-v-print-wrap">
        <button
          type="button"
          class="dcbd-v-print-btn"
          onclick="window.printVoucherOnly ? window.printVoucherOnly() : window.print()"
        >
          <span>🖨️</span>
          <span>ভাউচার প্রিন্ট / ডাউনলোড</span>
        </button>
      </div>

    </div>
  `;
}

export default renderVoucher;
