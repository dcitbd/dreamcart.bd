/**
 * DREAM CART BD — PRODUCTS CATALOG PAGE (ShopPage.js / ProductsPage.js)
 * Ultra-fast 0ms In-Place Automatic Filtering Engine:
 * - 60 pcs show per page (with instant in-place pagination)
 * - Mobile 2-grid product layout: balanced typography, compact padding, uniform card heights
 * - Instant 0ms automatic filtering for:
 *   * Stock status (In-Stock, Out of Stock, All)
 *   * Brand dropdown
 *   * Category > Sub Category > Child Category tree
 *   * Live keyword search input
 *   * Min / Max Price range filter
 *   * Sort order (Featured 10-min cyclic, Low to High, High to Low, Name A-Z)
 * - Clean URL sync via history.replaceState without full page reload
 */

import { apiClient } from '../../api/client.js';
import { renderProductCard } from '../../components/ProductCard.js';
import { SearchService } from '../../services/SearchService.js';
import { escapeHtml } from '../../utils/security.js';

/**
 * 10-Minute Cyclic Rotation Engine:
 * Deterministically rotates products every 10 minutes so that all products
 * take turns appearing on the first page and rotate positions seamlessly.
 */
export function rotateProductsByTime(products = [], intervalMinutes = 10, pageSize = 60, customTimestamp = null) {
  if (!Array.isArray(products) || products.length <= 1) return products;

  const N = products.length;
  const now = customTimestamp !== null ? customTimestamp : Date.now();
  const intervalMs = intervalMinutes * 60 * 1000;
  const timeBlock = Math.floor(now / intervalMs);

  const shiftStep = N > pageSize ? Math.max(1, Math.floor(pageSize / 3)) : 1;
  const offset = (timeBlock * shiftStep) % N;

  if (offset === 0) return [...products];
  return [...products.slice(offset), ...products.slice(0, offset)];
}

function buildCategoryTree(allProducts = []) {
  const categoryTree = {};
  allProducts.forEach(p => {
    const rawCat = (p.category || 'General').trim();
    if (!rawCat || rawCat.toLowerCase() === 'test id') return;

    if (!categoryTree[rawCat]) {
      categoryTree[rawCat] = { name: rawCat, count: 0, subCategories: {} };
    }
    categoryTree[rawCat].count += 1;

    const rawSub = (p.sub_category || '').trim();
    if (rawSub) {
      if (!categoryTree[rawCat].subCategories[rawSub]) {
        categoryTree[rawCat].subCategories[rawSub] = { name: rawSub, count: 0, childCategories: {} };
      }
      categoryTree[rawCat].subCategories[rawSub].count += 1;

      const rawChild = (p.child_category || '').trim();
      if (rawChild) {
        if (!categoryTree[rawCat].subCategories[rawSub].childCategories[rawChild]) {
          categoryTree[rawCat].subCategories[rawSub].childCategories[rawChild] = { name: rawChild, count: 0 };
        }
        categoryTree[rawCat].subCategories[rawSub].childCategories[rawChild].count += 1;
      }
    }
  });
  return Object.values(categoryTree).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function buildFilterUrl(state) {
  const searchParams = new URLSearchParams();
  if (state.cat) searchParams.set('cat', state.cat);
  if (state.sub) searchParams.set('sub', state.sub);
  if (state.child) searchParams.set('child', state.child);
  if (state.brand) searchParams.set('brand', state.brand);
  if (state.stock && state.stock !== 'all') searchParams.set('stock', state.stock);
  if (state.sort && state.sort !== 'featured') searchParams.set('sort', state.sort);
  if (state.search) searchParams.set('search', state.search);
  if (state.minPrice !== '' && state.minPrice !== null && state.minPrice !== undefined) searchParams.set('min_price', state.minPrice);
  if (state.maxPrice !== '' && state.maxPrice !== null && state.maxPrice !== undefined) searchParams.set('max_price', state.maxPrice);
  if (state.page && state.page > 1) searchParams.set('page', state.page);
  const qs = searchParams.toString();
  return '/products' + (qs ? '?' + qs : '');
}

function computeFilteredCatalog(allProducts = [], state = {}) {
  const cat = (state.cat || '').trim();
  const subCat = (state.sub || '').trim();
  const childCat = (state.child || '').trim();
  const brand = (state.brand || '').trim();
  const stockFilter = state.stock || 'all';
  const sort = state.sort || 'featured';
  const search = (state.search || '').trim();
  const minP = state.minPrice !== '' && state.minPrice !== null && state.minPrice !== undefined ? Number(state.minPrice) : null;
  const maxP = state.maxPrice !== '' && state.maxPrice !== null && state.maxPrice !== undefined ? Number(state.maxPrice) : null;
  const pageSize = state.pageSize || 60;
  let page = parseInt(state.page || '1', 10) || 1;

  let filteredProducts = [...allProducts];
  let directMatches = [];
  let relatedProducts = [];

  const applyCommonFilters = (arr) => {
    let out = arr;
    if (cat) {
      const cLower = cat.toLowerCase();
      out = out.filter(p => p.category && p.category.trim().toLowerCase() === cLower);
    }
    if (subCat) {
      const subLower = subCat.toLowerCase();
      out = out.filter(p => p.sub_category && p.sub_category.trim().toLowerCase() === subLower);
    }
    if (childCat) {
      const childLower = childCat.toLowerCase();
      out = out.filter(p => p.child_category && p.child_category.trim().toLowerCase() === childLower);
    }
    if (brand) {
      const bLower = brand.toLowerCase();
      out = out.filter(p => p.brand && p.brand.trim().toLowerCase() === bLower);
    }
    if (stockFilter === 'in_stock') {
      out = out.filter(p => Number(p.stock !== undefined ? p.stock : 25) > 0);
    } else if (stockFilter === 'out_of_stock') {
      out = out.filter(p => Number(p.stock !== undefined ? p.stock : 25) <= 0);
    }
    if (minP !== null && !Number.isNaN(minP) && minP > 0) {
      out = out.filter(p => Number(p.selling_price || 0) >= minP);
    }
    if (maxP !== null && !Number.isNaN(maxP) && maxP > 0) {
      out = out.filter(p => Number(p.selling_price || 0) <= maxP);
    }
    return out;
  };

  if (search) {
    const searchRes = SearchService.search(allProducts, search);
    directMatches = applyCommonFilters([...searchRes.directMatches]);
    relatedProducts = applyCommonFilters([...searchRes.relatedProducts]);

    const getPrice = (p) => {
      const raw = p?.selling_price ?? p?.price ?? p?.regular_price ?? 0;
      const num = Number(String(raw).replace(/[^\d.-]/g, ''));
      return Number.isFinite(num) ? num : 0;
    };
    const getName = (p) => String(p?.name || p?.p_name || '').trim();

    if (sort === 'low_high') {
      directMatches.sort((a, b) => getPrice(a) - getPrice(b));
      relatedProducts.sort((a, b) => getPrice(a) - getPrice(b));
    } else if (sort === 'high_low') {
      directMatches.sort((a, b) => getPrice(b) - getPrice(a));
      relatedProducts.sort((a, b) => getPrice(b) - getPrice(a));
    } else if (sort === 'name_asc') {
      directMatches.sort((a, b) => getName(a).localeCompare(getName(b), undefined, { sensitivity: 'base' }));
      relatedProducts.sort((a, b) => getName(a).localeCompare(getName(b), undefined, { sensitivity: 'base' }));
    } else {
      relatedProducts = rotateProductsByTime(relatedProducts, 10, pageSize);
    }
    filteredProducts = [...directMatches, ...relatedProducts];
  } else {
    const getPrice = (p) => {
      const raw = p?.selling_price ?? p?.price ?? p?.regular_price ?? 0;
      const num = Number(String(raw).replace(/[^\d.-]/g, ''));
      return Number.isFinite(num) ? num : 0;
    };
    const getName = (p) => String(p?.name || p?.p_name || '').trim();

    filteredProducts = applyCommonFilters(filteredProducts);
    if (sort === 'low_high') {
      filteredProducts.sort((a, b) => getPrice(a) - getPrice(b));
    } else if (sort === 'high_low') {
      filteredProducts.sort((a, b) => getPrice(b) - getPrice(a));
    } else if (sort === 'name_asc') {
      filteredProducts.sort((a, b) => getName(a).localeCompare(getName(b), undefined, { sensitivity: 'base' }));
    } else {
      filteredProducts = rotateProductsByTime(filteredProducts, 10, pageSize);
    }
  }

  const totalProducts = filteredProducts.length;
  const totalPages = Math.ceil(totalProducts / pageSize) || 1;
  if (page > totalPages) page = totalPages;
  if (page < 1) page = 1;
  const startIndex = (page - 1) * pageSize;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + pageSize);

  return {
    page,
    pageSize,
    totalProducts,
    totalPages,
    startIndex,
    paginatedProducts,
    directMatches,
    relatedProducts,
    pageDirectMatches: paginatedProducts.filter(p => p._isDirectMatch !== false),
    pageRelatedProducts: paginatedProducts.filter(p => p._isDirectMatch === false),
  };
}

function renderCategoryTreeHtml(categoriesList, allProductsCount, state) {
  const cat = (state.cat || '').trim();
  const subCat = (state.sub || '').trim();
  const childCat = (state.child || '').trim();

  return `
    <a
      href="${buildFilterUrl({ ...state, cat: '', sub: '', child: '', page: 1 })}"
      data-shop-cat=""
      data-shop-sub=""
      data-shop-child=""
      class="shop-cat-link block px-3 py-2 rounded-xl transition ${!cat ? 'bg-emerald-600 text-white font-bold' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}"
    >
      সকল ক্যাটাগরি (${allProductsCount})
    </a>

    ${categoriesList.map(c => {
      const isActiveCat = cat.toLowerCase() === c.name.toLowerCase();
      const subCats = Object.values(c.subCategories).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      return `
        <div>
          <a
            href="${buildFilterUrl({ ...state, cat: c.name, sub: '', child: '', page: 1 })}"
            data-shop-cat="${escapeHtml(c.name)}"
            data-shop-sub=""
            data-shop-child=""
            class="shop-cat-link flex items-center justify-between px-3 py-2 rounded-xl transition ${isActiveCat ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-bold border border-emerald-200 dark:border-emerald-800' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'}"
          >
            <span class="truncate">${escapeHtml(c.name)}</span>
            <span class="text-[10px] px-1.5 py-0.5 rounded-full ${isActiveCat ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}">
              ${c.count}
            </span>
          </a>

          ${isActiveCat && subCats.length > 0 ? `
            <div class="pl-3 pr-1 py-1.5 space-y-1 my-1 border-l-2 border-emerald-500/40 ml-3">
              <div class="text-[10px] uppercase font-bold text-slate-400">সাব-ক্যাটাগরি:</div>
              ${subCats.map(sc => {
                const isActiveSub = subCat.toLowerCase() === sc.name.toLowerCase();
                const childCats = Object.values(sc.childCategories).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
                return `
                  <div>
                    <a
                      href="${buildFilterUrl({ ...state, cat: c.name, sub: sc.name, child: '', page: 1 })}"
                      data-shop-cat="${escapeHtml(c.name)}"
                      data-shop-sub="${escapeHtml(sc.name)}"
                      data-shop-child=""
                      class="shop-cat-link flex items-center justify-between px-2.5 py-1 rounded-lg text-[11px] ${isActiveSub ? 'bg-emerald-600 text-white font-bold' : 'text-slate-600 dark:text-slate-400 hover:text-emerald-600'}"
                    >
                      <span class="truncate">• ${escapeHtml(sc.name)}</span>
                      <span class="text-[9px] opacity-75">(${sc.count})</span>
                    </a>

                    ${isActiveSub && childCats.length > 0 ? `
                      <div class="pl-2.5 py-1 space-y-1 my-0.5 border-l border-emerald-400/30 ml-2">
                        <div class="text-[9px] uppercase font-bold text-slate-400">চাইল্ড ক্যাটাগরি:</div>
                        ${childCats.map(cc => {
                          const isActiveChild = childCat.toLowerCase() === cc.name.toLowerCase();
                          return `
                            <a
                              href="${buildFilterUrl({ ...state, cat: c.name, sub: sc.name, child: cc.name, page: 1 })}"
                              data-shop-cat="${escapeHtml(c.name)}"
                              data-shop-sub="${escapeHtml(sc.name)}"
                              data-shop-child="${escapeHtml(cc.name)}"
                              class="shop-cat-link flex items-center justify-between px-2 py-0.5 rounded text-[10px] ${isActiveChild ? 'bg-emerald-700 text-white font-bold' : 'text-slate-500 dark:text-slate-400 hover:text-emerald-600'}"
                            >
                              <span class="truncate">↳ ${escapeHtml(cc.name)}</span>
                              <span class="text-[8px] opacity-75">(${cc.count})</span>
                            </a>
                          `;
                        }).join('')}
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('')}
  `;
}

function renderProductsGridHtml(res, state) {
  const search = (state.search || '').trim();
  const { paginatedProducts, directMatches, relatedProducts, pageDirectMatches, pageRelatedProducts } = res;

  if (paginatedProducts.length === 0) {
    return `
      <div class="bg-white dark:bg-slate-900 rounded-3xl p-16 text-center border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div class="text-5xl">🔍</div>
        <h3 class="text-base font-bold text-slate-800 dark:text-white">${search ? `"${escapeHtml(search)}" এর সাথে কোনো পণ্য মেলেনি` : 'কোনো পণ্য পাওয়া যায়নি'}</h3>
        <p class="text-xs text-slate-500 max-w-sm mx-auto">
          ${search ? 'অন্য কোনো কি-ওয়ার্ড দিয়ে সার্চ করুন অথবা আমাদের সকল পণ্য ব্রাউজ করুন।' : 'আপনার দেওয়া ফিল্টারের সাথে মিলে এমন কোনো পণ্য মেলেনি। অনুগ্রহ করে ফিল্টার পরিবর্তন করুন।'}
        </p>
        <button type="button" data-shop-reset="1" class="btn-primary mt-2 text-xs py-2 px-5 inline-flex">
          সকল পণ্য দেখুন
        </button>
      </div>
    `;
  }

  if (search) {
    return `
      <div class="space-y-8">
        ${pageDirectMatches.length > 0 ? `
          <div class="space-y-3">
            <div class="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
              <div class="flex items-center gap-2">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 text-xs font-bold shadow-xs">🎯</span>
                <h2 class="text-sm font-black text-slate-900 dark:text-white tracking-wide">
                  সরাসরি মিলে যাওয়া পণ্য (${directMatches.length} টি)
                </h2>
              </div>
              <span class="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">সেরা ফলাফল</span>
            </div>
            <div class="product-grid">
              ${pageDirectMatches.map(p => renderProductCard(p)).join('')}
            </div>
          </div>
        ` : `
          <div class="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2.5">
            <span class="text-lg flex-shrink-0">💡</span>
            <div>
              <strong>"${escapeHtml(search)}"</strong> এর সাথে সরাসরি কোনো পণ্য মেলেনি। তবে সম্পর্কিত এই পণ্যগুলো দেখতে পারেন:
            </div>
          </div>
        `}

        ${pageRelatedProducts.length > 0 ? `
          <div class="space-y-3 pt-2">
            <div class="flex items-center justify-between border-b border-slate-200/80 dark:border-slate-800 pb-2.5">
              <div class="flex items-center gap-2">
                <span class="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 text-xs font-bold shadow-xs">✨</span>
                <h2 class="text-sm font-black text-slate-900 dark:text-white tracking-wide">
                  সম্পর্কিত অন্যান্য পণ্যসমূহ (${relatedProducts.length} টি)
                </h2>
              </div>
              <span class="text-[11px] text-slate-500 dark:text-slate-400">একই ক্যাটাগরি ও ব্র্যান্ডের অন্যান্য পছন্দ</span>
            </div>
            <div class="product-grid">
              ${pageRelatedProducts.map(p => renderProductCard(p)).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  return `
    <div class="product-grid">
      ${paginatedProducts.map(p => renderProductCard(p)).join('')}
    </div>
  `;
}

function renderPaginationHtml(res, state) {
  const { page, totalPages } = res;
  if (totalPages <= 1) return '';
  return `
    <div class="flex items-center justify-center gap-2 pt-6 flex-wrap">
      <a
        href="${buildFilterUrl({ ...state, page: Math.max(1, page - 1) })}"
        data-shop-page="${Math.max(1, page - 1)}"
        class="shop-page-link btn-secondary py-2 px-4 text-xs font-bold ${page <= 1 ? 'pointer-events-none opacity-40' : ''}"
      >
        ← পূর্ববর্তী
      </a>

      <div class="flex items-center gap-1 text-xs font-bold flex-wrap">
        ${Array.from({ length: totalPages }).map((_, i) => {
          const pNum = i + 1;
          if (totalPages > 10 && Math.abs(pNum - page) > 3 && pNum !== 1 && pNum !== totalPages) {
            if (Math.abs(pNum - page) === 4) return '<span class="px-1 text-slate-400">...</span>';
            return '';
          }
          return `
            <a
              href="${buildFilterUrl({ ...state, page: pNum })}"
              data-shop-page="${pNum}"
              class="shop-page-link w-8 h-8 rounded-xl flex items-center justify-center transition ${pNum === page ? 'bg-emerald-600 text-white' : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'}"
            >
              ${pNum}
            </a>
          `;
        }).join('')}
      </div>

      <a
        href="${buildFilterUrl({ ...state, page: Math.min(totalPages, page + 1) })}"
        data-shop-page="${Math.min(totalPages, page + 1)}"
        class="shop-page-link btn-secondary py-2 px-4 text-xs font-bold ${page >= totalPages ? 'pointer-events-none opacity-40' : ''}"
      >
        পরবর্তী →
      </a>
    </div>
  `;
}

function installShopFilterEngine() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  window.__dcbdApplyShopFilters = function(patch = {}, scrollToTop = false) {
    const st = window.__dcbdShopFilterState;
    if (!st) return;

    Object.assign(st, patch);
    if (patch.page === undefined) {
      st.page = 1;
    }

    const res = computeFilteredCatalog(st.allProducts || [], st);
    st.page = res.page;

    const gridWrap = document.getElementById('shop-products-container');
    if (gridWrap) gridWrap.innerHTML = renderProductsGridHtml(res, st);

    const pagWrap = document.getElementById('shop-pagination-container');
    if (pagWrap) pagWrap.innerHTML = renderPaginationHtml(res, st);

    const catTreeWrap = document.getElementById('shop-category-tree-wrap');
    if (catTreeWrap) catTreeWrap.innerHTML = renderCategoryTreeHtml(st.categoriesList || [], (st.allProducts || []).length, st);

    const showingEl = document.getElementById('shop-results-count');
    if (showingEl) {
      showingEl.innerHTML = `দেখাচ্ছে <strong class="text-slate-900 dark:text-white">${res.totalProducts === 0 ? 0 : res.startIndex + 1} - ${Math.min(res.startIndex + res.pageSize, res.totalProducts)}</strong> (সর্বমোট ${res.totalProducts} টির মধ্যে)`;
    }

    const mobCountEl = document.getElementById('shop-mobile-count');
    if (mobCountEl) mobCountEl.innerHTML = `<strong>${res.totalProducts}</strong> টি পণ্য`;

    const titleEl = document.getElementById('shop-page-title');
    if (titleEl) {
      titleEl.textContent = st.search ? `সার্চ রেজাল্ট: "${st.search}"` : (st.cat ? st.cat : 'আমাদের সকল পণ্যসমূহ');
    }

    const subEl = document.getElementById('shop-header-subtitle');
    if (subEl) {
      subEl.textContent = st.search
        ? `মোট ${res.totalProducts} টি পণ্য পাওয়া গেছে (${res.directMatches.length} টি সরাসরি ম্যাচ${res.relatedProducts.length > 0 ? `, ${res.relatedProducts.length} টি সম্পর্কিত পণ্য` : ''})`
        : `মোট ${res.totalProducts} টি পণ্য পাওয়া গেছে • পেজ প্রতি ৬০ টি পণ্য প্রদর্শন`;
    }

    const hasActive = Boolean(st.cat || st.sub || st.child || st.brand || st.stock !== 'all' || st.search || st.minPrice || st.maxPrice);
    const clearBtn = document.getElementById('shop-clear-all-btn');
    if (clearBtn) clearBtn.classList.toggle('hidden', !hasActive);
    const mobDot = document.getElementById('shop-mobile-active-dot');
    if (mobDot) mobDot.classList.toggle('hidden', !hasActive);

    // Sync controls without losing user focus
    const stockSel = document.getElementById('filter-stock-select');
    if (stockSel && stockSel.value !== st.stock) stockSel.value = st.stock;
    const brandSel = document.getElementById('filter-brand-select');
    if (brandSel && brandSel.value !== st.brand) brandSel.value = st.brand;
    const sortSel = document.getElementById('catalog-sort-select');
    if (sortSel && sortSel.value !== st.sort) sortSel.value = st.sort;
    const liveSearch = document.getElementById('shop-live-search-input');
    if (liveSearch && document.activeElement !== liveSearch && liveSearch.value !== st.search) {
      liveSearch.value = st.search;
    }
    const liveSearchClear = document.getElementById('shop-live-search-clear');
    if (liveSearchClear) {
      liveSearchClear.classList.toggle('hidden', !st.search);
    }
    document.querySelectorAll('[data-shop-price-range]').forEach(chip => {
      const cMin = chip.getAttribute('data-min') || '';
      const cMax = chip.getAttribute('data-max') || '';
      const isMatch = String(st.minPrice || '') === cMin && String(st.maxPrice || '') === cMax;
      chip.classList.toggle('is-active', isMatch);
    });
    const minInp = document.getElementById('filter-min-price');
    if (minInp && document.activeElement !== minInp && minInp.value !== String(st.minPrice || '')) {
      minInp.value = String(st.minPrice || '');
    }
    const maxInp = document.getElementById('filter-max-price');
    if (maxInp && document.activeElement !== maxInp && maxInp.value !== String(st.maxPrice || '')) {
      maxInp.value = String(st.maxPrice || '');
    }

    // Update URL cleanly without triggering full route reload
    try {
      const base = window.__APP_BASE__ || '';
      const nextUrl = base + buildFilterUrl(st);
      if (window.location.pathname + window.location.search !== nextUrl) {
        window.history.replaceState(null, '', nextUrl);
      }
    } catch (e) {}

    if (scrollToTop) {
      const root = document.getElementById('shop-page-root');
      if (root) root.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!window.__dcbdShopDelegatedBound) {
    window.__dcbdShopDelegatedBound = true;

    document.addEventListener('change', (e) => {
      const target = e.target;
      if (!target || !target.closest('#shop-page-root')) return;
      if (target.id === 'filter-stock-select') {
        window.__dcbdApplyShopFilters({ stock: target.value });
      } else if (target.id === 'filter-brand-select') {
        window.__dcbdApplyShopFilters({ brand: target.value });
      } else if (target.id === 'catalog-sort-select') {
        window.__dcbdApplyShopFilters({ sort: target.value });
      }
    });

    document.addEventListener('input', (e) => {
      const target = e.target;
      if (!target || !target.closest('#shop-page-root')) return;
      if (target.id === 'shop-live-search-input') {
        window.__dcbdApplyShopFilters({ search: target.value });
      } else if (target.id === 'filter-min-price') {
        window.__dcbdApplyShopFilters({ minPrice: target.value });
      } else if (target.id === 'filter-max-price') {
        window.__dcbdApplyShopFilters({ maxPrice: target.value });
      }
    });

    document.addEventListener('click', (e) => {
      const root = e.target && e.target.closest ? e.target.closest('#shop-page-root') : null;
      if (!root) return;

      const resetBtn = e.target.closest('[data-shop-reset]');
      if (resetBtn) {
        e.preventDefault();
        window.__dcbdApplyShopFilters({
          cat: '', sub: '', child: '', brand: '', stock: 'all',
          sort: 'featured', search: '', minPrice: '', maxPrice: '', page: 1
        });
        return;
      }

      const catLink = e.target.closest('.shop-cat-link');
      if (catLink) {
        e.preventDefault();
        window.__dcbdApplyShopFilters({
          cat: catLink.getAttribute('data-shop-cat') || '',
          sub: catLink.getAttribute('data-shop-sub') || '',
          child: catLink.getAttribute('data-shop-child') || '',
          page: 1
        });
        return;
      }

      const pageLink = e.target.closest('.shop-page-link');
      if (pageLink) {
        e.preventDefault();
        const p = parseInt(pageLink.getAttribute('data-shop-page') || '1', 10) || 1;
        window.__dcbdApplyShopFilters({ page: p }, true);
        return;
      }

      const clearSearchBtn = e.target.closest('#shop-live-search-clear');
      if (clearSearchBtn) {
        e.preventDefault();
        const inp = document.getElementById('shop-live-search-input');
        if (inp) inp.value = '';
        window.__dcbdApplyShopFilters({ search: '', page: 1 });
        return;
      }

      const priceChip = e.target.closest('[data-shop-price-range]');
      if (priceChip) {
        e.preventDefault();
        const minV = priceChip.getAttribute('data-min') || '';
        const maxV = priceChip.getAttribute('data-max') || '';
        window.__dcbdApplyShopFilters({ minPrice: minV, maxPrice: maxV, page: 1 });
      }
    });
  }
}

export async function renderShopPage(params = {}) {
  installShopFilterEngine();

  const cat = (params.cat || '').trim();
  const subCat = (params.sub || '').trim();
  const childCat = (params.child || '').trim();
  const brand = (params.brand || '').trim();
  const stockFilter = params.stock || (params.in_stock === '1' || params.in_stock === true ? 'in_stock' : 'all');
  const sort = params.sort || 'featured';
  const search = (params.search || '').trim();
  const minPrice = params.min_price !== undefined ? String(params.min_price) : '';
  const maxPrice = params.max_price !== undefined ? String(params.max_price) : '';
  const page = parseInt(params.page || '1', 10) || 1;
  const pageSize = 60;

  const [prodRes] = await Promise.all([
    apiClient.request('products/list'),
    apiClient.request('brands/list')
  ]);

  const allProducts = (prodRes.data && prodRes.data.items) || [];
  const categoriesList = buildCategoryTree(allProducts);
  const uniqueBrands = Array.from(new Set(
    allProducts.map(p => (p.brand || '').trim()).filter(Boolean)
  )).sort((a, b) => a.localeCompare(b));

  const state = {
    cat,
    sub: subCat,
    child: childCat,
    brand,
    stock: stockFilter,
    sort,
    search,
    minPrice,
    maxPrice,
    page,
    pageSize,
    allProducts,
    categoriesList
  };

  if (typeof window !== 'undefined') {
    window.__dcbdShopFilterState = state;
  }

  const res = computeFilteredCatalog(allProducts, state);
  const { totalProducts, startIndex } = res;

  // Sync header search bar with active search query
  if (typeof document !== 'undefined' && search) {
    setTimeout(() => {
      const dInp = document.getElementById('global-search-input');
      const mInp = document.getElementById('mobile-search-input');
      const dClear = document.getElementById('global-search-clear-btn');
      const mClear = document.getElementById('mobile-search-clear-btn');
      if (dInp && dInp.value !== search) dInp.value = search;
      if (mInp && mInp.value !== search) mInp.value = search;
      if (dClear) dClear.classList.remove('hidden');
      if (mClear) mClear.classList.remove('hidden');
    }, 10);
  }

  // Automatic 10-Minute Real-Time Periodic Rotation Listener in Browser
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    if (window.__dcbdProductRotationTimer) {
      clearTimeout(window.__dcbdProductRotationTimer);
    }
    const ROTATION_INTERVAL_MS = 10 * 60 * 1000;
    const nowMs = Date.now();
    const timeUntilNextRotate = ROTATION_INTERVAL_MS - (nowMs % ROTATION_INTERVAL_MS) + 500;

    window.__dcbdProductRotationTimer = setTimeout(() => {
      const currentPath = window.router ? window.router.getCleanPath() : window.location.pathname;
      if (currentPath === '/products' || currentPath === '/shop' || currentPath === '/search') {
        const activeEl = document.activeElement;
        const isUserTyping = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT');
        if (!isUserTyping && window.__dcbdApplyShopFilters) {
          window.__dcbdApplyShopFilters({});
        }
      }
    }, timeUntilNextRotate);
  }

  const hasActiveFilters = Boolean(cat || subCat || childCat || brand || stockFilter !== 'all' || search || minPrice || maxPrice);

  return `
    <style id="dc-shop-products-styles">
      #shop-page-root,
      #shop-page-root * {
        box-sizing: border-box;
      }
      #shop-page-root {
        overflow-x: hidden;
      }
      .shop-main-layout {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 24px;
        align-items: start;
      }
      @media (min-width: 1024px) {
        .shop-main-layout {
          grid-template-columns: 280px minmax(0, 1fr);
          gap: 28px;
        }
      }
      .shop-sidebar-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 22px;
        padding: 20px;
        box-shadow: 0 4px 20px -4px rgba(15, 23, 42, 0.05);
      }
      .dark .shop-sidebar-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 4px 24px -4px rgba(0, 0, 0, 0.35);
      }
      .shop-filter-section {
        padding-top: 18px;
        margin-top: 18px;
        border-top: 1px solid #f1f5f9;
      }
      .dark .shop-filter-section {
        border-top-color: rgba(255, 255, 255, 0.06);
      }
      .shop-filter-heading {
        font-size: 12px;
        font-weight: 800;
        letter-spacing: 0.3px;
        color: #0f172a;
        margin: 0 0 10px 0;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .dark .shop-filter-heading {
        color: #f8fafc;
      }
      .shop-filter-control {
        width: 100%;
        height: 42px;
        padding: 0 14px;
        border-radius: 12px;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #0f172a;
        font-size: 12.5px;
        font-weight: 600;
        outline: none;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }
      .shop-filter-control:focus {
        border-color: #10b981;
        background: #ffffff;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
      }
      .dark .shop-filter-control {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
        color: #f8fafc;
      }
      .dark .shop-filter-control:focus {
        border-color: #34d399;
        background: #0f172a;
      }
      .shop-price-chip {
        font-size: 11px;
        font-weight: 700;
        padding: 6px 12px;
        border-radius: 9999px;
        border: 1px solid #e2e8f0;
        background: #f8fafc;
        color: #475569;
        cursor: pointer;
        transition: all 0.18s ease;
      }
      .shop-price-chip:hover,
      .shop-price-chip.is-active {
        background: #ecfdf5;
        border-color: #10b981;
        color: #047857;
      }
      .dark .shop-price-chip {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.08);
        color: #cbd5e1;
      }
      .dark .shop-price-chip:hover,
      .dark .shop-price-chip.is-active {
        background: rgba(16, 185, 129, 0.18);
        border-color: #34d399;
        color: #6ee7b7;
      }

      /* Toolbar & Search Bar */
      .shop-toolbar {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 16px 18px;
        box-shadow: 0 4px 16px -4px rgba(15, 23, 42, 0.04);
        display: flex;
        flex-direction: column;
        gap: 14px;
      }
      .dark .shop-toolbar {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
      }
      @media (min-width: 768px) {
        .shop-toolbar {
          flex-direction: row;
          align-items: center;
          justify-content: space-between;
          padding: 16px 20px;
        }
      }
      .shop-search-wrap {
        position: relative;
        width: 100%;
        flex: 1;
        min-width: 0;
      }
      @media (min-width: 768px) {
        .shop-search-wrap {
          max-width: 380px;
        }
      }
      .shop-search-icon {
        position: absolute;
        left: 14px;
        top: 50%;
        transform: translateY(-50%);
        color: #94a3b8;
        pointer-events: none;
        display: flex;
        align-items: center;
      }
      .shop-search-input {
        width: 100%;
        height: 44px;
        padding: 0 38px 0 42px;
        border-radius: 14px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        color: #0f172a;
        font-size: 13px;
        font-weight: 500;
        outline: none;
        transition: all 0.2s ease;
      }
      .shop-search-input:focus {
        border-color: #10b981;
        background: #ffffff;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
      }
      .dark .shop-search-input {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
        color: #f8fafc;
      }
      .dark .shop-search-input:focus {
        border-color: #34d399;
        background: #0f172a;
      }
      .shop-search-clear {
        position: absolute;
        right: 10px;
        top: 50%;
        transform: translateY(-50%);
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: none;
        background: #e2e8f0;
        color: #475569;
        font-size: 11px;
        font-weight: 800;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 0;
      }
      .shop-search-clear.hidden {
        display: none;
      }
      .dark .shop-search-clear {
        background: #334155;
        color: #e2e8f0;
      }
      .shop-toolbar-right {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        min-width: 0;
      }
      .shop-sort-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
      }
      @media (min-width: 640px) {
        .shop-sort-wrap {
          flex: 0 0 auto;
        }
      }
      .shop-sort-select {
        height: 42px;
        padding: 0 12px;
        border-radius: 12px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        color: #0f172a;
        font-size: 12.5px;
        font-weight: 700;
        outline: none;
        cursor: pointer;
        max-width: 100%;
        width: 100%;
        transition: border-color 0.2s ease, box-shadow 0.2s ease;
      }
      .shop-sort-select:focus {
        border-color: #10b981;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.14);
      }
      .dark .shop-sort-select {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
        color: #f8fafc;
      }

      .product-grid {
        display: grid !important;
        grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)) !important;
        gap: 1.25rem !important;
        width: 100% !important;
      }

      @media (max-width: 1023px) {
        .product-grid {
          grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
          gap: 0.875rem !important;
        }
      }

      @media (max-width: 640px) {
        .product-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          gap: 0.625rem !important;
        }

        .product-card {
          border-radius: 0.875rem !important;
        }

        .product-card-title {
          font-size: 11.5px !important;
          line-height: 1.25 !important;
          min-height: 2.3em !important;
          max-height: 2.3em !important;
          display: -webkit-box !important;
          -webkit-line-clamp: 2 !important;
          -webkit-box-orient: vertical !important;
          overflow: hidden !important;
          text-overflow: ellipsis !important;
        }
      }

      .product-card-title {
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        text-overflow: ellipsis;
        min-height: 2.4em;
        max-height: 2.4em;
        line-height: 1.3;
      }

      .product-card {
        transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
      }
      .product-card:hover {
        transform: translateY(-3px);
      }
    </style>

    <div id="shop-page-root" class="space-y-6 pb-20 px-1 sm:px-0">
      
      <!-- Breadcrumb & Page Header -->
      <div class="border-b border-slate-200/80 dark:border-slate-800 pb-4">
        <div class="flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-400 mb-2 flex-wrap">
          <a href="/" class="hover:text-emerald-600 transition">হোম</a>
          <span>/</span>
          <a href="/products" data-shop-reset="1" class="${!cat ? 'text-emerald-600 font-bold' : 'hover:text-emerald-600 transition'}">সকল পণ্য</a>
          ${cat ? `<span>/</span> <span class="text-slate-700 dark:text-slate-200 font-bold">${escapeHtml(cat)}</span>` : ''}
          ${subCat ? `<span>/</span> <span class="text-emerald-600 font-semibold">${escapeHtml(subCat)}</span>` : ''}
          ${childCat ? `<span>/</span> <span class="text-emerald-600 font-semibold">${escapeHtml(childCat)}</span>` : ''}
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 id="shop-page-title" class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              ${search ? `সার্চ রেজাল্ট: "${escapeHtml(search)}"` : (cat ? `${escapeHtml(cat)}` : 'আমাদের সকল পণ্যসমূহ')}
            </h1>
            <p id="shop-header-subtitle" class="text-xs text-slate-500 dark:text-slate-400 mt-1">
              ${search
                ? `মোট ${totalProducts} টি পণ্য পাওয়া গেছে (${res.directMatches.length} টি সরাসরি ম্যাচ${res.relatedProducts.length > 0 ? `, ${res.relatedProducts.length} টি সম্পর্কিত পণ্য` : ''})`
                : `মোট ${totalProducts} টি পণ্য পাওয়া গেছে • পেজ প্রতি ৬০ টি পণ্য প্রদর্শন`}
            </p>
          </div>

          <button
            type="button"
            id="shop-clear-all-btn"
            data-shop-reset="1"
            class="${hasActiveFilters ? '' : 'hidden'} btn-secondary text-xs py-1.5 px-3 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200 self-start sm:self-auto flex items-center gap-1"
          >
            <span>✕</span> ফিল্টার মুছুন
          </button>
        </div>
      </div>

      <!-- Mobile Filter Toggle Bar -->
      <div class="lg:hidden flex items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
        <button
          type="button"
          id="btn-mobile-filter-toggle"
          class="flex items-center gap-2 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 px-4 py-2 rounded-xl text-xs font-bold transition hover:bg-emerald-100"
          onclick="const panel = document.getElementById('catalog-sidebar-filter'); if(panel) panel.classList.toggle('hidden');"
        >
          <span>⚙️ ফিল্টার ও ক্যাটাগরি</span>
          <span id="shop-mobile-active-dot" class="${hasActiveFilters ? '' : 'hidden'} w-2 h-2 rounded-full bg-emerald-500"></span>
        </button>

        <div id="shop-mobile-count" class="text-xs text-slate-500 dark:text-slate-400">
          <strong>${totalProducts}</strong> টি পণ্য
        </div>
      </div>

      <!-- Main Layout: Sidebar Filter + Product Grid -->
      <div class="shop-main-layout">
        
        <!-- Filter Panel -->
        <aside id="catalog-sidebar-filter" class="hidden lg:block shop-sidebar-card lg:sticky lg:top-20">
          
          <div class="flex items-center justify-between lg:hidden pb-3.5 mb-4 border-b border-slate-100 dark:border-slate-800">
            <span class="text-sm font-extrabold text-slate-900 dark:text-white">ফিল্টার অপশনসমূহ</span>
            <button
              type="button"
              class="text-xs font-bold text-slate-500 hover:text-rose-600 bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg"
              onclick="document.getElementById('catalog-sidebar-filter').classList.add('hidden')"
            >
              বন্ধ করুন ✕
            </button>
          </div>

          <!-- Stock Status Filter -->
          <div>
            <h3 class="shop-filter-heading">
              <span>📦</span> স্টক স্ট্যাটাস
            </h3>
            <select
              id="filter-stock-select"
              class="shop-filter-control"
            >
              <option value="all" ${stockFilter === 'all' ? 'selected' : ''}>সকল পণ্য (All Products)</option>
              <option value="in_stock" ${stockFilter === 'in_stock' ? 'selected' : ''}>ইন-স্টক পণ্য (In-Stock)</option>
              <option value="out_of_stock" ${stockFilter === 'out_of_stock' ? 'selected' : ''}>স্টক শেষ পণ্য (Out of Stock)</option>
            </select>
          </div>

          <!-- Brand Dropdown Filter -->
          <div class="shop-filter-section">
            <h3 class="shop-filter-heading">
              <span>🏷️</span> ব্র্যান্ড ফিল্টার
            </h3>
            <select
              id="filter-brand-select"
              class="shop-filter-control"
            >
              <option value="">সকল ব্র্যান্ড (All Brands)</option>
              ${uniqueBrands.map(b => `
                <option value="${escapeHtml(b)}" ${brand.toLowerCase() === b.toLowerCase() ? 'selected' : ''}>
                  ${escapeHtml(b)} (${allProducts.filter(p => (p.brand || '').trim().toLowerCase() === b.toLowerCase()).length})
                </option>
              `).join('')}
            </select>
          </div>

          <!-- Price Range Filter (Instant Automatic) -->
          <div class="shop-filter-section">
            <h3 class="shop-filter-heading">
              <span>💰</span> দামের সীমা (৳)
            </h3>
            <div class="grid grid-cols-2 gap-2.5">
              <input
                type="number"
                id="filter-min-price"
                min="0"
                value="${escapeHtml(minPrice)}"
                placeholder="সর্বনিম্ন ৳"
                class="shop-filter-control"
              />
              <input
                type="number"
                id="filter-max-price"
                min="0"
                value="${escapeHtml(maxPrice)}"
                placeholder="সর্বোচ্চ ৳"
                class="shop-filter-control"
              />
            </div>
            <div class="flex flex-wrap gap-2 mt-3">
              <button type="button" data-shop-price-range="1" data-min="" data-max="500" class="shop-price-chip ${!minPrice && maxPrice === '500' ? 'is-active' : ''}">৳৫০০ এর নিচে</button>
              <button type="button" data-shop-price-range="1" data-min="500" data-max="1500" class="shop-price-chip ${minPrice === '500' && maxPrice === '1500' ? 'is-active' : ''}">৳৫০০ - ৳১৫০০</button>
              <button type="button" data-shop-price-range="1" data-min="1500" data-max="" class="shop-price-chip ${minPrice === '1500' && !maxPrice ? 'is-active' : ''}">৳১৫০০+</button>
            </div>
          </div>

          <!-- Category Tree Filter -->
          <div class="shop-filter-section">
            <h3 class="shop-filter-heading">
              <span>📂</span> ক্যাটাগরি ফিল্টার
            </h3>
            <div id="shop-category-tree-wrap" class="space-y-1.5 text-xs max-h-[380px] overflow-y-auto pr-1.5">
              ${renderCategoryTreeHtml(categoriesList, allProducts.length, state)}
            </div>
          </div>

        </aside>

        <!-- Right Products Column -->
        <div class="min-w-0 space-y-6">
          
          <!-- Controls Toolbar: Live Search + Count + Sort -->
          <div class="shop-toolbar text-xs">
            <div class="shop-search-wrap">
              <span class="shop-search-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </span>
              <input
                type="text"
                id="shop-live-search-input"
                value="${escapeHtml(search)}"
                placeholder="পণ্য, ব্র্যান্ড বা ক্যাটাগরি খুঁজুন..."
                class="shop-search-input"
                autocomplete="off"
              />
              <button
                type="button"
                id="shop-live-search-clear"
                class="shop-search-clear ${search ? '' : 'hidden'}"
                aria-label="সার্চ মুছুন"
              >✕</button>
            </div>

            <div class="shop-toolbar-right">
              <div id="shop-results-count" class="text-slate-500 dark:text-slate-400 whitespace-nowrap">
                দেখাচ্ছে <strong class="text-slate-900 dark:text-white">${totalProducts === 0 ? 0 : startIndex + 1} - ${Math.min(startIndex + pageSize, totalProducts)}</strong> (সর্বমোট ${totalProducts} টির মধ্যে)
              </div>

              <div class="shop-sort-wrap">
                <span class="text-slate-500 dark:text-slate-400 font-semibold whitespace-nowrap">সর্ট:</span>
                <select
                  id="catalog-sort-select"
                  class="shop-sort-select"
                >
                  <option value="featured" ${sort === 'featured' ? 'selected' : ''}>জনপ্রিয় পণ্য (১০ মি. ঘূর্ণায়মান)</option>
                  <option value="low_high" ${sort === 'low_high' ? 'selected' : ''}>দাম: কম থেকে বেশি (Low to High)</option>
                  <option value="high_low" ${sort === 'high_low' ? 'selected' : ''}>দাম: বেশি থেকে কম (High to Low)</option>
                  <option value="name_asc" ${sort === 'name_asc' ? 'selected' : ''}>নাম: A থেকে Z</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Product Grid -->
          <div id="shop-products-container">
            ${renderProductsGridHtml(res, state)}
          </div>

          <!-- Pagination Controls -->
          <div id="shop-pagination-container">
            ${renderPaginationHtml(res, state)}
          </div>

        </div>

      </div>

    </div>
  `;
}

export const renderProductsPage = renderShopPage;
export const renderProductListPage = renderShopPage;
export default renderShopPage;
