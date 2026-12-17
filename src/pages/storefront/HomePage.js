/**
 * DREAM CART BD — ULTRA-FAST RESPONSIVE HOME PAGE (HomePage.js)
 * - 100% Dynamic Category Discovery: Shows ONLY categories with active uploaded products
 * - Round-Robin Category Batching: Renders 6 categories at a time to keep DOM light & fast,
 *   automatically rotating to the next batch every 3 minutes across all categories
 * - Auto-Slide Product Carousels: Staggered auto-slide on every category carousel (pauses on hover)
 * - Mobile-First Responsive Design with explicit spacing/contrast CSS for light & dark modes
 */

import { renderProductCard } from '../../components/ProductCard.js';
import { apiClient } from '../../api/client.js';

const DC_CAT_BATCH_SIZE = 6;
const DC_CAT_ROTATION_SEC = 180; // 3 minutes per batch
const DC_CAT_PAGE_SIZE = 10;     // products per carousel page
const DC_CAT_AUTOSLIDE_TICKS = 5; // 5s per auto-slide tick (staggered per section)

function escHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toBnDigits(num) {
  const bn = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(num).replace(/\d/g, d => bn[Number(d)]);
}

function formatCountdown(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${toBnDigits(m)}:${toBnDigits(String(r).padStart(2, '0'))}`;
}

function makeCatSlug(name, idx) {
  const clean = encodeURIComponent(String(name || 'cat').toLowerCase().replace(/[^a-z0-9]/g, '-'));
  return `${clean}-${idx}`;
}

function renderCategorySectionHtml(cat, globalIdx) {
  const subCategoriesArr = Array.from(cat.subCategories || []).slice(0, 6);
  const catSlug = makeCatSlug(cat.name, globalIdx);
  const totalPages = Math.max(1, Math.ceil(cat.products.length / DC_CAT_PAGE_SIZE));

  if (typeof window !== 'undefined') {
    window.__dcbdCatCatalog = window.__dcbdCatCatalog || {};
    window.__dcbdCatCatalog[catSlug] = cat.products;
  }

  return `
    <section class="dc-section dc-cat-section" id="cat-section-${encodeURIComponent(String(cat.name || '').toLowerCase().replace(/[^a-z0-9]/g, '-'))}">
      <div class="dc-sec-head">
        <div class="dc-sec-head-left">
          <div class="dc-sec-icon dc-sec-icon-emerald">⚡</div>
          <div class="dc-sec-title-wrap">
            <h2 class="dc-sec-title truncate">${escHtml(cat.name)}</h2>
            ${subCategoriesArr.length > 0 ? `
              <div class="dc-sub-pills">
                ${subCategoriesArr.map(sub => `<a href="/products?cat=${encodeURIComponent(cat.name)}&sub=${encodeURIComponent(sub)}" class="dc-sub-pill">${escHtml(sub)}</a>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
        <div class="dc-sec-head-right">
          ${totalPages > 1 ? `<span id="cat-page-badge-${catSlug}" class="dc-page-badge">${toBnDigits(1)} / ${toBnDigits(totalPages)}</span>` : ''}
          <a href="/products?cat=${encodeURIComponent(cat.name)}" class="dc-sec-link">সবগুলো (${toBnDigits(cat.products.length)}) →</a>
        </div>
      </div>
      <div
        class="dc-cat-carousel"
        id="cat-carousel-${catSlug}"
        data-cat-slug="${catSlug}"
        data-page="0"
        data-total-pages="${totalPages}"
        data-tick-offset="${globalIdx % DC_CAT_AUTOSLIDE_TICKS}"
        data-pause-until="0"
        onmouseenter="this.setAttribute('data-hovered','1')"
        onmouseleave="this.setAttribute('data-hovered','0')"
        ontouchstart="this.setAttribute('data-pause-until', String(Date.now()+9000))"
      >
        <button type="button" class="dc-cat-arrow dc-cat-prev" aria-label="পূর্ববর্তী পণ্য" ${totalPages <= 1 ? 'disabled' : ''} onclick="window.__dcbdCatSlide && window.__dcbdCatSlide('${catSlug}', -1, true)">‹</button>
        <div class="product-grid dc-cat-active-grid">
          ${cat.products.slice(0, DC_CAT_PAGE_SIZE).map(p => renderProductCard(p)).join('')}
        </div>
        <button type="button" class="dc-cat-arrow dc-cat-next" aria-label="পরবর্তী পণ্য" ${totalPages <= 1 ? 'disabled' : ''} onclick="window.__dcbdCatSlide && window.__dcbdCatSlide('${catSlug}', 1, true)">›</button>
      </div>
    </section>
  `;
}

function renderBatchSlice(allCats, batchIdx) {
  if (!Array.isArray(allCats) || allCats.length === 0) return { html: '', start: 0, end: 0, totalBatches: 1, safeBatch: 0 };
  const totalBatches = Math.max(1, Math.ceil(allCats.length / DC_CAT_BATCH_SIZE));
  const safeBatch = ((batchIdx % totalBatches) + totalBatches) % totalBatches;
  const start = safeBatch * DC_CAT_BATCH_SIZE;
  const end = Math.min(allCats.length, start + DC_CAT_BATCH_SIZE);
  const slice = allCats.slice(start, end);

  if (typeof window !== 'undefined') {
    window.__dcbdCatCatalog = {};
  }

  const html = slice.map((cat, localIdx) => renderCategorySectionHtml(cat, start + localIdx)).join('');
  return { html, start, end, totalBatches, safeBatch };
}

function normalizeHomeBannerUrl(rawUrl) {
  let u = String(rawUrl || '').trim();
  if (!u) return '';
  if (u.startsWith('data:image/') || u.startsWith('blob:') || u.startsWith('/')) return u;
  if (u.startsWith('//')) return 'https:' + u;
  u = u.replace(/^[<"']+|[>"']+$/g, '').trim();
  const gDriveFile = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (gDriveFile && gDriveFile[1]) {
    return 'https://drive.google.com/thumbnail?id=' + gDriveFile[1] + '&sz=w1600';
  }
  const gDriveId = u.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/i);
  if (gDriveId && gDriveId[1]) {
    return 'https://drive.google.com/thumbnail?id=' + gDriveId[1] + '&sz=w1600';
  }
  if (/dropbox\.com/i.test(u)) {
    if (u.includes('dl=0')) return u.replace('dl=0', 'raw=1');
    if (!u.includes('raw=1')) return u + (u.includes('?') ? '&' : '?') + 'raw=1';
  }
  const ghBlob = u.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
  if (ghBlob) {
    return 'https://raw.githubusercontent.com/' + ghBlob[1] + '/' + ghBlob[2] + '/' + ghBlob[3];
  }
  if (!/^https?:\/\//i.test(u) && /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(u)) {
    return 'https://' + u;
  }
  return u;
}

function getLocalCachedBanners() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const saved = JSON.parse(localStorage.getItem('dcbd_sheet_banners') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return [];
  }
}

function normalizeBannerRecord(b, idx) {
  if (!b || typeof b !== 'object') return null;
  const pick = (keys, fb = '') => {
    for (const k of keys) {
      if (b[k] !== undefined && b[k] !== null && String(b[k]).trim() !== '') {
        return String(b[k]).trim();
      }
    }
    return fb;
  };
  const statusRaw = pick(['status', 'Status'], 'Active').toLowerCase();
  const isActive = statusRaw !== 'inactive' && statusRaw !== 'disabled' && statusRaw !== 'false' && statusRaw !== '0' && statusRaw !== 'নিষ্ক্রিয়';
  const orderNum = parseFloat(pick(['slide_position', 'Slide_Position', 'sort_order', 'Sort_Order', 'position', 'Position', 'order'], String(idx + 1)));
  return {
    banner_id: pick(['banner_id', 'Banner_ID', 'id', 'ID'], 'BAN-' + (idx + 1)),
    title: pick(['title', 'Title', 'name'], ''),
    subtitle: pick(['subtitle', 'Subtitle'], ''),
    image_url: normalizeHomeBannerUrl(pick(['image_url', 'Image_URL', 'image', 'Image', 'banner_image'], '')),
    link_url: pick(['target_url', 'Target_URL', 'link_url', 'Link_URL', 'link', 'Link', 'url'], '/products'),
    cta_text: pick(['cta_text', 'CTA_Text', 'button_text'], 'এখনই দেখুন →'),
    sort_order: isNaN(orderNum) ? (idx + 1) : orderNum,
    status: isActive ? 'Active' : 'Inactive',
    isActive,
    created_at: pick(['created_at', 'Created_At', 'date'], '')
  };
}

function isHomePath() {
  if (typeof window === 'undefined') return false;
  const path = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  return path === '/' || path === '/index.html' || path === '/index.php';
}

// Auto-refresh homepage whenever live server sync (products or banners) completes
if (typeof window !== 'undefined' && !window.__dcbdProductsSyncListener) {
  window.__dcbdProductsSyncListener = true;
  let _homeRefreshTimer = null;
  const refreshHomeIfActive = (ev) => {
    if (!isHomePath() || window.__dcbdRenderingHome) return;
    const evType = ev && ev.type ? ev.type : '';
    const detailItems = ev && ev.detail && Array.isArray(ev.detail.items) ? ev.detail.items : null;
    if (evType === 'dcbd:products-synced' && detailItems && window.__dcbdLastHomeProdCount === detailItems.length) return;
    clearTimeout(_homeRefreshTimer);
    _homeRefreshTimer = setTimeout(async () => {
      if (!isHomePath() || window.__dcbdRenderingHome) return;
      const appRoot = document.getElementById('app-root');
      const mainEl = (appRoot && appRoot.querySelector('main')) || appRoot;
      if (!mainEl) return;
      try {
        const html = await renderHomePage();
        mainEl.innerHTML = html;
      } catch (err) {}
    }, 300);
  };
  window.addEventListener('dcbd:products-synced', refreshHomeIfActive);
  window.addEventListener('dcbd:banners-synced', refreshHomeIfActive);
}

// Global Hero, Category Carousel, Auto-Slide & Batch Rotation Controllers
if (typeof window !== 'undefined') {
  window.__dcbdSliderIdx = 0;
  window.__dcbdAllCatData = window.__dcbdAllCatData || [];
  window.__dcbdCatCatalog = window.__dcbdCatCatalog || {};
  window.__dcbdRenderCard = renderProductCard;
  window.__dcbdCatBatchIdx = 0;
  window.__dcbdCatBatchCountdown = DC_CAT_ROTATION_SEC;
  window.__dcbdAutoSlideTick = 0;

  try {
    const saved = parseInt(sessionStorage.getItem('dcbd_home_cat_batch') || '0', 10);
    if (!isNaN(saved) && saved >= 0) window.__dcbdCatBatchIdx = saved;
  } catch (e) {}

  window.__dcbdGoSlide = function(idx) {
    const slides = document.querySelectorAll('.banner-slide');
    const dots = document.querySelectorAll('.slider-dot');
    if (!slides.length) return;
    const total = slides.length;
    const targetIdx = ((idx % total) + total) % total;
    window.__dcbdSliderIdx = targetIdx;

    slides.forEach((s, i) => {
      if (i === targetIdx) {
        s.classList.add('active-slide');
        s.style.opacity = '1';
        s.style.zIndex = '10';
        s.style.pointerEvents = 'auto';
        s.style.visibility = 'visible';
      } else {
        s.classList.remove('active-slide');
        s.style.opacity = '0';
        s.style.zIndex = '0';
        s.style.pointerEvents = 'none';
        s.style.visibility = 'hidden';
      }
    });

    dots.forEach((d, i) => {
      if (i === targetIdx) {
        d.classList.add('active-dot', 'bg-emerald-500');
        d.classList.remove('bg-white/40');
      } else {
        d.classList.remove('active-dot', 'bg-emerald-500');
        d.classList.add('bg-white/40');
      }
    });
  };

  window.__dcbdNextSlide = function() {
    const slides = document.querySelectorAll('.banner-slide');
    if (slides.length > 1) {
      window.__dcbdGoSlide((window.__dcbdSliderIdx || 0) + 1);
    }
  };

  window.__dcbdPrevSlide = function() {
    const slides = document.querySelectorAll('.banner-slide');
    if (slides.length > 1) {
      window.__dcbdGoSlide((window.__dcbdSliderIdx || 0) - 1);
    }
  };

  window.__dcbdCatSlide = function(catId, delta, isManual) {
    const wrap = document.getElementById('cat-carousel-' + catId);
    if (!wrap) return;
    const grid = wrap.querySelector('.dc-cat-active-grid');
    const items = window.__dcbdCatCatalog[catId];
    const totalPages = items ? Math.max(1, Math.ceil(items.length / DC_CAT_PAGE_SIZE)) : 1;
    if (!grid || !items || totalPages <= 1) return;

    let cur = parseInt(wrap.getAttribute('data-page') || '0', 10);
    cur = ((cur + delta) % totalPages + totalPages) % totalPages;
    wrap.setAttribute('data-page', String(cur));
    if (isManual) {
      wrap.setAttribute('data-pause-until', String(Date.now() + 9000));
    }

    const slice = items.slice(cur * DC_CAT_PAGE_SIZE, (cur + 1) * DC_CAT_PAGE_SIZE);
    grid.style.opacity = '0.35';
    grid.innerHTML = slice.map(p => window.__dcbdRenderCard(p)).join('');
    requestAnimationFrame(() => { grid.style.opacity = '1'; });

    const badge = document.getElementById('cat-page-badge-' + catId);
    if (badge) badge.textContent = `${toBnDigits(cur + 1)} / ${toBnDigits(totalPages)}`;
  };

  window.__dcbdSwitchCatBatch = function(delta, targetBatch) {
    const allCats = window.__dcbdAllCatData || [];
    const container = document.getElementById('dc-cat-batch-container');
    if (!container || allCats.length <= DC_CAT_BATCH_SIZE) return;

    const totalBatches = Math.max(1, Math.ceil(allCats.length / DC_CAT_BATCH_SIZE));
    const nextIdx = typeof targetBatch === 'number'
      ? ((targetBatch % totalBatches) + totalBatches) % totalBatches
      : (((window.__dcbdCatBatchIdx || 0) + delta) % totalBatches + totalBatches) % totalBatches;

    window.__dcbdCatBatchIdx = nextIdx;
    window.__dcbdCatBatchCountdown = DC_CAT_ROTATION_SEC;
    try { sessionStorage.setItem('dcbd_home_cat_batch', String(nextIdx)); } catch (e) {}

    container.style.opacity = '0.3';
    const { html, start, end } = renderBatchSlice(allCats, nextIdx);
    requestAnimationFrame(() => {
      container.innerHTML = html;
      container.style.opacity = '1';
      const rangeEl = document.getElementById('dc-batch-range');
      if (rangeEl) {
        rangeEl.textContent = `${toBnDigits(start + 1)}–${toBnDigits(end)} / ${toBnDigits(allCats.length)} টি ক্যাটাগরি`;
      }
      const groupEl = document.getElementById('dc-batch-step');
      if (groupEl) {
        groupEl.textContent = `গ্রুপ ${toBnDigits(nextIdx + 1)} / ${toBnDigits(totalBatches)}`;
      }
      const timerEl = document.getElementById('dc-batch-timer');
      if (timerEl) {
        timerEl.textContent = formatCountdown(window.__dcbdCatBatchCountdown);
      }
      const barEl = document.getElementById('dc-batch-progress-fill');
      if (barEl) barEl.style.width = '0%';
    });
  };

  // Single unified home timer (hero slider + staggered category auto-slide + batch rotation countdown)
  if (!window.__dcbdHomeMasterTimerStarted) {
    window.__dcbdHomeMasterTimerStarted = true;
    setInterval(function() {
      if (document.hidden) return;
      const slider = document.getElementById('hero-slider');
      const batchContainer = document.getElementById('dc-cat-batch-container');
      if (!slider && !batchContainer) return;

      window.__dcbdAutoSlideTick = (window.__dcbdAutoSlideTick || 0) + 1;
      const tick = window.__dcbdAutoSlideTick;

      // 1) Hero banner auto-slide every 6s
      if (slider && tick % 6 === 0 && document.body.contains(slider)) {
        window.__dcbdNextSlide();
      }

      // 2) Staggered auto-slide for visible category product carousels
      if (batchContainer && document.body.contains(batchContainer)) {
        const now = Date.now();
        const carousels = batchContainer.querySelectorAll('.dc-cat-carousel');
        carousels.forEach((el) => {
          const totalPages = parseInt(el.getAttribute('data-total-pages') || '1', 10);
          if (totalPages <= 1) return;
          if (el.getAttribute('data-hovered') === '1') return;
          const pauseUntil = parseInt(el.getAttribute('data-pause-until') || '0', 10);
          if (now < pauseUntil) return;
          const offset = parseInt(el.getAttribute('data-tick-offset') || '0', 10);
          if (tick % DC_CAT_AUTOSLIDE_TICKS === offset) {
            const catSlug = el.getAttribute('data-cat-slug');
            if (catSlug && window.__dcbdCatSlide) {
              window.__dcbdCatSlide(catSlug, 1, false);
            }
          }
        });

        // 3) Round-robin category batch rotation every 3 minutes
        const allCats = window.__dcbdAllCatData || [];
        if (allCats.length > DC_CAT_BATCH_SIZE) {
          window.__dcbdCatBatchCountdown = (window.__dcbdCatBatchCountdown || DC_CAT_ROTATION_SEC) - 1;
          if (window.__dcbdCatBatchCountdown <= 0) {
            window.__dcbdSwitchCatBatch(1);
          } else {
            const timerEl = document.getElementById('dc-batch-timer');
            if (timerEl) timerEl.textContent = formatCountdown(window.__dcbdCatBatchCountdown);
            const barEl = document.getElementById('dc-batch-progress-fill');
            if (barEl) {
              const pct = ((DC_CAT_ROTATION_SEC - window.__dcbdCatBatchCountdown) / DC_CAT_ROTATION_SEC) * 100;
              barEl.style.width = `${Math.min(100, Math.max(0, pct)).toFixed(1)}%`;
            }
          }
        }
      }
    }, 1000);
  }
}

export async function renderHomePage() {
  if (typeof window !== 'undefined') window.__dcbdRenderingHome = true;
  let prodRes, catRes, brandRes, bannerRes;
  try {
    const _emptyRes = { data: { items: [] } };
    [prodRes, catRes, brandRes, bannerRes] = await Promise.race([
      Promise.all([
        apiClient.request("products/list").catch(() => _emptyRes),
        apiClient.request("categories/list").catch(() => _emptyRes),
        apiClient.request("brands/list").catch(() => _emptyRes),
        apiClient.request("banners/list").catch(() => _emptyRes)
      ]),
      new Promise((resolve) => setTimeout(() => resolve([
        { data: { items: apiClient.getCachedProducts ? apiClient.getCachedProducts() : (apiClient.products || []) } },
        { data: { items: apiClient.sheetCategories || [] } },
        { data: { items: apiClient.sheetBrands || [] } },
        { data: { items: getLocalCachedBanners() } }
      ]), 2200))
    ]);
  } finally {
    if (typeof window !== 'undefined') {
      setTimeout(() => { window.__dcbdRenderingHome = false; }, 100);
    }
  }

  const products = (prodRes?.data?.items) || [];
  const categories = (catRes?.data?.items) || [];
  const brands = (brandRes?.data?.items) || [];
  const apiBanners = Array.isArray(bannerRes?.data?.items) ? bannerRes.data.items : [];
  const localBanners = getLocalCachedBanners();
  const rawBanners = apiBanners.length > 0 ? apiBanners : localBanners;

  const activeBanners = rawBanners
    .map((b, idx) => normalizeBannerRecord(b, idx))
    .filter(b => b && b.isActive && b.image_url)
    .sort((a, b) => a.sort_order - b.sort_order);

  const banners = activeBanners.length > 0 ? activeBanners : [{
    banner_id: 'BAN-DEFAULT',
    title: 'ড্রিম কার্ট বিডি',
    subtitle: '',
    image_url: '/public/icon/logo.png',
    link_url: '/products',
    sort_order: 1,
    status: 'Active',
    isActive: true,
    created_at: ''
  }];

  // Build category metadata lookup
  const catMetaByKey = new Map();
  categories.forEach(c => {
    const rawName = String(c.category || c.Category || '').trim();
    if (!rawName || rawName.toLowerCase() === 'test id') return;
    const key = rawName.toLowerCase();
    if (!catMetaByKey.has(key)) {
      catMetaByKey.set(key, {
        name: rawName,
        category_image: String(c.category_image || '').trim(),
        subCategories: new Set()
      });
    }
    const meta = catMetaByKey.get(key);
    String(c.sub_category || '').split(/[,|\n]/).map(s => s.trim()).filter(Boolean).forEach(s => meta.subCategories.add(s));
    String(c.chail_category || c.child_category || '').split(/[,|\n]/).map(s => s.trim()).filter(Boolean).forEach(s => meta.subCategories.add(s));
  });

  // O(n) grouping & deduplication of ONLY active uploaded products by category
  const uniqueCategoryMap = new Map();
  const brandCountMap = new Map();

  for (let idx = 0; idx < products.length; idx++) {
    const p = products[idx];
    if (!p || typeof p !== 'object') continue;
    if (p.status === 'নিষ্ক্রিয়' || p.is_active === false) continue;

    const bn = String(p.brand || '').trim().toLowerCase();
    if (bn) brandCountMap.set(bn, (brandCountMap.get(bn) || 0) + 1);

    const rawCat = String(p.category || p.Category || 'General').trim();
    if (!rawCat || rawCat.toLowerCase() === 'test id') continue;

    const key = rawCat.toLowerCase();
    let catObj = uniqueCategoryMap.get(key);
    if (!catObj) {
      const meta = catMetaByKey.get(key);
      catObj = {
        name: rawCat,
        category_image: (meta && meta.category_image) || p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png',
        subCategories: new Set(),
        products: [],
        _seenIds: new Set()
      };
      uniqueCategoryMap.set(key, catObj);
    }

    const pId = String(p.product_id || p.sku || p.name || idx).trim();
    if (!catObj._seenIds.has(pId)) {
      catObj._seenIds.add(pId);
      catObj.products.push(p);
    }

    if ((!catObj.category_image || catObj.category_image === '/public/icon/logo.png') && (p.thumbnail || (Array.isArray(p.images) && p.images[0]))) {
      catObj.category_image = p.thumbnail || p.images[0];
    }

    const pSub = String(p.sub_category || '').trim();
    if (pSub) catObj.subCategories.add(pSub);
    const pChild = String(p.child_category || '').trim();
    if (pChild) catObj.subCategories.add(pChild);
  }

  const uniqueCategories = Array.from(uniqueCategoryMap.values())
    .filter(c => c.products.length > 0)
    .map(c => ({
      name: c.name,
      category_image: c.category_image,
      subCategories: Array.from(c.subCategories),
      products: c.products
    }))
    .sort((a, b) => b.products.length - a.products.length);

  if (typeof window !== 'undefined') {
    window.__dcbdLastHomeProdCount = products.length;
    window.__dcbdAllCatData = uniqueCategories;
    window.__dcbdCatBatchCountdown = DC_CAT_ROTATION_SEC;
    const totalBatches = Math.max(1, Math.ceil(uniqueCategories.length / DC_CAT_BATCH_SIZE));
    if (window.__dcbdCatBatchIdx >= totalBatches) {
      window.__dcbdCatBatchIdx = 0;
    }
  }

  const currentBatchIdx = (typeof window !== 'undefined' ? window.__dcbdCatBatchIdx : 0) || 0;
  const batchInfo = renderBatchSlice(uniqueCategories, currentBatchIdx);
  const hasMultipleBatches = uniqueCategories.length > DC_CAT_BATCH_SIZE;

  return `
    <style id="dc-home-page-styles">
      .dc-home-wrap {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        padding-top: 0.5rem;
        padding-bottom: 3rem;
        width: 100%;
        max-width: 100%;
        overflow-x: hidden;
        box-sizing: border-box;
      }
      @media (min-width: 768px) {
        .dc-home-wrap { gap: 1.85rem; padding-top: 0.75rem; }
      }

      /* Hero Slider */
      .dc-hero {
        position: relative;
        width: 100%;
        min-height: 240px;
        border-radius: 20px;
        overflow: hidden;
        background: #020617;
        box-shadow: 0 14px 35px -12px rgba(2, 6, 23, 0.4);
      }
      @media (min-width: 640px) { .dc-hero { min-height: 320px; border-radius: 24px; } }
      @media (min-width: 1024px) { .dc-hero { min-height: 380px; border-radius: 26px; } }

      #hero-slider {
        position: relative;
        width: 100%;
        min-height: inherit;
        display: flex;
        align-items: stretch;
      }
      .banner-slide {
        width: 100%;
        min-height: inherit;
        display: flex;
        align-items: center;
        transition: opacity 0.55s ease;
      }
      .banner-slide.active-slide {
        position: relative !important; opacity: 1 !important; z-index: 10 !important;
        pointer-events: auto !important; visibility: visible !important;
      }
      .banner-slide:not(.active-slide) {
        position: absolute !important; inset: 0 !important; opacity: 0 !important;
        z-index: 0 !important; pointer-events: none !important; visibility: hidden !important;
      }
      .dc-hero-bg {
        position: absolute; inset: 0; width: 100%; height: 100%;
        object-fit: cover; object-position: center; z-index: 1;
      }
      .dc-hero-overlay {
        position: absolute; inset: 0; z-index: 2;
        background: linear-gradient(95deg, rgba(2,6,23,0.92) 0%, rgba(2,6,23,0.72) 55%, rgba(2,6,23,0.35) 100%);
      }
      .dc-hero-inner {
        position: relative; z-index: 5; width: 100%;
        padding: 1.5rem 1.25rem 2.75rem;
        display: grid; grid-template-columns: 1fr; gap: 1.25rem; align-items: center;
      }
      @media (min-width: 768px) {
        .dc-hero-inner { padding: 2.25rem 2.75rem 3rem; grid-template-columns: 1.35fr 0.65fr; }
      }
      @media (min-width: 1024px) {
        .dc-hero-inner { padding: 2.5rem 3.25rem; }
      }
      .dc-hero-tag {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 5px 12px; border-radius: 999px;
        background: rgba(16,185,129,0.2); border: 1px solid rgba(52,211,153,0.35);
        color: #6ee7b7; font-size: 11px; font-weight: 800; width: fit-content;
      }
      .dc-hero-title {
        font-size: 1.35rem; font-weight: 900; color: #ffffff; line-height: 1.25; margin: 0.6rem 0;
      }
      @media (min-width: 640px) { .dc-hero-title { font-size: 1.85rem; } }
      @media (min-width: 1024px) { .dc-hero-title { font-size: 2.25rem; } }
      .dc-hero-sub {
        font-size: 0.82rem; color: #cbd5e1; line-height: 1.5; max-width: 540px; margin: 0 0 1.1rem;
      }
      @media (min-width: 640px) { .dc-hero-sub { font-size: 0.92rem; } }
      .dc-hero-actions { display: flex; flex-wrap: wrap; gap: 0.65rem; }
      .dc-hero-btn-sec {
        display: inline-flex; align-items: center; justify-content: center;
        padding: 0.625rem 1rem; border-radius: 12px;
        background: rgba(255,255,255,0.14); color: #ffffff;
        border: 1px solid rgba(255,255,255,0.26); font-size: 0.82rem; font-weight: 700;
        text-decoration: none; transition: background 0.2s ease;
      }
      .dc-hero-btn-sec:hover { background: rgba(255,255,255,0.25); }
      .dc-hero-visual { display: none; }
      @media (min-width: 768px) {
        .dc-hero-visual {
          display: block; border-radius: 18px; overflow: hidden;
          border: 1px solid rgba(255,255,255,0.16); background: rgba(15,23,42,0.5);
          aspect-ratio: 4/3; max-height: 240px; justify-self: end; width: 100%;
        }
      }
      .dc-slider-dots {
        position: absolute; bottom: 14px; left: 50%; transform: translateX(-50%);
        display: flex; gap: 6px; z-index: 20;
      }
      .slider-dot {
        width: 20px; height: 5px; border-radius: 999px; border: none; cursor: pointer; transition: all 0.25s ease;
      }
      .slider-dot.active-dot { width: 34px; }
      .dc-slider-arrow {
        position: absolute; top: 50%; transform: translateY(-50%); z-index: 20;
        width: 36px; height: 36px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.25);
        background: rgba(2,6,23,0.55); color: #fff; font-size: 20px; cursor: pointer;
        display: none; align-items: center; justify-content: center;
      }
      @media (min-width: 768px) { .dc-slider-arrow { display: flex; } }
      .dc-slider-arrow:hover { background: #10b981; border-color: #10b981; }
      .dc-slider-prev { left: 14px; }
      .dc-slider-next { right: 14px; }

      /* Trust Grid */
      .dc-trust-grid {
        display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem;
      }
      @media (min-width: 1024px) { .dc-trust-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; } }
      .dc-trust-card {
        display: flex; align-items: center; gap: 0.75rem; padding: 0.85rem 1rem;
        border-radius: 16px; background: #ffffff; border: 1px solid #e2e8f0;
      }
      .dark .dc-trust-card { background: #0f172a; border-color: rgba(255,255,255,0.08); }
      .dc-trust-icon {
        width: 40px; height: 40px; border-radius: 12px; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center; font-size: 18px;
      }

      /* Reusable Section Card */
      .dc-section {
        background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px;
        padding: 1rem; box-shadow: 0 4px 18px -6px rgba(15,23,42,0.05);
        width: 100%; box-sizing: border-box;
        content-visibility: auto;
        contain-intrinsic-size: auto 340px;
      }
      .dark .dc-section { background: #0f172a; border-color: rgba(255,255,255,0.08); }
      @media (min-width: 640px) { .dc-section { padding: 1.35rem 1.5rem; border-radius: 24px; } }

      .dc-sec-head {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 0.75rem; padding-bottom: 0.85rem; margin-bottom: 1rem;
        border-bottom: 1px solid #f1f5f9;
      }
      .dark .dc-sec-head { border-bottom-color: rgba(255,255,255,0.08); }
      .dc-sec-head-left { display: flex; align-items: center; gap: 0.65rem; min-width: 0; flex: 1; }
      .dc-sec-head-right { display: flex; align-items: center; gap: 0.5rem; flex-shrink: 0; }
      .dc-sec-title-wrap { min-width: 0; flex: 1; }
      .dc-sec-icon {
        width: 36px; height: 36px; border-radius: 12px; flex-shrink: 0;
        display: flex; align-items: center; justify-content: center; font-size: 16px;
      }
      .dc-sec-icon-emerald { background: #ecfdf5; color: #059669; }
      .dark .dc-sec-icon-emerald { background: rgba(16,185,129,0.16); color: #34d399; }
      .dc-sec-title {
        font-size: 1.05rem; font-weight: 900; color: #0f172a; margin: 0; line-height: 1.25;
      }
      .dark .dc-sec-title { color: #f8fafc; }
      @media (min-width: 640px) { .dc-sec-title { font-size: 1.22rem; } }

      .dc-sec-link {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 6px 12px; border-radius: 10px; font-size: 12px; font-weight: 800;
        background: #ecfdf5; color: #059669; border: 1px solid #a7f3d0;
        white-space: nowrap; text-decoration: none; transition: all 0.2s ease;
      }
      .dark .dc-sec-link { background: rgba(16,185,129,0.14); color: #34d399; border-color: rgba(16,185,129,0.3); }
      .dc-sec-link:hover { background: #059669; color: #ffffff; }

      .dc-page-badge {
        padding: 5px 10px; border-radius: 8px;
        background: #f1f5f9; color: #334155; font-size: 11px; font-weight: 800;
        border: 1px solid #e2e8f0; white-space: nowrap;
      }
      .dark .dc-page-badge {
        background: #1e293b; color: #cbd5e1; border-color: rgba(255,255,255,0.12);
      }

      /* Rotating Category Batch Bar */
      .dc-batch-bar {
        display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
        gap: 0.75rem; padding: 0.85rem 1rem; border-radius: 16px;
        background: #f8fafc; border: 1px solid #e2e8f0;
      }
      .dark .dc-batch-bar {
        background: #0f172a; border-color: rgba(255,255,255,0.1);
      }
      .dc-batch-info { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
      .dc-batch-pill {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 4px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 800;
        background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;
      }
      .dark .dc-batch-pill {
        background: rgba(16,185,129,0.16); color: #6ee7b7; border-color: rgba(16,185,129,0.32);
      }
      .dc-batch-range { font-size: 12px; font-weight: 700; color: #334155; }
      .dark .dc-batch-range { color: #cbd5e1; }
      .dc-batch-controls { display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap; }
      .dc-batch-timer-wrap {
        display: inline-flex; align-items: center; gap: 6px;
        font-size: 11.5px; font-weight: 700; color: #475569;
        padding: 4px 10px; border-radius: 10px;
        background: #ffffff; border: 1px solid #e2e8f0;
      }
      .dark .dc-batch-timer-wrap {
        background: #1e293b; color: #cbd5e1; border-color: rgba(255,255,255,0.1);
      }
      .dc-batch-btn {
        display: inline-flex; align-items: center; gap: 4px;
        padding: 6px 12px; border-radius: 10px; font-size: 12px; font-weight: 800;
        background: #059669; color: #ffffff; border: none; cursor: pointer;
        transition: background 0.18s ease, transform 0.15s ease;
      }
      .dc-batch-btn:hover { background: #047857; transform: translateY(-1px); }
      .dc-batch-btn-sec {
        background: #ffffff; color: #0f172a; border: 1px solid #cbd5e1;
      }
      .dark .dc-batch-btn-sec {
        background: #1e293b; color: #f8fafc; border-color: rgba(255,255,255,0.16);
      }
      .dc-batch-btn-sec:hover { background: #f1f5f9; }
      .dark .dc-batch-btn-sec:hover { background: #334155; }
      .dc-batch-progress {
        width: 100%; height: 3px; border-radius: 999px;
        background: #e2e8f0; overflow: hidden; margin-top: 2px;
      }
      .dark .dc-batch-progress { background: rgba(255,255,255,0.08); }
      .dc-batch-progress-fill {
        height: 100%; width: 0%; background: linear-gradient(90deg, #10b981, #059669);
        transition: width 0.9s linear;
      }
      .dc-cat-batch-container {
        display: flex; flex-direction: column; gap: 1.5rem;
        transition: opacity 0.25s ease;
      }

      /* Category & Brand Tiles Grid */
      .dc-cat-tile {
        display: flex; flex-direction: column; align-items: center; text-align: center;
        padding: 0.75rem; border-radius: 16px; background: #f8fafc; border: 1px solid #e2e8f0;
        text-decoration: none; transition: all 0.2s ease;
      }
      .dark .dc-cat-tile { background: #1e293b; border-color: rgba(255,255,255,0.08); }
      .dc-cat-tile:hover { border-color: #10b981; transform: translateY(-2px); box-shadow: 0 8px 18px -6px rgba(16,185,129,0.2); }

      .dc-sub-pills {
        display: flex; align-items: center; gap: 6px; overflow-x: auto; max-width: 100%;
        padding-top: 6px; scrollbar-width: none;
      }
      .dc-sub-pills::-webkit-scrollbar { display: none; }
      .dc-sub-pill {
        flex-shrink: 0; font-size: 11px; font-weight: 700; padding: 3px 10px;
        border-radius: 999px; background: #f1f5f9; color: #334155; border: 1px solid #e2e8f0;
        text-decoration: none;
      }
      .dark .dc-sub-pill { background: #1e293b; color: #cbd5e1; border-color: rgba(255,255,255,0.1); }
      .dc-sub-pill:hover { background: #10b981; color: #ffffff; border-color: #10b981; }

      /* Category Carousel */
      .dc-cat-carousel { position: relative; width: 100%; }
      .dc-cat-active-grid { transition: opacity 0.22s ease; }
      .dc-cat-arrow {
        position: absolute; top: 44%; transform: translateY(-50%); z-index: 25;
        width: 36px; height: 36px; border-radius: 999px;
        border: 1px solid #cbd5e1; background: rgba(255,255,255,0.96); color: #0f172a;
        font-size: 22px; font-weight: 900; line-height: 1;
        display: flex; align-items: center; justify-content: center;
        box-shadow: 0 8px 20px -4px rgba(15,23,42,0.22); cursor: pointer; transition: all 0.2s ease;
      }
      .dark .dc-cat-arrow {
        background: rgba(15,23,42,0.94); border-color: rgba(255,255,255,0.18); color: #f8fafc;
      }
      .dc-cat-arrow:hover:not(:disabled) {
        background: #10b981; border-color: #10b981; color: #ffffff;
        transform: translateY(-50%) scale(1.06);
      }
      .dc-cat-arrow:disabled { opacity: 0.32; cursor: not-allowed; }
      .dc-cat-prev { left: -6px; }
      .dc-cat-next { right: -6px; }
      @media (min-width: 640px) {
        .dc-cat-arrow { width: 42px; height: 42px; font-size: 24px; }
        .dc-cat-prev { left: -12px; }
        .dc-cat-next { right: -12px; }
      }

      /* Strictly 2-Row Scrollable Tile Grid */
      .dc-brand-two-row {
        display: grid;
        grid-template-rows: repeat(2, minmax(0, 1fr));
        grid-auto-flow: column;
        grid-auto-columns: calc((100% - 0.75rem) / 2);
        gap: 0.75rem;
        overflow-x: auto;
        padding-bottom: 6px;
        scrollbar-width: thin;
        scroll-snap-type: x proximity;
      }
      @media (min-width: 640px) {
        .dc-brand-two-row { grid-auto-columns: calc((100% - 1.5rem) / 3); }
      }
      @media (min-width: 768px) {
        .dc-brand-two-row { grid-auto-columns: calc((100% - 2.25rem) / 4); }
      }
      @media (min-width: 1024px) {
        .dc-brand-two-row { grid-auto-columns: calc((100% - 4.5rem) / 6); gap: 0.9rem; }
      }

      /* Partner CTA */
      .dc-partner-cta {
        border-radius: 24px;
        background: linear-gradient(95deg, #0f172a 0%, #064e3b 55%, #0f172a 100%);
        color: #ffffff;
        padding: 1.5rem;
        display: flex; flex-direction: column; gap: 1.25rem;
        align-items: flex-start; justify-content: space-between;
        box-shadow: 0 12px 28px -10px rgba(2,6,23,0.45);
      }
      @media (min-width: 768px) {
        .dc-partner-cta { flex-direction: row; align-items: center; padding: 2rem; }
      }
      .dc-partner-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; width: 100%; }
      @media (min-width: 768px) { .dc-partner-actions { width: auto; } }
    </style>

    <div class="dc-home-wrap">

      <!-- 1. Hero Banner Slider -->
      <section class="dc-hero">
        <div id="hero-slider">
          ${banners.map((b, i) => {
            const imgUrl = normalizeHomeBannerUrl(b.image_url) || '/public/icon/logo.png';
            const linkUrl = b.link_url || b.link || '/products';
            const titleText = b.title || '';
            const imgAttrs = i === 0
              ? 'fetchpriority="high" decoding="async"'
              : 'loading="lazy" decoding="async"';
            return `
              <div class="banner-slide ${i === 0 ? 'active-slide' : ''}" data-banner-id="${escHtml(b.banner_id || '')}" data-sort-order="${escHtml(String(b.sort_order ?? (i + 1)))}">
                <img src="${escHtml(imgUrl)}" alt="${escHtml(titleText || 'Dream Cart BD')}" referrerpolicy="no-referrer" class="dc-hero-bg" ${imgAttrs} onerror="this.onerror=null; this.src='/public/icon/logo.png';" />
                <div class="dc-hero-overlay"></div>
                <div class="dc-hero-inner">
                  <div class="min-w-0">
                    ${titleText ? `<h1 class="dc-hero-title">${escHtml(titleText)}</h1>` : ''}
                    ${b.subtitle ? `<p class="dc-hero-sub">${escHtml(b.subtitle)}</p>` : ''}
                    <div class="dc-hero-actions">
                      <a href="${escHtml(linkUrl)}" class="btn-primary py-2.5 px-5 text-xs sm:text-sm font-black shadow-lg">${escHtml(b.cta_text || 'এখনই দেখুন →')}</a>
                      <a href="/offers" class="dc-hero-btn-sec">অফারসমূহ</a>
                    </div>
                  </div>
                  <div class="dc-hero-visual">
                    <img src="${escHtml(imgUrl)}" alt="${escHtml(titleText || 'Dream Cart BD')}" referrerpolicy="no-referrer" loading="lazy" decoding="async" class="w-full h-full object-cover" onerror="this.onerror=null; this.src='/public/icon/logo.png';" />
                  </div>
                </div>
              </div>
            `;
          }).join('')}

          ${banners.length > 1 ? `
            <div class="dc-slider-dots">
              ${banners.map((_, i) => `<button type="button" class="slider-dot ${i === 0 ? 'active-dot bg-emerald-500' : 'bg-white/40'}" aria-label="স্লাইড ${i + 1}" onclick="window.__dcbdGoSlide && window.__dcbdGoSlide(${i})"></button>`).join('')}
            </div>
            <button type="button" class="dc-slider-arrow dc-slider-prev" aria-label="পূর্ববর্তী ব্যানার" onclick="window.__dcbdPrevSlide && window.__dcbdPrevSlide()">‹</button>
            <button type="button" class="dc-slider-arrow dc-slider-next" aria-label="পরবর্তী ব্যানার" onclick="window.__dcbdNextSlide && window.__dcbdNextSlide()">›</button>
          ` : ''}
        </div>
      </section>

      <!-- 2. Trust Features -->
      <section class="dc-trust-grid">
        <div class="dc-trust-card">
          <div class="dc-trust-icon bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600">🚚</div>
          <div class="min-w-0">
            <div class="font-black text-xs sm:text-sm text-slate-900 dark:text-white truncate">সারা দেশে ডেলিভারি</div>
            <div class="text-[11px] text-slate-500 truncate">ক্যাশ অন ডেলিভারি</div>
          </div>
        </div>
        <div class="dc-trust-card">
          <div class="dc-trust-icon bg-amber-50 dark:bg-amber-950/60 text-amber-600">🛡️</div>
          <div class="min-w-0">
            <div class="font-black text-xs sm:text-sm text-slate-900 dark:text-white truncate">১০০% অরিজিনাল পণ্য</div>
            <div class="text-[11px] text-slate-500 truncate">যাচাইকৃত মান</div>
          </div>
        </div>
        <div class="dc-trust-card">
          <div class="dc-trust-icon bg-blue-50 dark:bg-blue-950/60 text-blue-600">🎁</div>
          <div class="min-w-0">
            <div class="font-black text-xs sm:text-sm text-slate-900 dark:text-white truncate">৫% অনলাইন ছাড়</div>
            <div class="text-[11px] text-slate-500 truncate">বিকাশ ও নগদ পেমেন্টে</div>
          </div>
        </div>
        <div class="dc-trust-card">
          <div class="dc-trust-icon bg-purple-50 dark:bg-purple-950/60 text-purple-600">💬</div>
          <div class="min-w-0">
            <div class="font-black text-xs sm:text-sm text-slate-900 dark:text-white truncate">২৪/৭ কাস্টমার সাপোর্ট</div>
            <div class="text-[11px] text-slate-500 truncate">01581703822</div>
          </div>
        </div>
      </section>

      <!-- 3. Active Product Categories Showcase -->
      ${uniqueCategories.length > 0 ? `
        <section class="dc-section">
          <div class="dc-sec-head">
            <div class="dc-sec-head-left">
              <div class="dc-sec-icon dc-sec-icon-emerald">🗂️</div>
              <div class="dc-sec-title-wrap">
                <h2 class="dc-sec-title truncate">সকল ক্যাটাগরি</h2>
                <p class="text-[11px] text-slate-500 truncate">মোট ${toBnDigits(uniqueCategories.length)}টি সক্রিয় ক্যাটাগরি</p>
              </div>
            </div>
            <a href="/products" class="dc-sec-link">সব পণ্য দেখুন →</a>
          </div>

          <div class="dc-brand-two-row">
            ${uniqueCategories.slice(0, 12).map(cat => `
              <a href="/products?cat=${encodeURIComponent(cat.name)}" class="dc-cat-tile">
                <div class="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-slate-200 dark:border-slate-700 mb-2 flex items-center justify-center">
                  <img src="${escHtml(cat.category_image)}" alt="${escHtml(cat.name)}" loading="lazy" decoding="async" class="w-full h-full object-cover" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/public/icon/logo.png');" />
                </div>
                <div class="font-bold text-xs text-slate-900 dark:text-white line-clamp-2 leading-snug">${escHtml(cat.name)}</div>
                <span class="mt-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">${toBnDigits(cat.products.length)} টি পণ্য</span>
              </a>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <!-- 4. Round-Robin Rotating Category Product Showcases (6 Categories at a Time + Auto-Slide) -->
      ${uniqueCategories.length > 0 ? `
        ${hasMultipleBatches ? `
          <div class="dc-batch-bar" id="dc-cat-batch-bar">
            <div class="dc-batch-info">
              <span class="dc-batch-pill" id="dc-batch-step">গ্রুপ ${toBnDigits(batchInfo.safeBatch + 1)} / ${toBnDigits(batchInfo.totalBatches)}</span>
              <span class="dc-batch-range" id="dc-batch-range">${toBnDigits(batchInfo.start + 1)}–${toBnDigits(batchInfo.end)} / ${toBnDigits(uniqueCategories.length)} টি ক্যাটাগরি</span>
            </div>
            <div class="dc-batch-controls">
              <span class="dc-batch-timer-wrap">পরবর্তী গ্রুপ: <strong id="dc-batch-timer">${formatCountdown(DC_CAT_ROTATION_SEC)}</strong></span>
              <button type="button" class="dc-batch-btn dc-batch-btn-sec" onclick="window.__dcbdSwitchCatBatch && window.__dcbdSwitchCatBatch(-1)">‹ পূর্ববর্তী</button>
              <button type="button" class="dc-batch-btn" onclick="window.__dcbdSwitchCatBatch && window.__dcbdSwitchCatBatch(1)">পরবর্তী ›</button>
            </div>
            <div class="dc-batch-progress">
              <div class="dc-batch-progress-fill" id="dc-batch-progress-fill"></div>
            </div>
          </div>
        ` : ''}

        <div id="dc-cat-batch-container" class="dc-cat-batch-container">
          ${batchInfo.html}
        </div>
      ` : ''}

      <!-- 5. Latest / Popular Products Grid -->
      <section class="dc-section">
        <div class="dc-sec-head">
          <div class="dc-sec-head-left">
            <div class="dc-sec-icon bg-rose-50 dark:bg-rose-950 text-rose-600">🔥</div>
            <div class="dc-sec-title-wrap">
              <h2 class="dc-sec-title truncate">জনপ্রিয় পণ্য</h2>
              <p class="text-[11px] text-slate-500 truncate">মোট ${toBnDigits(products.length)}টি সক্রিয় পণ্য</p>
            </div>
          </div>
          <a href="/products" class="dc-sec-link !bg-emerald-600 !text-white !border-emerald-600">সব পণ্য (${toBnDigits(products.length)}) →</a>
        </div>
        <div class="product-grid">
          ${products.slice(0, 10).map(p => renderProductCard(p)).join('')}
        </div>
      </section>

      <!-- 6. Featured Brands -->
      ${brands.length > 0 ? `
        <section class="dc-section">
          <div class="dc-sec-head">
            <div class="dc-sec-head-left">
              <div class="dc-sec-icon bg-amber-50 dark:bg-amber-950 text-amber-600">🏷️</div>
              <div class="dc-sec-title-wrap">
                <h2 class="dc-sec-title truncate">টপ ব্র্যান্ডসমূহ</h2>
                <p class="text-[11px] text-slate-500 truncate">মোট ${toBnDigits(brands.length)}টি ব্র্যান্ড</p>
              </div>
            </div>
            <a href="/brands" class="dc-sec-link">সকল ব্র্যান্ড (${toBnDigits(brands.length)}) →</a>
          </div>
          <div class="dc-brand-two-row">
            ${brands.slice(0, 12).map(b => {
              const bName = String(b.brand_name || '').trim();
              const bCount = brandCountMap.get(bName.toLowerCase()) || 0;
              return `
                <a href="/products?brand=${encodeURIComponent(bName)}" class="dc-cat-tile justify-between">
                  <div class="flex flex-col items-center w-full">
                    <div class="w-14 h-14 rounded-xl bg-white p-2 border border-slate-200 flex items-center justify-center mb-2">
                      <img src="${escHtml(b.brand_image)}" alt="${escHtml(bName)}" loading="lazy" decoding="async" class="max-w-full max-h-full object-contain" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/public/icon/logo.png');" />
                    </div>
                    <span class="font-bold text-xs text-slate-800 dark:text-slate-100 truncate w-full">${escHtml(bName)}</span>
                    <span class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">${toBnDigits(bCount)} টি পণ্য</span>
                  </div>
                  <span class="mt-2 inline-flex items-center justify-center w-full py-1 px-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 text-[10px] font-extrabold hover:bg-emerald-600 hover:text-white transition">সব প্রোডাক্ট দেখুন →</span>
                </a>
              `;
            }).join('')}
          </div>
        </section>
      ` : ''}

      <!-- 7. Partner Opportunity Banner -->
      <section class="dc-partner-cta">
        <div class="space-y-2 max-w-2xl">
          <span class="inline-block px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold">ব্যবসার সুযোগ</span>
          <h3 class="text-xl sm:text-2xl font-black leading-snug">আমাদের সাথে রিসেলার বা পাইকারি ব্যবসা শুরু করুন</h3>
          <p class="text-xs sm:text-sm text-slate-300">ড্রপশিপিং রিসেলিং করুন অথবা পাইকারি দামে পণ্য নিয়ে ব্যবসা বাড়ান।</p>
        </div>
        <div class="dc-partner-actions">
          <a href="/reseller/register" class="btn-primary py-2.5 px-5 text-xs sm:text-sm font-black flex-1 md:flex-none text-center">রিসেলার হোন →</a>
          <a href="/wholesaler/register" class="dc-hero-btn-sec flex-1 md:flex-none">পাইকারি নিবন্ধন</a>
        </div>
      </section>

    </div>
  `;
}
