import { escapeHtml } from '../../utils/security.js';
/**
 * DREAM CART BD — PRODUCT DETAIL PAGE (ProductDetailPage.js)
 * Implements user requirements:
 * - Full product details from Products sheet (omitting confidential buying price)
 * - Multiple interactive Favourite / Wishlist touchpoints (Floating Image Heart, Meta Pill, Action Bar Button)
 * - Real-time synced Wishlist toggle with instant toast notification & store persistence
 * - Interactive Color & Size selection chips with live preview
 * - Selling Price showing according to account type (Customer, Reseller, Wholesaler)
 * - Wholesaler minimum order quantity validation (cannot order under MOQ)
 * - Out of Stock state: shows Pre Order button and hides Order Now button
 * - Direct Send WhatsApp 1 & 2 buttons
 * - Image gallery, specifications, warranty, reviews, and related products
 * - Scoped CSS with elegant padding, clean typography, soft contrast, and seamless dark mode support.
 */

import { apiClient } from '../../api/client.js';
import { formatCurrency } from '../../utils/format.js';
import { authStore } from '../../store/authStore.js';
import { cartStore } from '../../store/cartStore.js';
import { favouriteStore } from '../../store/favouriteStore.js';
import { renderProductCard } from '../../components/ProductCard.js';

// Color name to Hex mapper
function getColorHex(name) {
  const n = (name || '').toLowerCase();
  if (n.includes('black') || n.includes('কালো') || n.includes('ব্ল্যাক')) return '#18181b';
  if (n.includes('silver') || n.includes('সিলভার') || n.includes('গ্রে') || n.includes('gray') || n.includes('grey')) return '#94a3b8';
  if (n.includes('blue') || n.includes('ব্লু') || n.includes('নীল') || n.includes('navy')) return '#2563eb';
  if (n.includes('red') || n.includes('লাল') || n.includes('রেড')) return '#dc2626';
  if (n.includes('green') || n.includes('সবুজ') || n.includes('গ্রিন') || n.includes('emerald')) return '#10b981';
  if (n.includes('white') || n.includes('সাদা') || n.includes('হোয়াইট')) return '#ffffff';
  if (n.includes('gold') || n.includes('গোল্ড') || n.includes('golden') || n.includes('হলুদ') || n.includes('yellow')) return '#f59e0b';
  if (n.includes('pink') || n.includes('গোলাপি') || n.includes('রোজ') || n.includes('rose')) return '#f43f5e';
  if (n.includes('purple') || n.includes('বেগুনী')) return '#9333ea';
  if (n.includes('orange') || n.includes('কমলা')) return '#ea580c';
  if (n.includes('brown') || n.includes('বাদামী')) return '#78350f';
  return '#10b981';
}


// Global helper for instant, reliable Favourite toggle on Product Details Page
if (typeof window !== 'undefined' && !window.__toggleProductDetailFavouriteAttached) {
  window.__toggleProductDetailFavouriteAttached = true;
  window.toggleProductDetailFavourite = function(e, btn) {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!btn) return;

    var pId = btn.getAttribute('data-product-id');
    if (!pId) return;

    var productObj = null;
    var jsonAttr = btn.getAttribute('data-product-json');
    if (jsonAttr) {
      try {
        productObj = JSON.parse(decodeURIComponent(jsonAttr));
      } catch (err) {}
    }

    if (!productObj) {
      productObj = {
        product_id: pId,
        sku: pId,
        name: btn.getAttribute('data-product-name') || 'পণ্য',
        selling_price: Number(btn.getAttribute('data-product-price') || 0),
        thumbnail: btn.getAttribute('data-product-thumb') || '',
        stock: 25
      };
    }

    // Toggle in favouriteStore
    var isAdded = favouriteStore.toggle(productObj);

    // Sync all favourite buttons on this product detail page
    var allDetailBtns = document.querySelectorAll('.btn-toggle-favourite[data-product-id="' + pId + '"]');
    allDetailBtns.forEach(function(el) {
      if (isAdded) {
        el.classList.add('is-favourite');
        el.setAttribute('title', 'পছন্দের তালিকা থেকে সরান');
      } else {
        el.classList.remove('is-favourite');
        el.setAttribute('title', 'পছন্দের তালিকায় রাখুন');
      }
    });

    // Update main action button label
    var mainBtnLabel = document.getElementById('detail-fav-btn-label');
    if (mainBtnLabel) {
      mainBtnLabel.textContent = isAdded ? 'পছন্দের তালিকায় আছে' : 'পছন্দের তালিকায় রাখুন';
    }

    // Update header pill label
    var badgeLabel = document.getElementById('detail-fav-badge-label');
    if (badgeLabel) {
      badgeLabel.textContent = isAdded ? 'ফেভারিটে আছে' : 'ফেভারিট';
    }

    // Toast notification
    if (window.toast && window.toast.show) {
      window.toast.show({
        type: isAdded ? 'success' : 'info',
        title: isAdded ? 'পছন্দের তালিকায় যুক্ত হয়েছে' : 'পছন্দের তালিকা থেকে সরানো হয়েছে',
        message: productObj.name || 'পণ্য',
        duration: 2500
      });
    }
  };
}

export async function renderProductDetailPage(slugOrId) {
  const cleanId = (slugOrId || '').toString().trim();
  let decodedId = cleanId;
  try { decodedId = decodeURIComponent(cleanId); } catch(e){}

  let res = await apiClient.request("products/details", { slug: cleanId, id: cleanId });
  let product = res.data;

  if (!product && decodedId !== cleanId) {
    res = await apiClient.request("products/details", { slug: decodedId, id: decodedId });
    product = res.data;
  }

  if (!product) {
    const all = await apiClient.loadProductsFromSheet();
    const target = cleanId.toLowerCase();
    const decodedTarget = decodedId.toLowerCase();
    product = all.find(p => {
      const pId = (p.product_id || '').toString().trim().toLowerCase();
      const sku = (p.sku || '').toString().trim().toLowerCase();
      const slug = (p.slug || '').toString().trim().toLowerCase();
      const name = (p.name || p.p_name || '').toString().trim().toLowerCase();
      return pId === target || pId === decodedTarget ||
             sku === target || sku === decodedTarget ||
             slug === target || slug === decodedTarget ||
             name === target || name === decodedTarget;
    });
  }

  if (!product) {
    return `
      <div class="py-24 text-center space-y-4">
        <div class="text-5xl">📦</div>
        <h2 class="text-xl font-bold text-slate-800 dark:text-white">পণ্যটি খুঁজে পাওয়া যায়নি</h2>
        <p class="text-xs text-slate-500">অনুরোধকৃত পণ্যটি সম্ভবত সরানো হয়েছে বা লিঙ্কটি ভুল।</p>
        <a href="/products" class="btn-primary text-xs py-2 px-5 inline-flex">সকল পণ্য দেখুন</a>
      </div>
    `;
  }

  if (typeof window !== 'undefined') {
    if (window.__dcbdUpdateDynamicSeo) {
      window.__dcbdUpdateDynamicSeo({
        path: window.location.pathname,
        product,
        products: apiClient.products || [],
        categories: apiClient.sheetCategories || []
      });
    }
    if (window.__dcbdTrackAdEvent) {
      window.__dcbdTrackAdEvent('ViewContent', product);
    }
  }

  const productId = String(product.product_id || product.sku || product.id || '').trim();
  const isWholesale = authStore.isWholesaler();
  const isReseller = authStore.isReseller();
  const isFavourite = favouriteStore.has(productId) || (product.sku && favouriteStore.has(product.sku));
  const stock = Number(product.stock !== undefined ? product.stock : 25);
  const isOutOfStock = stock <= 0;

  // Prices
  const originalPrice = Number(product.original_price || product.regular_price || product.selling_price);
  const customerPrice = Number(product.selling_price);
  const wholesalePrice = Number(product.wholesale_price || Math.round(customerPrice * 0.85));
  const resellerPrice = Number(product.reseller_price || Math.round(customerPrice * 0.90));
  const minOrderQty = Number(product.min_order_qty || product.min_order_q || 5);

  let activePrice = customerPrice;
  let roleTitle = "";
  if (isWholesale) {
    activePrice = wholesalePrice;
    roleTitle = "পাইকারি মূল্য (Wholesale Price)";
  } else if (isReseller) {
    activePrice = resellerPrice;
    roleTitle = "রিসেলার মূল্য (Reseller Margin Price)";
  }

  const isDiscounted = originalPrice > activePrice;
  const discountPercent = isDiscounted ? Math.round(((originalPrice - activePrice) / originalPrice) * 100) : 0;
  const discountAmount = isDiscounted ? (originalPrice - activePrice) : 0;

  const images = Array.isArray(product.images) && product.images.length > 0 ? product.images : [product.thumbnail || "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80"];
  const mainImage = images[0];

  // Options Parsing (Color & Size)
  const parseOptions = (val, defaults) => {
    if (!val) return defaults;
    if (Array.isArray(val)) return val.filter(Boolean);
    const s = String(val).trim();
    if (!s) return defaults;
    const parts = s.split(/[,|\/]+/).map(p => p.trim()).filter(Boolean);
    return parts.length > 0 ? parts : defaults;
  };

  const availableColors = parseOptions(product.colors || product.color, ['Black', 'Silver', 'Navy Blue']);
  const availableSizes = parseOptions(product.sizes || product.size, ['Standard (ফ্রি সাইজ)', 'Medium (M)', 'Large (L)']);
  const defaultColor = availableColors[0] || 'Black';
  const defaultSize = availableSizes[0] || 'Standard';

  // Safe minimal payload for instant offline/cache toggling
  const productPayload = {
    product_id: productId,
    sku: product.sku || productId,
    name: product.name || product.p_name || '',
    slug: product.slug || productId,
    brand: product.brand || 'Dream Cart BD',
    selling_price: activePrice || customerPrice,
    original_price: originalPrice,
    thumbnail: mainImage,
    stock: stock,
    category: product.category || '',
    wholesale_price: wholesalePrice,
    reseller_price: resellerPrice,
    min_order_qty: minOrderQty
  };
  const encodedJson = encodeURIComponent(JSON.stringify(productPayload));

  // WhatsApp link preparation
  const currentUrl = (typeof window !== 'undefined' && window.location) ? window.location.href : 'https://dreamcartbd.com/product/' + (product.slug || productId);
  const waMessage = encodeURIComponent(`হ্যালো Dream Cart BD, আমি এই পণ্যটি সম্পর্কে জানতে বা অর্ডার করতে চাই:\nপণ্য: ${product.name || product.p_name}\nSKU: ${product.sku || productId}\nমূল্য: ৳${activePrice}\nলিঙ্ক: ${currentUrl}`);
  const wa1Url = `https://wa.me/8801581703822?text=${waMessage}`;
  const wa2Url = `https://wa.me/8801818273838?text=${waMessage}`;

  // Fetch related products
  let related = [];
  try {
    const relatedRes = await apiClient.request("products/list", { category: product.category });
    related = ((relatedRes.data && relatedRes.data.items) || []).filter(p => (p.product_id || p.sku) !== productId).slice(0, 4);
  } catch(e) {}

  // Fetch product reviews
  let reviews = [];
  try {
    const revRes = await apiClient.request("reviews/list", { product_id: productId });
    const rawItems = (revRes && revRes.data && Array.isArray(revRes.data.items))
      ? revRes.data.items
      : (Array.isArray(revRes?.items) ? revRes.items : []);
    const matchKeys = new Set([
      productId.toLowerCase(),
      String(product.sku || '').trim().toLowerCase(),
      String(product.slug || '').trim().toLowerCase()
    ].filter(Boolean));
    reviews = rawItems.filter(r => {
      const rPid = String(r.product_id || r.sku || r.slug || '').trim().toLowerCase();
      return rPid && matchKeys.has(rPid);
    });
    reviews.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  } catch(e) {}

  const isUserLoggedIn = authStore.isAuthenticated();
  const loggedInUserName = authStore.getUserDisplayName();
  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) / reviews.length).toFixed(1)
    : "0.0";
  const rawDescription = String(
    product.description || 'পণ্যটির বিস্তারিত বিবরণ শীঘ্রই যুক্ত করা হচ্ছে। পণ্য সংক্রান্ত যেকোনো তথ্যের জন্য আমাদের হেল্পলাইনে কল করুন।'
  ).replace(/\r\n/g, '\n').trim();
  const rawSpecification = product.specification ? String(product.specification).replace(/\r\n/g, '\n').trim() : '';
  const rawOthers = product.others ? String(product.others).replace(/\r\n/g, '\n').trim() : '';

  if (typeof window !== 'undefined') {
    window.__dcbdPdGalleryImages = images;
    window.__dcbdPdGalleryIndex = 0;
    window.__dcbdPdReviewContext = {
      productId,
      sku: product.sku || productId,
      slug: product.slug || productId,
      productName: product.name || product.p_name || '',
      reviews: [...reviews]
    };
    setTimeout(() => {
      if (window.initProductDetailGallerySlider) {
        window.initProductDetailGallerySlider();
      }
    }, 0);
  }

  return `
    <style id="dc-product-detail-styles">
      .pd-wrapper,
      .pd-wrapper * {
        box-sizing: border-box;
      }
      .pd-wrapper {
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
        max-width: 1180px;
        width: 100%;
        margin: 0 auto;
        padding: 16px 16px 80px;
        overflow-x: hidden;
      }

      /* Breadcrumbs */
      .pd-breadcrumb {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 12px;
        color: #94a3b8;
        margin-bottom: 24px;
        flex-wrap: wrap;
      }
      .pd-breadcrumb a {
        color: #64748b;
        text-decoration: none;
        transition: color 0.15s ease;
      }
      .pd-breadcrumb a:hover {
        color: #10b981;
      }
      .dark .pd-breadcrumb a {
        color: #94a3b8;
      }
      .dark .pd-breadcrumb a:hover {
        color: #34d399;
      }

      /* Main 2-Column Grid */
      .pd-main-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 28px;
        align-items: start;
        margin-bottom: 48px;
        box-sizing: border-box;
      }
      @media (min-width: 1024px) {
        .pd-main-grid {
          grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
          gap: 48px;
        }
      }
      @media (max-width: 640px) {
        .pd-wrapper {
          padding: 12px 12px 72px;
        }
        .pd-main-img-box {
          border-radius: 18px !important;
        }
        .pd-slide-nav {
          width: 32px !important;
          height: 32px !important;
          font-size: 16px !important;
        }
        .pd-slide-prev {
          left: 8px !important;
        }
        .pd-slide-next {
          right: 8px !important;
        }
        .pd-thumb-btn {
          width: 56px !important;
          height: 56px !important;
          border-radius: 12px !important;
        }
        .pd-section-card {
          padding: 18px !important;
          border-radius: 18px !important;
        }
      }

      /* Left Gallery */
      .pd-gallery {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-width: 0;
        max-width: 100%;
      }
      .pd-main-img-box {
        position: relative;
        width: 100%;
        aspect-ratio: 1 / 1;
        border-radius: 24px;
        overflow: hidden;
        background: #ffffff;
        border: 1px solid rgba(226, 232, 240, 0.9);
        box-shadow: 0 4px 20px -2px rgba(0, 0, 0, 0.05);
      }
      .pd-slide-nav {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 38px;
        height: 38px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.88);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1px solid rgba(226, 232, 240, 0.9);
        color: #0f172a;
        display: flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        z-index: 12;
        font-size: 18px;
        font-weight: 800;
        line-height: 1;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
        transition: all 0.2s ease;
        padding: 0;
      }
      .pd-slide-nav:hover {
        background: #10b981;
        color: #ffffff;
        border-color: #10b981;
        transform: translateY(-50%) scale(1.08);
      }
      .dark .pd-slide-nav {
        background: rgba(15, 23, 42, 0.84);
        border-color: rgba(255, 255, 255, 0.16);
        color: #f8fafc;
      }
      .dark .pd-slide-nav:hover {
        background: #10b981;
        color: #ffffff;
        border-color: #10b981;
      }
      .pd-slide-prev {
        left: 12px;
      }
      .pd-slide-next {
        right: 12px;
      }
      .pd-img-counter {
        position: absolute;
        bottom: 14px;
        right: 14px;
        background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        color: #ffffff;
        font-size: 12px;
        font-weight: 700;
        padding: 4px 11px;
        border-radius: 9999px;
        z-index: 11;
        letter-spacing: 0.4px;
        pointer-events: none;
      }
      .dark .pd-main-img-box {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 4px 24px -2px rgba(0, 0, 0, 0.45);
      }
      .pd-main-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        transition: transform 0.3s ease;
      }
      .pd-main-img:hover {
        transform: scale(1.03);
      }
      .pd-discount-badge {
        position: absolute;
        top: 16px;
        left: 16px;
        background: linear-gradient(135deg, #f43f5e 0%, #e11d48 100%);
        color: #ffffff;
        font-size: 12px;
        font-weight: 800;
        padding: 6px 14px;
        border-radius: 9999px;
        box-shadow: 0 4px 12px rgba(225, 29, 72, 0.3);
        letter-spacing: 0.3px;
        z-index: 10;
        pointer-events: none;
      }

      /* Floating Favourite Heart on Image */
      .pd-fav-btn {
        position: absolute;
        top: 16px;
        right: 16px;
        width: 44px;
        height: 44px;
        border-radius: 50%;
        background: rgba(255, 255, 255, 0.92);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        border: 1px solid rgba(226, 232, 240, 0.85);
        display: flex;
        align-items: center;
        justify-content: center;
        color: #94a3b8;
        cursor: pointer;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
        z-index: 10;
        outline: none;
        padding: 0;
      }
      .dark .pd-fav-btn {
        background: rgba(15, 23, 42, 0.88);
        border-color: rgba(255, 255, 255, 0.15);
        color: #94a3b8;
      }
      .pd-fav-btn:hover {
        color: #f43f5e;
        border-color: #fecdd3;
        transform: scale(1.12);
        box-shadow: 0 4px 14px rgba(244, 63, 94, 0.25);
      }
      .pd-fav-btn.is-favourite {
        color: #f43f5e !important;
        background: #fff1f2 !important;
        border-color: #fecdd3 !important;
        box-shadow: 0 4px 12px rgba(244, 63, 94, 0.25);
      }
      .dark .pd-fav-btn.is-favourite {
        background: rgba(244, 63, 94, 0.25) !important;
        border-color: rgba(244, 63, 94, 0.45) !important;
        color: #fb7185 !important;
      }
      .pd-fav-btn svg {
        width: 22px;
        height: 22px;
        fill: currentColor;
        transition: transform 0.2s ease;
      }
      .pd-fav-btn:hover svg {
        transform: scale(1.15);
      }

      /* Thumbnails */
      .pd-thumb-row {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        max-width: 100%;
        overflow-x: auto;
        padding-bottom: 6px;
        scroll-behavior: smooth;
        scrollbar-width: thin;
      }
      .pd-thumb-btn {
        width: 68px;
        height: 68px;
        border-radius: 14px;
        overflow: hidden;
        border: 2px solid #e2e8f0;
        background: #ffffff;
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
        transition: all 0.15s ease;
        opacity: 0.75;
      }
      .dark .pd-thumb-btn {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.1);
      }
      .pd-thumb-btn:hover {
        opacity: 1;
        border-color: #10b981;
      }
      .pd-thumb-btn.border-emerald-500 {
        opacity: 1;
        border-color: #10b981 !important;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.2);
      }
      .pd-thumb-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }

      /* Right Info Panel */
      .pd-info-panel {
        display: flex;
        flex-direction: column;
        gap: 20px;
        min-width: 0;
      }
      .pd-badge-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .pd-brand-badge {
        background: #ecfdf5;
        color: #047857;
        font-size: 11.5px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 8px;
        border: 1px solid #a7f3d0;
      }
      .dark .pd-brand-badge {
        background: rgba(16, 185, 129, 0.15);
        color: #34d399;
        border-color: rgba(16, 185, 129, 0.25);
      }
      .pd-sku-tag {
        font-family: monospace;
        font-size: 11.5px;
        color: #64748b;
        background: #f1f5f9;
        padding: 4px 8px;
        border-radius: 6px;
      }
      .dark .pd-sku-tag {
        background: #1e293b;
        color: #94a3b8;
      }
      .pd-cat-badge {
        background: #f0fdf4;
        color: #166534;
        font-size: 11.5px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 8px;
      }
      .dark .pd-cat-badge {
        background: rgba(34, 197, 94, 0.12);
        color: #4ade80;
      }

      /* Quick Favourite Pill in Meta Row */
      .pd-badge-fav {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        color: #64748b;
        font-size: 11px;
        font-weight: 700;
        padding: 3.5px 10px;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s ease;
        outline: none;
      }
      .dark .pd-badge-fav {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
        color: #94a3b8;
      }
      .pd-badge-fav:hover {
        color: #f43f5e;
        border-color: #fecdd3;
        background: #fff1f2;
      }
      .dark .pd-badge-fav:hover {
        color: #fb7185;
        background: rgba(244, 63, 94, 0.15);
      }
      .pd-badge-fav.is-favourite {
        color: #f43f5e !important;
        background: #fff1f2 !important;
        border-color: #fecdd3 !important;
      }
      .dark .pd-badge-fav.is-favourite {
        background: rgba(244, 63, 94, 0.2) !important;
        border-color: rgba(244, 63, 94, 0.4) !important;
        color: #fb7185 !important;
      }
      .pd-badge-fav svg {
        width: 14px;
        height: 14px;
        fill: currentColor;
      }

      .pd-title {
        font-size: 22px;
        font-weight: 800;
        color: #0f172a;
        line-height: 1.35;
        margin: 0;
      }
      @media (min-width: 640px) {
        .pd-title {
          font-size: 28px;
        }
      }
      .dark .pd-title {
        color: #f8fafc;
      }

      /* Price Card */
      .pd-price-box {
        background: linear-gradient(135deg, rgba(236, 253, 245, 0.9) 0%, rgba(240, 253, 250, 0.8) 100%);
        border: 1px solid rgba(167, 243, 208, 0.8);
        border-radius: 20px;
        padding: 20px 24px;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .dark .pd-price-box {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.28) 0%, rgba(13, 148, 136, 0.18) 100%);
        border-color: rgba(16, 185, 129, 0.25);
      }
      .pd-role-title {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        color: #047857;
        letter-spacing: 0.5px;
      }
      .dark .pd-role-title {
        color: #34d399;
      }
      .pd-price-row {
        display: flex;
        align-items: baseline;
        gap: 12px;
        flex-wrap: wrap;
      }
      .pd-active-price {
        font-size: 32px;
        font-weight: 900;
        color: #065f46;
        font-family: 'Plus Jakarta Sans', monospace;
        line-height: 1;
      }
      @media (min-width: 640px) {
        .pd-active-price {
          font-size: 38px;
        }
      }
      .dark .pd-active-price {
        color: #34d399;
      }
      .pd-regular-price {
        font-size: 16px;
        color: #94a3b8;
        text-decoration: line-through;
        font-weight: 600;
      }
      .pd-stock-pill {
        font-size: 11.5px;
        font-weight: 700;
        padding: 4px 12px;
        border-radius: 9999px;
      }
      .pd-stock-in {
        background: #dcfce7;
        color: #15803d;
      }
      .dark .pd-stock-in {
        background: rgba(34, 197, 94, 0.2);
        color: #4ade80;
      }
      .pd-stock-out {
        background: #ffe4e6;
        color: #be123c;
      }
      .dark .pd-stock-out {
        background: rgba(244, 63, 94, 0.2);
        color: #fb7185;
      }
      .pd-moq-alert {
        font-size: 12px;
        font-weight: 700;
        color: #b45309;
        background: #fef3c7;
        border: 1px solid #fde68a;
        padding: 8px 12px;
        border-radius: 10px;
        margin-top: 4px;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dark .pd-moq-alert {
        background: rgba(245, 158, 11, 0.15);
        border-color: rgba(245, 158, 11, 0.25);
        color: #fbbf24;
      }

      /* Color & Size Pickers */
      .pd-selector-section {
        padding: 16px 0;
        border-top: 1px solid #f1f5f9;
        border-bottom: 1px solid #f1f5f9;
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .dark .pd-selector-section {
        border-top-color: rgba(255, 255, 255, 0.08);
        border-bottom-color: rgba(255, 255, 255, 0.08);
      }
      .pd-selector-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        font-size: 12.5px;
        margin-bottom: 8px;
      }
      .pd-selector-title {
        font-weight: 700;
        color: #334155;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dark .pd-selector-title {
        color: #cbd5e1;
      }
      .pd-selected-value {
        font-size: 11px;
        font-weight: 800;
        color: #047857;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        padding: 2px 10px;
        border-radius: 6px;
      }
      .dark .pd-selected-value {
        background: rgba(16, 185, 129, 0.15);
        color: #34d399;
        border-color: rgba(16, 185, 129, 0.25);
      }
      .pd-chips-row {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .pd-color-chip {
        background: #ffffff;
        border: 1.5px solid #cbd5e1;
        color: #334155;
        font-size: 12px;
        font-weight: 700;
        padding: 7px 14px;
        border-radius: 12px;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .dark .pd-color-chip {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.15);
        color: #cbd5e1;
      }
      .pd-color-chip:hover {
        border-color: #10b981;
        color: #059669;
      }
      .pd-color-chip.active {
        border-color: #10b981 !important;
        background: #ecfdf5 !important;
        color: #047857 !important;
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
      }
      .dark .pd-color-chip.active {
        background: rgba(16, 185, 129, 0.15) !important;
        color: #34d399 !important;
        border-color: #10b981 !important;
      }
      .pd-color-dot {
        width: 14px;
        height: 14px;
        border-radius: 50%;
        border: 1px solid rgba(0, 0, 0, 0.15);
        flex-shrink: 0;
      }

      .pd-size-chip {
        background: #ffffff;
        border: 1.5px solid #cbd5e1;
        color: #334155;
        font-size: 12px;
        font-weight: 700;
        padding: 8px 16px;
        border-radius: 12px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .dark .pd-size-chip {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.15);
        color: #cbd5e1;
      }
      .pd-size-chip:hover {
        border-color: #10b981;
        color: #059669;
      }
      .pd-size-chip.active {
        border-color: #10b981 !important;
        background: #ecfdf5 !important;
        color: #047857 !important;
        box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
      }
      .dark .pd-size-chip.active {
        background: rgba(16, 185, 129, 0.15) !important;
        color: #34d399 !important;
        border-color: #10b981 !important;
      }

      /* Quantity Selector */
      .pd-qty-row {
        display: flex;
        align-items: center;
        gap: 14px;
        font-size: 12.5px;
      }
      .pd-qty-label {
        font-weight: 700;
        color: #334155;
      }
      .dark .pd-qty-label {
        color: #cbd5e1;
      }
      .pd-qty-box {
        display: inline-flex;
        align-items: center;
        border: 1.5px solid #cbd5e1;
        border-radius: 12px;
        overflow: hidden;
        background: #ffffff;
      }
      .dark .pd-qty-box {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.15);
      }
      .pd-qty-btn {
        width: 36px;
        height: 36px;
        background: none;
        border: none;
        font-size: 16px;
        font-weight: 700;
        color: #334155;
        cursor: pointer;
        transition: background 0.15s ease;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .dark .pd-qty-btn {
        color: #cbd5e1;
      }
      .pd-qty-btn:hover {
        background: #f1f5f9;
        color: #10b981;
      }
      .dark .pd-qty-btn:hover {
        background: rgba(255, 255, 255, 0.08);
        color: #34d399;
      }
      .pd-qty-input {
        width: 48px;
        height: 36px;
        border: none;
        text-align: center;
        font-size: 13px;
        font-weight: 800;
        color: #0f172a;
        outline: none;
        background: transparent;
      }
      .dark .pd-qty-input {
        color: #f8fafc;
      }

      /* CTA Actions Section */
      .pd-actions {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding-top: 6px;
      }
      
      .pd-btn-order {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff;
        border: none;
        border-radius: 14px;
        padding: 14px 24px;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-shadow: 0 8px 20px -4px rgba(16, 185, 129, 0.4);
        transition: all 0.2s ease;
        width: 100%;
        outline: none;
      }
      .pd-btn-order:hover {
        transform: translateY(-2px);
        box-shadow: 0 12px 24px -4px rgba(16, 185, 129, 0.5);
      }
      
      .pd-btn-preorder {
        background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
        color: #ffffff;
        border: none;
        border-radius: 14px;
        padding: 14px 24px;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        box-shadow: 0 8px 20px -4px rgba(245, 158, 11, 0.4);
        transition: all 0.2s ease;
        width: 100%;
        outline: none;
      }
      .pd-btn-preorder:hover {
        transform: translateY(-2px);
        box-shadow: 0 12px 24px -4px rgba(245, 158, 11, 0.5);
      }

      /* Secondary Actions Grid (Cart + Favourite) */
      .pd-secondary-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 12px;
      }
      @media (max-width: 640px) {
        .pd-secondary-grid {
          grid-template-columns: 1fr 1fr;
          gap: 8px;
        }
      }

      .pd-btn-cart {
        background: #ffffff;
        color: #0f172a;
        border: 1.5px solid #cbd5e1;
        border-radius: 14px;
        padding: 13px 20px;
        font-size: 13.5px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        transition: all 0.2s ease;
        outline: none;
      }
      .dark .pd-btn-cart {
        background: rgba(255, 255, 255, 0.06);
        color: #f8fafc;
        border-color: rgba(255, 255, 255, 0.15);
      }
      .pd-btn-cart:hover {
        border-color: #10b981;
        color: #059669;
        background: #f0fdf4;
        transform: translateY(-1.5px);
      }
      .dark .pd-btn-cart:hover {
        border-color: #10b981;
        color: #34d399;
        background: rgba(16, 185, 129, 0.15);
      }

      /* Detail Page Favourite Action Button */
      .pd-btn-fav {
        background: #ffffff;
        color: #475569;
        border: 1.5px solid #cbd5e1;
        border-radius: 14px;
        padding: 13px 18px;
        font-size: 13.5px;
        font-weight: 700;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        outline: none;
      }
      .dark .pd-btn-fav {
        background: rgba(255, 255, 255, 0.06);
        color: #cbd5e1;
        border-color: rgba(255, 255, 255, 0.15);
      }
      .pd-btn-fav:hover {
        border-color: #f43f5e;
        color: #f43f5e;
        background: #fff1f2;
        transform: translateY(-1.5px);
        box-shadow: 0 4px 12px rgba(244, 63, 94, 0.2);
      }
      .dark .pd-btn-fav:hover {
        border-color: #f43f5e;
        color: #fb7185;
        background: rgba(244, 63, 94, 0.15);
      }
      .pd-btn-fav.is-favourite {
        color: #f43f5e !important;
        background: #fff1f2 !important;
        border-color: #fecdd3 !important;
        box-shadow: 0 2px 10px rgba(244, 63, 94, 0.2);
      }
      .dark .pd-btn-fav.is-favourite {
        background: rgba(244, 63, 94, 0.2) !important;
        border-color: rgba(244, 63, 94, 0.4) !important;
        color: #fb7185 !important;
      }
      .pd-btn-fav svg {
        width: 19px;
        height: 19px;
        fill: currentColor;
        transition: transform 0.2s ease;
      }
      .pd-btn-fav:hover svg {
        transform: scale(1.15);
      }

      /* WhatsApp Buttons */
      .pd-wa-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 10px;
      }
      @media (min-width: 640px) {
        .pd-wa-grid {
          grid-template-columns: 1fr 1fr;
        }
      }
      .pd-wa-btn {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 11px 16px;
        border-radius: 12px;
        font-size: 12.5px;
        font-weight: 700;
        text-decoration: none;
        transition: all 0.15s ease;
      }
      .pd-wa-btn-1 {
        background: #ecfdf5;
        color: #047857;
        border: 1px solid #a7f3d0;
      }
      .dark .pd-wa-btn-1 {
        background: rgba(16, 185, 129, 0.12);
        color: #34d399;
        border-color: rgba(16, 185, 129, 0.25);
      }
      .pd-wa-btn-1:hover {
        background: #10b981;
        color: #ffffff;
      }
      .pd-wa-btn-2 {
        background: #ccfbf1;
        color: #0f766e;
        border: 1px solid #99f6e4;
      }
      .dark .pd-wa-btn-2 {
        background: rgba(20, 184, 166, 0.12);
        color: #2dd4bf;
        border-color: rgba(20, 184, 166, 0.25);
      }
      .pd-wa-btn-2:hover {
        background: #0d9488;
        color: #ffffff;
      }

      /* Trust Cards */
      .pd-trust-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
        padding-top: 4px;
      }
      @media (min-width: 640px) {
        .pd-trust-grid {
          grid-template-columns: repeat(4, 1fr);
        }
      }
      .pd-trust-item {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 12px;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 11.5px;
        font-weight: 600;
        color: #334155;
      }
      .dark .pd-trust-item {
        background: rgba(255, 255, 255, 0.03);
        border-color: rgba(255, 255, 255, 0.08);
        color: #cbd5e1;
      }
      .pd-trust-icon {
        font-size: 16px;
        flex-shrink: 0;
      }

      /* Description & Specification Card */
      .pd-section-card {
        background: #ffffff;
        border: 1px solid rgba(226, 232, 240, 0.9);
        border-radius: 24px;
        padding: 28px 24px;
        box-shadow: 0 4px 16px -2px rgba(0, 0, 0, 0.03);
        margin-bottom: 32px;
      }
      .dark .pd-section-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 4px 24px -2px rgba(0, 0, 0, 0.4);
      }
      .pd-section-title {
        font-size: 18px;
        font-weight: 800;
        color: #0f172a;
        margin: 0 0 16px;
        padding-bottom: 12px;
        border-bottom: 1px solid #f1f5f9;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .dark .pd-section-title {
        color: #f8fafc;
        border-bottom-color: rgba(255, 255, 255, 0.06);
      }
      .pd-desc-text {
        font-size: 13.5px;
        line-height: 1.75;
        color: #475569;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .dark .pd-desc-text {
        color: #cbd5e1;
      }
      .pd-spec-box {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 14px;
        padding: 16px 18px;
        margin-top: 18px;
      }
      .dark .pd-spec-box {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
      }
      .pd-spec-header {
        font-size: 11px;
        font-weight: 800;
        text-transform: uppercase;
        color: #047857;
        letter-spacing: 0.5px;
        margin-bottom: 8px;
      }
      .dark .pd-spec-header {
        color: #34d399;
      }
      .pd-spec-content {
        font-size: 12.5px;
        line-height: 1.75;
        color: #334155;
        font-family: inherit;
        white-space: pre-wrap;
        word-break: break-word;
      }
      .pd-review-form-box {
        margin-top: 22px;
        padding: 18px;
        border-radius: 16px;
        background: #f8fafc;
        border: 1px solid #e2e8f0;
      }
      .dark .pd-review-form-box {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
      }
      .pd-star-picker {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .pd-star-btn {
        background: transparent;
        border: none;
        font-size: 22px;
        line-height: 1;
        cursor: pointer;
        color: #cbd5e1;
        padding: 2px;
        transition: transform 0.15s ease, color 0.15s ease;
      }
      .pd-star-btn.active,
      .pd-star-btn:hover {
        color: #f59e0b;
        transform: scale(1.12);
      }
      .pd-review-textarea {
        width: 100%;
        min-height: 88px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid #cbd5e1;
        background: #ffffff;
        color: #0f172a;
        font-size: 13px;
        line-height: 1.5;
        resize: vertical;
        box-sizing: border-box;
        outline: none;
      }
      .pd-review-textarea:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
      }
      .dark .pd-review-textarea {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.14);
        color: #f8fafc;
      }
      .pd-review-login-prompt {
        margin-top: 20px;
        padding: 16px 18px;
        border-radius: 14px;
        background: #f8fafc;
        border: 1px dashed #cbd5e1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 13px;
        color: #475569;
      }
      .dark .pd-review-login-prompt {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.14);
        color: #cbd5e1;
      }
      .dark .pd-spec-content {
        color: #e2e8f0;
      }

      /* Customer Reviews Section */
      .pd-reviews-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
        flex-wrap: wrap;
        gap: 10px;
      }
      .pd-rating-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        background: #fef3c7;
        color: #92400e;
        font-size: 12.5px;
        font-weight: 800;
        padding: 6px 14px;
        border-radius: 9999px;
      }
      .dark .pd-rating-badge {
        background: rgba(245, 158, 11, 0.15);
        color: #fbbf24;
      }
      .pd-review-grid {
        display: grid;
        grid-template-columns: 1fr;
        gap: 14px;
      }
      @media (min-width: 640px) {
        .pd-review-grid {
          grid-template-columns: 1fr 1fr;
        }
      }
      .pd-review-card {
        background: #f8fafc;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 16px 18px;
      }
      .dark .pd-review-card {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
      }
      .pd-review-user-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 8px;
      }
      .pd-review-name {
        font-size: 13px;
        font-weight: 700;
        color: #0f172a;
      }
      .dark .pd-review-name {
        color: #f8fafc;
      }
      .pd-review-stars {
        color: #f59e0b;
        font-size: 13px;
        letter-spacing: 1px;
      }
      .pd-review-text {
        font-size: 12.5px;
        color: #64748b;
        line-height: 1.55;
        margin: 0;
      }
      .dark .pd-review-text {
        color: #94a3b8;
      }

      /* Related Products */
      .pd-related-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 18px;
      }
      .pd-related-title {
        font-size: 18px;
        font-weight: 800;
        color: #0f172a;
        margin: 0;
      }
      .dark .pd-related-title {
        color: #f8fafc;
      }
      .pd-related-link {
        font-size: 12px;
        font-weight: 700;
        color: #10b981;
        text-decoration: none;
      }
      .pd-related-link:hover {
        text-decoration: underline;
      }
    </style>

    <div class="pd-wrapper">
      
      <!-- Breadcrumb -->
      <div class="pd-breadcrumb">
        <a href="/">হোম</a>
        <span>/</span>
        <a href="/products">পণ্যসমূহ</a>
        <span>/</span>
        <a href="/products?cat=${encodeURIComponent(product.category || '')}">${product.category || 'ক্যাটাগরি'}</a>
        <span>/</span>
        <span style="font-weight: 700; color: #334155;" class="dark:text-slate-200 truncate max-w-xs">${product.name || product.p_name}</span>
      </div>

      <!-- Main Product Display Grid -->
      <div class="pd-main-grid">
        
        <!-- Left: Image Gallery -->
        <div class="pd-gallery" id="pd-gallery-root">
          <div class="pd-main-img-box" id="pd-main-img-box">
            <img 
              id="detail-main-img"
              src="${mainImage}" 
              alt="${escapeHtml(product.name || product.p_name)}" 
              class="pd-main-img" 
              onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80';"
            />
            
            ${discountPercent > 0 ? `
              <div class="pd-discount-badge">
                -${discountPercent}% ছাড়
              </div>
            ` : ""}

            ${images.length > 1 ? `
              <button
                type="button"
                class="pd-slide-nav pd-slide-prev"
                aria-label="পূর্ববর্তী ছবি"
                onclick="window.pdGalleryStep(-1)"
              >&#8249;</button>
              <button
                type="button"
                class="pd-slide-nav pd-slide-next"
                aria-label="পরবর্তী ছবি"
                onclick="window.pdGalleryStep(1)"
              >&#8250;</button>
            ` : ""}

            <div class="pd-img-counter" id="detail-img-counter">1 / ${images.length}</div>

            <!-- Floating Favourite Toggle Button on Image -->
            <button 
              type="button"
              class="btn-toggle-favourite pd-fav-btn ${isFavourite ? 'is-favourite' : ''}"
              data-product-id="${productId}"
              data-product-name="${escapeHtml(product.name || product.p_name)}"
              data-product-price="${activePrice}"
              data-product-thumb="${mainImage}"
              data-product-json="${encodedJson}"
              title="${isFavourite ? 'ফেভারিট থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}"
              aria-label="Wishlist"
              onclick="window.toggleProductDetailFavourite(event, this);"
            >
              <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
            </button>
          </div>

          <!-- Thumbnail Strip -->
          ${images.length > 1 ? `
            <div class="pd-thumb-row" id="pd-thumb-row">
              ${images.map((img, i) => `
                <button 
                  type="button"
                  class="thumb-btn pd-thumb-btn ${i === 0 ? 'border-emerald-500' : ''}"
                  data-index="${i}"
                  onclick="window.pdGalleryGoTo(${i})"
                >
                  <img src="${img}" alt="Thumbnail ${i + 1}" class="pd-thumb-img" />
                </button>
              `).join("")}
            </div>
          ` : ""}

          <!-- Image Download All, Copy Link & Copy Photo Actions -->
          <div class="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onclick="window.downloadAllProductDetailImages('${escapeHtml(JSON.stringify(images))}', '${escapeHtml(product.sku || product.article || product.slug || productId || 'product')}')"
              class="flex-1 min-w-[140px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
            >
              <span>⬇️</span> সব ছবি ডাউনলোড (.zip) (${images.length}টি)
            </button>
            <button
              type="button"
              onclick="window.copyActiveProductImageLink()"
              class="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>🔗</span> ছবির লিংক কপি
            </button>
            <button
              type="button"
              onclick="window.copyActiveProductImageToClipboard()"
              class="py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <span>🖼️</span> ছবি কপি করুন
            </button>
          </div>
        </div>

        <!-- Right: Product Information & Action Panel -->
        <div class="pd-info-panel">
          
          <div>
            <div class="pd-badge-row" style="margin-bottom: 10px;">
              <span class="pd-brand-badge">${product.brand || 'Dream Cart BD'}</span>
              <span class="pd-sku-tag">SKU: ${product.sku || productId}</span>
              ${product.category ? `<span class="pd-cat-badge">${product.category}</span>` : ""}
              
              <!-- Header Quick Favourite Pill -->
              <button 
                type="button" 
                class="btn-toggle-favourite pd-badge-fav ${isFavourite ? 'is-favourite' : ''}"
                data-product-id="${productId}"
                data-product-name="${escapeHtml(product.name || product.p_name)}"
                data-product-price="${activePrice}"
                data-product-thumb="${mainImage}"
                data-product-json="${encodedJson}"
                onclick="window.toggleProductDetailFavourite(event, this);"
                title="${isFavourite ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}"
              >
                <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                <span id="detail-fav-badge-label">${isFavourite ? 'ফেভারিটে আছে' : 'ফেভারিট'}</span>
              </button>
            </div>

            <h1 class="pd-title">
              ${product.name || product.p_name}
            </h1>
          </div>

          <!-- Price Display Section -->
          <div class="pd-price-box">
            ${roleTitle ? `
              <div class="pd-role-title">
                ${roleTitle}
              </div>
            ` : ""}

            <div class="pd-price-row">
              <span class="pd-active-price">
                ${formatCurrency(activePrice)}
              </span>
              ${isDiscounted ? `
                <span class="pd-regular-price">
                  ${formatCurrency(originalPrice)}
                </span>
                <span style="font-size: 12px; font-weight: 800; color: #e11d48; background: #ffe4e6; padding: 2px 8px; border-radius: 6px;">
                  সাশ্রয়: ${formatCurrency(discountAmount)}
                </span>
              ` : ""}
              
              <!-- Stock Indicator -->
              <span class="pd-stock-pill ${isOutOfStock ? 'pd-stock-out' : 'pd-stock-in'}">
                ${isOutOfStock ? '● স্টক আউট (প্রি-অর্ডার প্রযোজ্য)' : `● স্টকে আছে (${stock} পিস)`}
              </span>
            </div>

            <!-- Wholesaler Minimum Order Quantity Warning -->
            ${isWholesale ? `
              <div class="pd-moq-alert">
                <span>⚠️</span> পাইকারি ক্রয়ের জন্য সর্বনিম্ন অর্ডার পরিমাণ (MOQ): <strong>${minOrderQty} পিস</strong>
              </div>
            ` : ""}
          </div>

          <!-- Interactive Color & Size Selectors -->
          <div class="pd-selector-section">
            
            <!-- Color Selector -->
            <div>
              <div class="pd-selector-header">
                <span class="pd-selector-title">
                  <span>🎨</span> কালার নির্বাচন করুন:
                </span>
                <span id="selected-color-label" class="pd-selected-value">
                  ${defaultColor}
                </span>
              </div>
              <div class="pd-chips-row" id="color-chips-container">
                ${availableColors.map((c, idx) => `
                  <button 
                    type="button" 
                    class="variant-chip color-select-btn pd-color-chip ${idx === 0 ? 'active' : ''}"
                    data-color="${c}"
                  >
                    <span class="pd-color-dot" style="background-color: ${getColorHex(c)};"></span>
                    <span>${c}</span>
                  </button>
                `).join("")}
              </div>
              <input type="hidden" id="selected-color" value="${defaultColor}" />
            </div>

            <!-- Size Selector -->
            <div>
              <div class="pd-selector-header">
                <span class="pd-selector-title">
                  <span>📏</span> সাইজ নির্বাচন করুন:
                </span>
                <span id="selected-size-label" class="pd-selected-value">
                  ${defaultSize}
                </span>
              </div>
              <div class="pd-chips-row" id="size-chips-container">
                ${availableSizes.map((s, idx) => `
                  <button 
                    type="button" 
                    class="variant-chip size-select-btn pd-size-chip ${idx === 0 ? 'active' : ''}"
                    data-size="${s}"
                  >
                    <span>${s}</span>
                  </button>
                `).join("")}
              </div>
              <input type="hidden" id="selected-size" value="${defaultSize}" />
            </div>

          </div>

          <!-- Quantity Selector -->
          <div class="pd-qty-row">
            <span class="pd-qty-label">অর্ডার পরিমাণ:</span>
            <div class="pd-qty-box">
              <button 
                type="button"
                class="pd-qty-btn"
                onclick="let inp = document.getElementById('product-qty-input'); let min = ${isWholesale ? minOrderQty : 1}; if(inp.value > min) inp.value--;"
              >
                −
              </button>
              <input 
                type="number" 
                id="product-qty-input" 
                value="${isWholesale ? minOrderQty : 1}" 
                min="${isWholesale ? minOrderQty : 1}" 
                max="${stock > 0 ? stock : 100}"
                class="pd-qty-input"
              />
              <button 
                type="button"
                class="pd-qty-btn"
                onclick="let inp = document.getElementById('product-qty-input'); inp.value++;"
              >
                +
              </button>
            </div>
            ${isWholesale ? `<span style="font-size: 11.5px; color: #b45309; font-weight: 700;">ন্যূনতম ${minOrderQty} পিস</span>` : ""}
          </div>

          <!-- Primary Call to Action Buttons -->
          <div class="pd-actions">
            
            <!-- Primary Order Button (Full Width, Dominant) -->
            ${isOutOfStock ? `
              <button 
                id="btn-detail-preorder" 
                class="pd-btn-order pd-btn-preorder"
                data-product-id="${productId}"
              >
                <span>⏳</span> প্রি-অর্ডার করুন (বুকিং)
              </button>
            ` : `
              <button 
                id="btn-detail-order-now" 
                class="pd-btn-order"
                data-product-id="${productId}"
              >
                <span>⚡</span> এখনই অর্ডার করুন
              </button>
            `}

            <!-- Secondary Action Row: Add to Cart + Add to Favourite / Wishlist -->
            <div class="pd-secondary-grid">
              
              <!-- Add to Cart -->
              <button 
                id="btn-detail-add-cart" 
                class="pd-btn-cart"
                data-product-id="${productId}"
              >
                <svg style="width: 19px; height: 19px; color: #10b981; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                <span>কার্টে যোগ করুন</span>
              </button>

              <!-- Favourite / Wishlist Button -->
              <button 
                type="button" 
                id="btn-detail-favourite"
                class="btn-toggle-favourite pd-btn-fav ${isFavourite ? 'is-favourite' : ''}"
                data-product-id="${productId}"
                data-product-name="${escapeHtml(product.name || product.p_name)}"
                data-product-price="${activePrice}"
                data-product-thumb="${mainImage}"
                data-product-json="${encodedJson}"
                title="${isFavourite ? 'পছন্দের তালিকা থেকে সরান' : 'পছন্দের তালিকায় রাখুন'}"
                aria-label="Wishlist"
                onclick="window.toggleProductDetailFavourite(event, this);"
              >
                <svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                <span id="detail-fav-btn-label">${isFavourite ? 'পছন্দের তালিকায় আছে' : 'পছন্দের তালিকায় রাখুন'}</span>
              </button>

            </div>

            <!-- WhatsApp Direct Hotline Inquiry Buttons -->
            <div class="pd-wa-grid">
              <a 
                href="${wa1Url}" 
                target="_blank" 
                rel="noopener noreferrer"
                class="pd-wa-btn pd-wa-btn-1"
              >
                <svg style="width: 16px; height: 16px; fill: currentColor; flex-shrink: 0;" viewBox="0 0 24 24"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.24 8.24-1.44 0-2.85-.38-4.08-1.1l-.29-.17-3.12.82.83-3.04-.19-.3A8.13 8.13 0 0 1 3.8 11.91c0-4.54 3.69-8.24 8.24-8.24zm4.52 11.64c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.25-1.5-1.4-1.75-.14-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43l-.47-.01c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08s.89 2.42 1.01 2.59c.13.17 1.75 2.67 4.24 3.75.59.26 1.05.41 1.41.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.12-.22-.19-.47-.32z"/></svg>
                <span>WhatsApp 1: 01581703822</span>
              </a>
              <a 
                href="${wa2Url}" 
                target="_blank" 
                rel="noopener noreferrer"
                class="pd-wa-btn pd-wa-btn-2"
              >
                <svg style="width: 16px; height: 16px; fill: currentColor; flex-shrink: 0;" viewBox="0 0 24 24"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.24 8.24-1.44 0-2.85-.38-4.08-1.1l-.29-.17-3.12.82.83-3.04-.19-.3A8.13 8.13 0 0 1 3.8 11.91c0-4.54 3.69-8.24 8.24-8.24zm4.52 11.64c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.06-.39-2.02-1.25-.75-.67-1.25-1.5-1.4-1.75-.14-.25-.02-.39.11-.51.11-.11.25-.29.38-.44.13-.14.17-.25.25-.42.08-.17.04-.31-.02-.44-.06-.13-.56-1.34-.76-1.84-.2-.49-.4-.42-.56-.43l-.47-.01c-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08s.89 2.42 1.01 2.59c.13.17 1.75 2.67 4.24 3.75.59.26 1.05.41 1.41.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.12-.22-.19-.47-.32z"/></svg>
                <span>WhatsApp 2: 01818273838</span>
              </a>
            </div>
          </div>

          <!-- Trust & Service Badges -->
          <div class="pd-trust-grid">
            <div class="pd-trust-item">
              <span class="pd-trust-icon">🚚</span>
              <span>২-৩ দিনে ডেলিভারি</span>
            </div>
            <div class="pd-trust-item">
              <span class="pd-trust-icon">🛡️</span>
              <span>১০০% আসল পণ্য</span>
            </div>
            <div class="pd-trust-item">
              <span class="pd-trust-icon">🔄</span>
              <span>৭ দিনের রিপ্লেসমেন্ট</span>
            </div>
            <div class="pd-trust-item">
              <span class="pd-trust-icon">💵</span>
              <span>ক্যাশ অন ডেলিভারি</span>
            </div>
          </div>

        </div>

      </div>

      <!-- Product Description & Specifications Card -->
      <div class="pd-section-card">
        <h2 class="pd-section-title">
          <span>📋</span> পণ্যের পূর্ণ বিবরণ ও স্পেসিফিকেশন
        </h2>

        <div class="pd-desc-text">${escapeHtml(rawDescription)}</div>

        ${rawSpecification ? `
          <div class="pd-spec-box">
            <div class="pd-spec-header">স্পেসিফিকেশন হাইলাইটস:</div>
            <div class="pd-spec-content">${escapeHtml(rawSpecification)}</div>
          </div>
        ` : ""}

        ${rawOthers ? `
          <div style="font-size: 12.5px; color: #64748b; margin-top: 14px; white-space: pre-wrap; word-break: break-word;" class="dark:text-slate-400"><strong>অন্যান্য তথ্য:</strong>
${escapeHtml(rawOthers)}</div>
        ` : ""}
      </div>

      <!-- Customer Reviews & Rating Section -->
      <div class="pd-section-card" id="pd-reviews-section">
        <div class="pd-reviews-head">
          <div>
            <h3 style="font-size: 17px; font-weight: 800; color: #0f172a; margin: 0;" class="dark:text-white">গ্রাহক রিভিউ ও রেটিং (Customer Reviews)</h3>
            <p style="font-size: 12px; color: #94a3b8; margin: 4px 0 0;">আমাদের ভেরিফাইড ক্রেতাদের অভিজ্ঞতা</p>
          </div>
          <div class="pd-rating-badge" id="pd-rating-badge">
            <span>★ ${avgRating}</span>
            <span>(${reviews.length}টি রিভিউ)</span>
          </div>
        </div>

        <div class="pd-review-grid" id="pd-review-grid">
          ${reviews.length > 0 ? reviews.map(r => {
            const ratingVal = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 5)));
            const stars = '★'.repeat(ratingVal) + '☆'.repeat(5 - ratingVal);
            const dateStr = r.created_at ? new Date(r.created_at).toLocaleDateString('bn-BD') : '';
            return `
              <div class="pd-review-card">
                <div class="pd-review-user-row">
                  <span class="pd-review-name">${escapeHtml(r.user_name || 'সম্মানিত গ্রাহক')}</span>
                  <span class="pd-review-stars">${stars}</span>
                </div>
                <p class="pd-review-text" style="white-space: pre-wrap;">${escapeHtml(r.comment || '')}</p>
                ${dateStr ? `<div style="font-size: 11px; color: #94a3b8; margin-top: 6px;">${escapeHtml(dateStr)}</div>` : ''}
              </div>
            `;
          }).join("") : `
            <div class="pd-review-card" id="pd-no-reviews-msg" style="grid-column: 1 / -1; text-align: center; color: #64748b; font-size: 13px;">
              এই পণ্যে এখনো কোনো রিভিউ নেই। প্রথম রিভিউটি আপনিই লিখুন!
            </div>
          `}
        </div>

        ${isUserLoggedIn ? `
          <form class="pd-review-form-box" id="pd-review-form" onsubmit="window.submitProductDetailReview(event)">
            <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 10px; margin-bottom: 12px;">
              <div>
                <div style="font-size: 14px; font-weight: 800; color: #0f172a;" class="dark:text-white">আপনার রিভিউ লিখুন</div>
                <div style="font-size: 12px; color: #64748b;" class="dark:text-slate-400">রিভিউ প্রদানকারী: <strong>${escapeHtml(loggedInUserName)}</strong></div>
              </div>
              <div class="pd-star-picker" id="pd-star-picker" data-rating="5">
                ${[1, 2, 3, 4, 5].map(n => `
                  <button type="button" class="pd-star-btn active" data-value="${n}" onclick="window.setProductReviewRating(${n})" aria-label="${n} স্টার">★</button>
                `).join("")}
              </div>
            </div>
            <textarea
              id="pd-review-comment"
              class="pd-review-textarea"
              placeholder="পণ্যটি সম্পর্কে আপনার অভিজ্ঞতা লিখুন..."
              required
            ></textarea>
            <div style="display: flex; justify-content: flex-end; margin-top: 12px;">
              <button
                type="submit"
                id="pd-review-submit-btn"
                class="py-2.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
              >
                রিভিউ সাবমিট করুন
              </button>
            </div>
          </form>
        ` : `
          <div class="pd-review-login-prompt">
            <span>শুধুমাত্র লগইন করা গ্রাহকরাই রিভিউ লিখতে পারবেন।</span>
            <a href="/customer/login" class="py-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold no-underline transition">লগইন করুন</a>
          </div>
        `}
      </div>

      <!-- Related Products Carousel -->
      ${related.length > 0 ? `
        <section style="margin-top: 40px;">
          <div class="pd-related-header">
            <h3 class="pd-related-title">সম্পর্কিত অন্যান্য পণ্য (Related Products)</h3>
            <a href="/products?cat=${encodeURIComponent(product.category || '')}" class="pd-related-link">আরও দেখুন →</a>
          </div>
          <div class="product-grid">
            ${related.map(p => renderProductCard(p)).join("")}
          </div>
        </section>
      ` : ""}

    </div>
  `;
}


if (typeof window !== 'undefined' && !window.__dcbdProductImageActionsBound) {
  window.__dcbdProductImageActionsBound = true;

  const getProxyUrl = (rawUrl, asDownload = false, filename = 'image.jpg') => {
    const baseApi = window.__DCBD_API_URL__ || ((window.__APP_BASE__ || '') + '/api');
    return `${baseApi}?action=media/proxy&url=${encodeURIComponent(rawUrl)}${asDownload ? '&download=1&filename=' + encodeURIComponent(filename) : ''}`;
  };

  const buildZipBlob = (entries) => {
    const crcTable = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      crcTable[i] = c >>> 0;
    }
    const crc32 = (u8) => {
      let c = 0xffffffff;
      for (let i = 0; i < u8.length; i++) c = crcTable[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };

    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.name);
      const data = entry.data;
      const crc = crc32(data);

      const lh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, 0, true);
      lv.setUint16(12, 0, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lh.set(nameBytes, 30);

      const ch = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      ch.set(nameBytes, 46);

      localParts.push(lh, data);
      centralParts.push(ch);
      offset += lh.length + data.length;
    }

    const centralSize = centralParts.reduce((s, p) => s + p.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: 'application/zip' });
  };

  const convertBlobToJpgBytes = async (blob) => {
    try {
      const jpgBlob = await new Promise((resolve, reject) => {
        const tmpImg = new Image();
        tmpImg.crossOrigin = 'anonymous';
        const objUrl = URL.createObjectURL(blob);
        tmpImg.onload = function() {
          const canvas = document.createElement('canvas');
          canvas.width = tmpImg.naturalWidth || tmpImg.width || 800;
          canvas.height = tmpImg.naturalHeight || tmpImg.height || 800;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(tmpImg, 0, 0);
          URL.revokeObjectURL(objUrl);
          canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), 'image/jpeg', 0.92);
        };
        tmpImg.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error('Image decode failed')); };
        tmpImg.src = objUrl;
      });
      return new Uint8Array(await jpgBlob.arrayBuffer());
    } catch (e) {
      return new Uint8Array(await blob.arrayBuffer());
    }
  };

  window.downloadAllProductDetailImages = async function(imagesJson, skuPrefix = 'product') {
    let list = [];
    try {
      list = JSON.parse(imagesJson);
    } catch (e) {
      const mainEl = document.getElementById('detail-main-img');
      if (mainEl && mainEl.src) list = [mainEl.src];
    }
    list = (Array.isArray(list) ? list : []).filter(Boolean);
    if (list.length === 0) return;

    const safeSku = String(skuPrefix || 'product')
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '-')
      .replace(/\s+/g, '_') || 'product';

    if (window.toast && window.toast.info) {
      window.toast.info(`${list.length}টি ছবি .jpg ফরমেটে ${safeSku}.zip তৈরি হচ্ছে...`, 'ডাউনলোড');
    }

    const zipEntries = [];
    for (let i = 0; i < list.length; i++) {
      const url = list[i];
      const fname = `${safeSku}_image_${i + 1}.jpg`;
      try {
        let blob = null;
        try {
          const r = await fetch(url, { mode: 'cors' });
          if (r && r.ok) blob = await r.blob();
        } catch (e1) {}
        if (!blob) {
          const pr = await fetch(getProxyUrl(url, false));
          if (pr && pr.ok) blob = await pr.blob();
        }
        if (blob) {
          const jpgBytes = await convertBlobToJpgBytes(blob);
          zipEntries.push({ name: fname, data: jpgBytes });
        }
      } catch (err) {}
    }

    if (zipEntries.length === 0) {
      if (window.toast && window.toast.error) {
        window.toast.error('ছবিগুলো ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।', 'ত্রুটি');
      }
      return;
    }

    const zipBlob = buildZipBlob(zipEntries);
    const objUrl = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = `${safeSku}.zip`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(objUrl), 5000);

    if (window.toast && window.toast.success) {
      window.toast.success(`${zipEntries.length}টি .jpg ছবি ${safeSku}.zip হিসেবে ডাউনলোড সম্পন্ন!`, 'ডাউনলোড সম্পন্ন ✓');
    }
  };

  window.copyActiveProductImageLink = async function() {
    const imgEl = document.getElementById('detail-main-img');
    const url = (imgEl && (imgEl.getAttribute('src') || imgEl.src)) || '';
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      if (window.toast && window.toast.success) {
        window.toast.success('ছবির লিংক ক্লিপবোর্ডে কপি হয়েছে!', 'লিংক কপি সম্পন্ন ✓');
      }
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      if (window.toast && window.toast.success) {
        window.toast.success('ছবির লিংক কপি হয়েছে!', 'লিংক কপি সম্পন্ন ✓');
      }
    }
  };

  window.copyActiveProductImageToClipboard = async function() {
    const imgEl = document.getElementById('detail-main-img');
    const url = (imgEl && (imgEl.getAttribute('src') || imgEl.src)) || '';
    if (!url) return;
    try {
      let blob = null;
      try {
        const r = await fetch(url, { mode: 'cors' });
        if (r && r.ok) blob = await r.blob();
      } catch (e1) {}
      if (!blob) {
        const pr = await fetch(getProxyUrl(url, false));
        if (pr && pr.ok) blob = await pr.blob();
      }
      if (!blob) throw new Error('Image fetch failed');

      // Convert any image format (JPG/WEBP/PNG) to image/png for universal ClipboardItem support
      const pngBlob = await new Promise((resolve, reject) => {
        const tmpImg = new Image();
        tmpImg.crossOrigin = 'anonymous';
        const objUrl = URL.createObjectURL(blob);
        tmpImg.onload = function() {
          const canvas = document.createElement('canvas');
          canvas.width = tmpImg.naturalWidth || tmpImg.width || 600;
          canvas.height = tmpImg.naturalHeight || tmpImg.height || 600;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(tmpImg, 0, 0);
          URL.revokeObjectURL(objUrl);
          canvas.toBlob(b => b ? resolve(b) : reject(new Error('toBlob failed')), 'image/png');
        };
        tmpImg.onerror = () => { URL.revokeObjectURL(objUrl); reject(new Error('Image decode failed')); };
        tmpImg.src = objUrl;
      });

      await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
      if (window.toast && window.toast.success) {
        window.toast.success('ছবিটি ক্লিপবোর্ডে কপি হয়েছে! এখন যেকোনো জায়গায় Paste (Ctrl+V) করতে পারবেন।', 'ছবি কপি সম্পন্ন ✓');
      }
    } catch (err) {
      await window.copyActiveProductImageLink();
      if (window.toast && window.toast.info) {
        window.toast.info('ব্রাউজার ইমেজ কপি সাপোর্ট না করায় ছবির সরাসরি লিংক কপি করা হয়েছে।', 'লিংক কপি হয়েছে');
      }
    }
  };
}

if (typeof window !== 'undefined' && !window.__dcbdProductGalleryAndReviewBound) {
  window.__dcbdProductGalleryAndReviewBound = true;

  const updateGalleryView = (idx) => {
    const imgs = Array.isArray(window.__dcbdPdGalleryImages) ? window.__dcbdPdGalleryImages : [];
    if (imgs.length === 0) return;
    const total = imgs.length;
    const nextIdx = ((idx % total) + total) % total;
    window.__dcbdPdGalleryIndex = nextIdx;

    const mainImg = document.getElementById('detail-main-img');
    if (mainImg) {
      mainImg.src = imgs[nextIdx];
    }

    const counter = document.getElementById('detail-img-counter');
    if (counter) {
      counter.textContent = `${nextIdx + 1} / ${total}`;
    }

    const thumbRow = document.getElementById('pd-thumb-row');
    const thumbs = document.querySelectorAll('#pd-thumb-row .thumb-btn');
    thumbs.forEach((btn, i) => {
      if (i === nextIdx) {
        btn.classList.add('border-emerald-500');
        if (thumbRow) {
          const targetLeft = btn.offsetLeft - (thumbRow.clientWidth / 2) + (btn.offsetWidth / 2);
          thumbRow.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
        }
      } else {
        btn.classList.remove('border-emerald-500');
      }
    });
  };

  const stopAutoSlide = () => {
    if (window.__dcbdProductSlideTimer) {
      clearInterval(window.__dcbdProductSlideTimer);
      window.__dcbdProductSlideTimer = null;
    }
  };

  const startAutoSlide = () => {
    stopAutoSlide();
    const imgs = Array.isArray(window.__dcbdPdGalleryImages) ? window.__dcbdPdGalleryImages : [];
    if (imgs.length <= 1) return;
    window.__dcbdProductSlideTimer = setInterval(() => {
      if (!document.getElementById('detail-main-img')) {
        stopAutoSlide();
        return;
      }
      updateGalleryView((window.__dcbdPdGalleryIndex || 0) + 1);
    }, 4000);
  };

  window.pdGalleryGoTo = function(idx) {
    updateGalleryView(idx);
    startAutoSlide();
  };

  window.pdGalleryStep = function(delta) {
    updateGalleryView((window.__dcbdPdGalleryIndex || 0) + delta);
    startAutoSlide();
  };

  window.initProductDetailGallerySlider = function() {
    updateGalleryView(0);
    startAutoSlide();
    const box = document.getElementById('pd-main-img-box');
    if (box && !box.__pdHoverBound) {
      box.__pdHoverBound = true;
      box.addEventListener('mouseenter', stopAutoSlide);
      box.addEventListener('mouseleave', startAutoSlide);
    }
  };

  window.setProductReviewRating = function(val) {
    const picker = document.getElementById('pd-star-picker');
    if (!picker) return;
    const rating = Math.min(5, Math.max(1, Number(val) || 5));
    picker.setAttribute('data-rating', String(rating));
    picker.querySelectorAll('.pd-star-btn').forEach(btn => {
      const bVal = Number(btn.getAttribute('data-value') || 0);
      if (bVal <= rating) btn.classList.add('active');
      else btn.classList.remove('active');
    });
  };

  window.submitProductDetailReview = async function(e) {
    if (e) e.preventDefault();
    if (!authStore.isAuthenticated()) {
      if (window.toast && window.toast.error) {
        window.toast.error('রিভিউ লিখতে অনুগ্রহ করে লগইন করুন।', 'লগইন প্রয়োজন');
      }
      return;
    }

    const commentEl = document.getElementById('pd-review-comment');
    const pickerEl = document.getElementById('pd-star-picker');
    const submitBtn = document.getElementById('pd-review-submit-btn');
    const comment = (commentEl?.value || '').trim();
    const rating = Number(pickerEl?.getAttribute('data-rating') || 5);
    if (!comment) return;

    const ctx = window.__dcbdPdReviewContext || {};
    const userName = authStore.getUserDisplayName() || 'সম্মানিত গ্রাহক';
    const payload = {
      product_id: ctx.productId || '',
      sku: ctx.sku || '',
      slug: ctx.slug || '',
      product_name: ctx.productName || '',
      user_id: authStore.user?.id || authStore.user?.user_id || authStore.user?.phone || authStore.user?.email || '',
      user_name: userName,
      rating,
      comment,
      created_at: new Date().toISOString()
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'সাবমিট হচ্ছে...';
    }

    try {
      const res = await apiClient.request('reviews/add', payload);
      if (res && res.status === 'success') {
        const grid = document.getElementById('pd-review-grid');
        const emptyMsg = document.getElementById('pd-no-reviews-msg');
        if (emptyMsg) emptyMsg.remove();

        ctx.reviews = [payload, ...(ctx.reviews || [])];
        const avg = (ctx.reviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) / ctx.reviews.length).toFixed(1);
        const badge = document.getElementById('pd-rating-badge');
        if (badge) {
          badge.innerHTML = `<span>★ ${avg}</span><span>(${ctx.reviews.length}টি রিভিউ)</span>`;
        }

        if (grid) {
          const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
          const card = document.createElement('div');
          card.className = 'pd-review-card';
          card.innerHTML = `
            <div class="pd-review-user-row">
              <span class="pd-review-name">${escapeHtml(userName)}</span>
              <span class="pd-review-stars">${stars}</span>
            </div>
            <p class="pd-review-text" style="white-space: pre-wrap;">${escapeHtml(comment)}</p>
            <div style="font-size: 11px; color: #94a3b8; margin-top: 6px;">${escapeHtml(new Date(payload.created_at).toLocaleDateString('bn-BD'))}</div>
          `;
          grid.prepend(card);
        }

        if (commentEl) commentEl.value = '';
        window.setProductReviewRating(5);
        if (window.toast && window.toast.success) {
          window.toast.success('আপনার রিভিউটি সফলভাবে যুক্ত হয়েছে!', 'ধন্যবাদ ✓');
        }
      } else {
        throw new Error(res?.message || 'Review submit failed');
      }
    } catch (err) {
      if (window.toast && window.toast.error) {
        window.toast.error('রিভিউ সাবমিট করা যায়নি। আবার চেষ্টা করুন।', 'ত্রুটি');
      }
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'রিভিউ সাবমিট করুন';
      }
    }
  };
}
