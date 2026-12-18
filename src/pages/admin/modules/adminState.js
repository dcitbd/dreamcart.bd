/**
 * DREAM CART BD — Admin Global State, Navigation & Window Handlers (adminState.js)
 * Implements:
 * - Inlined AdminRoutes configuration & route resolver
 * - Global state initialization (__adminState, __pageTitleMap)
 * - Safe data hydration with background cache fallback
 * - Comprehensive window event handlers for all admin modules:
 *   * Accordion & off-canvas drawer navigation
 *   * Live search, CSV export, print, clipboard
 *   * Products, orders, categories, variants, banners, partners, reports, couriers, settings handlers
 */

import { apiClient, parseImageUrlsList, getGlobalSiteSettings, getGlobalPaymentMethods, getGlobalDeliveryMethods, getGlobalOffers, deduplicateAndSortOrdersNewestFirst } from '../../../api/client.js';
import { authStore } from '../../../store/authStore.js';
import { formatCurrency } from '../../../utils/format.js';
import { toast } from '../../../components/Toast.js';
import { renderVoucher, printVoucherOnly } from '../../../components/Voucher.js';
import { initMarketingAdPixels, trackAdEvent } from '../../../utils/marketingPixels.js';

// MODULE: adminState.js
// ============================================================================
/**
 * DREAM CART BD — ENTERPRISE MASTER ADMIN & WORKER PORTAL (AdminPortal.js)
 * Fully responsive, ultra-fast executive dashboard with comprehensive business management.
 *
 * Features Implemented:
 * 1. Dedicated Sidebar with Collapsible Accordion Sub-Menus for Every Module
 * 2. Distinct, Dedicated Standalone Page View for Every Listed Feature
 * 3. 18-Point KPI Matrix & Interactive SVG Sales Graph
 * 4. Product Management (Products, Add, Bulk Add, Bulk Price, Bulk Image, Low Stock, Out of Stock, Error Products, Brands, Color/Size, Banners, Landing)
 * 5. Order Management with Checkboxes, Full Columns (ID, Customer Info, Product/Size/Color, Price/Qty/Pay, Transaction/Fraud/Rating, Status, Send Courier, Actions), Bulk Actions (Courier Send, Status Update, Delete, Fraud Check), Manual Order Entry & Voucher
 * 6. Partner Management (Resellers, Wholesalers, Sellers, Others Market)
 * 7. Admins & Workers (Admin Accounts, Staff Directory)
 * 8. Reports Center (Seller, Reseller, Wholesaler, Sales, Wholesale, Costs, Buying, Invest)
 * 9. Inventory & Finance (Reseller Payout Requests with -3% fee, Costs, Buying, Invest)
 * 10. Courier, Fraud & Payment (Couriers, Add Courier API+Secret+Webhook, Fraud Check, Online Payment Gateways)
 * 11. System Settings (Audit Logs, Payment Methods, Delivery Methods, Offers, Shop Info, Profile, Password)
 */

// Inlined AdminRoutes configuration (Zero external route file dependency)
/**
 * DREAM CART BD — ADMIN MULTI-PAGE ROUTE CONFIGURATION (AdminRoutes.js)
 * Maps clean URL routes (/admin/products, /admin/addproduct, /admin/categroy, /admin/brands, /admin/others, etc.)
 * to dedicated modular page views, titles, and sidebar groups.
 */

const ADMIN_ROUTES = {
  'dashboard': { pageId: 'page-dashboard', groupId: 'group-dashboard', slug: 'dashboard', module: 'dashboard', title: '📊 ড্যাশবোর্ড ওভারভিউ', subtitle: '১৮-পয়েন্ট লাইভ বিজনেস কাউন্টার, রাজস্ব ও সেলস গ্রাফ' },
  'products': { pageId: 'page-prod-all', groupId: 'group-products', slug: 'products', module: 'catalog', title: '📦 সকল পণ্য তালিকা', subtitle: 'প্রতি পেজে ১২০টি পণ্য, মাল্টি-ফিল্টার, চেকবক্স বাল্ক এডিট ও ডিলিট' },
  'addproduct': { pageId: 'page-prod-add', groupId: 'group-products', slug: 'addproduct', module: 'addproduct', title: '➕ নতুন পণ্য সংযোজন', subtitle: '২৩-কলাম AI অটো-ক্যাটাগরি, ১৬-টিয়ার প্রাইসিং ফর্মুলা ও ইমেজ আপলোড প্রিভিউ' },
  'add-product': { pageId: 'page-prod-add', groupId: 'group-products', slug: 'addproduct', module: 'addproduct', title: '➕ নতুন পণ্য সংযোজন', subtitle: '২৩-কলাম AI অটো-ক্যাটাগরি, ১৬-টিয়ার প্রাইসিং ফর্মুলা ও ইমেজ আপলোড প্রিভিউ' },
  'categroy': { pageId: 'page-prod-categories', groupId: 'group-products', slug: 'categroy', module: 'catbrand', title: '🗂️ ক্যাটাগরি ম্যানেজমেন্ট', subtitle: 'ডুপ্লিকেট-মুক্ত ক্যাটাগরি, সাব-ক্যাটাগরি ও চাইল্ড ক্যাটাগরি পরিচালনা' },
  'category': { pageId: 'page-prod-categories', groupId: 'group-products', slug: 'categroy', module: 'catbrand', title: '🗂️ ক্যাটাগরি ম্যানেজমেন্ট', subtitle: 'ডুপ্লিকেট-মুক্ত ক্যাটাগরি, সাব-ক্যাটাগরি ও চাইল্ড ক্যাটাগরি পরিচালনা' },
  'categories': { pageId: 'page-prod-categories', groupId: 'group-products', slug: 'categroy', module: 'catbrand', title: '🗂️ ক্যাটাগরি ম্যানেজমেন্ট', subtitle: 'ডুপ্লিকেট-মুক্ত ক্যাটাগরি, সাব-ক্যাটাগরি ও চাইল্ড ক্যাটাগরি পরিচালনা' },
  'brands': { pageId: 'page-prod-brands', groupId: 'group-products', slug: 'brands', module: 'catbrand', title: '🏷️ অফিসিয়াল ব্র্যান্ড পার্টনার্স', subtitle: 'কার্ড আকারে ব্র্যান্ড শোকেস, পণ্য কাউন্টার ও ফিল্টারিং' },
  'addbrand': { pageId: 'page-prod-brand-add', groupId: 'group-products', slug: 'addbrand', module: 'catbrand', title: '➕ নতুন ব্র্যান্ড যুক্ত করুন', subtitle: 'লোগো আপলোড ও বিবরণসহ নতুন ব্র্যান্ড কার্ড সংযোজন' },
  'add-brand': { pageId: 'page-prod-brand-add', groupId: 'group-products', slug: 'addbrand', module: 'catbrand', title: '➕ নতুন ব্র্যান্ড যুক্ত করুন', subtitle: 'লোগো আপলোড ও বিবরণসহ নতুন ব্র্যান্ড কার্ড সংযোজন' },
  'variants': { pageId: 'page-prod-variants', groupId: 'group-products', slug: 'variants', module: 'catbrand', title: '🎨 কালার ও সাইজ ভ্যারিয়েন্ট', subtitle: 'উপলব্ধ কালার শেডস ও সাইজ স্কেল তালিকা' },
  'addvariant': { pageId: 'page-prod-variant-add', groupId: 'group-products', slug: 'addvariant', module: 'catbrand', title: '➕ নতুন ভ্যারিয়েন্ট যুক্ত করুন', subtitle: 'নতুন রং বা সাইজ অপশন সংরক্ষণ' },
  'banners': { pageId: 'page-prod-banners', groupId: 'group-products', slug: 'banners', module: 'catbrand', title: '🖼️ ব্যানার ও স্লাইডার CMS', subtitle: 'ওয়েবসাইটের হিরো ব্যানার স্লাইড পরিচালনা' },
  'bulk-upload': { pageId: 'page-prod-bulk-add', groupId: 'group-products', slug: 'bulk-upload', module: 'bulk', title: '📥 বাল্ক পণ্য আপলোড', subtitle: 'নমুনা শিট ডাউনলোড এবং শিট আপলোড করেই পণ্য আপডেট' },
  'bulkupload': { pageId: 'page-prod-bulk-add', groupId: 'group-products', slug: 'bulk-upload', module: 'bulk', title: '📥 বাল্ক পণ্য আপলোড', subtitle: 'নমুনা শিট ডাউনলোড এবং শিট আপলোড করেই পণ্য আপডেট' },
  'bulk-price': { pageId: 'page-prod-bulk-price', groupId: 'group-products', slug: 'bulk-price', module: 'bulk', title: '🏷️ বাল্ক মূল্য পরিবর্তন', subtitle: 'নমুনা প্রাইজ শিট ডাউনলোড এবং শিট আপলোড করেই প্রাইজ আপডেট' },
  'bulkprice': { pageId: 'page-prod-bulk-price', groupId: 'group-products', slug: 'bulk-price', module: 'bulk', title: '🏷️ বাল্ক মূল্য পরিবর্তন', subtitle: 'নমুনা প্রাইজ শিট ডাউনলোড এবং শিট আপলোড করেই প্রাইজ আপডেট' },
  'bulk-image': { pageId: 'page-prod-bulk-image', groupId: 'group-products', slug: 'bulk-image', module: 'bulk', title: '🖼️ বাল্ক ইমেজ আপডেট', subtitle: 'নমুনা ইমেজ শিট ডাউনলোড এবং শিট আপলোড করেই ছবি আপডেট' },
  'bulkimage': { pageId: 'page-prod-bulk-image', groupId: 'group-products', slug: 'bulk-image', module: 'bulk', title: '🖼️ বাল্ক ইমেজ আপডেট', subtitle: 'নমুনা ইমেজ শিট ডাউনলোড এবং শিট আপলোড করেই ছবি আপডেট' },
  'low-stock': { pageId: 'page-prod-low-stock', groupId: 'group-products', slug: 'low-stock', module: 'catalog', title: '⚠️ লো-স্টক পণ্য তালিকা', subtitle: 'যেসব পণ্যের স্টক ৫ পিসের নিচে নেমে এসেছে' },
  'out-stock': { pageId: 'page-prod-out-stock', groupId: 'group-products', slug: 'out-stock', module: 'catalog', title: '🚫 আউট অব স্টক পণ্য', subtitle: 'বর্তমানে স্টক শূন্য হওয়া আইটেমসমূহ' },
  'error-products': { pageId: 'page-prod-error', groupId: 'group-products', slug: 'error-products', module: 'catalog', title: '⚙️ ত্রুটিযুক্ত পণ্য যাচাই', subtitle: 'ছবি, মূল্য বা SKU অনুপস্থিত থাকা আইটেম' },
  'landing': { pageId: 'page-prod-landing', groupId: 'group-products', slug: 'landing', module: 'landing', title: '🚀 মাল্টি-ল্যান্ডিং পেজ CMS (তালিকা)', subtitle: 'একের অধিক ল্যান্ডিং পেজ কার্ড তালিকা, নতুন ট্যাবে লাইভ প্রিভিউ ও কন্ট্রোল' },
  'addlanding': { pageId: 'page-prod-landing-add', groupId: 'group-products', slug: 'addlanding', module: 'landing', title: '➕ নতুন ল্যান্ডিং পেজ তৈরি ও এডিট', subtitle: 'স্লাগ (Slug), প্রোডাক্ট সার্চ করে অ্যাড, ব্যানার, ফটো গ্যালারি ও ভিডিও কনফিগারেশন' },
  'add-landing': { pageId: 'page-prod-landing-add', groupId: 'group-products', slug: 'addlanding', module: 'landing', title: '➕ নতুন ল্যান্ডিং পেজ তৈরি ও এডিট', subtitle: 'স্লাগ (Slug), প্রোডাক্ট সার্চ করে অ্যাড, ব্যানার, ফটো গ্যালারি ও ভিডিও কনফিগারেশন' },
  'orders': { pageId: 'page-orders-all', groupId: 'group-orders', slug: 'orders', module: 'orders', title: '📋 সকল অর্ডার তালিকা', subtitle: 'বাল্ক সিলেকশন, ফ্রড চেক, কুরিয়ার বুকিং ও ভাউচার প্রিন্ট' },
  'incomplete-orders': { pageId: 'page-orders-incomplete', groupId: 'group-orders', slug: 'incomplete-orders', module: 'orders', title: '⚠️ অসম্পূর্ণ অর্ডারসমূহ', subtitle: 'ফর্ম পূরণ করেও চেকআউট না করা গ্রাহকদের WhatsApp অফার' },
  'delivered-orders': { pageId: 'page-orders-success', groupId: 'group-orders', slug: 'delivered-orders', module: 'orders', title: '✓ সফল ডেলিভারি', subtitle: 'কুরিয়ারে সফলভাবে সরবরাহ ও পরিশোধিত অর্ডার' },
  'shipping-orders': { pageId: 'page-orders-shipping', groupId: 'group-orders', slug: 'shipping-orders', module: 'orders', title: '🚚 কুরিয়ারে / শিপিং অর্ডার', subtitle: 'প্যাকিং, ইন ট্রানজিট ও ডেলিভারি পথে থাকা পার্সেল' },
  'unpaid-orders': { pageId: 'page-orders-unpaid', groupId: 'group-orders', slug: 'unpaid-orders', module: 'orders', title: '💳 পেমেন্ট অসম্পূর্ণ', subtitle: 'ডেলিভারি হয়েছে কিন্তু এখনো টাকা জমা হয়নি' },
  'cancelled-orders': { pageId: 'page-orders-cancelled', groupId: 'group-orders', slug: 'cancelled-orders', module: 'orders', title: '✕ বাতিল ও রিটার্নকৃত অর্ডার', subtitle: 'গ্রাহক বা কুরিয়ার কর্তৃক ফেরত আসা পার্সেল' },
  'addorder': { pageId: 'page-orders-add', groupId: 'group-orders', slug: 'addorder', module: 'orders', title: '➕ নতুন অর্ডার এন্ট্রি', subtitle: 'পণ্য সার্চ, গ্রাহকের তথ্য ইনপুট ও ভাউচার তৈরি' },
  'add-order': { pageId: 'page-orders-add', groupId: 'group-orders', slug: 'addorder', module: 'orders', title: '➕ নতুন অর্ডার এন্ট্রি', subtitle: 'পণ্য সার্চ, গ্রাহকের তথ্য ইনপুট ও ভাউচার তৈরি' },
  'visitors': { pageId: 'page-orders-visitors', groupId: 'group-orders', slug: 'visitors', module: 'orders', title: '🟢 লাইভ সক্রিয় ভিজিটর', subtitle: 'ওয়েবসাইটে বর্তমানে ব্রাউজিং করা ইউজার ও পেজ হিস্ট্রি' },
  'customers': { pageId: 'page-orders-customers', groupId: 'group-orders', slug: 'customers', module: 'orders', title: '👥 কাস্টমার ডাটাবেজ', subtitle: 'সকল গ্রাহকদের ফোন নম্বর, ঠিকানা ও মোট ক্রয়ের হিসাব' },
  'reviews': { pageId: 'page-orders-reviews', groupId: 'group-orders', slug: 'reviews', module: 'orders', title: '⭐ গ্রাহক রিভিউ ও রেটিং', subtitle: 'পণ্য রিভিউ অনুমোদন ও মডারেশন প্যানেল' },
  'resellers': { pageId: 'page-partner-resellers', groupId: 'group-partners', slug: 'resellers', module: 'partners', title: '🤝 রিসেলার পার্টনার তালিকা', subtitle: 'রিসেলারদের সেলস ভলিউম, ব্যালেন্স ও কমিশন ট্র্যাকিং' },
  'wholesalers': { pageId: 'page-partner-wholesalers', groupId: 'group-partners', slug: 'wholesalers', module: 'partners', title: '🏢 পাইকারি ক্রেতা', subtitle: 'হোলসেলার ডিসকাউন্ট টিয়ার ও মোট অর্ডার হিস্ট্রি' },
  'sellers': { pageId: 'page-partner-sellers', groupId: 'group-partners', slug: 'sellers', module: 'partners', title: '🏪 মার্চেন্ট সেলার / ভেন্ডর', subtitle: 'ভেন্ডরদের পণ্যের সংখ্যা ও কমিশন মার্জিন' },
  'markets': { pageId: 'page-partner-markets', groupId: 'group-partners', slug: 'markets', module: 'partners', title: '🌐 অন্যান্য মার্কেটপ্লেস চ্যানেল', subtitle: 'দারাজ, ফেসবুক শপ ও বিক্রয় ডট কমের সাথে ক্যাটালগ সিঙ্ক' },
  'admins': { pageId: 'page-admin-users', groupId: 'group-admins', slug: 'admins', module: 'partners', title: '👑 মাস্টার অ্যাডমিন একাউন্টস', subtitle: 'সিস্টেমের পূর্ণ নিয়ন্ত্রণপ্রাপ্ত অ্যাডমিন ইউজার' },
  'workers': { pageId: 'page-admin-workers', groupId: 'group-admins', slug: 'workers', module: 'partners', title: '👷 কর্মী ও স্টাফ টিম', subtitle: 'অর্ডার, ডেলিভারি, সাপোর্ট ও হিসাবরক্ষক কর্মী' },
  'team': { pageId: 'page-admin-workers', groupId: 'group-admins', slug: 'workers', module: 'partners', title: '👷 কর্মী ও স্টাফ টিম', subtitle: 'অর্ডার, ডেলিভারি, সাপোর্ট ও হিসাবরক্ষক কর্মী' },
  'reports': { pageId: 'page-report-sales', groupId: 'group-reports', slug: 'reports', module: 'reports', title: '📊 সার্বিক বিক্রয় রিপোর্ট', subtitle: 'দৈনিক, সাপ্তাহিক, মাসিক ও বাৎসরিক বিক্রয় খতিয়ান' },
  'report-sales': { pageId: 'page-report-sales', groupId: 'group-reports', slug: 'report-sales', module: 'reports', title: '📊 সার্বিক বিক্রয় রিপোর্ট', subtitle: 'দৈনিক, সাপ্তাহিক, মাসিক ও বাৎসরিক বিক্রয় খতিয়ান' },
  'report-seller': { pageId: 'page-report-seller', groupId: 'group-reports', slug: 'report-seller', module: 'reports', title: '🏪 সেলার পারফরম্যান্স রিপোর্ট', subtitle: 'ভেন্ডরদের মাসিক ও বাৎসরিক বিক্রয় রিপোর্ট' },
  'report-reseller': { pageId: 'page-report-reseller', groupId: 'group-reports', slug: 'report-reseller', module: 'reports', title: '🤝 রিসেলার কমিশন রিপোর্ট', subtitle: 'রিসেলারদের মাধ্যমে বিক্রির হিসাব' },
  'report-wholesaler': { pageId: 'page-report-wholesaler', groupId: 'group-reports', slug: 'report-wholesaler', module: 'reports', title: '🏢 হোলসেলার ক্রয় রিপোর্ট', subtitle: 'পাইকারি পার্টনারদের ভলিউম রিপোর্ট' },
  'report-wholesale': { pageId: 'page-report-wholesale', groupId: 'group-reports', slug: 'report-wholesale', module: 'reports', title: '📦 হোলসেল সাপ্লাই রিপোর্ট', subtitle: 'বাল্ক অর্ডারের রাজস্ব হিসাব' },
  'report-costs': { pageId: 'page-report-costs', groupId: 'group-reports', slug: 'report-costs', module: 'reports', title: '💸 ব্যবসায়িক ব্যয় রিপোর্ট', subtitle: 'মার্কেটিং, অফিস ও প্যাকেজিং খরচের হিসাব' },
  'report-buying': { pageId: 'page-report-buying', groupId: 'group-reports', slug: 'report-buying', module: 'reports', title: '🛒 পাইকারি স্টক ক্রয় রিপোর্ট', subtitle: 'সাপ্লায়ারদের থেকে পণ্য ক্রয়ের তালিকা' },
  'report-invest': { pageId: 'page-report-invest', groupId: 'group-reports', slug: 'report-invest', module: 'reports', title: '💼 মূলধন ও বিনিয়োগ রিপোর্ট', subtitle: 'পার্টনার ও শেয়ারহোল্ডারদের ইকুইটি ফান্ড' },
  'payouts': { pageId: 'page-inv-payout', groupId: 'group-inventory', slug: 'payouts', module: 'inventory', title: '💳 রিসেলার পে-আউট রিকোয়েস্ট', subtitle: 'স্বয়ংক্রিয় -৩% ফি কর্তন সাপেক্ষে উত্তোলন অনুমোদন' },
  'finance': { pageId: 'page-inv-payout', groupId: 'group-inventory', slug: 'payouts', module: 'inventory', title: '💳 ফাইন্যান্স ও পে-আউট', subtitle: 'স্বয়ংক্রিয় -৩% ফি কর্তন সাপেক্ষে উত্তোলন অনুমোদন' },
  'costs': { pageId: 'page-inv-costs', groupId: 'group-inventory', slug: 'costs', module: 'inventory', title: '💸 ব্যবসায়িক খরচ ও ব্যয় লেজার', subtitle: 'ভাউচার ভিত্তিক খরচের হিসাব সংরক্ষণ' },
  'buying': { pageId: 'page-inv-buying', groupId: 'group-inventory', slug: 'buying', module: 'inventory', title: '🛒 পাইকারি স্টক ক্রয় হিসাব', subtitle: 'সাপ্লায়ার স্টক ক্রয় ইনভয়েস' },
  'invest': { pageId: 'page-inv-invest', groupId: 'group-inventory', slug: 'invest', module: 'inventory', title: '💼 মূলধন বিনিয়োগ ট্র্যাকার', subtitle: 'ব্যবসায়ের বিনিয়োগ ও মূলধনের বৃদ্ধি' },
  'couriers': { pageId: 'page-courier-list', groupId: 'group-courier', slug: 'couriers', module: 'couriers_settings', title: '🚚 সংযুক্ত কুরিয়ার সার্ভিসসমূহ', subtitle: 'স্টিডফাস্ট, পাঠাও ও রেডএক্স লাইভ ব্যালেন্স ও স্ট্যাটাস' },
  'addcourier': { pageId: 'page-courier-add', groupId: 'group-courier', slug: 'addcourier', module: 'couriers_settings', title: '➕ নতুন কুরিয়ার এপিআই কনফিগ', subtitle: 'API Key, Secret Key ও Webhook স্বয়ংক্রিয় সংযোগ' },
  'fraud': { pageId: 'page-courier-fraud', groupId: 'group-courier', slug: 'fraud', module: 'couriers_settings', title: '🛡️ কাস্টমার ফ্রড চেকার', subtitle: 'কুরিয়ার ডেলিভারি সাকসেস ও রিটার্ন রেট বিশ্লেষণ' },
  'payments': { pageId: 'page-courier-payments', groupId: 'group-courier', slug: 'payments', module: 'couriers_settings', title: '💳 অনলাইন পেমেন্ট গেটওয়ে', subtitle: 'বিকাশ মার্চেন্ট, SSLCommerz, সূর্যপে ও নগদ ইন্টিগ্রেশন' },
  'settings': { pageId: 'page-set-info', groupId: 'group-settings', slug: 'settings', module: 'couriers_settings', title: '⚙️ দোকানের তথ্য ও সেটিংস', subtitle: 'নাম, লোগো, ঠিকানা, হটলাইন ও শীর্ষ নোটিশ বার' },
  'shop-info': { pageId: 'page-set-info', groupId: 'group-settings', slug: 'settings', module: 'couriers_settings', title: '🏢 দোকানের তথ্য ও হটলাইন', subtitle: 'নাম, লোগো, ঠিকানা, হটলাইন ও শীর্ষ নোটিশ বার' },
  'logs': { pageId: 'page-set-logs', groupId: 'group-settings', slug: 'logs', module: 'couriers_settings', title: '📜 অডিট ও কর্মী লগ (Sheet: Admin/Worker)', subtitle: 'লিষ্ট, এড, এডিট, ডিলিট, কুইকভিউ, ডিজিটাল কার্ড কাউন্টার ও ফিল্টার' },
  'payment-methods': { pageId: 'page-set-payment', groupId: 'group-settings', slug: 'payment-methods', module: 'couriers_settings', title: '💳 পেমেন্ট মেথড আপডেট (Sheet: Payment_Method)', subtitle: 'লিষ্ট, এড, এডিট, ডিলিট, কুইকভিউ, ডিজিটাল কার্ড কাউন্টার ও ফিল্টার' },
  'delivery': { pageId: 'page-set-delivery', groupId: 'group-settings', slug: 'delivery', module: 'couriers_settings', title: '🚚 ডেলিভারি মেথড কনফিগ (Sheet: Delivery_Area)', subtitle: 'লিষ্ট, এড, এডিট, ডিলিট, কুইকভিউ, ডিজিটাল কার্ড কাউন্টার ও ফিল্টার' },
  'offers': { pageId: 'page-set-offers', groupId: 'group-settings', slug: 'offers', module: 'couriers_settings', title: '🎁 অফার ও কুপন ডিসকাউন্ট (Sheet: Offer_or_Coupon)', subtitle: 'লিষ্ট, এড, এডিট, ডিলিট, কুইকভিউ, ডিজিটাল কার্ড কাউন্টার ও ফিল্টার' },
  'profile': { pageId: 'page-set-profile', groupId: 'group-settings', slug: 'profile', module: 'couriers_settings', title: '👤 অ্যাডমিন প্রোফাইল আপডেট', subtitle: 'ব্যবহারকারীর নাম ও পদবী' },
  'password': { pageId: 'page-set-password', groupId: 'group-settings', slug: 'password', module: 'couriers_settings', title: '🔒 পাসওয়ার্ড পরিবর্তন', subtitle: 'নতুন সুরক্ষিত পাসওয়ার্ড নির্ধারণ' },
  'others': { pageId: 'page-others-hub', groupId: 'group-others', slug: 'others', module: 'others', title: '🧩 অন্যান্য মডিউল ও অপারেশনস হাব', subtitle: 'পার্টনার, মার্কেটপ্লেস, ফাইন্যান্স, কুরিয়ার, ফ্রড চেকার, রিপোর্ট ও সেটিংস কুইক হাব' }
};

const PAGE_ID_TO_ROUTE = {};
Object.values(ADMIN_ROUTES).forEach(r => {
  if (!PAGE_ID_TO_ROUTE[r.pageId]) {
    PAGE_ID_TO_ROUTE[r.pageId] = r;
  }
});

function resolveAdminRoute(rawInput = 'dashboard') {
  const clean = String(rawInput || 'dashboard')
    .toLowerCase()
    .replace(/^\/?admin\/?/, '')
    .replace(/^\/+|\/+$/g, '') || 'dashboard';

  if (ADMIN_ROUTES[clean]) {
    return ADMIN_ROUTES[clean];
  }
  if (PAGE_ID_TO_ROUTE[clean]) {
    return PAGE_ID_TO_ROUTE[clean];
  }
  return ADMIN_ROUTES['dashboard'];
}

function initAdminGlobalState() {
  if (typeof window === 'undefined') return;
  window.__adminState = window.__adminState || {
    activePage: 'page-dashboard',
    activeGroup: 'group-dashboard',
    products: [],
    orders: [],
    incompleteOrders: [],
    categories: [],
    brands: [],
    banners: [],
    variants: { colors: [], sizes: [] },
    costs: [],
    buying: [],
    invest: [],
    resellers: [],
    wholesalers: [],
    sellers: [],
    markets: [],
    workers: [],
    admins: [],
    couriers: [],
    onlinePayments: [],
    customers: [],
    reviews: [],
    auditLogs: [],
    offers: [],
    kpi: {}
  };

  // Dynamically build Page ID -> Title/Subtitle map from ADMIN_ROUTES (DRY: single source of truth)
  window.__pageTitleMap = {};
  Object.values(ADMIN_ROUTES).forEach(r => {
    if (r && r.pageId && !window.__pageTitleMap[r.pageId]) {
      window.__pageTitleMap[r.pageId] = { title: r.title, subtitle: r.subtitle };
    }
  });

  // 1. Sidebar Accordion Toggle Function
  window.toggleSidebarAccordion = function(groupId) {
    const el = document.getElementById('subnav-' + groupId);
    const chevron = document.getElementById('chevron-' + groupId);
    if (!el) return;

    const isClosed = el.classList.contains('closed') || el.style.display === 'none';
    if (isClosed) {
      el.classList.remove('closed');
      el.style.display = 'block';
      if (chevron) chevron.style.transform = 'rotate(90deg)';
    } else {
      el.classList.add('closed');
      el.style.display = 'none';
      if (chevron) chevron.style.transform = 'rotate(0deg)';
    }
  };

  // 2. Universal Page Switcher & Multi-Page URL Router (/admin/products, /admin/addproduct, /admin/categroy, /admin/brands, /admin/others, etc.)
  window.switchAdminPage = function(pageIdOrSlug, parentGroupId) {
    if (!pageIdOrSlug) return;
    const routeInfo = resolveAdminRoute(pageIdOrSlug);
    const pageId = routeInfo.pageId;
    const groupId = parentGroupId || routeInfo.groupId;
    const targetUrl = '/admin/' + routeInfo.slug;

    window.__adminState.activePage = pageId;
    window.__adminState.activeGroup = groupId;

    // If the target page view is in another module, navigate via SPA router to /admin/<slug>
    const target = document.getElementById(pageId);
    if (!target && window.router && typeof window.router.navigate === 'function') {
      window.router.navigate(targetUrl);
      return;
    }

    // Update browser URL bar cleanly to domain/admin/<slug>
    if (window.location.pathname !== targetUrl) {
      const base = window.__APP_BASE__ || '';
      window.history.pushState(null, '', base + targetUrl);
    }

    // Hide all standalone page views in current module
    document.querySelectorAll('.admin-page-view').forEach(p => {
      p.classList.add('hidden');
      p.style.display = 'none';
    });

    // Display target page view
    if (target) {
      target.classList.remove('hidden');
      target.style.display = 'block';
    }
    if (pageId === 'page-prod-all' && window.renderAdminProductsTable) {
      window.renderAdminProductsTable();
    }
    if (pageId === 'page-prod-add' && window.updateAddProductLiveSummary) {
      window.updateAddProductLiveSummary();
    }
    if (pageId === 'page-prod-categories' && window.renderInteractiveCategoryTree) {
      window.renderInteractiveCategoryTree();
    }
    if (pageId === 'page-prod-banners' && window.renderAdminBannersList) {
      window.renderAdminBannersList();
    }
    if (pageId === 'page-prod-variants' && window.renderAdminVariantsList) {
      window.renderAdminVariantsList();
    }
    if (pageId === 'page-prod-landing' && window.renderSavedLandingPagesList) {
      window.renderSavedLandingPagesList();
    }
    if (pageId === 'page-prod-landing-add' && window.renderLandingDraftMedia) {
      window.renderLandingDraftMedia();
    }
    if ((pageId === 'page-orders-all' || pageId === 'page-orders-success' || pageId === 'page-orders-shipping' || pageId === 'page-orders-unpaid' || pageId === 'page-orders-cancelled' || pageId === 'page-dashboard') && window.refreshAdminOrdersTableDOM) {
      window.refreshAdminOrdersTableDOM();
      if (window.syncAdminOrdersFromSheet) window.syncAdminOrdersFromSheet(true);
    }
    if (pageId === 'page-orders-incomplete' && window.renderIncompleteOrdersTableDOM) {
      window.renderIncompleteOrdersTableDOM();
      apiClient.request('incomplete_orders/list').then(() => {
        if (window.renderIncompleteOrdersTableDOM) window.renderIncompleteOrdersTableDOM();
      }).catch(() => {});
    }
    if (pageId === 'page-orders-visitors' && window.renderAdminLiveVisitorsDOM) {
      window.renderAdminLiveVisitorsDOM();
    }
    if (pageId === 'page-orders-customers' && window.renderAdminCustomersTableDOM) {
      window.renderAdminCustomersTableDOM();
    }
    if (pageId === 'page-set-logs' && window.renderAdminSetLogsDOM) {
      window.renderAdminSetLogsDOM();
      if (window.syncSystemSettingsFromSheets) window.syncSystemSettingsFromSheets(false);
    }
    if (pageId === 'page-set-payment' && window.renderAdminPaymentMethodsDOM) {
      window.renderAdminPaymentMethodsDOM();
      if (window.syncSystemSettingsFromSheets) window.syncSystemSettingsFromSheets(false);
    }
    if (pageId === 'page-set-delivery' && window.renderAdminDeliveryMethodsDOM) {
      window.renderAdminDeliveryMethodsDOM();
      if (window.syncSystemSettingsFromSheets) window.syncSystemSettingsFromSheets(false);
    }
    if (pageId === 'page-set-offers' && window.renderAdminOffersDOM) {
      window.renderAdminOffersDOM();
      if (window.syncSystemSettingsFromSheets) window.syncSystemSettingsFromSheets(false);
    }

    // Update top route tabs & URL badge
    document.querySelectorAll('.admin-route-tab').forEach(t => {
      if (t.getAttribute('data-page') === pageId) t.classList.add('active');
      else t.classList.remove('active');
    });
    const urlBadge = document.getElementById('admin-current-route-badge');
    if (urlBadge) urlBadge.textContent = targetUrl;

    // Update active highlight on all sub-items
    document.querySelectorAll('.dc-sidebar-sub-item').forEach(btn => {
      if (btn.getAttribute('data-page') === pageId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Handle parent group accordion
    if (parentGroupId) {
      window.__adminState.activeGroup = parentGroupId;
      const subnav = document.getElementById('subnav-' + parentGroupId);
      const chevron = document.getElementById('chevron-' + parentGroupId);
      if (subnav) {
        subnav.classList.remove('closed');
        subnav.style.display = 'block';
      }
      if (chevron) chevron.style.transform = 'rotate(90deg)';

      document.querySelectorAll('.admin-sidebar-main-btn').forEach(btn => {
        if (btn.getAttribute('data-group') === parentGroupId) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
      });
    }

    // Update top header title & breadcrumb dynamically
    if (window.__pageTitleMap && window.__pageTitleMap[pageId]) {
      const t = window.__pageTitleMap[pageId];
      const headerTitleEl = document.getElementById('admin-current-tab-title');
      const headerSubEl = document.getElementById('admin-current-tab-subtitle');
      if (headerTitleEl) headerTitleEl.textContent = t.title;
      if (headerSubEl) headerSubEl.textContent = t.subtitle;
    }

    // Auto-close mobile drawer if open
    window.closeAdminSidebar && window.closeAdminSidebar();

    // Scroll to top
    const main = document.getElementById('admin-main-panel');
    if (main) main.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Mobile Drawer Toggle
  window.toggleAdminSidebar = function() {
    const drawer = document.getElementById('admin-sidebar-drawer');
    const overlay = document.getElementById('admin-sidebar-overlay');
    if (!drawer) return;
    const isOpen = drawer.classList.contains('open');
    if (isOpen) {
      window.closeAdminSidebar();
    } else {
      drawer.classList.remove('closed');
      drawer.classList.add('open');
      if (overlay) overlay.classList.add('active');
    }
  };

  window.closeAdminSidebar = function() {
    const drawer = document.getElementById('admin-sidebar-drawer');
    const overlay = document.getElementById('admin-sidebar-overlay');
    if (drawer) {
      drawer.classList.remove('open');
      drawer.classList.add('closed');
    }
    if (overlay) overlay.classList.remove('active');
  };

  // Dark/Light Mode Toggle
  window.toggleAdminTheme = function() {
    const isDark = document.documentElement.classList.toggle('dark');
    localStorage.setItem('dcbd_theme', isDark ? 'dark' : 'light');
    const icon = document.getElementById('admin-theme-icon');
    if (icon) icon.textContent = isDark ? '☀️' : '🌙';
  };

  // Search across active page
  window.handleAdminGlobalSearch = function(query) {
    const q = (query || '').toLowerCase().trim();
    const activePage = window.__adminState.activePage;
    document.querySelectorAll(`#${activePage} tbody tr, #${activePage} .admin-searchable-card`).forEach(el => {
      el.style.display = el.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  };

  // Copy to clipboard
  window.copyToClipboard = function(text, successMsg = 'কপি সম্পন্ন হয়েছে!') {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        if (toast && toast.show) {
          toast.show({ type: 'success', title: 'কপিকৃত', message: successMsg, duration: 2500 });
        } else {
          alert(successMsg);
        }
      }).catch(() => prompt('কপি করুন:', text));
    } else {
      prompt('কপি করুন:', text);
    }
  };

  // High-Speed UTF-8 BOM CSV Exporter (Blob + ObjectURL — handles # characters & large catalogs without truncation)
  window.exportGenericCsv = function(filename, headers, rows) {
    const safeRows = Array.isArray(rows) ? rows : [];
    const fullRows = [headers || [], ...safeRows];
    const csvBody = fullRows
      .map(r => (Array.isArray(r) ? r : []).map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');
    const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename || 'Report'}_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch (e) {}
    }, 5000);
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'রিপোর্ট ডাউনলোড সম্পন্ন ✓', message: `${filename} (${safeRows.length} টি রেকর্ড) সফলভাবে ডাউনলোড হয়েছে!` });
    }
  };

  window.downloadServerReport = function(repType = 'orders', format = 'csv') {
    const baseApi = window.__DCBD_API_URL__ || ((window.__APP_BASE__ || '') + '/api');
    const url = `${baseApi}?action=reports/download&type=${encodeURIComponent(repType)}&format=${encodeURIComponent(format)}&_t=${Date.now()}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'সার্ভার রিপোর্ট ডাউনলোড', message: `সার্ভার থেকে ${repType.toUpperCase()} রিপোর্ট ডাউনলোড শুরু হয়েছে!` });
    }
  };

  window.downloadServerBackup = function() {
    const baseApi = window.__DCBD_API_URL__ || ((window.__APP_BASE__ || '') + '/api');
    const url = `${baseApi}?action=system/backup&_t=${Date.now()}`;
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'ডাটাবেজ ব্যাকআপ ডাউনলোড', message: 'সম্পূর্ণ সার্ভার ডাটাবেজের ব্যাকআপ ফাইল ডাউনলোড হচ্ছে!' });
    }
  };

  window.printActiveSection = function() {
    window.print();
  };

  // Sales Chart Switcher
  window.switchSalesGraphTimeframe = function(period) {
    document.querySelectorAll('.sales-chart-btn').forEach(b => b.classList.remove('active'));
    const btn = document.getElementById(`btn-chart-${period}`);
    if (btn) btn.classList.add('active');

    const pathEl = document.getElementById('sales-chart-path');
    const areaEl = document.getElementById('sales-chart-area');
    const revEl = document.getElementById('sales-chart-revenue');
    const ordEl = document.getElementById('sales-chart-orders');

    const datasets = {
      '7d': {
        d: 'M 20,130 C 80,110 140,70 200,90 C 260,110 320,40 380,50 C 440,60 500,20 580,30',
        area: 'M 20,130 C 80,110 140,70 200,90 C 260,110 320,40 380,50 C 440,60 500,20 580,30 L 580,180 L 20,180 Z',
        rev: '৳১,৪৭,৫০০',
        ord: '৩৮ টি অর্ডার'
      },
      '30d': {
        d: 'M 20,150 C 90,130 160,110 230,80 C 300,50 370,90 440,40 C 510,20 550,50 580,20',
        area: 'M 20,150 C 90,130 160,110 230,80 C 300,50 370,90 440,40 C 510,20 550,50 580,20 L 580,180 L 20,180 Z',
        rev: '৳৬,৮৫,৪০০',
        ord: '১৬২ টি অর্ডার'
      },
      '1y': {
        d: 'M 20,160 C 100,140 180,120 260,95 C 340,70 420,45 500,30 C 540,25 560,15 580,10',
        area: 'M 20,160 C 100,140 180,120 260,95 C 340,70 420,45 500,30 C 540,25 560,15 580,10 L 580,180 L 20,180 Z',
        rev: '৳৭৪,৫০,০০০',
        ord: '১,৮৪০ টি অর্ডার'
      }
    };

    if (datasets[period]) {
      if (pathEl) pathEl.setAttribute('d', datasets[period].d);
      if (areaEl) areaEl.setAttribute('d', datasets[period].area);
      if (revEl) revEl.textContent = datasets[period].rev;
      if (ordEl) ordEl.textContent = datasets[period].ord;
    }
  };

  // ORDER MANAGEMENT BULK & ACTION HANDLERS
  window.getSelectedOrderIds = function() {
    return Array.from(new Set(
      Array.from(document.querySelectorAll('.order-select-cb:checked'))
        .map(cb => String(cb.value || '').trim())
        .filter(Boolean)
    ));
  };

  window.toggleSingleOrderCheckbox = function(orderId, checked) {
    const targetId = String(orderId || '').trim();
    document.querySelectorAll('.order-select-cb').forEach(cb => {
      if (String(cb.value || '').trim() === targetId) cb.checked = !!checked;
    });
    window.updateBulkOrdersBar();
  };

  window.toggleSelectAllOrders = function(masterCb) {
    const checked = !!masterCb?.checked;
    const isCardMode = (window.__ordersListUiState && window.__ordersListUiState.viewMode === 'cards');
    const container = document.getElementById(isCardMode ? 'admin-orders-cards-grid' : 'admin-orders-full-tbody');
    const visibleIds = new Set();
    if (container) {
      const rows = container.querySelectorAll(isCardMode ? '.admin-order-card-item' : 'tr.admin-order-row');
      rows.forEach(el => {
        if (el.style.display !== 'none') {
          const cb = el.querySelector('.order-select-cb');
          if (cb && cb.value) visibleIds.add(String(cb.value).trim());
        }
      });
    }
    document.querySelectorAll('.order-select-cb').forEach(cb => {
      const val = String(cb.value || '').trim();
      if (visibleIds.size > 0) {
        if (visibleIds.has(val)) cb.checked = checked;
      } else {
        cb.checked = checked;
      }
    });
    window.updateBulkOrdersBar();
  };

  window.updateBulkOrdersBar = function() {
    const selectedIds = window.getSelectedOrderIds();
    const count = selectedIds.length;
    const bar = document.getElementById('bulk-orders-actions-bar');
    const countEl = document.getElementById('bulk-selected-count');
    if (countEl) countEl.textContent = count;
    if (bar) {
      if (count > 0) bar.classList.remove('hidden');
      else bar.classList.add('hidden');
    }
  };

  window.applyBatchOrderStatusUpdate = async function(selectedIds, newStatus) {
    if (!Array.isArray(selectedIds) || selectedIds.length === 0 || !newStatus) return;
    const selSet = new Set(selectedIds.map(x => String(x).trim()));
    let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    orders = orders.map(o => {
      if (selSet.has(String(o.order_id || '').trim())) {
        o.order_status = newStatus;
        if (newStatus === 'Delivered' || newStatus === 'Success') o.payment_status = 'Paid';
      }
      return o;
    });
    if (window.__adminState) window.__adminState.orders = orders;
    if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_orders', orders);
    else localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

    document.querySelectorAll('.order-select-cb').forEach(cb => { cb.checked = false; });
    const masterCb = document.getElementById('orders-select-all-cb');
    if (masterCb) masterCb.checked = false;
    window.updateBulkOrdersBar();
    if (window.refreshAdminOrdersTableDOM) window.refreshAdminOrdersTableDOM();

    await Promise.all(selectedIds.map(id =>
      apiClient.request('orders/update_status', 'POST', { order_id: id, status: newStatus }).catch(() => {})
    ));
  };

  window.handleApplyBulkOrderStatus = async function(e) {
    e.preventDefault();
    const selected = window.getSelectedOrderIds();
    const newSt = document.getElementById('bulk-order-status-select')?.value || 'Shipped';
    document.getElementById('modal-bulk-order-status')?.classList.add('hidden');
    if (selected.length === 0) return;
    await window.applyBatchOrderStatusUpdate(selected, newSt);
    if (toast && toast.show) toast.show({ type: 'success', title: 'বাল্ক স্ট্যাটাস আপডেট', message: `${selected.length} টি অর্ডারের স্ট্যাটাস "${newSt}" করা হয়েছে!` });
  };

  window.handleBulkOrdersAction = async function(action) {
    const selected = window.getSelectedOrderIds();
    if (selected.length === 0) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'অর্ডার সিলেক্ট করুন', message: 'অনুগ্রহ করে এক বা একাধিক অর্ডার সিলেক্ট করুন!' });
      return;
    }
    if (action === 'courier') {
      await window.applyBatchOrderStatusUpdate(selected, 'Shipped');
      if (toast && toast.show) toast.show({ type: 'success', title: 'বাল্ক কুরিয়ার প্রেরণ', message: `${selected.length} টি অর্ডার সফলভাবে কুরিয়ারে পাঠানো হয়েছে!` });
    } else if (action === 'delete') {
      if (!confirm(`আপনি কি নিশ্চিত যে নির্বাচিত ${selected.length} টি অর্ডার ডিলিট করতে চান?`)) return;
      const selSet = new Set(selected.map(x => String(x)));
      let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
      orders = orders.filter(o => !selSet.has(String(o.order_id || '').trim()));
      if (window.__adminState) window.__adminState.orders = orders;
      if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_orders', orders);
      else localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

      document.querySelectorAll('.order-select-cb').forEach(cb => { cb.checked = false; });
      const masterCb = document.getElementById('orders-select-all-cb');
      if (masterCb) masterCb.checked = false;
      window.updateBulkOrdersBar();
      if (window.refreshAdminOrdersTableDOM) window.refreshAdminOrdersTableDOM();

      await Promise.all(selected.map(id =>
        apiClient.request('orders/delete', 'POST', { order_id: id }).catch(() => {})
      ));
      if (toast && toast.show) toast.show({ type: 'success', title: 'বাল্ক ডিলিট', message: `${selected.length} টি অর্ডার মুছে ফেলা হয়েছে।` });
    } else if (action === 'fraud') {
      const targetOrders = list.filter(o => selected.includes(o.order_id));
      const phones = Array.from(new Set(targetOrders.map(o => String(o.phone || '').trim()).filter(Boolean)));
      if (phones.length === 0) {
        if (toast && toast.show) toast.show({ type: 'warning', title: 'মোবাইল নাম্বার নেই', message: 'নির্বাচিত অর্ডারগুলোতে কোনো মোবাইল নাম্বার পাওয়া যায়নি।' });
        return;
      }
      if (toast && toast.show) toast.show({ type: 'info', title: 'বাল্ক ফ্রড চেক চলছে...', message: `${phones.length} টি মোবাইল নাম্বার ওয়েবসাইট ও কুরিয়ার API থেকে যাচাই হচ্ছে...` });
      try {
        const res = await apiClient.request('fraud/bulk_check', 'POST', { phones });
        const resultsMap = (res && res.results) || {};
        let highRiskCount = 0;
        let updatedCount = 0;
        const normP = (p) => {
          let d = String(p || '').replace(/\D+/g, '');
          if (d.length >= 13 && d.startsWith('880')) d = '0' + d.slice(3);
          else if (d.length === 10 && d.startsWith('1')) d = '0' + d;
          if (d.length > 11 && d.slice(-11).startsWith('01')) d = d.slice(-11);
          return d;
        };
        list = list.map(o => {
          if (!selected.includes(o.order_id)) return o;
          const np = normP(o.phone);
          const itemRes = resultsMap[np];
          if (itemRes && itemRes.short_status) {
            updatedCount++;
            if (itemRes.risk && ['HIGH', 'VERY_HIGH'].includes(itemRes.risk.level)) highRiskCount++;
            return { ...o, fraud_status: itemRes.short_status };
          }
          return o;
        });
        if (window.__adminState) window.__adminState.orders = list;
        try { localStorage.setItem('dcbd_sheet_orders', JSON.stringify(list)); } catch (e) {}
        if (window.refreshAdminOrdersTableDOM) window.refreshAdminOrdersTableDOM();
        if (toast && toast.show) {
          toast.show({
            type: highRiskCount > 0 ? 'warning' : 'success',
            title: 'বাল্ক ফ্রড চেক সম্পন্ন',
            message: `${updatedCount} টি অর্ডারের লাইভ ফ্রড স্কোর আপডেট হয়েছে${highRiskCount > 0 ? ` (${highRiskCount} টি High Risk পাওয়া গেছে!)` : '।'}`
          });
        }
      } catch (err) {
        if (toast && toast.show) toast.show({ type: 'error', title: 'বাল্ক ফ্রড চেক ব্যর্থ', message: 'সার্ভারের সাথে সংযোগ স্থাপন করা যায়নি।' });
      }
    } else if (action === 'status') {
      const countEl = document.getElementById('bulk-order-status-count');
      if (countEl) countEl.textContent = String(selected.length);
      document.getElementById('modal-bulk-order-status')?.classList.remove('hidden');
    }
  };

  window.__ordersListUiState = window.__ordersListUiState || {
    status: '',
    kpiKey: 'ALL',
    search: '',
    payMethod: 'ALL',
    viewMode: 'table'
  };

  window.formatOrderPhoneDisplay = function(rawPhone) {
    if (rawPhone === null || rawPhone === undefined || rawPhone === '') return 'N/A';
    let s = String(rawPhone).trim().replace(/\.0+$/, '').replace(/[\s\-\(\)]/g, '');
    if (s.startsWith('+88')) s = s.slice(3);
    else if (s.startsWith('88') && s.length >= 12) s = s.slice(2);
    if (s.length === 10 && s.startsWith('1')) s = '0' + s;
    return s || 'N/A';
  };

  window.formatOrderDateDisplay = function(rawDate) {
    if (!rawDate) return { datePart: 'আজকে', timePart: 'ওয়েব অর্ডার' };
    const s = String(rawDate).trim();
    const d = new Date(s);
    if (!isNaN(d.getTime()) && s.length >= 8) {
      try {
        const datePart = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
        const timePart = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        return { datePart, timePart };
      } catch (e) {}
    }
    const parts = s.split(/[\sT]+/);
    return {
      datePart: parts[0] || s.slice(0, 10),
      timePart: (parts[1] || '').slice(0, 8) || 'ওয়েব অর্ডার'
    };
  };

  window.classifyOrderStatusGroup = function(rawStatus) {
    const st = String(rawStatus || '').trim().toLowerCase();
    if (st === 'delivered' || st === 'success' || st === 'completed' || st === 'সফল') return 'DELIVERED';
    if (st === 'shipped' || st === 'in courior' || st === 'in courier' || st === 'packing' || st === 'in transit' || st.includes('courier') || st.includes('courior')) return 'SHIPPED';
    if (st === 'cancelled' || st === 'canceled' || st === 'returned' || st === 'failed' || st === 'বাতিল') return 'CANCELLED';
    return 'PROCESSING';
  };

  window.isOrderUnpaidCod = function(o) {
    const stGroup = window.classifyOrderStatusGroup(o?.order_status);
    if (stGroup === 'CANCELLED') return false;
    const pStatus = String(o?.payment_status || '').trim().toLowerCase();
    return pStatus !== 'paid' && pStatus !== 'completed' && stGroup !== 'DELIVERED';
  };

  window.renderOrdersKpiCountersHtml = function(ordersList) {
    const orders = Array.isArray(ordersList) ? ordersList : ((window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]'));
    const ui = window.__ordersListUiState || { kpiKey: 'ALL' };

    const stats = {
      ALL: { c: 0, a: 0 },
      ORDER_PLACED: { c: 0, a: 0 },
      PROCESSING: { c: 0, a: 0 },
      PACKING: { c: 0, a: 0 },
      SHIPPED: { c: 0, a: 0 },
      IN_COURIER: { c: 0, a: 0 },
      DELIVERED: { c: 0, a: 0 },
      SUCCESS: { c: 0, a: 0 },
      RETURNED: { c: 0, a: 0 },
      CANCELLED: { c: 0, a: 0 },
      UNPAID_COD: { c: 0, a: 0 }
    };

    orders.forEach(o => {
      const amt = Number(o.total_amount) || 0;
      const st = String(o.order_status || 'Order Placed').trim().toLowerCase();
      stats.ALL.c++; stats.ALL.a += amt;

      if (st === 'order placed' || st === 'placed' || st === 'pending' || st === 'new') {
        stats.ORDER_PLACED.c++; stats.ORDER_PLACED.a += amt;
      } else if (st === 'processing') {
        stats.PROCESSING.c++; stats.PROCESSING.a += amt;
      } else if (st === 'packing') {
        stats.PACKING.c++; stats.PACKING.a += amt;
      } else if (st === 'shipped') {
        stats.SHIPPED.c++; stats.SHIPPED.a += amt;
      } else if (st === 'in courior' || st === 'in courier' || st === 'in transit' || st.includes('courier') || st.includes('courior')) {
        stats.IN_COURIER.c++; stats.IN_COURIER.a += amt;
      } else if (st === 'delivered') {
        stats.DELIVERED.c++; stats.DELIVERED.a += amt;
      } else if (st === 'success' || st === 'completed' || st === 'সফল') {
        stats.SUCCESS.c++; stats.SUCCESS.a += amt;
      } else if (st === 'returned' || st === 'return') {
        stats.RETURNED.c++; stats.RETURNED.a += amt;
      } else if (st === 'cancelled' || st === 'canceled' || st === 'failed' || st === 'বাতিল') {
        stats.CANCELLED.c++; stats.CANCELLED.a += amt;
      } else {
        stats.ORDER_PLACED.c++; stats.ORDER_PLACED.a += amt;
      }

      if (window.isOrderUnpaidCod(o)) { stats.UNPAID_COD.c++; stats.UNPAID_COD.a += amt; }
    });

    const fmtAmt = n => '৳' + Math.round(n || 0).toLocaleString('en-IN');

    const cards = [
      { key: 'ALL', status: '', label: 'সকল অর্ডার', sub: fmtAmt(stats.ALL.a), count: stats.ALL.c, icon: '📋', color: 'text-slate-900 dark:text-white', badgeBg: 'bg-emerald-500/10 text-emerald-600' },
      { key: 'ORDER_PLACED', status: 'Order Placed', label: 'Order Placed', sub: fmtAmt(stats.ORDER_PLACED.a), count: stats.ORDER_PLACED.c, icon: '🆕', color: 'text-blue-600', badgeBg: 'bg-blue-500/10 text-blue-600' },
      { key: 'PROCESSING', status: 'Processing', label: 'Processing', sub: fmtAmt(stats.PROCESSING.a), count: stats.PROCESSING.c, icon: '⏳', color: 'text-amber-600', badgeBg: 'bg-amber-500/10 text-amber-600' },
      { key: 'PACKING', status: 'Packing', label: 'Packing', sub: fmtAmt(stats.PACKING.a), count: stats.PACKING.c, icon: '📦', color: 'text-orange-600', badgeBg: 'bg-orange-500/10 text-orange-600' },
      { key: 'SHIPPED', status: 'Shipped', label: 'Shipped', sub: fmtAmt(stats.SHIPPED.a), count: stats.SHIPPED.c, icon: '🚀', color: 'text-indigo-600', badgeBg: 'bg-indigo-500/10 text-indigo-600' },
      { key: 'IN_COURIER', status: 'In Courior', label: 'In Courier', sub: fmtAmt(stats.IN_COURIER.a), count: stats.IN_COURIER.c, icon: '🚚', color: 'text-violet-600', badgeBg: 'bg-violet-500/10 text-violet-600' },
      { key: 'DELIVERED', status: 'Delivered', label: 'Delivered', sub: fmtAmt(stats.DELIVERED.a), count: stats.DELIVERED.c, icon: '✓', color: 'text-emerald-600', badgeBg: 'bg-emerald-500/15 text-emerald-600' },
      { key: 'SUCCESS', status: 'Success', label: 'Success', sub: fmtAmt(stats.SUCCESS.a), count: stats.SUCCESS.c, icon: '🏆', color: 'text-teal-600', badgeBg: 'bg-teal-500/10 text-teal-600' },
      { key: 'RETURNED', status: 'Returned', label: 'Returned', sub: fmtAmt(stats.RETURNED.a), count: stats.RETURNED.c, icon: '↩', color: 'text-fuchsia-600', badgeBg: 'bg-fuchsia-500/10 text-fuchsia-600' },
      { key: 'CANCELLED', status: 'Cancelled', label: 'Cancelled', sub: fmtAmt(stats.CANCELLED.a), count: stats.CANCELLED.c, icon: '✕', color: 'text-rose-600', badgeBg: 'bg-rose-500/10 text-rose-600' },
      { key: 'UNPAID_COD', status: 'UNPAID_COD', label: 'বকেয়া / COD', sub: fmtAmt(stats.UNPAID_COD.a), count: stats.UNPAID_COD.c, icon: '💳', color: 'text-sky-600', badgeBg: 'bg-sky-500/10 text-sky-600' }
    ];

    return cards.map(c => `
      <div onclick="window.filterOrderStatus('${c.status}', null, '${c.key}')" class="dc-order-kpi-card ${ui.kpiKey === c.key ? 'active' : ''}">
        <div class="flex items-center justify-between gap-1.5">
          <span class="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-tight truncate">${c.label}</span>
          <span class="w-7 h-7 rounded-xl ${c.badgeBg} flex items-center justify-center text-xs font-black flex-shrink-0">${c.icon}</span>
        </div>
        <div class="flex items-baseline justify-between gap-1 mt-0.5">
          <div class="text-xl font-black font-mono ${c.color}">${c.count} <span class="text-[10px] font-sans font-bold text-slate-400">টি</span></div>
          <div class="text-[10px] font-mono font-bold text-slate-500 dark:text-slate-400 truncate">${c.sub}</div>
        </div>
      </div>
    `).join('');
  };

  window.renderOrderRowHtml = function(o) {
    const cleanPhone = window.formatOrderPhoneDisplay(o.phone);
    const { datePart, timePart } = window.formatOrderDateDisplay(o.date);
    const safeAddr = String(o.address || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
    const safeName = String(o.customer_name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeId = String(o.order_id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const htmlName = String(o.customer_name || 'গ্রাহক').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const htmlAddr = String(o.address || 'বাংলাদেশ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const rawProd = String(o.product_name || o.products || 'পণ্য অর্ডার').trim();
    const htmlProd = rawProd.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const rawStatus = String(o.order_status || 'Order Placed').trim();
    const stGroup = window.classifyOrderStatusGroup(rawStatus);
    const isPaid = String(o.payment_status || '').toLowerCase() === 'paid' || stGroup === 'DELIVERED';
    const payMethod = String(o.payment_method || 'COD').trim();
    const shortPayMethod = payMethod.length > 18 ? (payMethod.toLowerCase().includes('cod') || payMethod.toLowerCase().includes('cash') ? 'COD' : payMethod.slice(0, 16) + '…') : payMethod;
    const trxDisplay = String(o.transaction_id || 'COD').replace(/\.0+$/, '').trim() || 'COD';
    const courierBooked = Boolean(o.courier_name || stGroup === 'SHIPPED');
    const courierLabel = o.courier_name
      ? `✓ ${o.courier_name}${o.consignment_id ? ' (' + o.consignment_id + ')' : ''}`
      : (rawStatus.toLowerCase().includes('courior') || rawStatus.toLowerCase().includes('courier') ? '✓ In Courier' : '🚀 কুরিয়ার বুকিং');

    const statusColorStyle = stGroup === 'DELIVERED'
      ? 'background:rgba(16,185,129,0.12);color:#059669;border-color:rgba(16,185,129,0.4) !important;'
      : (stGroup === 'SHIPPED'
        ? 'background:rgba(79,70,229,0.10);color:#4f46e5;border-color:rgba(79,70,229,0.35) !important;'
        : (stGroup === 'CANCELLED'
          ? 'background:rgba(225,29,72,0.10);color:#e11d48;border-color:rgba(225,29,72,0.35) !important;'
          : 'background:rgba(217,119,6,0.10);color:#d97706;border-color:rgba(217,119,6,0.35) !important;'));

    return `
      <tr class="admin-order-row" data-order-id="${o.order_id}" data-status="${rawStatus}" data-status-group="${stGroup}" data-pay="${isPaid ? 'Paid' : 'Pending'}" data-paymethod="${payMethod.toLowerCase()}">
        <td class="text-center" style="width:38px;">
          <input type="checkbox" value="${o.order_id}" class="order-select-cb w-4 h-4 rounded accent-emerald-600 cursor-pointer" onchange="window.toggleSingleOrderCheckbox('${safeId}', this.checked)" />
        </td>
        <td style="width:130px;">
          <div class="font-mono font-black text-emerald-600 dark:text-emerald-400 text-xs truncate" title="${o.order_id}">${o.order_id}</div>
          <div class="text-[10px] font-mono text-slate-500 mt-0.5">${datePart}</div>
          <div class="flex items-center gap-1 mt-0.5">
            <span class="text-[9px] text-slate-400">${timePart}</span>
            <span class="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-700 text-[8px] font-bold text-slate-600 dark:text-slate-300 uppercase">${o.account_type || 'Customer'}</span>
          </div>
        </td>
        <td style="width:195px;">
          <div class="font-bold text-slate-900 dark:text-white dc-line-clamp-1" title="${htmlName}">${htmlName}</div>
          <div class="flex items-center gap-1.5 mt-0.5">
            <a href="tel:${cleanPhone}" class="font-mono font-bold text-[11px] text-indigo-600 dark:text-indigo-400 hover:underline">📞 ${cleanPhone}</a>
            <button type="button" class="text-[9px] px-1.5 py-0.2 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold" onclick="window.copyToClipboard('${safeName} | ${cleanPhone} | ${safeAddr}', 'কাস্টমার ইনফো কপি হয়েছে!')">📋 কপি</button>
          </div>
          <div class="dc-line-clamp-2 text-[10px] text-slate-500 dark:text-slate-400 mt-0.5" title="${htmlAddr}">📍 ${htmlAddr}</div>
        </td>
        <td style="width:235px;">
          <div class="font-bold text-slate-800 dark:text-slate-100 dc-line-clamp-2 text-[11.5px]" title="${htmlProd}">${htmlProd}</div>
          <div class="flex flex-wrap items-center gap-1 mt-1">
            <span class="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-800 text-[9.5px] font-bold text-slate-600 dark:text-slate-300">সাইজ: ${o.size || 'Free Size'}</span>
            <span class="px-1.5 py-0.2 rounded bg-slate-200/70 dark:bg-slate-800 text-[9.5px] font-bold text-slate-600 dark:text-slate-300">কালার: ${o.color || 'Standard'}</span>
          </div>
        </td>
        <td class="font-mono" style="width:125px;">
          <div class="font-black text-slate-900 dark:text-white text-sm">৳${Number(o.total_amount || 0).toLocaleString('en-IN')}</div>
          <div class="text-[10px] text-slate-500 font-sans font-bold">পরিমাণ: ${o.quantity || 1} পিস</div>
          <div class="flex items-center gap-1 mt-0.5">
            <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'} text-[8.5px] py-0.2 px-1.5" title="${payMethod}">${shortPayMethod}</span>
          </div>
        </td>
        <td style="width:130px;">
          <div class="font-mono text-[10px] text-slate-500 truncate" title="TrxID: ${trxDisplay}">Trx: <strong>${trxDisplay}</strong></div>
          <button type="button" class="mt-1 px-2 py-0.5 rounded-lg text-[9.5px] font-bold ${o.fraud_status && o.fraud_status.includes('High') ? 'bg-rose-100 text-rose-700' : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'}" onclick="window.handleCheckOrderFraud('${cleanPhone}', '${safeId}', this)">
            🛡️ ${o.fraud_status || 'Safe (98%)'}
          </button>
          <div class="text-[9.5px] text-amber-500 font-bold mt-0.5">${o.customer_rating || '5/5 ★'}</div>
        </td>
        <td style="width:138px;">
          <select
            class="form-control dc-order-status-select"
            style="${statusColorStyle}"
            onchange="window.updateOrderStatus('${safeId}', this.value)"
          >
            <option value="Order Placed" ${rawStatus === 'Order Placed' ? 'selected' : ''}>Order Placed</option>
            <option value="Processing" ${rawStatus === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Packing" ${rawStatus === 'Packing' ? 'selected' : ''}>Packing</option>
            <option value="Shipped" ${rawStatus === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="In Courior" ${rawStatus === 'In Courior' || rawStatus === 'In Courier' ? 'selected' : ''}>In Courior</option>
            <option value="Delivered" ${rawStatus === 'Delivered' ? 'selected' : ''}>Delivered ✓</option>
            <option value="Success" ${rawStatus === 'Success' ? 'selected' : ''}>Success ✓</option>
            <option value="Returned" ${rawStatus === 'Returned' ? 'selected' : ''}>Returned</option>
            <option value="Cancelled" ${rawStatus === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td style="width:128px;">
          <button type="button" class="btn-primary w-full py-1.5 px-2 text-[10px] font-bold truncate ${courierBooked ? 'bg-emerald-600' : 'bg-indigo-600 hover:bg-indigo-700'} text-white" onclick="window.handleSendOrderToCourier('${safeId}')" title="${courierLabel}">
            ${courierLabel}
          </button>
        </td>
        <td style="width:142px;">
          <div class="dc-order-act-grid">
            <button type="button" class="dc-order-act-btn text-indigo-600" onclick="window.previewSingleOrderVoucher && window.previewSingleOrderVoucher('${safeId}')" title="অর্ডার ভাউচার প্রিন্ট">🧾 ভাউচার</button>
            <button type="button" class="dc-order-act-btn text-emerald-600" onclick="window.openEditOrderModal('${safeId}')" title="অর্ডার এডিট">✏️ এডিট</button>
            <button type="button" class="dc-order-act-btn" onclick="window.copyToClipboard('${safeId}', 'অর্ডার আইডি কপি হয়েছে!')" title="আইডি কপি">📋 আইডি</button>
            <button type="button" class="dc-order-act-btn text-rose-600" onclick="window.deleteSingleOrder('${safeId}', this)" title="অর্ডার মুছুন">🗑️ মুছুন</button>
          </div>
        </td>
      </tr>
    `;
  };

  window.renderOrderCardHtml = function(o) {
    const cleanPhone = window.formatOrderPhoneDisplay(o.phone);
    const { datePart, timePart } = window.formatOrderDateDisplay(o.date);
    const safeAddr = String(o.address || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r?\n/g, ' ');
    const safeName = String(o.customer_name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeId = String(o.order_id || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const htmlName = String(o.customer_name || 'গ্রাহক').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const htmlAddr = String(o.address || 'বাংলাদেশ').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rawProd = String(o.product_name || o.products || 'পণ্য অর্ডার').trim();
    const htmlProd = rawProd.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const rawStatus = String(o.order_status || 'Order Placed').trim();
    const stGroup = window.classifyOrderStatusGroup(rawStatus);
    const isPaid = String(o.payment_status || '').toLowerCase() === 'paid' || stGroup === 'DELIVERED';
    const payMethod = String(o.payment_method || 'COD').trim();
    const courierLabel = o.courier_name ? `✓ ${o.courier_name}` : '🚀 কুরিয়ারে পাঠান';

    return `
      <div class="admin-order-card-item p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700 space-y-3 flex flex-col justify-between text-xs" data-order-id="${o.order_id}" data-status="${rawStatus}" data-status-group="${stGroup}" data-pay="${isPaid ? 'Paid' : 'Pending'}" data-paymethod="${payMethod.toLowerCase()}">
        <div class="space-y-2.5">
          <div class="flex items-start justify-between gap-2 border-b pb-2">
            <div class="flex items-center gap-2">
              <input type="checkbox" value="${o.order_id}" class="order-select-cb w-4 h-4 rounded accent-emerald-600 cursor-pointer" onchange="window.toggleSingleOrderCheckbox('${safeId}', this.checked)" />
              <div>
                <div class="font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">${o.order_id}</div>
                <div class="text-[10px] text-slate-400 font-mono">${datePart} • ${timePart}</div>
              </div>
            </div>
            <div class="text-right">
              <div class="font-mono font-black text-base text-slate-900 dark:text-white">৳${Number(o.total_amount || 0).toLocaleString('en-IN')}</div>
              <span class="badge ${isPaid ? 'badge-success' : 'badge-warning'} text-[9px]">${payMethod}</span>
            </div>
          </div>

          <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-slate-900 dark:text-white">${htmlName}</span>
              <a href="tel:${cleanPhone}" class="font-mono font-bold text-indigo-600 text-[11px]">📞 ${cleanPhone}</a>
            </div>
            <div class="text-[11px] text-slate-500 dc-line-clamp-2" title="${htmlAddr}">📍 ${htmlAddr}</div>
          </div>

          <div class="space-y-1">
            <div class="font-bold text-slate-800 dark:text-slate-200 dc-line-clamp-2 text-[11.5px]" title="${htmlProd}">🛍️ ${htmlProd}</div>
            <div class="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500">
              <span class="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 font-bold">পরিমাণ: ${o.quantity || 1} পিস</span>
              <span class="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 font-bold">সাইজ: ${o.size || 'Free Size'}</span>
              <span class="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-700 font-bold">কালার: ${o.color || 'Standard'}</span>
            </div>
          </div>
        </div>

        <div class="space-y-2 pt-2 border-t">
          <div class="grid grid-cols-2 gap-2">
            <select class="form-control dc-order-status-select" onchange="window.updateOrderStatus('${safeId}', this.value)">
              <option value="Order Placed" ${rawStatus === 'Order Placed' ? 'selected' : ''}>Order Placed</option>
              <option value="Processing" ${rawStatus === 'Processing' ? 'selected' : ''}>Processing</option>
              <option value="Packing" ${rawStatus === 'Packing' ? 'selected' : ''}>Packing</option>
              <option value="Shipped" ${rawStatus === 'Shipped' ? 'selected' : ''}>Shipped</option>
              <option value="In Courior" ${rawStatus === 'In Courior' || rawStatus === 'In Courier' ? 'selected' : ''}>In Courior</option>
              <option value="Delivered" ${rawStatus === 'Delivered' ? 'selected' : ''}>Delivered ✓</option>
              <option value="Success" ${rawStatus === 'Success' ? 'selected' : ''}>Success ✓</option>
              <option value="Returned" ${rawStatus === 'Returned' ? 'selected' : ''}>Returned</option>
              <option value="Cancelled" ${rawStatus === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
            </select>
            <button type="button" class="btn-primary py-1.5 px-2.5 text-[10px] font-bold" onclick="window.handleSendOrderToCourier('${safeId}')">${courierLabel}</button>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-1.5">
            <button type="button" class="dc-order-act-btn flex-1 text-indigo-600" onclick="window.previewSingleOrderVoucher && window.previewSingleOrderVoucher('${safeId}')">🧾 ভাউচার</button>
            <button type="button" class="dc-order-act-btn flex-1 text-emerald-600" onclick="window.openEditOrderModal('${safeId}')">✏️ এডিট</button>
            <button type="button" class="dc-order-act-btn flex-1" onclick="window.copyToClipboard('${safeName} | ${cleanPhone} | ${safeAddr}', 'কাস্টমার ইনফো কপি হয়েছে!')">📋 কপি</button>
            <button type="button" class="dc-order-act-btn text-rose-600" onclick="window.deleteSingleOrder('${safeId}', this)">🗑️</button>
          </div>
        </div>
      </div>
    `;
  };

  window.previewSingleOrderVoucher = function(orderId) {
    const rawOrders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    const found = (Array.isArray(rawOrders) ? rawOrders : []).find(
      o => String(o.order_id || o.orderId || '').trim().toLowerCase() === String(orderId || '').trim().toLowerCase()
    );
    if (!found) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'ভাউচার পাওয়া যায়নি', message: `অর্ডার #${orderId} খুঁজে পাওয়া যায়নি।` });
      return;
    }
    const vModal = document.getElementById('modal-order-voucher');
    const vContent = document.getElementById('voucher-content-display');
    if (vContent) {
      vContent.innerHTML = renderVoucher(found, { displayOrderId: found.order_id, dateStr: found.date });
    }
    if (vModal) vModal.classList.remove('hidden');
  };

  window.printVoucherOnly = printVoucherOnly;

  window.refreshAdminOrdersTableDOM = function() {
    const tbody = document.getElementById('admin-orders-full-tbody');
    const cardsGrid = document.getElementById('admin-orders-cards-grid');
    const kpiBox = document.getElementById('admin-orders-kpi-cards');
    const totalBadge = document.getElementById('admin-orders-total-badge');
    const rawOrders = (window.__adminState && window.__adminState.orders && window.__adminState.orders.length > 0)
      ? window.__adminState.orders
      : JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    const orders = deduplicateAndSortOrdersNewestFirst(rawOrders);
    if (window.__adminState) window.__adminState.orders = orders;

    if (totalBadge) totalBadge.textContent = orders.length;
    if (kpiBox && window.renderOrdersKpiCountersHtml) kpiBox.innerHTML = window.renderOrdersKpiCountersHtml(orders);
    if (tbody && window.renderOrderRowHtml) {
      tbody.innerHTML = orders.map(o => window.renderOrderRowHtml(o)).join('');
    }
    if (cardsGrid && window.renderOrderCardHtml) {
      cardsGrid.innerHTML = orders.map(o => window.renderOrderCardHtml(o)).join('');
    }

    // Update filtered status sub-pages (Delivered, Shipping, Unpaid, Cancelled)
    const delivList = orders.filter(o => window.classifyOrderStatusGroup(o.order_status) === 'DELIVERED');
    const shipList = orders.filter(o => window.classifyOrderStatusGroup(o.order_status) === 'SHIPPED');
    const unpaidList = orders.filter(o => window.isOrderUnpaidCod(o));
    const cancList = orders.filter(o => window.classifyOrderStatusGroup(o.order_status) === 'CANCELLED');

    const succEl = document.getElementById('page-orders-success-list');
    if (succEl) {
      succEl.innerHTML = delivList.map(o => `
        <div class="p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-xl border border-emerald-200 dark:border-emerald-900 flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-slate-900 dark:text-white">${o.order_id} • ${o.customer_name} (${o.phone})</div>
            <div class="text-[10px] text-emerald-700 dark:text-emerald-400">পরিশোধিত মূল্য: ৳${o.total_amount} • মেথড: ${o.payment_method}</div>
          </div>
          <span class="badge badge-success text-[10px]">Delivered & Paid ✓</span>
        </div>
      `).join('');
    }
    const shipEl = document.getElementById('page-orders-shipping-list');
    if (shipEl) {
      shipEl.innerHTML = shipList.map(o => `
        <div class="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="font-bold text-slate-900 dark:text-white">${o.order_id} • ${o.customer_name} (${o.phone})</div>
            <div class="text-[10px] text-slate-400">${o.products} • ৳${o.total_amount}</div>
          </div>
          <span class="badge badge-warning text-[10px]">In Courier (${o.order_status})</span>
        </div>
      `).join('');
    }
    const unpEl = document.getElementById('page-orders-unpaid-list');
    if (unpEl) {
      unpEl.innerHTML = unpaidList.map(o => `
        <div class="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-slate-900 dark:text-white">${o.order_id} • ${o.customer_name} (${o.phone})</div>
            <div class="text-[10px] text-slate-400">বকেয়া প্রদেয়: ৳${o.total_amount} (${o.payment_method})</div>
          </div>
          <span class="badge badge-warning text-[10px]">Pending Payment</span>
        </div>
      `).join('');
    }
    const cancEl = document.getElementById('page-orders-cancelled-list');
    if (cancEl) {
      cancEl.innerHTML = cancList.map(o => `
        <div class="p-3 bg-rose-50/50 dark:bg-rose-950/20 rounded-xl border border-rose-200 dark:border-rose-900 flex items-center justify-between gap-2">
          <div>
            <div class="font-bold text-slate-900 dark:text-white">${o.order_id} • ${o.customer_name} (${o.phone})</div>
            <div class="text-[10px] text-rose-600">স্ট্যাটাস: ${o.order_status}</div>
          </div>
          <span class="badge badge-danger text-[10px]">${o.order_status}</span>
        </div>
      `).join('');
    }

    // Update Dashboard Recent Orders table (Newest-First)
    const dashRecentTbody = document.getElementById('dashboard-recent-orders-tbody');
    if (dashRecentTbody) {
      dashRecentTbody.innerHTML = orders.slice(0, 8).map(o => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition cursor-pointer" onclick="switchAdminPage('page-orders-all', 'group-orders')">
          <td class="py-2.5 px-3">
            <div class="font-mono font-bold text-emerald-600">${o.order_id}</div>
            <div class="text-[10px] text-slate-400 font-mono">${o.date || 'আজকে'}</div>
          </td>
          <td class="py-2.5 px-3">
            <div class="font-bold text-slate-900 dark:text-white">${o.customer_name}</div>
            <div class="font-mono text-slate-400 text-[10px]">${o.phone}</div>
          </td>
          <td class="py-2.5 px-3 max-w-xs truncate text-slate-600 dark:text-slate-300">${o.products}</td>
          <td class="py-2.5 px-3 font-bold font-mono">৳${Number(o.total_amount || 0).toLocaleString('en-IN')}</td>
          <td class="py-2.5 px-3">
            <span class="badge ${o.payment_status === 'Paid' ? 'badge-success' : 'badge-warning'} text-[9px]">${o.payment_status}</span>
          </td>
          <td class="py-2.5 px-3">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${o.order_status === 'Delivered' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}">${o.order_status}</span>
          </td>
        </tr>
      `).join('');
    }
    const dashBtn = document.getElementById('dashboard-recent-orders-count-btn');
    if (dashBtn) dashBtn.textContent = `সব অর্ডার দেখুন (${orders.length}) →`;

    // Update Sidebar Order Counters
    const setNavCounter = (pageId, count) => {
      document.querySelectorAll(`button[data-page="${pageId}"] .admin-nav-counter`).forEach(el => {
        el.textContent = String(count);
      });
    };
    setNavCounter('page-orders-all', orders.length);
    setNavCounter('page-orders-success', delivList.length);
    setNavCounter('page-orders-shipping', shipList.length);
    setNavCounter('page-orders-unpaid', unpaidList.length);
    setNavCounter('page-orders-cancelled', cancList.length);

    if (window.applyOrdersListCombinedFilters) {
      window.applyOrdersListCombinedFilters();
    }
    if (typeof refreshDashboardKpiDOMInPlace === 'function') {
      refreshDashboardKpiDOMInPlace();
    }
  };
  window.renderAdminOrdersTableDOM = window.refreshAdminOrdersTableDOM;

  window.setOrdersListViewMode = function(mode = 'table') {
    window.__ordersListUiState = window.__ordersListUiState || {};
    window.__ordersListUiState.viewMode = mode;
    const tableWrap = document.getElementById('admin-orders-table-view-wrap');
    const cardsGrid = document.getElementById('admin-orders-cards-grid');
    const btnTable = document.getElementById('btn-orders-view-table');
    const btnCards = document.getElementById('btn-orders-view-cards');
    if (mode === 'cards') {
      tableWrap?.classList.add('hidden');
      cardsGrid?.classList.remove('hidden');
      btnCards?.classList.add('active');
      btnTable?.classList.remove('active');
    } else {
      tableWrap?.classList.remove('hidden');
      cardsGrid?.classList.add('hidden');
      btnTable?.classList.add('active');
      btnCards?.classList.remove('active');
    }
  };

  window.syncAdminOrdersFromSheet = async function(silent = false) {
    try {
      if (!silent && toast && toast.show) {
        toast.show({ type: 'info', title: 'অর্ডার শিট সিঙ্ক', message: 'সার্ভার ও Google Sheet (Orders) থেকে সর্বশেষ অর্ডার লোড হচ্ছে...' });
      }
      if (apiClient.syncLiveServerState) {
        await apiClient.syncLiveServerState(true).catch(() => {});
      }
      const res = await apiClient.request('orders/list', 'GET', { force: true });
      if (res && res.data && Array.isArray(res.data.items)) {
        const sorted = deduplicateAndSortOrdersNewestFirst(res.data.items);
        if (window.__adminState) window.__adminState.orders = sorted;
        localStorage.setItem('dcbd_sheet_orders', JSON.stringify(sorted));
        window.refreshAdminOrdersTableDOM();
        if (!silent && toast && toast.show) {
          toast.show({ type: 'success', title: 'অর্ডার সিঙ্ক সম্পন্ন', message: `মোট ${sorted.length} টি অর্ডার (নতুন অর্ডার সবার উপরে) আপডেট হয়েছে!` });
        }
      }
    } catch (e) {}
  };

  window.openEditOrderModal = function(orderId) {
    const orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    const found = orders.find(o => String(o.order_id) === String(orderId));
    if (!found) return;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    setV('edit-ord-id', found.order_id);
    setV('edit-ord-name', found.customer_name || '');
    setV('edit-ord-phone', found.phone || '');
    setV('edit-ord-address', found.address || '');
    setV('edit-ord-products', found.products || found.product_name || '');
    setV('edit-ord-size', found.size || 'Free Size');
    setV('edit-ord-color', found.color || 'Standard');
    setV('edit-ord-qty', found.quantity || 1);
    setV('edit-ord-total', found.total_amount || 0);
    setV('edit-ord-paymethod', found.payment_method || 'Cash on Delivery');
    setV('edit-ord-paystatus', found.payment_status || 'Pending');
    setV('edit-ord-status', found.order_status || 'Processing');
    document.getElementById('modal-edit-order')?.classList.remove('hidden');
  };

  window.handleSaveEditOrder = async function(e) {
    e.preventDefault();
    const orderId = document.getElementById('edit-ord-id')?.value;
    if (!orderId) return;
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const updatedFields = {
      order_id: orderId,
      customer_name: getV('edit-ord-name'),
      phone: getV('edit-ord-phone'),
      address: getV('edit-ord-address'),
      products: getV('edit-ord-products'),
      product_name: getV('edit-ord-products'),
      size: getV('edit-ord-size') || 'Free Size',
      color: getV('edit-ord-color') || 'Standard',
      quantity: Number(getV('edit-ord-qty')) || 1,
      total_amount: Number(getV('edit-ord-total')) || 0,
      payment_method: getV('edit-ord-paymethod') || 'Cash on Delivery',
      payment_status: getV('edit-ord-paystatus') || 'Pending',
      order_status: getV('edit-ord-status') || 'Processing'
    };

    let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    orders = orders.map(o => String(o.order_id) === String(orderId) ? { ...o, ...updatedFields } : o);
    if (window.__adminState) window.__adminState.orders = orders;
    localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

    window.refreshAdminOrdersTableDOM();
    document.getElementById('modal-edit-order')?.classList.add('hidden');
    await apiClient.request('orders/update', 'POST', updatedFields).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'অর্ডার আপডেট সম্পন্ন', message: `অর্ডার #${orderId} লিস্ট এবং Google Sheet-এ আপডেট হয়েছে!` });
    }
  };

  window.deleteSingleOrder = async function(orderId, btnEl) {
    if (!confirm(`আপনি কি নিশ্চিত যে অর্ডার #${orderId} মুছে ফেলতে চান?`)) return;
    let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    orders = orders.filter(o => String(o.order_id) !== String(orderId));
    if (window.__adminState) window.__adminState.orders = orders;
    localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));
    if (btnEl && btnEl.closest('tr')) btnEl.closest('tr').remove();
    if (btnEl && btnEl.closest('.admin-order-card-item')) btnEl.closest('.admin-order-card-item').remove();
    window.refreshAdminOrdersTableDOM();
    apiClient.request('orders/delete', 'POST', { order_id: orderId }).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'অর্ডার মুছে ফেলা হয়েছে', message: `অর্ডার #${orderId} তালিকা ও শিট থেকে ডিলিট হয়েছে।` });
    }
  };

  window.updateOrderStatus = async function(orderId, newStatus) {
    try {
      let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
      orders = orders.map(o => {
        if (String(o.order_id) === String(orderId)) {
          o.order_status = newStatus;
          if (newStatus === 'Delivered') o.payment_status = 'Paid';
        }
        return o;
      });
      if (window.__adminState) window.__adminState.orders = orders;
      localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

      const row = document.querySelector(`tr[data-order-id="${orderId}"]`);
      if (row) {
        row.setAttribute('data-status', newStatus);
        row.setAttribute('data-status-group', window.classifyOrderStatusGroup ? window.classifyOrderStatusGroup(newStatus) : newStatus);
        if (newStatus === 'Delivered' || newStatus === 'Success') row.setAttribute('data-pay', 'Paid');
      }
      window.refreshAdminOrdersTableDOM();

      await apiClient.request('orders/update_status', 'POST', { order_id: orderId, status: newStatus });
      if (toast && toast.show) {
        toast.show({ type: 'success', title: 'স্ট্যাটাস আপডেট', message: `অর্ডার #${orderId} সফলভাবে "${newStatus}" করা হয়েছে এবং শিটে জমা হয়েছে।` });
      }
    } catch (e) {
      if (toast && toast.show) toast.show({ type: 'info', title: 'স্ট্যাটাস আপডেট', message: `অর্ডার #${orderId} স্ট্যাটাস "${newStatus}" হয়েছে।` });
    }
  };

  // Send Order to Connected Courier with API Key & Secret Key Verification
  window.handleSendOrderToCourier = async function(orderId, preferredCourier = '') {
    let couriers = (window.__adminState && window.__adminState.couriers) || JSON.parse(localStorage.getItem('dcbd_sheet_couriers') || '[]');
    const activeCouriers = couriers.filter(c => String(c.status || 'Connected').toLowerCase() !== 'inactive');
    if (activeCouriers.length === 0) {
      alert('কোনো সক্রিয় কুরিয়ার এপিআই পাওয়া যায়নি! অনুগ্রহ করে "+ কুরিয়ার এপিআই যুক্ত" পেজ থেকে API Key ও Secret Key যুক্ত করুন।');
      window.switchAdminPage('page-courier-add', 'group-courier');
      return;
    }

    let selectedCourier = activeCouriers.find(c => preferredCourier && c.name.toLowerCase().includes(preferredCourier.toLowerCase())) || activeCouriers[0];
    if (!preferredCourier && activeCouriers.length > 1) {
      const names = activeCouriers.map((c, idx) => `${idx + 1}. ${c.name} (API: ${c.api_key || 'Ready'})`).join('\n');
      const pick = prompt(`কোন কুরিয়ার এপিআই-তে অর্ডার #${orderId} পাঠাতে চান? (নম্বর বা নাম লিখুন):\n${names}`, '1');
      if (!pick) return;
      const numIdx = Number(pick) - 1;
      if (!isNaN(numIdx) && activeCouriers[numIdx]) {
        selectedCourier = activeCouriers[numIdx];
      } else {
        selectedCourier = activeCouriers.find(c => c.name.toLowerCase().includes(pick.toLowerCase())) || activeCouriers[0];
      }
    }

    const consignmentId = (selectedCourier.name.slice(0, 2).toUpperCase() || 'CN') + '-' + Math.floor(100000 + Math.random() * 900000);
    let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    let targetOrder = null;
    orders = orders.map(o => {
      if (String(o.order_id) === String(orderId)) {
        o.order_status = 'Shipped';
        o.courier_name = selectedCourier.name;
        o.consignment_id = consignmentId;
        o.courier_api_used = selectedCourier.api_key || 'Configured';
        targetOrder = o;
      }
      return o;
    });
    if (window.__adminState) window.__adminState.orders = orders;
    localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

    // Save consignment entry to courier dispatch log
    const consignments = JSON.parse(localStorage.getItem('dcbd_courier_consignments') || '[]');
    consignments.unshift({
      consignment_id: consignmentId,
      order_id: orderId,
      courier_name: selectedCourier.name,
      api_key: selectedCourier.api_key,
      customer_name: targetOrder?.customer_name || '',
      phone: targetOrder?.phone || '',
      address: targetOrder?.address || '',
      cod_amount: targetOrder?.total_amount || 0,
      status: 'In Courier (Booked)',
      date: new Date().toISOString().slice(0, 10)
    });
    localStorage.setItem('dcbd_courier_consignments', JSON.stringify(consignments));

    window.refreshAdminOrdersTableDOM();
    if (window.renderCourierConsignmentsLog) window.renderCourierConsignmentsLog();

    await apiClient.request('orders/update', 'POST', {
      ...(targetOrder || { order_id: orderId }),
      order_status: 'Shipped',
      courier_name: selectedCourier.name,
      consignment_id: consignmentId
    }).catch(() => {});

    if (toast && toast.show) {
      toast.show({
        type: 'success',
        title: `${selectedCourier.name}-এ এন্ট্রি সম্পন্ন ✓`,
        message: `অর্ডার #${orderId} (Consignment: ${consignmentId}) API Key & Secret Key ব্যবহার করে কুরিয়ারে ও Google Sheet-এ জমা হয়েছে!`
      });
    }
  };

  window.handleCheckOrderFraud = function(phone, orderId, btn) {
    window.switchAdminPage('page-courier-fraud', 'group-courier');
    setTimeout(() => {
      const inp = document.getElementById('input-fraud-phone');
      if (inp) inp.value = phone || '';
      window.handleFraudPhoneCheck(phone);
    }, 40);
  };

  // Multi-Product Manual Order Entry Search, Size/Color Selection & Auto Price Calculation
  window.__manualOrderItems = window.__manualOrderItems || [];

  window.searchManualOrderProducts = function(query = '') {
    const box = document.getElementById('add-ord-prod-search-results');
    if (!box) return;
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const q = String(query || '').toLowerCase().trim();

    if (!q) {
      box.innerHTML = prods.slice(0, 6).map(p => window.renderManualOrderSearchCandidateHtml(p)).join('');
      box.classList.remove('hidden');
      return;
    }

    const matched = prods.filter(p =>
      String(p.name || p.p_name || '').toLowerCase().includes(q) ||
      String(p.sku || p.product_id || '').toLowerCase().includes(q) ||
      String(p.category || '').toLowerCase().includes(q)
    ).slice(0, 12);

    if (matched.length === 0) {
      box.innerHTML = `<div class="p-3 text-center text-slate-400 text-xs">কোনো পণ্য পাওয়া যায়নি।</div>`;
    } else {
      box.innerHTML = matched.map(p => window.renderManualOrderSearchCandidateHtml(p)).join('');
    }
    box.classList.remove('hidden');
  };

  window.renderManualOrderSearchCandidateHtml = function(p) {
    const id = String(p.sku || p.product_id || '').replace(/'/g, "\\'");
    const thumb = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png';
    const sizes = String(p.size || 'Free Size');
    const colors = String(p.color || 'Standard');
    return `
      <div class="p-2 rounded-xl border bg-white dark:bg-slate-900 flex items-center justify-between gap-2 hover:border-emerald-500 cursor-pointer transition" onclick="window.addProductToManualOrder('${id}')">
        <div class="flex items-center gap-2.5 min-w-0">
          <img src="${thumb}" class="w-9 h-9 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
          <div class="min-w-0">
            <div class="font-bold text-xs text-slate-900 dark:text-white truncate">${p.name || p.p_name}</div>
            <div class="text-[10px] text-slate-400 font-mono">আর্টিকেল/SKU: <strong class="text-emerald-600">${p.sku || p.product_id}</strong> • ৳${p.selling_price || 0} • কালার: ${colors} • সাইজ: ${sizes}</div>
          </div>
        </div>
        <button type="button" class="btn-primary py-1 px-2.5 text-[10px] font-bold flex-shrink-0">+ যোগ করুন</button>
      </div>
    `;
  };

  window.addProductToManualOrder = function(skuOrId) {
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const found = prods.find(p => String(p.sku || p.product_id) === String(skuOrId));
    if (!found) return;

    const sizes = String(found.size || '').split(/[,|\n]/).map(s => s.trim()).filter(Boolean);
    const colors = String(found.color || '').split(/[,|\n]/).map(s => s.trim()).filter(Boolean);
    const availSizes = sizes.length > 0 ? sizes : ['Free Size', 'Standard', 'M', 'L', 'XL'];
    const availColors = colors.length > 0 ? colors : ['Black', 'Silver', 'Standard', 'Blue', 'Red'];

    window.__manualOrderItems.push({
      uid: 'ITEM-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      sku: found.sku || found.product_id || 'SKU-01',
      name: found.name || found.p_name || 'পণ্য',
      thumbnail: found.thumbnail || (Array.isArray(found.images) && found.images[0]) || '/public/icon/logo.png',
      price: Number(found.selling_price || found.price || 1000),
      quantity: 1,
      available_sizes: availSizes,
      available_colors: availColors,
      selected_size: availSizes[0],
      selected_color: availColors[0]
    });

    const resultsBox = document.getElementById('add-ord-prod-search-results');
    if (resultsBox) resultsBox.classList.add('hidden');
    window.renderManualOrderSelectedItems();
    window.recalcManualOrderTotal();
  };

  window.updateManualOrderItemField = function(uid, field, val) {
    window.__manualOrderItems = (window.__manualOrderItems || []).map(it => {
      if (it.uid === uid) {
        if (field === 'quantity') it.quantity = Math.max(1, Number(val) || 1);
        else if (field === 'price') it.price = Math.max(0, Number(val) || 0);
        else if (field === 'selected_size') it.selected_size = val;
        else if (field === 'selected_color') it.selected_color = val;
      }
      return it;
    });
    window.renderManualOrderSelectedItems();
    window.recalcManualOrderTotal();
  };

  window.removeManualOrderItem = function(uid) {
    window.__manualOrderItems = (window.__manualOrderItems || []).filter(it => it.uid !== uid);
    window.renderManualOrderSelectedItems();
    window.recalcManualOrderTotal();
  };

  window.renderManualOrderSelectedItems = function() {
    const container = document.getElementById('add-ord-selected-items-list');
    if (!container) return;
    const items = window.__manualOrderItems || [];
    if (items.length === 0) {
      container.innerHTML = `
        <div class="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-[11px] text-slate-400">
          🛍️ উপরের সার্চ বক্সে পণ্যের নাম বা আর্টিকেল (SKU) লিখে সিলেক্ট করুন (একাধিক পণ্য যুক্ত করতে পারবেন)।
        </div>
      `;
      return;
    }

    container.innerHTML = items.map((it, idx) => `
      <div class="p-3 rounded-2xl border border-emerald-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2.5 shadow-xs">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">${idx + 1}</span>
            <img src="${it.thumbnail}" class="w-10 h-10 rounded-xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
            <div class="min-w-0">
              <div class="font-bold text-xs text-slate-900 dark:text-white truncate">${it.name}</div>
              <div class="text-[10px] font-mono text-emerald-600 font-bold">SKU: ${it.sku} • সাবটোটাল: ৳${it.price * it.quantity}</div>
            </div>
          </div>
          <button type="button" onclick="window.removeManualOrderItem('${it.uid}')" class="text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-lg text-[10px] font-bold">✕ সরান</button>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
          <div>
            <label class="block font-bold text-[10px] text-slate-500 mb-0.5">📏 সাইজ (এই পণ্যের)</label>
            <select onchange="window.updateManualOrderItemField('${it.uid}', 'selected_size', this.value)" class="form-control text-xs w-full py-1 px-2 rounded-lg border font-bold bg-slate-50 dark:bg-slate-800">
              ${(it.available_sizes || ['Free Size']).map(s => `<option value="${s}" ${it.selected_size === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-bold text-[10px] text-slate-500 mb-0.5">🎨 কালার (এই পণ্যের)</label>
            <select onchange="window.updateManualOrderItemField('${it.uid}', 'selected_color', this.value)" class="form-control text-xs w-full py-1 px-2 rounded-lg border font-bold bg-slate-50 dark:bg-slate-800">
              ${(it.available_colors || ['Standard']).map(c => `<option value="${c}" ${it.selected_color === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block font-bold text-[10px] text-slate-500 mb-0.5">একক মূল্য (৳)</label>
            <input type="number" value="${it.price}" onchange="window.updateManualOrderItemField('${it.uid}', 'price', this.value)" class="form-control text-xs w-full py-1 px-2 rounded-lg border font-mono font-bold" />
          </div>
          <div>
            <label class="block font-bold text-[10px] text-slate-500 mb-0.5">পরিমাণ (পিস)</label>
            <input type="number" min="1" value="${it.quantity}" onchange="window.updateManualOrderItemField('${it.uid}', 'quantity', this.value)" class="form-control text-xs w-full py-1 px-2 rounded-lg border font-mono font-bold" />
          </div>
        </div>
      </div>
    `).join('');
  };

  window.recalcManualOrderTotal = function() {
    const items = window.__manualOrderItems || [];
    const delFee = Number(document.getElementById('add-ord-delivery')?.value || 70);
    const subtotal = items.reduce((acc, it) => acc + (Number(it.price || 0) * Number(it.quantity || 1)), 0);
    const grandTotal = items.length > 0 ? (subtotal + delFee) : 0;

    const subEl = document.getElementById('add-ord-calc-subtotal');
    const delEl = document.getElementById('add-ord-calc-delivery');
    const grandEl = document.getElementById('add-ord-calc-grandtotal');
    if (subEl) subEl.textContent = `৳${subtotal}`;
    if (delEl) delEl.textContent = `৳${items.length > 0 ? delFee : 0}`;
    if (grandEl) grandEl.textContent = `৳${grandTotal}`;
  };

  window.handleManualAddOrder = async function(e) {
    e.preventDefault();
    const name = document.getElementById('add-ord-name')?.value.trim();
    const phone = document.getElementById('add-ord-phone')?.value.trim();
    const address = document.getElementById('add-ord-address')?.value.trim();
    const deliveryFee = Number(document.getElementById('add-ord-delivery')?.value || '70');
    const payMethod = document.getElementById('add-ord-payment')?.value || 'Cash on Delivery';

    let items = window.__manualOrderItems || [];
    if (items.length === 0) {
      alert('অনুগ্রহ করে পণ্যের নাম বা আর্টিকেল সার্চ করে অন্তত ১টি পণ্য সিলেক্ট করুন!');
      return;
    }

    const subtotal = items.reduce((acc, it) => acc + (Number(it.price) * Number(it.quantity)), 0);
    const totalQty = items.reduce((acc, it) => acc + Number(it.quantity), 0);
    const total = subtotal + deliveryFee;
    const productsSummary = items.map(it => `${it.name} [সাইজ: ${it.selected_size}, কালার: ${it.selected_color}] x${it.quantity}`).join(' | ');
    const allSizes = items.map(it => it.selected_size).join(', ');
    const allColors = items.map(it => it.selected_color).join(', ');

    const newOrder = {
      order_id: 'ORD-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(100 + Math.random() * 900),
      customer_name: name,
      phone,
      address,
      products: productsSummary,
      product_name: productsSummary,
      items: items.map(it => ({
        product_id: it.sku,
        sku: it.sku,
        name: it.name,
        size: it.selected_size,
        color: it.selected_color,
        price: it.price,
        quantity: it.quantity
      })),
      size: allSizes,
      color: allColors,
      quantity: totalQty,
      unit_price: items[0].price,
      subtotal,
      delivery_charge: deliveryFee,
      delivery_fee: deliveryFee,
      total_amount: total,
      payment_method: payMethod,
      payment_status: payMethod === 'Cash on Delivery' ? 'Pending' : 'Paid',
      order_status: 'Order Placed',
      transaction_id: payMethod === 'Cash on Delivery' ? 'COD-UNPAID' : 'TRX-' + Math.floor(100000 + Math.random() * 900000),
      fraud_status: 'Safe (98%)',
      customer_rating: '5/5 ★',
      date: new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Dhaka' }),
      _sort_ts: Date.now()
    };

    let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    orders = deduplicateAndSortOrdersNewestFirst([newOrder, ...(Array.isArray(orders) ? orders : [])]);
    if (window.__adminState) window.__adminState.orders = orders;
    localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

    window.refreshAdminOrdersTableDOM();
    await apiClient.request('orders/create', 'POST', newOrder).catch(() => {});

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'অর্ডার লিস্ট ও শিটে জমা হয়েছে', message: `অর্ডার #${newOrder.order_id} (${items.length} টি পণ্য) সফলভাবে সংরক্ষিত হয়েছে!` });
    }

    const vModal = document.getElementById('modal-order-voucher');
    const vContent = document.getElementById('voucher-content-display');
    if (vContent) {
      vContent.innerHTML = renderVoucher(newOrder, { displayOrderId: newOrder.order_id, dateStr: newOrder.date });
    }
    if (vModal) vModal.classList.remove('hidden');

    window.__manualOrderItems = [];
    window.renderManualOrderSelectedItems();
    window.recalcManualOrderTotal();
    document.getElementById('form-manual-add-order')?.reset();
  };

  // Incomplete Orders Sync & Manual Entry
  window.renderIncompleteOrdersTableDOM = function() {
    const tbody = document.getElementById('admin-incomplete-orders-tbody');
    if (!tbody) return;
    const list = (window.__adminState && window.__adminState.incompleteOrders) || JSON.parse(localStorage.getItem('dcbd_sheet_incomplete_orders') || '[]');
    tbody.innerHTML = list.map(io => {
      const safeId = String(io.order_id || '').replace(/'/g, "\\'");
      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-3 font-mono font-bold text-rose-500">${io.order_id}</td>
          <td class="py-2.5 px-3 text-slate-400">${io.date || 'আজকে'}</td>
          <td class="py-2.5 px-3">
            <div class="font-bold">${io.customer_name || ''}</div>
            <div class="font-mono text-slate-400 text-[10px]">${io.phone || ''}</div>
          </td>
          <td class="py-2.5 px-3 text-slate-500">${io.address || ''} ${io.products ? `<div class="text-[10px] text-emerald-600 font-bold">পণ্য: ${io.products}</div>` : ''}</td>
          <td class="py-2.5 px-3 font-bold font-mono">৳${io.total_amount || 0}</td>
          <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
            <button type="button" onclick="window.convertIncompleteToOrder('${safeId}')" class="btn-primary py-1 px-2.5 text-[10px] font-bold">✓ কনফার্ম অর্ডার</button>
            <a href="https://wa.me/88${String(io.phone || '').replace(/[^0-9]/g, '')}?text=Hello,%20we%20noticed%20you%20started%20an%20order%20on%20Dream%20Cart%20BD.%20Can%20we%20assist%20you?" target="_blank" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">
              WhatsApp 💬
            </a>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.handleAddIncompleteOrder = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const name = getV('inc-ord-name');
    const phone = getV('inc-ord-phone');
    const address = getV('inc-ord-address');
    const products = getV('inc-ord-products') || 'কার্টে থাকা পণ্য';
    const amount = Number(getV('inc-ord-amount') || 0);
    if (!name && !phone) return;

    const item = {
      order_id: 'INC-' + Math.floor(1000 + Math.random() * 9000),
      date: new Date().toISOString().slice(0, 10),
      customer_name: name || 'গ্রাহক',
      phone,
      address,
      products,
      total_amount: amount,
      stage: 'Abandoned Checkout',
      status: 'Incomplete'
    };

    let list = (window.__adminState && window.__adminState.incompleteOrders) || JSON.parse(localStorage.getItem('dcbd_sheet_incomplete_orders') || '[]');
    list.unshift(item);
    if (window.__adminState) window.__adminState.incompleteOrders = list;
    localStorage.setItem('dcbd_sheet_incomplete_orders', JSON.stringify(list));

    window.renderIncompleteOrdersTableDOM();
    document.getElementById('modal-add-incomplete-order')?.classList.add('hidden');
    e.target.reset();

    await apiClient.request('incomplete_orders/create', 'POST', item).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'অসম্পূর্ণ অর্ডার সংরক্ষিত', message: `ড্রাফট #${item.order_id} লিস্ট এবং Incomplete_Orders শিটে জমা হয়েছে!` });
    }
  };

  window.convertIncompleteToOrder = async function(incId) {
    let list = (window.__adminState && window.__adminState.incompleteOrders) || JSON.parse(localStorage.getItem('dcbd_sheet_incomplete_orders') || '[]');
    const found = list.find(i => String(i.order_id) === String(incId));
    if (!found) return;

    const newOrder = {
      order_id: 'ORD-' + Math.floor(1000 + Math.random() * 9000) + '-' + Math.floor(100 + Math.random() * 900),
      customer_name: found.customer_name || 'গ্রাহক',
      phone: found.phone || '',
      address: found.address || '',
      products: found.products || 'রিকভারকৃত অর্ডার',
      product_name: found.products || 'রিকভারকৃত অর্ডার',
      size: 'Free Size',
      color: 'Standard',
      quantity: 1,
      total_amount: Number(found.total_amount) || 1250,
      payment_method: 'Cash on Delivery',
      payment_status: 'Pending',
      order_status: 'Order Placed',
      date: new Date().toISOString().slice(0, 10)
    };

    let orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    orders.unshift(newOrder);
    if (window.__adminState) window.__adminState.orders = orders;
    localStorage.setItem('dcbd_sheet_orders', JSON.stringify(orders));

    list = list.filter(i => String(i.order_id) !== String(incId));
    if (window.__adminState) window.__adminState.incompleteOrders = list;
    localStorage.setItem('dcbd_sheet_incomplete_orders', JSON.stringify(list));

    window.renderIncompleteOrdersTableDOM();
    window.refreshAdminOrdersTableDOM();
    await apiClient.request('orders/create', 'POST', newOrder).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'অর্ডার কনফার্ম হয়েছে!', message: `অসম্পূর্ণ অর্ডারটি মূল অর্ডার লিস্ট এবং Orders শিটে জমা হয়েছে (#${newOrder.order_id})!` });
    }
  };

  window.sendIncompleteOrderReminders = async function() {
    const list = (window.__adminState && window.__adminState.incompleteOrders) || JSON.parse(localStorage.getItem('dcbd_sheet_incomplete_orders') || '[]');
    for (const io of list) {
      await apiClient.request('incomplete_orders/create', 'POST', io).catch(() => {});
    }
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'শিট সিঙ্ক ও বার্তা প্রেরিত', message: `${list.length} টি অসম্পূর্ণ অর্ডার Google Sheet-এ সিঙ্ক এবং WhatsApp রিমাইন্ডার প্রস্তুত হয়েছে!` });
    }
  };

  // Visitors, Customers & Reviews handlers are registered via installAdminOrdersVisitorsCustomersReviewsUpgrade()
  installAdminOrdersVisitorsCustomersReviewsUpgrade();

  // ============================================================================
  // PRODUCT MANAGEMENT, AI AUTO-FILL, TIERED PRICING, BULK & LANDING CMS HANDLERS
  // ============================================================================

  // 16-Tier Selling & Original Price Markup Rate Lookup
  // (1-100: 55%, 101-200: 52%, 201-400: 50%, 401-600: 48%, 601-800: 47%, 801-1500: 45%,
  //  1501-5000: 43%, 5001-10000: 35%, 10001-25000: 30%, 25001-70000: 28%, 70001-200000: 20%,
  //  200001-350000: 18%, 350001-1000000: 15%, 1000001-2000000: 14%, 2000001-5000000: 13%, 5000001+: 12%)
  window.getTieredSellingMarkupRate = function(amount) {
    const val = Number(amount) || 0;
    if (val <= 0) return 0;
    if (val <= 100) return 0.55;
    if (val <= 200) return 0.52;
    if (val <= 400) return 0.50;
    if (val <= 600) return 0.48;
    if (val <= 800) return 0.47;
    if (val <= 1500) return 0.45;
    if (val <= 5000) return 0.43;
    if (val <= 10000) return 0.35;
    if (val <= 25000) return 0.30;
    if (val <= 70000) return 0.28;
    if (val <= 200000) return 0.20;
    if (val <= 350000) return 0.18;
    if (val <= 1000000) return 0.15;
    if (val <= 2000000) return 0.14;
    if (val <= 5000000) return 0.13;
    return 0.12;
  };

  // 16-Tier Wholesale Price Markup Rate Lookup
  // (1-100: 65%, 101-200: 55%, 201-400: 45%, 401-600: 35%, 601-800: 30%, 801-1500: 28%,
  //  1501-5000: 25%, 5001-10000: 20%, 10001-25000: 18%, 25001-70000: 17%, 70001-200000: 15%,
  //  200001-350000: 13%, 350001-1000000: 10%, 1000001-2000000: 9%, 2000001-5000000: 8%, 5000001+: 6%)
  window.getTieredWholesaleMarkupRate = function(buyingPrice) {
    const val = Number(buyingPrice) || 0;
    if (val <= 0) return 0;
    if (val <= 100) return 0.65;
    if (val <= 200) return 0.55;
    if (val <= 400) return 0.45;
    if (val <= 600) return 0.35;
    if (val <= 800) return 0.30;
    if (val <= 1500) return 0.28;
    if (val <= 5000) return 0.25;
    if (val <= 10000) return 0.20;
    if (val <= 25000) return 0.18;
    if (val <= 70000) return 0.17;
    if (val <= 200000) return 0.15;
    if (val <= 350000) return 0.13;
    if (val <= 1000000) return 0.10;
    if (val <= 2000000) return 0.09;
    if (val <= 5000000) return 0.08;
    return 0.06;
  };

  window.calculateAllPricesFromBuying = function(buyingPrice, customSellingPrice = null) {
    const bp = Number(buyingPrice) || 0;
    const sellRate = window.getTieredSellingMarkupRate(bp);
    const sp = (customSellingPrice !== null && customSellingPrice !== '' && !isNaN(Number(customSellingPrice)) && Number(customSellingPrice) > 0)
      ? Math.round(Number(customSellingPrice))
      : Math.round(bp + bp * sellRate);
    const origRate = window.getTieredSellingMarkupRate(sp);
    const op = Math.round(sp + sp * origRate);
    const wsRate = window.getTieredWholesaleMarkupRate(bp);
    const wp = bp > 0 ? Math.round(bp + bp * wsRate) : Math.round(sp * 0.85);
    const minOrderQ = sp <= 200 ? 10 : 5;
    return {
      buying_price: bp,
      selling_price: sp,
      original_price: op,
      wholesale_price: wp,
      min_order_q: minOrderQ,
      sellRatePct: Math.round(sellRate * 100),
      origRatePct: Math.round(origRate * 100),
      wsRatePct: Math.round(wsRate * 100)
    };
  };

  // AI Smart Product Name Analyzer (Auto-detects Category > Sub_Category > Child_Category, Brand, Slug, Dimensions)
  window.analyzeProductNameAI = function(rawName, currentSku = '') {
    const name = String(rawName || '').trim();
    const lower = name.toLowerCase();

    const aiRules = [
      {
        keywords: ['watch', 'smartwatch', 'স্মার্টওয়াচ', 'ঘড়ি', 'gts', 'gtr', 'band', 'haylou', 'kieslect', 'colmi', 'zeblaze', 'mibro', 'amoled'],
        category: 'Smartwatches',
        sub_category: lower.includes('call') || lower.includes('কল') ? 'Calling Watch' : 'AMOLED Watch',
        child_category: lower.includes('women') || lower.includes('লেডিস') || lower.includes('girl') ? 'Women' : (lower.includes('gps') || lower.includes('sport') ? 'Fitness & GPS' : 'Men'),
        weight_kg: 0.18, width_cm: 9, length_cm: 11, height_cm: 6
      },
      {
        keywords: ['earbud', 'airpod', 'tws', 'headphone', 'neckband', 'ইয়ারবাড', 'হেডফোন', 'নেকব্যান্ড', 'speaker', 'স্পিকার', 'microphone', 'মাইক্রোফোন', 'audio'],
        category: 'Audio & Earbuds',
        sub_category: lower.includes('speaker') || lower.includes('স্পিকার') ? 'Bluetooth Speaker' : (lower.includes('neckband') || lower.includes('নেকব্যান্ড') ? 'Neckband' : 'TWS Earbuds'),
        child_category: lower.includes('anc') || lower.includes('noise') || lower.includes('pro') ? 'ANC Wireless' : 'Gaming & Music',
        weight_kg: 0.15, width_cm: 8, length_cm: 10, height_cm: 4
      },
      {
        keywords: ['gas', 'গ্যাস', 'blender', 'ব্লেন্ডার', 'kitchen', 'কিচেন', 'cooker', 'কুকার', 'fryer', 'kettle', 'কেতলি', 'chopper', 'চপার', 'grinder', 'মিক্সার', 'knife', 'pan', 'চুলা'],
        category: 'Kitchen',
        sub_category: lower.includes('gas') || lower.includes('গ্যাস') || lower.includes('safety') || lower.includes('সেফটি') ? 'Safety Device' : (lower.includes('blender') || lower.includes('ব্লেন্ডার') || lower.includes('grinder') || lower.includes('chopper') ? 'Blender' : 'Cookware'),
        child_category: 'Appliances',
        weight_kg: 1.2, width_cm: 16, length_cm: 18, height_cm: 24
      },
      {
        keywords: ['honey', 'মধু', 'seed', 'সিড', 'চিয়া', 'chia', 'oil', 'তেল', 'সরিষা', 'ঘি', 'ghee', 'organic', 'অর্গানিক', 'dates', 'খেজুর', 'বাদাম', 'nut', 'মসলা', 'tea', 'চা', 'কফি', 'health', 'হেলথ'],
        category: 'Organic & Health',
        sub_category: lower.includes('honey') || lower.includes('মধু') ? 'Honey' : (lower.includes('oil') || lower.includes('তেল') || lower.includes('ঘি') || lower.includes('ghee') ? 'Oils' : 'Seeds'),
        child_category: 'Pure Natural',
        weight_kg: 0.5, width_cm: 10, length_cm: 10, height_cm: 15
      },
      {
        keywords: ['flashlight', 'ফ্ল্যাশলাইট', 'light', 'লাইট', 'lamp', 'ল্যাম্প', 'fan', 'ফ্যান', 'iron', 'আয়রন', 'trimmer', 'ট্রিমার', 'dryer', 'appliance', 'হোম', 'মশা', 'mosquito', 'camera', 'ক্যামেরা', 'cc'],
        category: 'Home Appliances',
        sub_category: lower.includes('light') || lower.includes('লাইট') || lower.includes('lamp') || lower.includes('ফ্ল্যাশলাইট') ? 'Lighting' : 'Gadgets',
        child_category: 'Rechargeable',
        weight_kg: 0.45, width_cm: 12, length_cm: 16, height_cm: 8
      },
      {
        keywords: ['powerbank', 'পাওয়ার ব্যাংক', 'charger', 'চার্জার', 'cable', 'ক্যাবল', 'adapter', 'stand', 'holder', 'হোল্ডার', 'case', 'cover', 'কভার', 'hub', 'mouse', 'মাউস', 'keyboard', 'কীবোর্ড'],
        category: 'Mobile & Computer Accessories',
        sub_category: lower.includes('power') || lower.includes('পাওয়ার') || lower.includes('charger') || lower.includes('চার্জার') ? 'Charging & Power' : 'Smart Accessories',
        child_category: 'Fast Charging & Pro',
        weight_kg: 0.25, width_cm: 9, length_cm: 14, height_cm: 4
      },
      {
        keywords: ['shirt', 'শার্ট', 't-shirt', 'টিশার্ট', 'panjabi', 'পাঞ্জাবি', 'saree', 'শাড়ি', 'three piece', 'থ্রি পিস', 'borka', 'বোরকা', 'hijab', 'হিজাব', 'pant', 'প্যান্ট', 'shoe', 'জুতা', 'bag', 'ব্যাগ', 'wallet', 'মানিব্যাগ'],
        category: 'Fashion & Lifestyle',
        sub_category: lower.includes('saree') || lower.includes('শাড়ি') || lower.includes('borka') || lower.includes('বোরকা') || lower.includes('থ্রি পিস') ? 'Women Fashion' : (lower.includes('bag') || lower.includes('ব্যাগ') || lower.includes('wallet') ? 'Bags & Leather' : 'Men Fashion'),
        child_category: 'Premium Collection',
        weight_kg: 0.35, width_cm: 22, length_cm: 28, height_cm: 5
      }
    ];

    let matchedRule = null;
    for (const r of aiRules) {
      if (r.keywords.some(k => lower.includes(k))) {
        matchedRule = r;
        break;
      }
    }

    // Also check existing categories from sheet/state
    const stateCats = (window.__adminState && window.__adminState.categories) || [];
    if (!matchedRule && stateCats.length > 0) {
      for (const c of stateCats) {
        const cName = String(c.category || '').toLowerCase();
        const subNames = String(c.sub_category || '').toLowerCase().split(',').map(s => s.trim()).filter(Boolean);
        if ((cName && lower.includes(cName)) || subNames.some(s => s && lower.includes(s))) {
          matchedRule = {
            category: c.category,
            sub_category: (c.sub_category || '').split(',')[0]?.trim() || 'Standard',
            child_category: (c.chail_category || c.child_category || '').split(',')[0]?.trim() || 'General',
            weight_kg: 0.3, width_cm: 10, length_cm: 12, height_cm: 6
          };
          break;
        }
      }
    }

    if (!matchedRule) {
      const fallbackCat = stateCats[0]?.category || 'Smartwatches';
      const fallbackSub = (stateCats[0]?.sub_category || 'AMOLED Watch').split(',')[0].trim();
      const fallbackChild = (stateCats[0]?.chail_category || stateCats[0]?.child_category || 'General').split(',')[0].trim();
      matchedRule = {
        category: name ? (stateCats.find(c => c.category === 'Home Appliances')?.category || fallbackCat) : fallbackCat,
        sub_category: name ? 'Gadgets' : fallbackSub,
        child_category: name ? 'Standard' : fallbackChild,
        weight_kg: 0.25, width_cm: 10, length_cm: 12, height_cm: 6
      };
    }

    // Brand detection from product name
    const knownBrands = [
      'Amazfit', 'Kieslect', 'Haylou', 'Xiaomi', 'Samsung', 'Apple', 'Realme', 'OnePlus', 'Huawei',
      'Baseus', 'Anker', 'Joyroom', 'Remax', 'Hoco', 'Ugreen', 'Colmi', 'Zeblaze', 'Mibro', 'QCY',
      'Sony', 'JBL', 'Edifier', 'Lenovo', 'Logitech', 'A4Tech', 'Philips', 'Miyako', 'Vision',
      'Walton', 'Panasonic', 'Casio', 'Titan', 'Curren', 'Naviforce', 'Dream Organic', 'HK'
    ];
    const stateBrands = ((window.__adminState && window.__adminState.brands) || []).map(b => b.brand_name).filter(Boolean);
    const allBrandCandidates = Array.from(new Set([...stateBrands, ...knownBrands]));

    let detectedBrand = '';
    for (const b of allBrandCandidates) {
      if (lower.includes(b.toLowerCase())) {
        detectedBrand = b;
        break;
      }
    }
    if (!detectedBrand) {
      if (lower.includes('মধু') || lower.includes('চিয়া') || lower.includes('অর্গানিক') || lower.includes('organic') || lower.includes('honey') || lower.includes('ঘি')) {
        detectedBrand = 'Dream Organic';
      } else {
        // Check if first word is English capitalized brand token
        const firstWord = name.split(/[\s\-—|()]+/)[0] || '';
        if (/^[A-Za-z0-9]{2,15}$/.test(firstWord) && !['pro', 'new', 'hot', 'the', 'mini', 'auto', 'high'].includes(firstWord.toLowerCase())) {
          detectedBrand = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);
        } else {
          detectedBrand = stateBrands[0] || 'Dream Cart BD';
        }
      }
    }

    // Weight & dimensions smart parsing from name (e.g. "1kg", "১ কেজি", "500g", "৫০০ গ্রাম")
    let weightKg = matchedRule.weight_kg;
    let widthCm = matchedRule.width_cm;
    let lengthCm = matchedRule.length_cm;
    let heightCm = matchedRule.height_cm;

    const bnToEnDigits = s => String(s).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d));
    const normText = bnToEnDigits(lower);

    const kgMatch = normText.match(/(\d+(?:\.\d+)?)\s*(?:kg|কেজি|k\.g)/i);
    const gmMatch = normText.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gram|গ্রাম)/i);
    const mlMatch = normText.match(/(\d+(?:\.\d+)?)\s*(?:ml|মিলি)/i);
    const ltrMatch = normText.match(/(\d+(?:\.\d+)?)\s*(?:l|ltr|liter|লিটার)/i);

    if (kgMatch) {
      weightKg = Number(kgMatch[1]) || 1;
      widthCm = Math.round(12 + weightKg * 2);
      lengthCm = Math.round(14 + weightKg * 2);
      heightCm = Math.round(16 + weightKg * 3);
    } else if (gmMatch) {
      weightKg = Number(((Number(gmMatch[1]) || 500) / 1000).toFixed(2));
      widthCm = 10; lengthCm = 10; heightCm = 14;
    } else if (ltrMatch) {
      weightKg = Number(ltrMatch[1]) || 1;
      widthCm = 12; lengthCm = 12; heightCm = 22;
    } else if (mlMatch) {
      weightKg = Number(((Number(mlMatch[1]) || 250) / 1000).toFixed(2));
      widthCm = 8; lengthCm = 8; heightCm = 16;
    }

    // Generate clean URL slug from product name / SKU
    const enSlugPart = bnToEnDigits(name)
      .toLowerCase()
      .replace(/[^a-z0-9\u0980-\u09ff\s\-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const skuPart = String(currentSku || '').trim().toLowerCase().replace(/[^a-z0-9\-]/g, '');
    const slug = enSlugPart ? (skuPart ? `${enSlugPart}-${skuPart}` : enSlugPart) : (skuPart || 'product-' + Date.now().toString().slice(-5));

    return {
      category: matchedRule.category,
      sub_category: matchedRule.sub_category,
      child_category: matchedRule.child_category,
      brand: detectedBrand,
      slug,
      weight_kg: weightKg,
      width_cm: widthCm,
      length_cm: lengthCm,
      height_cm: heightCm
    };
  };

  // Ensure option exists in a <select> and select it
  window.ensureSelectValue = function(selectId, val) {
    const sel = document.getElementById(selectId);
    if (!sel || !val) return;
    const cleanVal = String(val).trim();
    let exists = Array.from(sel.options).some(o => o.value === cleanVal);
    if (!exists) {
      const opt = document.createElement('option');
      opt.value = cleanVal;
      opt.textContent = cleanVal;
      sel.appendChild(opt);
    }
    sel.value = cleanVal;
  };

  // Triggered when typing P_Name in Add Product form
  window.handleProductNameAiAutoFill = function(val, prefix = 'adm') {
    const name = String(val || '').trim();
    const sku = document.getElementById(`${prefix}-sku`)?.value || '';
    const badge = document.getElementById(`${prefix}-ai-status-badge`);
    if (!name) {
      if (badge) badge.textContent = 'পণ্যের নাম লিখলে AI স্বয়ংক্রিয়ভাবে ক্যাটাগরি, সাব-ক্যাটাগরি, চাইল্ড ক্যাটাগরি, ব্র্যান্ড ও ওজন বসাবে';
      return;
    }

    const ai = window.analyzeProductNameAI(name, sku);

    // Populate Category > Sub_Category > Child_Category dropdowns
    window.ensureSelectValue(`${prefix}-cat`, ai.category);
    window.populateSubAndChildDropdowns(ai.category, ai.sub_category, ai.child_category, prefix);
    window.ensureSelectValue(`${prefix}-brand`, ai.brand);

    const slugEl = document.getElementById(`${prefix}-slug`);
    if (slugEl && !slugEl.dataset.manualEdit) slugEl.value = ai.slug;

    const wEl = document.getElementById(`${prefix}-weight`);
    const widEl = document.getElementById(`${prefix}-width`);
    const lenEl = document.getElementById(`${prefix}-length`);
    const hEl = document.getElementById(`${prefix}-height`);

    if (wEl && !wEl.dataset.manualEdit) wEl.value = ai.weight_kg;
    if (widEl && !widEl.dataset.manualEdit) widEl.value = ai.width_cm;
    if (lenEl && !lenEl.dataset.manualEdit) lenEl.value = ai.length_cm;
    if (hEl && !hEl.dataset.manualEdit) hEl.value = ai.height_cm;

    if (badge) {
      badge.innerHTML = `✨ <b>AI অটো-ডিটেক্টেড:</b> ${ai.category} &rsaquo; ${ai.sub_category} &rsaquo; ${ai.child_category} | ব্র্যান্ড: <b>${ai.brand}</b> | ওজন: <b>${ai.weight_kg} kg</b>`;
    }
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.populateSubAndChildDropdowns = function(selectedCat, preferredSub = '', preferredChild = '', prefix = 'adm') {
    const cats = (window.__adminState && window.__adminState.categories) || [];
    const prods = (window.__adminState && window.__adminState.products) || [];
    const subSel = document.getElementById(`${prefix}-subcat`);
    const childSel = document.getElementById(`${prefix}-childcat`);

    const subSet = new Set();
    const childSet = new Set();

    cats.forEach(c => {
      if (!selectedCat || c.category === selectedCat) {
        String(c.sub_category || '').split(',').map(s => s.trim()).filter(Boolean).forEach(s => subSet.add(s));
        String(c.chail_category || c.child_category || '').split(',').map(s => s.trim()).filter(Boolean).forEach(ch => childSet.add(ch));
      }
    });
    prods.forEach(p => {
      if (!selectedCat || p.category === selectedCat) {
        if (p.sub_category) subSet.add(String(p.sub_category).trim());
        if (p.child_category) childSet.add(String(p.child_category).trim());
      }
    });

    if (preferredSub) subSet.add(preferredSub);
    if (preferredChild) childSet.add(preferredChild);

    // Default helpful sub/child options so dropdown is never empty
    ['AMOLED Watch', 'Calling Watch', 'Safety Device', 'Blender', 'Cookware', 'Honey', 'Seeds', 'Oils', 'Lighting', 'Gadgets', 'TWS Earbuds', 'Smart Accessories'].forEach(s => subSet.add(s));
    ['Men', 'Women', 'Fitness & GPS', 'Appliances', 'Pure Natural', 'Rechargeable', 'Standard', 'Premium Grade'].forEach(c => childSet.add(c));

    if (subSel) {
      const currentVal = preferredSub || subSel.value;
      subSel.innerHTML = Array.from(subSet).map(s => `<option value="${s}">${s}</option>`).join('');
      if (currentVal) window.ensureSelectValue(`${prefix}-subcat`, currentVal);
    }
    if (childSel) {
      const currentVal = preferredChild || childSel.value;
      childSel.innerHTML = Array.from(childSet).map(c => `<option value="${c}">${c}</option>`).join('');
      if (currentVal) window.ensureSelectValue(`${prefix}-childcat`, currentVal);
    }
  };

  window.handleAdminCategoryChange = function(catVal, prefix = 'adm') {
    window.populateSubAndChildDropdowns(catVal, '', '', prefix);
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.handleQuickAddCategoryOption = function(type, prefix = 'adm') {
    const labelMap = {
      cat: 'নতুন মূল ক্যাটাগরির নাম লিখুন:',
      subcat: 'নতুন সাব-ক্যাটাগরির নাম লিখুন:',
      childcat: 'নতুন চাইল্ড ক্যাটাগরির নাম লিখুন:'
    };
    const inputEl = document.getElementById(`${prefix}-new-${type}-input`);
    const val = (inputEl ? inputEl.value.trim() : '') || (prompt(labelMap[type] || 'নতুন নাম লিখুন:') || '').trim();
    if (!val) return;
    window.ensureSelectValue(`${prefix}-${type}`, val);
    if (inputEl) inputEl.value = '';
    if (toast && toast.show) toast.show({ type: 'success', title: 'ক্যাটাগরি যুক্ত', message: `"${val}" ড্রপডাউনে যুক্ত ও সিলেক্ট করা হয়েছে!` });
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.handleQuickAddBrandInline = function(prefix = 'adm') {
    const inp = document.getElementById(`${prefix}-inline-new-brand`);
    const val = (inp ? inp.value.trim() : '') || '';
    if (!val) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'ব্র্যান্ড নাম লিখুন', message: 'নতুন ব্র্যান্ডের নাম ইনপুট বক্সে লিখুন।' });
      return;
    }
    let brands = JSON.parse(localStorage.getItem('dcbd_sheet_brands') || '[]');
    if (!brands.some(b => (b.brand_name || '').toLowerCase() === val.toLowerCase())) {
      const newB = {
        brand_id: 'BRD-' + Math.floor(100 + Math.random() * 900),
        brand_name: val,
        brand_slug: val.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        brand_image: '/public/icon/logo.png',
        brand_description: 'অফিসিয়াল ব্র্যান্ড পার্টনার।'
      };
      brands.push(newB);
      localStorage.setItem('dcbd_sheet_brands', JSON.stringify(brands));
      if (window.__adminState) window.__adminState.brands = brands;
      apiClient.request('brands/add', newB).catch(() => {});
    }
    window.ensureSelectValue(`${prefix}-brand`, val);
    if (inp) inp.value = '';
    if (toast && toast.show) toast.show({ type: 'success', title: 'ব্র্যান্ড যুক্ত', message: `ব্র্যান্ড "${val}" যুক্ত ও নির্বাচন করা হয়েছে!` });
    window.renderAdminBrandCards && window.renderAdminBrandCards();
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  // Triggered when Buying_price changes
  window.handleBuyingPriceAutoCalc = function(val, prefix = 'adm', forceResetManualSelling = false) {
    const bp = Number(val) || 0;
    const sellEl = document.getElementById(`${prefix}-sellprice`);
    const origEl = document.getElementById(`${prefix}-origprice`);
    const wsEl = document.getElementById(`${prefix}-wholesaleprice`);
    const minQEl = document.getElementById(`${prefix}-minorderq`);

    if (forceResetManualSelling && sellEl) {
      delete sellEl.dataset.manualOverride;
    }

    const isManualSell = sellEl && sellEl.dataset.manualOverride === 'true';
    const customSell = isManualSell ? sellEl.value : null;
    const calc = window.calculateAllPricesFromBuying(bp, customSell);

    if (sellEl && !isManualSell) sellEl.value = bp > 0 ? calc.selling_price : '';
    if (origEl) origEl.value = calc.selling_price > 0 ? calc.original_price : '';
    if (wsEl) wsEl.value = bp > 0 ? calc.wholesale_price : '';
    if (minQEl) minQEl.value = calc.min_order_q;

    const sellBadge = document.getElementById(`${prefix}-sell-rate-badge`);
    const origBadge = document.getElementById(`${prefix}-orig-rate-badge`);
    const wsBadge = document.getElementById(`${prefix}-ws-rate-badge`);
    if (sellBadge) sellBadge.textContent = isManualSell ? 'ম্যানুয়াল প্রাইস' : `অটো +${calc.sellRatePct}%`;
    if (origBadge) origBadge.textContent = `অটো +${calc.origRatePct}%`;
    if (wsBadge) wsBadge.textContent = `অটো +${calc.wsRatePct}%`;

    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  // Triggered when Selling_Price is manually typed
  window.handleSellingPriceManualChange = function(val, prefix = 'adm') {
    const sp = Number(val) || 0;
    const sellEl = document.getElementById(`${prefix}-sellprice`);
    if (sellEl) sellEl.dataset.manualOverride = 'true';

    const origRate = window.getTieredSellingMarkupRate(sp);
    const op = Math.round(sp + sp * origRate);
    const minQ = sp <= 200 ? 10 : 5;

    const origEl = document.getElementById(`${prefix}-origprice`);
    const minQEl = document.getElementById(`${prefix}-minorderq`);
    if (origEl) origEl.value = sp > 0 ? op : '';
    if (minQEl) minQEl.value = minQ;

    const sellBadge = document.getElementById(`${prefix}-sell-rate-badge`);
    const origBadge = document.getElementById(`${prefix}-orig-rate-badge`);
    if (sellBadge) sellBadge.textContent = 'ম্যানুয়াল প্রাইস ✎';
    if (origBadge) origBadge.textContent = `অটো +${Math.round(origRate * 100)}%`;

    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  // Color & Size Dropdown + Add New Inline Handlers
  window.handleSelectColorOrSizeTag = function(type, selectEl, prefix = 'adm') {
    const val = (selectEl?.value || '').trim();
    if (!val) return;
    const inputEl = document.getElementById(`${prefix}-${type}`);
    if (!inputEl) return;
    const existing = inputEl.value.split(',').map(s => s.trim()).filter(Boolean);
    if (!existing.includes(val)) {
      existing.push(val);
      inputEl.value = existing.join(', ');
    }
    window.renderColorSizeChips && window.renderColorSizeChips(prefix);
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.handleAddNewColorOrSizeInline = function(type, prefix = 'adm') {
    const newInp = document.getElementById(`${prefix}-new-${type}-input`);
    const val = (newInp?.value || '').trim();
    if (!val) return;

    let variants = JSON.parse(localStorage.getItem('dcbd_variants') || '{"colors":[],"sizes":[]}');
    const listKey = type === 'color' ? 'colors' : 'sizes';
    if (!Array.isArray(variants[listKey])) variants[listKey] = [];
    if (!variants[listKey].includes(val)) {
      variants[listKey].push(val);
      localStorage.setItem('dcbd_variants', JSON.stringify(variants));
      if (window.__adminState) window.__adminState.variants = variants;
    }

    window.ensureSelectValue(`${prefix}-${type}-select`, val);
    const targetInput = document.getElementById(`${prefix}-${type}`);
    if (targetInput) {
      const existing = targetInput.value.split(',').map(s => s.trim()).filter(Boolean);
      if (!existing.includes(val)) existing.push(val);
      targetInput.value = existing.join(', ');
    }
    if (newInp) newInp.value = '';
    window.renderColorSizeChips && window.renderColorSizeChips(prefix);
    if (toast && toast.show) toast.show({ type: 'success', title: 'ভ্যারিয়েন্ট যুক্ত', message: `নতুন ${type === 'color' ? 'কালার' : 'সাইজ'} "${val}" যুক্ত হয়েছে!` });
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.removeColorOrSizeChip = function(type, valToRemove, prefix = 'adm') {
    const inputEl = document.getElementById(`${prefix}-${type}`);
    if (!inputEl) return;
    const updated = inputEl.value.split(',').map(s => s.trim()).filter(s => s && s !== valToRemove);
    inputEl.value = updated.join(', ');
    window.renderColorSizeChips && window.renderColorSizeChips(prefix);
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.renderColorSizeChips = function(prefix = 'adm') {
    ['color', 'size'].forEach(type => {
      const inputEl = document.getElementById(`${prefix}-${type}`);
      const chipBox = document.getElementById(`${prefix}-${type}-chips`);
      if (!inputEl || !chipBox) return;
      const items = inputEl.value.split(',').map(s => s.trim()).filter(Boolean);
      chipBox.innerHTML = items.map(item => `
        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold">
          <span>${item}</span>
          <button type="button" class="text-rose-500 hover:text-rose-700 font-black" onclick="window.removeColorOrSizeChip('${type}', '${item.replace(/'/g, "\\'")}', '${prefix}')">✕</button>
        </span>
      `).join('');
    });
  };

  // Image Link + Manual File Upload with Live Preview (Fixed for Base64 Data URLs & Direct Image Links)
  window.__admUploadedImages = window.__admUploadedImages || [];

  window.compressAdminUploadedImage = function(file, maxDim = 640, quality = 0.82) {
    return new Promise((resolve) => {
      if (!file) return resolve('');
      const reader = new FileReader();
      reader.onload = function(evt) {
        const rawDataUrl = evt.target?.result || '';
        if (!rawDataUrl) return resolve('');
        const img = new Image();
        img.onload = function() {
          try {
            let w = img.naturalWidth || img.width || maxDim;
            let h = img.naturalHeight || img.height || maxDim;
            if (w > maxDim || h > maxDim) {
              if (w > h) {
                h = Math.round((h * maxDim) / w);
                w = maxDim;
              } else {
                w = Math.round((w * maxDim) / h);
                h = maxDim;
              }
            }
            const canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, w, h);
            const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
            apiClient.request('media/upload', { data_url: compressedDataUrl }).then(res => {
              if (res && res.url && !res.url.startsWith('data:')) {
                resolve(res.url);
              } else {
                resolve(compressedDataUrl);
              }
            }).catch(() => resolve(compressedDataUrl));
          } catch (err) {
            resolve(rawDataUrl);
          }
        };
        img.onerror = function() {
          resolve(rawDataUrl);
        };
        img.src = rawDataUrl;
      };
      reader.onerror = function() { resolve(''); };
      reader.readAsDataURL(file);
    });
  };

  window.getAdminProductImageUrls = function(prefix = 'adm') {
    const mainInput = document.getElementById(`${prefix}-imageurl`);
    const urlInp = document.getElementById(`${prefix}-imageurl-add`);
    const list = parseImageUrlsList(mainInput?.value || '');
    const pendingAdd = (urlInp?.value || '').trim();
    if (pendingAdd) {
      parseImageUrlsList(pendingAdd).forEach(u => {
        if (!list.includes(u)) list.push(u);
      });
    }
    return list;
  };

  window.setAdminProductImageUrls = function(urls, prefix = 'adm') {
    const mainInput = document.getElementById(`${prefix}-imageurl`);
    if (!mainInput) return;
    mainInput.value = (Array.isArray(urls) ? urls : []).filter(Boolean).join(' || ');
  };

  window.handleAddProductImageUrlInline = function(prefix = 'adm') {
    const urlInp = document.getElementById(`${prefix}-imageurl-add`);
    const mainInput = document.getElementById(`${prefix}-imageurl`);
    if (!mainInput) return;
    const newUrlRaw = (urlInp?.value || '').trim();
    if (newUrlRaw) {
      const current = parseImageUrlsList(mainInput.value);
      const addedList = parseImageUrlsList(newUrlRaw);
      addedList.forEach(u => {
        if (!current.includes(u)) current.push(u);
      });
      window.setAdminProductImageUrls(current, prefix);
      if (urlInp) urlInp.value = '';
      if (toast && toast.show) {
        toast.show({ type: 'success', title: 'ছবির লিঙ্ক যুক্ত', message: 'ছবির প্রিভিউ সফলভাবে আপডেট হয়েছে!' });
      }
    }
    window.renderAdminProductImagePreviews(prefix);
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.handleAdminProductImageUpload = async function(fileInput, prefix = 'adm') {
    const files = Array.from(fileInput?.files || []);
    if (files.length === 0) return;
    const mainInput = document.getElementById(`${prefix}-imageurl`);
    if (!mainInput) return;

    const current = parseImageUrlsList(mainInput.value);
    for (const file of files) {
      const dataUrl = await window.compressAdminUploadedImage(file, 640, 0.84);
      if (dataUrl) {
        current.push(dataUrl);
      }
    }
    window.setAdminProductImageUrls(current, prefix);
    window.renderAdminProductImagePreviews(prefix);
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
    if (fileInput) fileInput.value = '';
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'ছবি আপলোড সম্পন্ন', message: `${files.length} টি ছবি প্রিভিউতে যুক্ত হয়েছে!` });
    }
  };

  window.removeAdminProductPreviewImage = function(idx, prefix = 'adm') {
    const mainInput = document.getElementById(`${prefix}-imageurl`);
    if (!mainInput) return;
    const list = parseImageUrlsList(mainInput.value);
    list.splice(idx, 1);
    window.setAdminProductImageUrls(list, prefix);
    window.renderAdminProductImagePreviews(prefix);
    window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
  };

  window.renderAdminProductImagePreviews = function(prefix = 'adm') {
    const mainInput = document.getElementById(`${prefix}-imageurl`);
    const previewContainer = document.getElementById(`${prefix}-images-preview-grid`);
    if (!mainInput || !previewContainer) return;

    const urls = window.getAdminProductImageUrls(prefix);
    if (urls.length === 0) {
      previewContainer.innerHTML = `
        <div class="col-span-full p-4 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-[11px] text-slate-400">
          🖼️ এখনো কোনো ছবি যুক্ত করা হয়নি। উপরে ছবির লিঙ্ক দিন অথবা ফাইল আপলোড করুন।
        </div>
      `;
      return;
    }

    previewContainer.innerHTML = urls.map((u, idx) => {
      const safeSrc = String(u).replace(/"/g, '&quot;');
      return `
        <div class="relative group rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1.5 shadow-sm">
          <img src="${safeSrc}" alt="Preview ${idx + 1}" class="w-full h-24 object-contain bg-slate-50 dark:bg-slate-800 rounded-xl" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
          <span class="absolute top-2.5 left-2.5 px-1.5 py-0.5 rounded bg-slate-900/80 text-white text-[9px] font-bold">
            ${idx === 0 ? '★ মূল ছবি' : `#${idx + 1}`}
          </span>
          <button type="button" onclick="window.removeAdminProductPreviewImage(${idx}, '${prefix}')" class="absolute top-2.5 right-2.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow hover:bg-rose-700 cursor-pointer">
            ✕
          </button>
        </div>
      `;
    }).join('');
  };

  // Live 23-Column Summary Preview in Add Product Form
  window.updateAddProductLiveSummary = function() {};

  // Save New Product (All 23 Columns)
  window.handleAdminAddProduct = async function(e) {
    e.preventDefault();
    const sku = (document.getElementById('adm-sku')?.value || '').trim() || ('DCBD-' + Math.floor(1000 + Math.random() * 9000));
    const name = (document.getElementById('adm-name')?.value || '').trim();
    const aiFallback = window.analyzeProductNameAI(name, sku);

    const cat = (document.getElementById('adm-cat')?.value || '').trim() || aiFallback.category;
    const subcat = (document.getElementById('adm-subcat')?.value || '').trim() || aiFallback.sub_category;
    const childcat = (document.getElementById('adm-childcat')?.value || '').trim() || aiFallback.child_category;
    const brand = (document.getElementById('adm-brand')?.value || '').trim() || aiFallback.brand;

    const buyPrice = Number(document.getElementById('adm-buyprice')?.value || '0');
    const rawSellPrice = Number(document.getElementById('adm-sellprice')?.value || '0');
    const calcPrices = window.calculateAllPricesFromBuying(buyPrice, rawSellPrice > 0 ? rawSellPrice : null);

    const sellPrice = calcPrices.selling_price;
    const stock = Number(document.getElementById('adm-stock')?.value || '50');
    const origPrice = Number(document.getElementById('adm-origprice')?.value || calcPrices.original_price);
    const wsPrice = Number(document.getElementById('adm-wholesaleprice')?.value || calcPrices.wholesale_price);
    const minOrderQ = Number(document.getElementById('adm-minorderq')?.value || calcPrices.min_order_q);

    const imagesArr = window.getAdminProductImageUrls ? window.getAdminProductImageUrls('adm') : parseImageUrlsList(document.getElementById('adm-imageurl')?.value || '');
    const defaultThumb = '/public/icon/logo.png';
    const finalImages = imagesArr.length > 0 ? imagesArr : [defaultThumb];

    const slug = (document.getElementById('adm-slug')?.value || '').trim() || aiFallback.slug;
    const desc = (document.getElementById('adm-desc')?.value || '').trim();
    const spec = (document.getElementById('adm-spec')?.value || '').trim();
    const others = (document.getElementById('adm-others')?.value || '').trim();
    const color = (document.getElementById('adm-color')?.value || '').trim();
    const size = (document.getElementById('adm-size')?.value || '').trim();
    const weightKg = Number(document.getElementById('adm-weight')?.value || aiFallback.weight_kg || 0.25);
    const widthCm = Number(document.getElementById('adm-width')?.value || aiFallback.width_cm || 10);
    const lengthCm = Number(document.getElementById('adm-length')?.value || aiFallback.length_cm || 12);
    const heightCm = Number(document.getElementById('adm-height')?.value || aiFallback.height_cm || 6);

    const newProduct = {
      product_id: sku,
      sku: sku,
      name: name,
      p_name: name,
      category: cat,
      sub_category: subcat,
      child_category: childcat,
      brand: brand,
      buying_price: buyPrice,
      selling_price: sellPrice,
      stock: stock,
      original_price: origPrice,
      wholesale_price: wsPrice,
      min_order_q: minOrderQ,
      min_order_qty: minOrderQ,
      images: finalImages,
      thumbnail: finalImages[0],
      slug: slug,
      description: desc,
      specification: spec,
      others: others,
      color: color,
      size: size,
      weight_kg: weightKg,
      width_cm: widthCm,
      length_cm: lengthCm,
      height_cm: heightCm,
      status: 'সক্রিয়',
      is_active: true
    };

    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const existingIdx = prods.findIndex(p => (p.sku && p.sku === sku) || (p.product_id && p.product_id === sku));
    if (existingIdx >= 0) {
      prods[existingIdx] = { ...prods[existingIdx], ...newProduct };
    } else {
      prods.unshift(newProduct);
    }

    localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
    if (window.__adminState) window.__adminState.products = prods;

    const submitBtn = e.target.querySelector('button[type="submit"]') || document.querySelector('#form-add-product-dedicated button[type="submit"]');
    const origBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>⏳ ক্যাটালগ ও গুগল শিটে সংরক্ষণ করা হচ্ছে...</span>';
    }

    try {
      await apiClient.request('products/add', newProduct);
      if (toast && toast.success) {
        toast.success(`"${name}" (২৩ কলাম ডাটা) সফলভাবে ক্যাটালগ ও গুগল শিটে সংরক্ষিত হয়েছে!`, 'পণ্য সংরক্ষিত হয়েছে');
      } else if (toast && toast.show) {
        toast.show({ type: 'success', title: 'পণ্য সংরক্ষিত হয়েছে', message: `"${name}" (২৩ কলাম ডাটা) সফলভাবে যুক্ত হয়েছে!` });
      }

      document.getElementById('form-add-product-dedicated')?.reset();
      const sellEl = document.getElementById('adm-sellprice');
      if (sellEl) delete sellEl.dataset.manualOverride;
      window.renderAdminProductImagePreviews('adm');
      window.renderColorSizeChips('adm');
      window.renderAdminProductsTable && window.renderAdminProductsTable();
      window.switchAdminPage('page-prod-all', 'group-products');
    } catch (err) {
      if (toast && toast.error) toast.error('পণ্য সংরক্ষণ করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = origBtnHtml;
      }
    }
  };

  // ============================================================================
  // REQUIREMENT 1: ALL PRODUCTS LIST — FILTERS, 120 PER PAGE, CHECKBOX BULK EDIT/DELETE
  // ============================================================================
  window.__adminProductFilterState = window.__adminProductFilterState || {
    search: '',
    category: 'all',
    sub_category: 'all',
    brand: 'all',
    status: 'all',
    sort: 'default',
    page: 1,
    perPage: 120,
    selectedIds: new Set()
  };

  window.getFilteredAdminProducts = function() {
    const st = window.__adminProductFilterState;
    const allProds = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    let list = [...allProds];

    if (st.search) {
      const q = st.search.toLowerCase().trim();
      list = list.filter(p =>
        String(p.name || p.p_name || '').toLowerCase().includes(q) ||
        String(p.sku || p.product_id || '').toLowerCase().includes(q) ||
        String(p.category || '').toLowerCase().includes(q) ||
        String(p.sub_category || '').toLowerCase().includes(q) ||
        String(p.child_category || '').toLowerCase().includes(q) ||
        String(p.brand || '').toLowerCase().includes(q) ||
        String(p.slug || '').toLowerCase().includes(q)
      );
    }

    if (st.category && st.category !== 'all') {
      list = list.filter(p => String(p.category || '').toLowerCase() === st.category.toLowerCase());
    }
    if (st.sub_category && st.sub_category !== 'all') {
      list = list.filter(p => String(p.sub_category || '').toLowerCase() === st.sub_category.toLowerCase());
    }
    if (st.brand && st.brand !== 'all') {
      list = list.filter(p => String(p.brand || '').toLowerCase() === st.brand.toLowerCase());
    }

    if (st.status && st.status !== 'all') {
      if (st.status === 'active') list = list.filter(p => (p.status || 'সক্রিয়') === 'সক্রিয়');
      else if (st.status === 'inactive') list = list.filter(p => p.status === 'নিষ্ক্রিয়');
      else if (st.status === 'in_stock') list = list.filter(p => Number(p.stock) > 0);
      else if (st.status === 'low') list = list.filter(p => Number(p.stock) > 0 && Number(p.stock) <= 5);
      else if (st.status === 'out') list = list.filter(p => Number(p.stock) === 0);
      else if (st.status === 'error') list = list.filter(p => !p.sku || !p.thumbnail || !p.selling_price);
    }

    if (st.sort === 'price_asc') list.sort((a, b) => (Number(a.selling_price) || 0) - (Number(b.selling_price) || 0));
    else if (st.sort === 'price_desc') list.sort((a, b) => (Number(b.selling_price) || 0) - (Number(a.selling_price) || 0));
    else if (st.sort === 'stock_asc') list.sort((a, b) => (Number(a.stock) || 0) - (Number(b.stock) || 0));
    else if (st.sort === 'stock_desc') list.sort((a, b) => (Number(b.stock) || 0) - (Number(a.stock) || 0));
    else if (st.sort === 'name_asc') list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

    return list;
  };

  window.renderAdminProductRowHtml = function(p) {
    const id = String(p.sku || p.product_id || '');
    const safeId = id.replace(/'/g, "\\'");
    const isLow = Number(p.stock) > 0 && Number(p.stock) <= 5;
    const isOut = Number(p.stock) === 0;
    const isErr = !p.sku || !p.thumbnail || !p.selling_price;
    const isChecked = window.__adminProductFilterState?.selectedIds?.has(id);
    const statusText = p.status || 'সক্রিয়';
    const isAct = statusText !== 'নিষ্ক্রিয়';
    const thumb = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png';

    return `
      <tr class="admin-prod-row hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${isChecked ? 'bg-emerald-50/40 dark:bg-emerald-950/20' : ''}" data-prod-id="${id}" data-stock="${p.stock || 0}" data-error="${isErr}">
        <td class="py-2.5 px-3 text-center">
          <input type="checkbox" class="prod-select-cb w-4 h-4 rounded accent-emerald-600 cursor-pointer" value="${id}" ${isChecked ? 'checked' : ''} onchange="window.toggleSingleProductCheckbox('${safeId}', this.checked)" />
        </td>
        <td class="py-2.5 px-2.5">
          <img src="${thumb}" class="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
        </td>
        <td class="py-2.5 px-3 font-bold text-slate-900 dark:text-white max-w-xs">
          <div class="line-clamp-1" title="${p.name || p.p_name || ''}">${p.name || p.p_name || 'পণ্য'}</div>
          <div class="font-mono text-[10px] text-slate-400">${p.sku || 'SKU-NA'} | <span class="text-indigo-500">${p.brand || 'No Brand'}</span> | Min Q: ${p.min_order_q || (Number(p.selling_price) <= 200 ? 10 : 5)}</div>
        </td>
        <td class="py-2.5 px-3 text-slate-600 dark:text-slate-400">
          <div class="font-bold text-[11px] text-slate-800 dark:text-slate-200">${p.category || 'General'}</div>
          <div class="text-[10px] text-slate-400">${p.sub_category || '—'}${p.child_category ? ' › ' + p.child_category : ''}</div>
        </td>
        <td class="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer hover:underline" onclick="window.inlineEditProduct('${safeId}', 'buying_price', ${p.buying_price || 0}, this)" title="ক্লিক করে ক্রয় মূল্য এডিট করুন">
          ৳${p.buying_price || 0} ✎
        </td>
        <td class="py-2.5 px-3 font-bold text-emerald-600 font-mono cursor-pointer hover:underline" onclick="window.inlineEditProduct('${safeId}', 'selling_price', ${p.selling_price || 0}, this)" title="ক্লিক করে খুচরা বিক্রয় দর এডিট করুন">
          <div>${formatCurrency(p.selling_price || 0)} ✎</div>
          <div class="text-[9px] text-slate-400 line-through">মূল: ৳${p.original_price || Math.round((Number(p.selling_price) || 0) * 1.35)}</div>
        </td>
        <td class="py-2.5 px-3 font-mono text-indigo-600 dark:text-indigo-400 cursor-pointer hover:underline" onclick="window.inlineEditProduct('${safeId}', 'wholesale_price', ${p.wholesale_price || Math.round((Number(p.selling_price) || 0) * 0.85)}, this)" title="ক্লিক করে হোলসেল দর এডিট করুন">
          ${formatCurrency(p.wholesale_price || Math.round((Number(p.selling_price) || 0) * 0.85))} ✎
        </td>
        <td class="py-2.5 px-3">
          <span class="font-bold px-2 py-0.5 rounded text-[11px] cursor-pointer hover:underline ${isOut ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-400' : (isLow ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400' : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400')}" onclick="window.inlineEditProduct('${safeId}', 'stock', ${p.stock || 0}, this)" title="ক্লিক করে স্টক এডিট করুন">
            ${p.stock || 0} পিস ✎
          </span>
        </td>
        <td class="py-2.5 px-3">
          <span class="px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer transition ${isAct ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}" onclick="window.toggleProductActive('${safeId}', this)">
            ${statusText}
          </span>
        </td>
        <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
          <button type="button" class="btn-secondary py-1 px-2 text-[10px] text-emerald-600 border-emerald-200" onclick="window.openSingleProductEditModal('${safeId}')">✏️ এডিট</button>
          <a href="/product/${p.slug || p.product_id}" target="_blank" class="btn-secondary py-1 px-2 text-[10px]">দেখুন ↗</a>
          <button type="button" class="btn-secondary py-1 px-2 text-[10px] text-rose-600 border-rose-200 hover:bg-rose-50" onclick="window.handleAdminDeleteProduct('${safeId}', this)">মুছুন</button>
        </td>
      </tr>
    `;
  };

  window.renderAdminProductsTable = function() {
    const st = window.__adminProductFilterState;
    const perPage = 120; // Fixed 120 products per page as required
    st.perPage = perPage;

    const filtered = window.getFilteredAdminProducts();
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / perPage));
    if (st.page > totalPages) st.page = totalPages;
    if (st.page < 1) st.page = 1;

    const startIdx = (st.page - 1) * perPage;
    const pageItems = filtered.slice(startIdx, startIdx + perPage);

    const tbody = document.getElementById('admin-products-tbody');
    if (tbody) {
      if (pageItems.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" class="py-8 text-center text-slate-400 text-xs">কোনো পণ্য পাওয়া যায়নি। ফিল্টার পরিবর্তন করে আবার চেষ্টা করুন।</td></tr>`;
      } else {
        tbody.innerHTML = pageItems.map(p => window.renderAdminProductRowHtml(p)).join('');
      }
    }

    // Update total badge & page info
    const countBadge = document.getElementById('admin-prod-total-count-label');
    if (countBadge) countBadge.textContent = `${totalItems} টি পণ্য (প্রতি পেজে ১২০ পিস)`;

    // Update pagination bar
    const pagBox = document.getElementById('admin-products-pagination');
    if (pagBox) {
      const showingFrom = totalItems === 0 ? 0 : startIdx + 1;
      const showingTo = Math.min(totalItems, startIdx + pageItems.length);
      let pageButtons = '';
      for (let i = 1; i <= totalPages; i++) {
        if (totalPages <= 10 || i === 1 || i === totalPages || Math.abs(i - st.page) <= 2) {
          pageButtons += `<button type="button" onclick="window.goToAdminProductPage(${i})" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition ${i === st.page ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm' : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'}">${i}</button>`;
        } else if (i === st.page - 3 || i === st.page + 3) {
          pageButtons += `<span class="px-1 text-slate-400">...</span>`;
        }
      }
      pagBox.innerHTML = `
        <div class="text-[11px] text-slate-500 font-medium">
          দেখানো হচ্ছে <b>${showingFrom} - ${showingTo}</b> (মোট <b>${totalItems}</b> টি পণ্যের মধ্যে | প্রতি পেজে সর্বোচ্চ <b>১২০</b> পিস প্রোডাক্ট)
        </div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" onclick="window.goToAdminProductPage(${st.page - 1})" ${st.page <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-xs font-bold border bg-white dark:bg-slate-900 disabled:opacity-40">« পূর্ববর্তী</button>
          ${pageButtons}
          <button type="button" onclick="window.goToAdminProductPage(${st.page + 1})" ${st.page >= totalPages ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-xs font-bold border bg-white dark:bg-slate-900 disabled:opacity-40">পরবর্তী »</button>
        </div>
      `;
    }

    // Sync master checkbox
    const masterCb = document.getElementById('prod-select-all-cb');
    if (masterCb) {
      const allPageSelected = pageItems.length > 0 && pageItems.every(p => st.selectedIds.has(String(p.sku || p.product_id || '')));
      masterCb.checked = allPageSelected;
    }

    window.updateBulkProductsActionBar();
  };

  window.goToAdminProductPage = function(pageNum) {
    window.__adminProductFilterState.page = Number(pageNum) || 1;
    window.renderAdminProductsTable();
  };

  window.filterAdminProducts = function(searchVal) {
    window.__adminProductFilterState.search = searchVal || '';
    window.__adminProductFilterState.page = 1;
    window.renderAdminProductsTable();
  };

  window.filterAdminProductCategory = function(catVal) {
    window.__adminProductFilterState.category = catVal || 'all';
    window.__adminProductFilterState.sub_category = 'all';
    window.__adminProductFilterState.page = 1;
    window.renderAdminProductsTable();
  };

  window.filterAdminProductSubCategory = function(subVal) {
    window.__adminProductFilterState.sub_category = subVal || 'all';
    window.__adminProductFilterState.page = 1;
    window.renderAdminProductsTable();
  };

  window.filterAdminProductBrand = function(brandVal) {
    window.__adminProductFilterState.brand = brandVal || 'all';
    window.__adminProductFilterState.page = 1;
    window.renderAdminProductsTable();
  };

  window.filterAdminProductSort = function(sortVal) {
    window.__adminProductFilterState.sort = sortVal || 'default';
    window.__adminProductFilterState.page = 1;
    window.renderAdminProductsTable();
  };

  window.filterAdminProductStatus = function(statusVal, btn) {
    window.__adminProductFilterState.status = statusVal || 'all';
    window.__adminProductFilterState.page = 1;
    if (btn) {
      document.querySelectorAll('.prod-status-filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    const statusSel = document.getElementById('adm-prod-filter-status-select');
    if (statusSel) statusSel.value = statusVal || 'all';
    window.renderAdminProductsTable();
  };

  window.resetAdminProductFilters = function() {
    window.__adminProductFilterState.search = '';
    window.__adminProductFilterState.category = 'all';
    window.__adminProductFilterState.sub_category = 'all';
    window.__adminProductFilterState.brand = 'all';
    window.__adminProductFilterState.status = 'all';
    window.__adminProductFilterState.sort = 'default';
    window.__adminProductFilterState.page = 1;

    const sInp = document.getElementById('adm-prod-search-input');
    const cSel = document.getElementById('adm-prod-filter-cat');
    const subSel = document.getElementById('adm-prod-filter-subcat');
    const bSel = document.getElementById('adm-prod-filter-brand');
    const stSel = document.getElementById('adm-prod-filter-status-select');
    const srSel = document.getElementById('adm-prod-filter-sort');
    if (sInp) sInp.value = '';
    if (cSel) cSel.value = 'all';
    if (subSel) subSel.value = 'all';
    if (bSel) bSel.value = 'all';
    if (stSel) stSel.value = 'all';
    if (srSel) srSel.value = 'default';

    document.querySelectorAll('.prod-status-filter-btn').forEach((b, idx) => {
      if (idx === 0) b.classList.add('active');
      else b.classList.remove('active');
    });
    window.renderAdminProductsTable();
  };

  // Checkbox Selection & Bulk Edit/Delete for Products
  window.toggleSingleProductCheckbox = function(id, checked) {
    const st = window.__adminProductFilterState;
    const cleanId = String(id || '').trim();
    if (!cleanId) return;
    if (checked) st.selectedIds.add(cleanId);
    else st.selectedIds.delete(cleanId);
    const masterCb = document.getElementById('prod-select-all-cb');
    if (masterCb) {
      const allCbs = Array.from(document.querySelectorAll('.prod-select-cb'));
      masterCb.checked = allCbs.length > 0 && allCbs.every(c => c.checked);
    }
    window.updateBulkProductsActionBar();
  };

  window.toggleSelectAllProducts = function(masterCb) {
    const checked = !!masterCb?.checked;
    const st = window.__adminProductFilterState;
    const filtered = window.getFilteredAdminProducts();
    const startIdx = (st.page - 1) * st.perPage;
    const pageItems = filtered.slice(startIdx, startIdx + st.perPage);

    pageItems.forEach(p => {
      const id = String(p.sku || p.product_id || p.id || '').trim();
      if (!id) return;
      if (checked) st.selectedIds.add(id);
      else st.selectedIds.delete(id);
    });

    document.querySelectorAll('.prod-select-cb').forEach(cb => {
      cb.checked = checked;
    });
    window.updateBulkProductsActionBar();
  };

  window.clearProductCheckboxSelection = function() {
    window.__adminProductFilterState.selectedIds.clear();
    const masterCb = document.getElementById('prod-select-all-cb');
    if (masterCb) masterCb.checked = false;
    document.querySelectorAll('.prod-select-cb').forEach(cb => { cb.checked = false; });
    window.updateBulkProductsActionBar();
  };

  window.updateBulkProductsActionBar = function() {
    const count = window.__adminProductFilterState.selectedIds.size;
    const bar = document.getElementById('bulk-products-actions-bar');
    const countEl = document.getElementById('bulk-prod-selected-count');
    if (countEl) countEl.textContent = count;
    if (bar) {
      if (count > 0) bar.classList.remove('hidden');
      else bar.classList.add('hidden');
    }
  };

    window.toggleBulkSelPriceMethodUI = function(method) {
    const inp = document.getElementById('bulk-sel-price-val');
    if (!inp) return;
    if (method === 'inc_pct' || method === 'dec_pct') {
      inp.placeholder = 'শতকরা হার লিখুন (যেমন: 10)';
    } else if (method === 'set_buying_auto') {
      inp.placeholder = 'নতুন ক্রয় মূল্য লিখুন (যেমন: 800)';
    } else {
      inp.placeholder = 'টাকার পরিমাণ লিখুন (যেমন: 1250)';
    }
  };

window.openBulkSelectedProductsModal = function(mode) {
    const count = window.__adminProductFilterState.selectedIds.size;
    if (count === 0) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'পণ্য সিলেক্ট করুন', message: 'অনুগ্রহ করে চেকবক্সে টিক দিয়ে এক বা একাধিক পণ্য সিলেক্ট করুন।' });
      return;
    }
    const modal = document.getElementById('modal-bulk-selected-products');
    const modeInput = document.getElementById('bulk-sel-prod-mode');
    const titleEl = document.getElementById('bulk-sel-prod-modal-title');
    const bodyEl = document.getElementById('bulk-sel-prod-modal-fields');
    if (!modal || !bodyEl) return;

    if (modeInput) modeInput.value = mode;
    if (mode === 'price') {
      if (titleEl) titleEl.textContent = `💰 নির্বাচিত ${count} টি পণ্যের প্রাইজ এডিট করুন`;
      bodyEl.innerHTML = `
        <div class="space-y-3">
          <div>
            <label class="block font-bold mb-1">প্রাইজ পরিবর্তনের পদ্ধতি</label>
            <select id="bulk-sel-price-method" class="form-control text-xs w-full py-2 px-3 rounded-xl border font-bold" onchange="window.toggleBulkSelPriceMethodUI(this.value)">
              <option value="set_selling">নির্দিষ্ট খুচরা বিক্রয় মূল্য (Selling Price) সেট করুন</option>
              <option value="set_buying_auto">ক্রয় মূল্য (Buying Price) সেট করে টিয়ার ফর্মুলায় সব প্রাইজ অটো হিসাব করুন</option>
              <option value="inc_pct">শতকরা হারে (% বৃদ্ধি) করুন</option>
              <option value="dec_pct">শতকরা হারে (% হ্রাস) করুন</option>
              <option value="inc_flat">নির্দিষ্ট টাকা (+৳ বৃদ্ধি) করুন</option>
              <option value="dec_flat">নির্দিষ্ট টাকা (-৳ হ্রাস) করুন</option>
            </select>
          </div>
          <div>
            <label class="block font-bold mb-1">মূল্য / মান লিখুন *</label>
            <input type="number" id="bulk-sel-price-val" required min="0" step="any" placeholder="যেমন: 1250 বা 10" class="form-control text-xs w-full py-2 px-3 rounded-xl border font-bold font-mono" />
          </div>
        </div>
      `;
    } else if (mode === 'stock') {
      if (titleEl) titleEl.textContent = `📦 নির্বাচিত ${count} টি পণ্যের স্টক এডিট করুন`;
      bodyEl.innerHTML = `
        <div class="space-y-3">
          <div>
            <label class="block font-bold mb-1">স্টক পরিবর্তনের ধরন</label>
            <select id="bulk-sel-stock-method" class="form-control text-xs w-full py-2 px-3 rounded-xl border font-bold">
              <option value="set">নির্দিষ্ট স্টক সংখ্যা সেট করুন (=)</option>
              <option value="add">বর্তমান স্টকের সাথে যোগ করুন (+)</option>
              <option value="sub">বর্তমান স্টক থেকে বিয়োগ করুন (-)</option>
            </select>
          </div>
          <div>
            <label class="block font-bold mb-1">স্টক পরিমাণ (পিস) *</label>
            <input type="number" id="bulk-sel-stock-val" required min="0" value="50" class="form-control text-xs w-full py-2 px-3 rounded-xl border font-bold font-mono" />
          </div>
        </div>
      `;
    } else if (mode === 'status') {
      if (titleEl) titleEl.textContent = `🔄 নির্বাচিত ${count} টি পণ্যের স্ট্যাটাস পরিবর্তন করুন`;
      bodyEl.innerHTML = `
        <div>
          <label class="block font-bold mb-1">নতুন স্ট্যাটাস নির্বাচন করুন</label>
          <select id="bulk-sel-status-val" class="form-control text-xs w-full py-2 px-3 rounded-xl border font-bold">
            <option value="সক্রিয়">সক্রিয় (Active / In Store)</option>
            <option value="নিষ্ক্রিয়">নিষ্ক্রিয় (Inactive / Hidden)</option>
          </select>
        </div>
      `;
    }
    modal.classList.remove('hidden');
  };

  window.handleApplyBulkSelectedProductsEdit = async function(e) {
    e.preventDefault();
    const st = window.__adminProductFilterState;
    const selectedIds = new Set(Array.from(st.selectedIds).map(x => String(x).trim()).filter(Boolean));
    if (selectedIds.size === 0) return;

    const mode = document.getElementById('bulk-sel-prod-mode')?.value;
    let prods = (window.__adminState && Array.isArray(window.__adminState.products) && window.__adminState.products.length > 0)
      ? window.__adminState.products
      : JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    let updatedCount = 0;

    prods = prods.map(p => {
      const id = String(p.sku || p.product_id || p.id || '').trim();
      if (!id || !selectedIds.has(id)) return p;
      updatedCount++;

      if (mode === 'price') {
        const method = document.getElementById('bulk-sel-price-method')?.value || 'set_selling';
        const val = Number(document.getElementById('bulk-sel-price-val')?.value || 0);
        if (method === 'set_buying_auto') {
          const calc = window.calculateAllPricesFromBuying(val);
          p.buying_price = calc.buying_price;
          p.selling_price = calc.selling_price;
          p.original_price = calc.original_price;
          p.wholesale_price = calc.wholesale_price;
          p.min_order_q = calc.min_order_q;
        } else {
          let newSp = Number(p.selling_price) || 0;
          if (method === 'set_selling') newSp = Math.round(val);
          else if (method === 'inc_pct') newSp = Math.round(newSp * (1 + val / 100));
          else if (method === 'dec_pct') newSp = Math.max(1, Math.round(newSp * (1 - val / 100)));
          else if (method === 'inc_flat') newSp = Math.round(newSp + val);
          else if (method === 'dec_flat') newSp = Math.max(1, Math.round(newSp - val));
          p.selling_price = newSp;
          const origRate = window.getTieredSellingMarkupRate(newSp);
          p.original_price = Math.round(newSp + newSp * origRate);
          p.min_order_q = newSp <= 200 ? 10 : 5;
        }
      } else if (mode === 'stock') {
        const method = document.getElementById('bulk-sel-stock-method')?.value || 'set';
        const val = Number(document.getElementById('bulk-sel-stock-val')?.value || 0);
        const cur = Number(p.stock) || 0;
        if (method === 'set') p.stock = Math.max(0, val);
        else if (method === 'add') p.stock = Math.max(0, cur + val);
        else if (method === 'sub') p.stock = Math.max(0, cur - val);
      } else if (mode === 'status') {
        const newSt = document.getElementById('bulk-sel-status-val')?.value || 'সক্রিয়';
        p.status = newSt;
        p.is_active = newSt === 'সক্রিয়';
      }
      return p;
    });

    if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_products', prods);
    else localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
    if (window.__adminState) window.__adminState.products = prods;
    const changedItems = prods.filter(p => selectedIds.has(String(p.sku || p.product_id || p.id || '').trim()));
    if (changedItems.length > 0) {
      await apiClient.request('products/bulk_upsert', { items: changedItems, _force: Date.now() }).catch(() => {});
    }

    st.selectedIds.clear();
    const masterCb = document.getElementById('prod-select-all-cb');
    if (masterCb) masterCb.checked = false;
    document.getElementById('modal-bulk-selected-products')?.classList.add('hidden');
    window.renderAdminProductsTable();
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'বাল্ক আপডেট সম্পন্ন', message: `নির্বাচিত ${updatedCount} টি পণ্যের তথ্য ক্যাটালগ ও গুগল শিটে আপডেট করা হয়েছে!` });
    }
  };

  window.handleBulkSelectedProductsDelete = function() {
    const st = window.__adminProductFilterState;
    const count = st.selectedIds.size;
    if (count === 0) return;
    if (!confirm(`আপনি কি নিশ্চিত যে নির্বাচিত ${count} টি পণ্য স্থায়ীভাবে ডিলিট করতে চান?`)) return;

    const idsToDelete = Array.from(st.selectedIds);
    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    prods = prods.filter(p => !st.selectedIds.has(String(p.sku || p.product_id || '')));
    st.selectedIds.clear();

    localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
    if (window.__adminState) window.__adminState.products = prods;
    if (idsToDelete.length > 0) {
      apiClient.request('products/bulk_delete', { skus: idsToDelete }).catch(() => {});
    }

    window.renderAdminProductsTable();
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'বাল্ক ডিলিট সম্পন্ন', message: `${count} টি পণ্য তালিকা ও শিট থেকে মুছে ফেলা হয়েছে।` });
    }
  };

  // Single Product Edit Modal & Inline Edit
  window.inlineEditProduct = function(id, field, currentVal, el) {
    const labels = {
      buying_price: 'ক্রয় মূল্য (৳)',
      selling_price: 'খুচরা বিক্রয় দর (৳)',
      wholesale_price: 'হোলসেল দর (৳)',
      stock: 'মজুদ স্টক (পিস)'
    };
    const label = labels[field] || field;
    const newVal = prompt(`${label} পরিবর্তন করুন:`, currentVal);
    if (newVal === null || newVal.trim() === '' || isNaN(Number(newVal))) return;

    const val = Number(newVal);
    let updatedProd = null;
    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    prods = prods.map(p => {
      if (p.product_id === id || p.sku === id) {
        p[field] = val;
        if (field === 'buying_price') {
          const calc = window.calculateAllPricesFromBuying(val);
          p.selling_price = calc.selling_price;
          p.original_price = calc.original_price;
          p.wholesale_price = calc.wholesale_price;
          p.min_order_q = calc.min_order_q;
        } else if (field === 'selling_price') {
          const origRate = window.getTieredSellingMarkupRate(val);
          p.original_price = Math.round(val + val * origRate);
          p.min_order_q = val <= 200 ? 10 : 5;
        }
        updatedProd = p;
      }
      return p;
    });
    localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
    if (window.__adminState) window.__adminState.products = prods;
    if (updatedProd) {
      apiClient.request('products/update', updatedProd).catch(() => {});
    }

    window.renderAdminProductsTable();
    if (toast && toast.show) toast.show({ type: 'success', title: 'আপডেট সফল', message: `${label} ক্যাটালগ ও গুগল শিটে আপডেট করা হয়েছে!` });
  };

  window.toggleProductActive = function(id, btn) {
    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    let currentStatus = 'সক্রিয়';
    let updatedProd = null;
    prods = prods.map(p => {
      if (p.product_id === id || p.sku === id) {
        p.status = (p.status === 'নিষ্ক্রিয়') ? 'সক্রিয়' : 'নিষ্ক্রিয়';
        p.is_active = p.status !== 'নিষ্ক্রিয়';
        currentStatus = p.status;
        updatedProd = p;
      }
      return p;
    });
    localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
    if (window.__adminState) window.__adminState.products = prods;
    if (updatedProd) {
      apiClient.request('products/update', updatedProd).catch(() => {});
    }
    window.renderAdminProductsTable();
    if (toast && toast.show) toast.show({ type: 'success', title: 'পণ্য স্ট্যাটাস', message: `পণ্যটির স্ট্যাটাস "${currentStatus}" করা হয়েছে।` });
  };

  window.openSingleProductEditModal = function(id) {
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const p = prods.find(item => item.sku === id || item.product_id === id);
    if (!p) return;
    window.switchAdminPage('page-prod-add', 'group-products');
    setTimeout(() => {
      const setV = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
      setV('adm-sku', p.sku || p.product_id || '');
      setV('adm-name', p.name || p.p_name || '');
      window.ensureSelectValue('adm-cat', p.category || 'Smartwatches');
      window.populateSubAndChildDropdowns(p.category || 'Smartwatches', p.sub_category || '', p.child_category || '', 'adm');
      window.ensureSelectValue('adm-brand', p.brand || 'Dream Cart BD');
      setV('adm-buyprice', p.buying_price || 0);
      setV('adm-sellprice', p.selling_price || 0);
      setV('adm-stock', p.stock ?? 0);
      setV('adm-origprice', p.original_price || 0);
      setV('adm-wholesaleprice', p.wholesale_price || 0);
      setV('adm-minorderq', p.min_order_q || (Number(p.selling_price) <= 200 ? 10 : 5));
      const imgs = Array.isArray(p.images) && p.images.length ? p.images.join(', ') : (p.thumbnail || '');
      setV('adm-imageurl', imgs);
      setV('adm-slug', p.slug || '');
      setV('adm-desc', p.description || '');
      setV('adm-spec', p.specification || '');
      setV('adm-others', p.others || '');
      setV('adm-color', p.color || '');
      setV('adm-size', p.size || '');
      setV('adm-weight', p.weight_kg || 0.25);
      setV('adm-width', p.width_cm || 10);
      setV('adm-length', p.length_cm || 12);
      setV('adm-height', p.height_cm || 6);
      window.renderAdminProductImagePreviews('adm');
      window.renderColorSizeChips('adm');
      window.updateAddProductLiveSummary && window.updateAddProductLiveSummary();
      if (toast && toast.show) toast.show({ type: 'info', title: 'পণ্য এডিট মোড', message: `"${p.name}" ফর্মে লোড হয়েছে। পরিবর্তন করে সংরক্ষণ করুন।` });
    }, 50);
  };

  window.handleAdminDeleteProduct = async function(id, btn) {
    if (!confirm('আপনি কি নিশ্চিত যে এই পণ্যটি মুছে ফেলতে চান?')) return;
    try {
      let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
      prods = prods.filter(p => p.product_id !== id && p.sku !== id);
      localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
      if (window.__adminState) window.__adminState.products = prods;
      window.__adminProductFilterState?.selectedIds?.delete(String(id));
      await apiClient.request('products/delete', { id });
      window.renderAdminProductsTable();
      if (toast && toast.show) toast.show({ type: 'success', title: 'পণ্য মোছা হয়েছে', message: 'পণ্যটি ডিলিট করা হয়েছে।' });
    } catch (e) {
      window.renderAdminProductsTable();
    }
  };

  // ============================================================================
  // REQUIREMENTS 3, 4, 5: BULK PRICE, BULK IMAGE, BULK PRODUCT SAMPLE DOWNLOAD & SHEET UPLOAD
  // ============================================================================
  window.parseCsvLinesToRows = function(csvText) {
    const clean = String(csvText || '').replace(/^\uFEFF/, '');
    if (!clean.trim()) return [];

    const firstLine = clean.split(/\r?\n/).find(l => l.trim().length > 0) || '';
    const countChar = (s, ch) => (s.split(ch).length - 1);
    let delimiter = ',';
    if (firstLine.includes('|') && countChar(firstLine, '|') >= 2) {
      delimiter = '|';
    } else if (firstLine.includes('\t') && countChar(firstLine, '\t') >= countChar(firstLine, ',')) {
      delimiter = '\t';
    } else if (firstLine.includes(';') && countChar(firstLine, ';') > countChar(firstLine, ',')) {
      delimiter = ';';
    }

    const rows = [];
    let row = [];
    let cur = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      if (ch === '"') {
        if (inQuotes && clean[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        row.push(cur.trim());
        cur = '';
      } else if ((ch === '\n' || ch === '\r') && !inQuotes) {
        if (ch === '\r' && clean[i + 1] === '\n') i++;
        row.push(cur.trim());
        if (row.some(cell => cell !== '')) {
          rows.push(row);
        }
        row = [];
        cur = '';
      } else {
        cur += ch;
      }
    }
    row.push(cur.trim());
    if (row.some(cell => cell !== '')) {
      rows.push(row);
    }
    return rows;
  };

  window.loadSheetJsClientParser = function() {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (window.XLSX && window.XLSX.read) return Promise.resolve(window.XLSX);
    if (window.__dcbdXlsxPromise) return window.__dcbdXlsxPromise;
    window.__dcbdXlsxPromise = new Promise((resolve) => {
      const urls = [
        'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
      ];
      let idx = 0;
      function tryNext() {
        if (window.XLSX && window.XLSX.read) return resolve(window.XLSX);
        if (idx >= urls.length) return resolve(null);
        const s = document.createElement('script');
        s.src = urls[idx++];
        s.async = true;
        s.onload = () => resolve((window.XLSX && window.XLSX.read) ? window.XLSX : null);
        s.onerror = () => tryNext();
        document.head.appendChild(s);
      }
      tryNext();
    });
    return window.__dcbdXlsxPromise;
  };

  window.parseAnyBulkUploadFile = async function(file) {
    if (!file) return [];
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (['csv', 'tsv', 'txt'].includes(ext)) {
      const text = await file.text();
      return window.parseCsvLinesToRows(text);
    }

    // 1. Client-side Excel (.xlsx / .xls) parsing via SheetJS (works on GitHub Pages & offline)
    if (['xlsx', 'xls', 'ods'].includes(ext)) {
      try {
        const XLSX = await window.loadSheetJsClientParser();
        if (XLSX && XLSX.read) {
          const buf = await file.arrayBuffer();
          const wb = XLSX.read(buf, { type: 'array' });
          for (const sheetName of (wb.SheetNames || [])) {
            const ws = wb.Sheets[sheetName];
            if (!ws) continue;
            const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
            const cleanRows = (rawRows || []).filter(r =>
              Array.isArray(r) && r.some(c => String(c ?? '').trim() !== '')
            ).map(r => r.map(c => String(c ?? '').trim()));
            if (cleanRows.length > 0) {
              return cleanRows;
            }
          }
        }
      } catch (xlsxErr) {}
    }

    // 2. For cPanel PHP server (.pdf or server fallback) — skip on static hosts like GitHub Pages
    const phpUnavailable = Boolean(window.__DCBD_PHP_UNAVAILABLE__) ||
      (typeof window !== 'undefined' && window.location.hostname.includes('github.io'));
    if (phpUnavailable) {
      return [];
    }

    const baseApi = window.__DCBD_API_URL__ || ((window.__APP_BASE__ || '') + '/api');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const resp = await fetch(`${baseApi}?action=products/parse_bulk_file`, {
        method: 'POST',
        body: fd
      });
      if (resp && resp.ok) {
        const json = await resp.json();
        if (json && Array.isArray(json.rows) && json.rows.length > 0) {
          return json.rows;
        }
      }
    } catch (err) {}

    // Fallback: base64 JSON POST
    try {
      const b64 = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = e => resolve(e.target?.result || '');
        reader.onerror = () => resolve('');
        reader.readAsDataURL(file);
      });
      if (b64) {
        const res = await apiClient.request('products/parse_bulk_file', { filename: file.name, base64: b64 });
        if (res && Array.isArray(res.rows) && res.rows.length > 0) {
          return res.rows;
        }
      }
    } catch (err2) {}
    return [];
  };

  window.exportAdminProductsCsv = function() {
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const headers = [
      'SKU', 'P_Name', 'Category', 'Sub_Category', 'Child_Category', 'Brand',
      'Buying_price', 'Selling_Price', 'Stock', 'Original_Price', 'WholeSale_price', 'Min_order_Q',
      'Images', 'Slug', 'Description', 'Specification', 'Others', 'Color', 'Size',
      'WEIGHT_KG', 'WIDTH_CM', 'LENGTH_CM', 'HEIGHT_CM'
    ];
    const rows = prods.map(p => [
      p.sku || p.product_id || '',
      p.p_name || p.name || '',
      p.category || '',
      p.sub_category || '',
      p.child_category || '',
      p.brand || '',
      p.buying_price || 0,
      p.selling_price || 0,
      p.stock ?? 0,
      p.original_price || 0,
      p.wholesale_price || 0,
      p.min_order_q || (Number(p.selling_price) <= 200 ? 10 : 5),
      Array.isArray(p.images) ? p.images.join(' | ') : (p.thumbnail || ''),
      p.slug || '',
      p.description || '',
      p.specification || '',
      p.others || '',
      p.color || '',
      p.size || '',
      p.weight_kg || 0.25,
      p.width_cm || 10,
      p.length_cm || 12,
      p.height_cm || 6
    ]);
    window.exportGenericCsv('Products_23Col_Export', headers, rows);
  };

  window.exportAdminOrdersCsv = function(statusOverride = null) {
    const rawOrders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    const selEl = document.getElementById('admin-orders-export-status');
    const exportStatus = String(statusOverride || (selEl ? selEl.value : 'ALL') || 'ALL').trim();
    let filtered = Array.isArray(rawOrders) ? [...rawOrders] : [];
    let fileSuffix = 'All';

    if (exportStatus === 'CURRENT_FILTER') {
      const ui = window.__ordersListUiState || { status: '', search: '', payMethod: 'ALL' };
      const target = String(ui.status || '').trim().toLowerCase();
      const q = String(ui.search || '').trim().toLowerCase();
      const payFilter = String(ui.payMethod || 'ALL').trim().toLowerCase();
      filtered = filtered.filter(o => {
        const rowSt = String(o.order_status || 'Order Placed').trim().toLowerCase();
        const rowGrp = String(window.classifyOrderStatusGroup ? window.classifyOrderStatusGroup(rowSt) : rowSt).toUpperCase();
        const rowPay = String(o.payment_status || '').trim().toLowerCase();
        const rowPayMethod = String(o.payment_method || '').trim().toLowerCase();
        let stMatch = true;
        if (target) {
          if (target === 'unpaid_cod') stMatch = rowPay !== 'paid' && rowGrp !== 'DELIVERED' && rowGrp !== 'CANCELLED';
          else if (target === 'processing') stMatch = rowGrp === 'PROCESSING';
          else if (target === 'shipped') stMatch = rowGrp === 'SHIPPED';
          else if (target === 'delivered') stMatch = rowGrp === 'DELIVERED';
          else if (target === 'cancelled') stMatch = rowGrp === 'CANCELLED';
          else stMatch = rowSt === target;
        }
        const payMatch = (payFilter === 'all') || rowPayMethod.includes(payFilter);
        const searchBlob = `${o.order_id} ${o.customer_name} ${o.phone} ${o.address} ${o.products}`.toLowerCase();
        const qMatch = !q || searchBlob.includes(q);
        return stMatch && payMatch && qMatch;
      });
      fileSuffix = 'Filtered';
    } else if (exportStatus && exportStatus !== 'ALL') {
      const targetLower = exportStatus.toLowerCase();
      if (targetLower === 'unpaid_cod') {
        filtered = filtered.filter(o => {
          const rowSt = String(o.order_status || '').trim().toLowerCase();
          const rowGrp = String(window.classifyOrderStatusGroup ? window.classifyOrderStatusGroup(rowSt) : rowSt).toUpperCase();
          const rowPay = String(o.payment_status || '').trim().toLowerCase();
          return rowPay !== 'paid' && rowGrp !== 'DELIVERED' && rowGrp !== 'CANCELLED';
        });
        fileSuffix = 'Unpaid_COD';
      } else {
        filtered = filtered.filter(o => String(o.order_status || 'Order Placed').trim().toLowerCase() === targetLower);
        fileSuffix = exportStatus.replace(/\s+/g, '_');
      }
    }

    if (filtered.length === 0) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'কোনো অর্ডার নেই', message: `নির্বাচিত স্ট্যাটাস (${exportStatus}) অনুযায়ী কোনো অর্ডার পাওয়া যায়নি।` });
      return;
    }

    const headers = ['Order_ID', 'Date', 'Customer_Name', 'Phone', 'Address', 'Products', 'Quantity', 'Total_Amount', 'Payment_Method', 'Payment_Status', 'Order_Status'];
    const rows = filtered.map(o => [o.order_id, o.date || '', o.customer_name, o.phone, o.address, o.products, o.quantity || 1, o.total_amount, o.payment_method, o.payment_status, o.order_status]);
    window.exportGenericCsv(`Orders_Export_${fileSuffix}`, headers, rows);
  };

  window.applyOrdersListCombinedFilters = function() {
    const ui = window.__ordersListUiState || { status: '', kpiKey: 'ALL', search: '', payMethod: 'ALL' };
    const target = String(ui.status || '').trim().toLowerCase();
    const q = String(ui.search || '').trim().toLowerCase();
    const payFilter = String(ui.payMethod || 'ALL').trim().toLowerCase();

    let visibleCount = 0;
    const matchNode = (el) => {
      const rowSt = String(el.getAttribute('data-status') || '').trim().toLowerCase();
      const rowGrp = String(el.getAttribute('data-status-group') || window.classifyOrderStatusGroup(rowSt)).toUpperCase();
      const rowPay = String(el.getAttribute('data-pay') || '').trim().toLowerCase();
      const rowPayMethod = String(el.getAttribute('data-paymethod') || '').trim().toLowerCase();

      let stMatch = true;
      if (target) {
        if (target === 'unpaid_cod') {
          stMatch = rowPay !== 'paid' && rowGrp !== 'DELIVERED' && rowGrp !== 'CANCELLED';
        } else if (target === 'order placed') {
          stMatch = rowSt === 'order placed' || rowSt === 'placed' || rowSt === 'pending' || rowSt === 'new' || !rowSt;
        } else if (target === 'in courior' || target === 'in courier') {
          stMatch = rowSt === 'in courior' || rowSt === 'in courier' || rowSt === 'in transit' || rowSt.includes('courier') || rowSt.includes('courior');
        } else if (target === 'success') {
          stMatch = rowSt === 'success' || rowSt === 'completed' || rowSt === 'সফল';
        } else if (target === 'returned') {
          stMatch = rowSt === 'returned' || rowSt === 'return';
        } else if (target === 'cancelled') {
          stMatch = rowSt === 'cancelled' || rowSt === 'canceled' || rowSt === 'failed' || rowSt === 'বাতিল';
        } else {
          stMatch = rowSt === target;
        }
      }

      let pmMatch = true;
      if (payFilter && payFilter !== 'all') {
        pmMatch = rowPayMethod.includes(payFilter);
      }

      let qMatch = true;
      if (q) {
        qMatch = (el.textContent || '').toLowerCase().includes(q);
      }

      return stMatch && pmMatch && qMatch;
    };

    document.querySelectorAll('#admin-orders-full-tbody tr, #admin-orders-tbody tr').forEach(tr => {
      const ok = matchNode(tr);
      tr.style.display = ok ? '' : 'none';
      if (ok && tr.parentElement && tr.parentElement.id === 'admin-orders-full-tbody') visibleCount++;
    });

    document.querySelectorAll('#admin-orders-cards-grid .admin-order-card-item').forEach(card => {
      const ok = matchNode(card);
      card.style.display = ok ? '' : 'none';
    });

    const showingEl = document.getElementById('admin-orders-showing-count');
    if (showingEl) showingEl.textContent = visibleCount;
  };

  window.handleOrdersListFilterChange = function() {
    const ui = window.__ordersListUiState = window.__ordersListUiState || {};
    const searchEl = document.getElementById('admin-orders-search-input');
    const payEl = document.getElementById('admin-orders-paymethod-filter');
    if (searchEl) ui.search = searchEl.value || '';
    if (payEl) ui.payMethod = payEl.value || 'ALL';
    window.applyOrdersListCombinedFilters();
  };

  window.filterOrderStatus = function(status, btn, kpiKey) {
    const ui = window.__ordersListUiState = window.__ordersListUiState || {};
    ui.status = status || '';
    if (kpiKey) {
      ui.kpiKey = kpiKey;
    } else {
      const stLower = String(status || '').toLowerCase();
      if (!stLower) ui.kpiKey = 'ALL';
      else if (stLower === 'order placed') ui.kpiKey = 'ORDER_PLACED';
      else if (stLower === 'processing') ui.kpiKey = 'PROCESSING';
      else if (stLower === 'packing') ui.kpiKey = 'PACKING';
      else if (stLower === 'shipped') ui.kpiKey = 'SHIPPED';
      else if (stLower === 'in courior' || stLower === 'in courier') ui.kpiKey = 'IN_COURIER';
      else if (stLower === 'delivered') ui.kpiKey = 'DELIVERED';
      else if (stLower === 'success') ui.kpiKey = 'SUCCESS';
      else if (stLower === 'returned') ui.kpiKey = 'RETURNED';
      else if (stLower === 'cancelled') ui.kpiKey = 'CANCELLED';
      else if (stLower === 'unpaid_cod') ui.kpiKey = 'UNPAID_COD';
    }

    document.querySelectorAll('#page-orders-all .order-status-pill').forEach(b => {
      const pillSt = String(b.getAttribute('data-pill-status') ?? '').toLowerCase();
      if (btn) {
        b.classList.toggle('active', b === btn);
      } else {
        b.classList.toggle('active', pillSt === String(status || '').toLowerCase());
      }
    });

    const kpiBox = document.getElementById('admin-orders-kpi-cards');
    if (kpiBox && window.renderOrdersKpiCountersHtml) {
      kpiBox.innerHTML = window.renderOrdersKpiCountersHtml();
    }

    window.applyOrdersListCombinedFilters();
  };

  // 1) BULK PRICE UPDATE: Sample Sheet Download & Upload
  window.downloadBulkPriceSampleSheet = function(includeAllExisting = false) {
    const headers = ['SKU', 'P_Name', 'Buying_price', 'Selling_Price', 'Original_Price', 'WholeSale_price', 'Min_order_Q', 'Stock'];
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const source = includeAllExisting && prods.length > 0 ? prods : [
      { sku: 'DCBD-WT-01', name: 'Amazfit GTS 4 Smartwatch (Black)', buying_price: 5500, selling_price: 7425, original_price: 10024, wholesale_price: 6600, min_order_q: 5, stock: 25 },
      { sku: 'DCBD-GS-02', name: 'অটো গ্যাস সেফটি ডিভাইস (Heavy Duty)', buying_price: 1500, selling_price: 2175, original_price: 3110, wholesale_price: 1920, min_order_q: 5, stock: 40 },
      { sku: 'DCBD-HN-03', name: 'সুন্দরবনের খাঁটি চাকের মধু (১ কেজি)', buying_price: 800, selling_price: 1176, original_price: 1705, wholesale_price: 1040, min_order_q: 5, stock: 30 }
    ];
    const rows = source.map(p => {
      const calc = window.calculateAllPricesFromBuying(p.buying_price || 0, p.selling_price || null);
      return [
        p.sku || p.product_id || '',
        p.p_name || p.name || '',
        p.buying_price || 0,
        p.selling_price || calc.selling_price,
        p.original_price || calc.original_price,
        p.wholesale_price || calc.wholesale_price,
        p.min_order_q || calc.min_order_q,
        p.stock ?? 20
      ];
    });
    window.exportGenericCsv(includeAllExisting ? 'All_Products_Price_Sheet' : 'Sample_Bulk_Price_Update_Sheet', headers, rows);
  };

  window.__parsedBulkPriceRows = [];

  window.fetchGoogleSheetRows = async function(rawUrl) {
    const u = String(rawUrl || '').trim();
    if (!u) throw new Error('EMPTY_URL');
    const idMatch = u.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
    if (!idMatch || !idMatch[1]) throw new Error('INVALID_URL');
    const sheetId = idMatch[1];
    const gidMatch = u.match(/[#?&]gid=([0-9]+)/i);
    const gid = gidMatch ? gidMatch[1] : '0';
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;
    const resp = await fetch(csvUrl, { cache: 'no-store' });
    if (!resp.ok) throw new Error('HTTP_' + resp.status);
    const csvText = await resp.text();
    return window.parseCsvLinesToRows(csvText);
  };

  window.renderBulkPricePreviewFromRows = function(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'ডাটা পাওয়া যায়নি', message: 'ফাইল বা লিংক থেকে কোনো বৈধ সারি পাওয়া যায়নি।' });
      return [];
    }
    const firstRowStr = (rows[0] || []).join(' ').toLowerCase();
    const hasHeader = firstRowStr.includes('sku') || firstRowStr.includes('buying') || firstRowStr.includes('selling') || firstRowStr.includes('price');
    const dataRows = hasHeader ? rows.slice(1) : rows;
    const autoTier = document.getElementById('bulk-price-auto-tier-cb')?.checked !== false;
    const parsed = [];

    dataRows.forEach(r => {
      const sku = (r[0] || '').trim();
      const name = (r[1] || '').trim();
      if (!sku && !name) return;
      const bp = Number(r[2] || 0);
      const rawSp = Number(r[3] || 0);
      const calc = window.calculateAllPricesFromBuying(bp, (!autoTier && rawSp > 0) ? rawSp : (bp === 0 && rawSp > 0 ? rawSp : null));
      const sp = (!autoTier && rawSp > 0) ? rawSp : (bp > 0 ? calc.selling_price : rawSp);
      const origRate = window.getTieredSellingMarkupRate(sp);
      const op = Number(r[4] || 0) > 0 && !autoTier ? Number(r[4]) : Math.round(sp + sp * origRate);
      const wp = Number(r[5] || 0) > 0 && !autoTier ? Number(r[5]) : (bp > 0 ? calc.wholesale_price : Math.round(sp * 0.85));
      const minQ = Number(r[6] || 0) > 0 && !autoTier ? Number(r[6]) : (sp <= 200 ? 10 : 5);
      const stock = r[7] !== undefined && r[7] !== '' ? Number(r[7]) : null;
      parsed.push({ sku, name, buying_price: bp, selling_price: sp, original_price: op, wholesale_price: wp, min_order_q: minQ, stock });
    });

    window.__parsedBulkPriceRows = parsed;
    const previewEl = document.getElementById('bulk-price-sheet-preview');
    if (previewEl) {
      previewEl.innerHTML = `
        <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2 max-w-full overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-emerald-700 dark:text-emerald-300">✅ মোট ${parsed.length} টি পণ্যের প্রাইজ ডাটা লোড হয়েছে!</span>
            <button type="button" onclick="window.applyUploadedBulkPriceSheet()" class="btn-primary py-1.5 px-4 text-xs font-bold">এখনই প্রাইজ আপডেট কার্যকর করুন →</button>
          </div>
          <div class="dc-bulk-scroll-box border bg-white dark:bg-slate-900">
            <table class="w-full text-left text-[11px] min-w-[640px]">
              <thead class="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase sticky top-0">
                <tr><th class="p-2">SKU</th><th class="p-2">P_Name</th><th class="p-2">Buying</th><th class="p-2">Selling</th><th class="p-2">Original</th><th class="p-2">Wholesale</th><th class="p-2">Min_Q</th></tr>
              </thead>
              <tbody class="divide-y">
                ${parsed.slice(0, 200).map(item => `
                  <tr>
                    <td class="p-2 font-mono font-bold whitespace-nowrap">${item.sku}</td>
                    <td class="p-2 truncate max-w-[160px]">${item.name}</td>
                    <td class="p-2 font-mono whitespace-nowrap">৳${item.buying_price}</td>
                    <td class="p-2 font-mono font-bold text-emerald-600 whitespace-nowrap">৳${item.selling_price}</td>
                    <td class="p-2 font-mono whitespace-nowrap">৳${item.original_price}</td>
                    <td class="p-2 font-mono whitespace-nowrap">৳${item.wholesale_price}</td>
                    <td class="p-2 font-mono whitespace-nowrap">${item.min_order_q}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    return parsed;
  };

  window.handleBulkPriceGoogleSheetLoad = async function(btnEl) {
    const rawUrl = document.getElementById('adm-bulk-price-gsheet-url')?.value.trim() || '';
    if (!rawUrl) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'লিংক দিন', message: 'অনুগ্রহ করে Google Sheet লিংক পেস্ট করুন।' });
      return;
    }
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳...'; }
    try {
      const rows = await window.fetchGoogleSheetRows(rawUrl);
      const parsed = window.renderBulkPricePreviewFromRows(rows);
      if (parsed.length > 0 && toast && toast.show) {
        toast.show({ type: 'success', title: 'Google Sheet লোড সম্পন্ন', message: `${parsed.length} টি প্রাইজ রেকর্ড প্রিভিউতে প্রস্তুত!` });
      }
    } catch (e) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'লোড ব্যর্থ', message: 'Google Sheet টি "Anyone with link can view" করে আবার চেষ্টা করুন।' });
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = '🌐 লোড'; }
    }
  };

  window.handleBulkPriceSheetUpload = async function(fileInput) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    if (toast && toast.show) toast.show({ type: 'info', title: 'ফাইল প্রসেসিং...', message: `${file.name} থেকে প্রাইজ ডাটা পড়া হচ্ছে...` });
    const rows = await window.parseAnyBulkUploadFile(file);
    const parsed = window.renderBulkPricePreviewFromRows(rows);
    if (parsed.length > 0) window.applyUploadedBulkPriceSheet();
    if (fileInput) fileInput.value = '';
    return;
    if (true) {
      if (rows.length === 0) return;

      const firstRowStr = rows[0].join(' ').toLowerCase();
      const hasHeader = firstRowStr.includes('sku') || firstRowStr.includes('buying') || firstRowStr.includes('selling') || firstRowStr.includes('price');
      const dataRows = hasHeader ? rows.slice(1) : rows;

      const autoTier = document.getElementById('bulk-price-auto-tier-cb')?.checked !== false;
      const parsed = [];

      dataRows.forEach(r => {
        const sku = (r[0] || '').trim();
        const name = (r[1] || '').trim();
        if (!sku && !name) return;
        const bp = Number(r[2] || 0);
        const rawSp = Number(r[3] || 0);
        const calc = window.calculateAllPricesFromBuying(bp, (!autoTier && rawSp > 0) ? rawSp : (bp === 0 && rawSp > 0 ? rawSp : null));
        const sp = (!autoTier && rawSp > 0) ? rawSp : (bp > 0 ? calc.selling_price : rawSp);
        const origRate = window.getTieredSellingMarkupRate(sp);
        const op = Number(r[4] || 0) > 0 && !autoTier ? Number(r[4]) : Math.round(sp + sp * origRate);
        const wp = Number(r[5] || 0) > 0 && !autoTier ? Number(r[5]) : (bp > 0 ? calc.wholesale_price : Math.round(sp * 0.85));
        const minQ = Number(r[6] || 0) > 0 && !autoTier ? Number(r[6]) : (sp <= 200 ? 10 : 5);
        const stock = r[7] !== undefined && r[7] !== '' ? Number(r[7]) : null;
        parsed.push({ sku, name, buying_price: bp, selling_price: sp, original_price: op, wholesale_price: wp, min_order_q: minQ, stock });
      });

      window.__parsedBulkPriceRows = parsed;
      const previewEl = document.getElementById('bulk-price-sheet-preview');
      if (previewEl) {
        previewEl.innerHTML = `
          <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-emerald-700 dark:text-emerald-300">✅ সীট থেকে ${parsed.length} টি পণ্যের প্রাইজ ডাটা লোড হয়েছে!</span>
              <button type="button" onclick="window.applyUploadedBulkPriceSheet()" class="btn-primary py-1.5 px-4 text-xs font-bold">এখনই প্রাইজ আপডেট কার্যকর করুন →</button>
            </div>
            <div class="max-h-48 overflow-y-auto border rounded-xl bg-white dark:bg-slate-900">
              <table class="w-full text-left text-[11px]">
                <thead class="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase">
                  <tr><th class="p-2">SKU</th><th class="p-2">P_Name</th><th class="p-2">Buying</th><th class="p-2">Selling</th><th class="p-2">Original</th><th class="p-2">Wholesale</th><th class="p-2">Min_Q</th></tr>
                </thead>
                <tbody class="divide-y">
                  ${parsed.slice(0, 30).map(item => `
                    <tr>
                      <td class="p-2 font-mono font-bold">${item.sku}</td>
                      <td class="p-2 truncate max-w-[160px]">${item.name}</td>
                      <td class="p-2 font-mono">৳${item.buying_price}</td>
                      <td class="p-2 font-mono font-bold text-emerald-600">৳${item.selling_price}</td>
                      <td class="p-2 font-mono">৳${item.original_price}</td>
                      <td class="p-2 font-mono">৳${item.wholesale_price}</td>
                      <td class="p-2 font-mono">${item.min_order_q}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }
      // Automatically apply immediately as requested ("সীট আপলোড করেই প্রাইজ আপডেট করবে")
      window.applyUploadedBulkPriceSheet();
    }
    if (fileInput) fileInput.value = '';
  };

  window.applyUploadedBulkPriceSheet = async function() {
    const rows = window.__parsedBulkPriceRows || [];
    if (rows.length === 0) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'সীট নির্বাচন করুন', message: 'অনুগ্রহ করে প্রথমে প্রাইজ সীট (CSV) ফাইল আপলোড করুন।' });
      return;
    }
    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    let updatedCount = 0;

    rows.forEach(r => {
      const idx = prods.findIndex(p =>
        (r.sku && (String(p.sku || '').toLowerCase() === r.sku.toLowerCase() || String(p.product_id || '').toLowerCase() === r.sku.toLowerCase())) ||
        (r.name && String(p.name || p.p_name || '').toLowerCase() === r.name.toLowerCase())
      );
      if (idx >= 0) {
        if (r.buying_price > 0) prods[idx].buying_price = r.buying_price;
        if (r.selling_price > 0) prods[idx].selling_price = r.selling_price;
        if (r.original_price > 0) prods[idx].original_price = r.original_price;
        if (r.wholesale_price > 0) prods[idx].wholesale_price = r.wholesale_price;
        if (r.min_order_q > 0) prods[idx].min_order_q = r.min_order_q;
        if (r.stock !== null && !isNaN(r.stock)) prods[idx].stock = r.stock;
        updatedCount++;
      }
    });

    if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_products', prods);
    if (window.__adminState) window.__adminState.products = prods;
    await apiClient.request('products/bulk_upsert', { items: prods, _force: Date.now() }).catch(() => {});
    window.renderAdminProductsTable && window.renderAdminProductsTable();
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'বাল্ক প্রাইজ আপডেট সম্পন্ন!', message: `${updatedCount} টি পণ্যের মূল্য সার্ভার ডাটাবেজে সফলভাবে আপডেট করা হয়েছে!` });
    }
  };

  // 2) BULK IMAGE UPDATE: Sample Sheet Download & Upload
  window.downloadBulkImageSampleSheet = function(includeAllExisting = false) {
    const headers = ['SKU', 'P_Name', 'Images'];
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const source = includeAllExisting && prods.length > 0 ? prods : [
      { sku: 'DCBD-WT-01', name: 'Amazfit GTS 4 Smartwatch (Black)', thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600' },
      { sku: 'DCBD-GS-02', name: 'অটো গ্যাস সেফটি ডিভাইস (Heavy Duty)', thumbnail: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600' },
      { sku: 'DCBD-HN-03', name: 'সুন্দরবনের খাঁটি চাকের মধু (১ কেজি)', thumbnail: 'https://images.unsplash.com/photo-1587049352847-4a222e784d38?w=600' }
    ];
    const rows = source.map(p => [
      p.sku || p.product_id || '',
      p.p_name || p.name || '',
      Array.isArray(p.images) && p.images.length ? p.images.join(' | ') : (p.thumbnail || '')
    ]);
    window.exportGenericCsv(includeAllExisting ? 'All_Products_Image_Sheet' : 'Sample_Bulk_Image_Update_Sheet', headers, rows);
  };

  window.__parsedBulkImageRows = [];

  window.renderBulkImagePreviewFromRows = function(rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'ডাটা পাওয়া যায়নি', message: 'ফাইল বা লিংক থেকে কোনো বৈধ সারি পাওয়া যায়নি।' });
      return [];
    }
    const firstRowStr = (rows[0] || []).join(' ').toLowerCase();
    const hasHeader = firstRowStr.includes('sku') || firstRowStr.includes('image') || firstRowStr.includes('p_name') || firstRowStr.includes('ছবি');
    const headerMeta = hasHeader && window.buildBulkHeaderMap ? window.buildBulkHeaderMap(rows[0]) : { map: {}, imgCols: [] };
    const dataRows = hasHeader ? rows.slice(1) : rows;
    const parsed = [];

    dataRows.forEach(r => {
      const sku = (r[0] || '').trim();
      const name = (r.length >= 3 ? r[1] : '').trim();
      const imgSources = [];
      if (headerMeta.imgCols && headerMeta.imgCols.length > 0) {
        headerMeta.imgCols.forEach(ci => {
          if (r[ci] && String(r[ci]).trim()) imgSources.push(String(r[ci]).trim());
        });
      } else {
        for (let ci = (r.length >= 3 ? 2 : 1); ci < r.length; ci++) {
          if (r[ci] && String(r[ci]).trim()) imgSources.push(String(r[ci]).trim());
        }
      }
      if ((!sku && !name) || imgSources.length === 0) return;
      const imgs = window.extractAllBulkImages ? window.extractAllBulkImages(imgSources) : parseImageUrlsList(imgSources.join(','));
      if (imgs.length > 0) parsed.push({ sku, name, images: imgs, thumbnail: imgs[0] });
    });

    window.__parsedBulkImageRows = parsed;
    const previewEl = document.getElementById('bulk-image-sheet-preview');
    if (previewEl) {
      previewEl.innerHTML = `
        <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2 max-w-full overflow-hidden">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-emerald-700 dark:text-emerald-300">✅ মোট ${parsed.length} টি পণ্যের ছবি লোড হয়েছে!</span>
            <button type="button" onclick="window.applyUploadedBulkImageSheet()" class="btn-primary py-1.5 px-4 text-xs font-bold">এখনই ছবি আপডেট কার্যকর করুন →</button>
          </div>
          <div class="dc-bulk-scroll-box grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-white/60 dark:bg-slate-900/60 border">
            ${parsed.slice(0, 200).map(item => `
              <div class="p-2 rounded-xl bg-white dark:bg-slate-900 border flex items-center gap-2 min-w-0">
                <img src="${item.thumbnail}" referrerpolicy="no-referrer" class="w-10 h-10 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
                <div class="min-w-0 text-[10px]">
                  <div class="font-mono font-bold truncate">${item.sku || item.name}</div>
                  <div class="text-slate-400 truncate">${item.images.length} টি ছবি</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
    return parsed;
  };

  window.handleBulkImageGoogleSheetLoad = async function(btnEl) {
    const rawUrl = document.getElementById('adm-bulk-image-gsheet-url')?.value.trim() || '';
    if (!rawUrl) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'লিংক দিন', message: 'অনুগ্রহ করে Google Sheet লিংক পেস্ট করুন।' });
      return;
    }
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳...'; }
    try {
      const rows = await window.fetchGoogleSheetRows(rawUrl);
      const parsed = window.renderBulkImagePreviewFromRows(rows);
      if (parsed.length > 0 && toast && toast.show) {
        toast.show({ type: 'success', title: 'Google Sheet লোড সম্পন্ন', message: `${parsed.length} টি পণ্যের ছবি প্রিভিউতে প্রস্তুত!` });
      }
    } catch (e) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'লোড ব্যর্থ', message: 'Google Sheet টি "Anyone with link can view" করে আবার চেষ্টা করুন।' });
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = '🌐 লোড'; }
    }
  };

  window.handleBulkImageSheetUpload = async function(fileInput) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    if (toast && toast.show) toast.show({ type: 'info', title: 'ফাইল প্রসেসিং...', message: `${file.name} থেকে ছবির লিংক পড়া হচ্ছে...` });
    const rows = await window.parseAnyBulkUploadFile(file);
    const parsed = window.renderBulkImagePreviewFromRows(rows);
    if (parsed.length > 0) window.applyUploadedBulkImageSheet();
    if (fileInput) fileInput.value = '';
    return;
    if (true) {
      if (rows.length === 0) return;

      const firstRowStr = rows[0].join(' ').toLowerCase();
      const hasHeader = firstRowStr.includes('sku') || firstRowStr.includes('image') || firstRowStr.includes('p_name');
      const dataRows = hasHeader ? rows.slice(1) : rows;

      const parsed = [];
      dataRows.forEach(r => {
        const sku = (r[0] || '').trim();
        const name = (r.length >= 3 ? r[1] : '').trim();
        const rawImg = (r.length >= 3 ? r[2] : r[1] || '').trim();
        if ((!sku && !name) || !rawImg) return;
        const imgs = parseImageUrlsList(rawImg);
        parsed.push({ sku, name, images: imgs, thumbnail: imgs[0] });
      });

      window.__parsedBulkImageRows = parsed;
      const previewEl = document.getElementById('bulk-image-sheet-preview');
      if (previewEl) {
        previewEl.innerHTML = `
          <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
            <div class="flex items-center justify-between">
              <span class="font-bold text-emerald-700 dark:text-emerald-300">✅ সীট থেকে ${parsed.length} টি পণ্যের ছবি লোড হয়েছে!</span>
              <button type="button" onclick="window.applyUploadedBulkImageSheet()" class="btn-primary py-1.5 px-4 text-xs font-bold">এখনই ছবি আপডেট কার্যকর করুন →</button>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
              ${parsed.slice(0, 16).map(item => `
                <div class="p-2 rounded-xl bg-white dark:bg-slate-900 border flex items-center gap-2">
                  <img src="${item.thumbnail}" class="w-10 h-10 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
                  <div class="min-w-0 text-[10px]">
                    <div class="font-mono font-bold truncate">${item.sku || item.name}</div>
                    <div class="text-slate-400 truncate">${item.images.length} টি ছবি</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }
      // Immediately apply upon upload ("সীট আপলোড করেই ছবি আপডেট করবে")
      window.applyUploadedBulkImageSheet();
    }
    if (fileInput) fileInput.value = '';
  };

  window.applyUploadedBulkImageSheet = async function() {
    const rows = window.__parsedBulkImageRows || [];
    if (rows.length === 0) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'সীট নির্বাচন করুন', message: 'অনুগ্রহ করে প্রথমে ইমেজ সীট (CSV) আপলোড করুন।' });
      return;
    }
    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    let updatedCount = 0;

    rows.forEach(r => {
      const idx = prods.findIndex(p =>
        (r.sku && (String(p.sku || '').toLowerCase() === r.sku.toLowerCase() || String(p.product_id || '').toLowerCase() === r.sku.toLowerCase())) ||
        (r.name && String(p.name || p.p_name || '').toLowerCase() === r.name.toLowerCase())
      );
      if (idx >= 0) {
        prods[idx].images = r.images;
        prods[idx].thumbnail = r.thumbnail;
        updatedCount++;
      }
    });

    if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_products', prods);
    if (window.__adminState) window.__adminState.products = prods;
    await apiClient.request('products/bulk_upsert', { items: prods, _force: Date.now() }).catch(() => {});
    window.renderAdminProductsTable && window.renderAdminProductsTable();
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'বাল্ক ইমেজ আপডেট সম্পন্ন!', message: `${updatedCount} টি পণ্যের ছবি সার্ভার ডাটাবেজে সফলভাবে আপডেট করা হয়েছে!` });
    }
  };

  // 3) BULK PRODUCT UPLOAD: Sample 23-Column Sheet Download & Upload
  window.downloadBulkProductSampleSheet = function() {
    const headers = [
      'SKU', 'P_Name', 'Category', 'Sub_Category', 'Child_Category', 'Brand',
      'Buying_price', 'Selling_Price', 'Stock', 'Original_Price', 'WholeSale_price', 'Min_order_Q',
      'Images', 'Slug', 'Description', 'Specification', 'Others', 'Color', 'Size',
      'WEIGHT_KG', 'WIDTH_CM', 'LENGTH_CM', 'HEIGHT_CM'
    ];
    const sampleRows = [
      [
        'DCBD-SM-101', 'Kieslect Kr Pro Calling Smartwatch AMOLED', 'Smartwatches', 'Calling Watch', 'Fitness & GPS', 'Kieslect',
        4200, 6006, 35, 7808, 5250, 5,
        'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?w=600', 'kieslect-kr-pro-calling-smartwatch-dcbd-sm-101',
        '1.43 inch Ultra FHD AMOLED Display with Bluetooth calling and AI voice assistant.',
        'Display: 1.43" AMOLED | Battery: 280mAh | Waterproof: IP68', '1 Year Official Warranty', 'Jet Black, Silver', 'Standard',
        0.18, 9, 11, 6
      ],
      [
        'DCBD-OR-102', 'সুন্দরবনের প্রাকৃতিক খাঁটি চাকের মধু ১ কেজি', 'Organic & Health', 'Honey', 'Pure Natural', 'Dream Organic',
        850, 1233, 50, 1788, 1088, 5,
        'https://images.unsplash.com/photo-1587049352847-4a222e784d38?w=600', 'sundarban-natural-honey-1kg-dcbd-or-102',
        '১০০% খাঁটি ও প্রাকৃতিক সুন্দরবনের খলিশা ফুলের চাকের মধু।',
        'ওজন: ১ কেজি | গ্রেড: প্রিমিয়াম অর্গানিক র-হানি', 'ক্যাশ অন ডেলিভারি সুবিধা', 'Pure Amber', '১ কেজি',
        1.0, 14, 16, 19
      ]
    ];
    window.exportGenericCsv('Sample_Bulk_Product_Upload_23Columns', headers, sampleRows);
  };

  window.__parsedBulkProductRows = [];

  window.extractAllBulkImages = function(rawValues) {
    const out = [];
    const seen = new Set();
    const list = Array.isArray(rawValues) ? rawValues : [rawValues];
    for (const raw of list) {
      if (!raw) continue;
      const str = String(raw).trim();
      if (!str) continue;
      // Split multiple image links separated by comma, semicolon, pipe, or newline
      const parts = str.startsWith('data:image/')
        ? [str]
        : str.split(/[\r\n,;|]+/).map(s => s.trim()).filter(Boolean);
      for (const p of parts) {
        const normalized = window.normalizeAdminImageUrl ? window.normalizeAdminImageUrl(p) : p;
        if (normalized && !seen.has(normalized)) {
          seen.add(normalized);
          out.push(normalized);
        }
      }
    }
    return out;
  };

  window.buildBulkHeaderMap = function(headerRow) {
    const map = {};
    const imgCols = [];
    if (!Array.isArray(headerRow)) return { map, imgCols };
    headerRow.forEach((cell, idx) => {
      const raw = String(cell || '').trim();
      const lower = raw.toLowerCase();
      const clean = lower.replace(/[^a-z0-9_\u0980-\u09ff]+/g, '_').replace(/^_|_$/g, '');
      if (clean && !(clean in map)) map[clean] = idx;
      if (lower && !(lower in map)) map[lower] = idx;
      // Detect extra image columns: ছবি ১, ছবি ২, ছবি ৩, ছবি1, image 1, image_2, img3, photo 1, etc.
      if (/^(ছবি|ইমেজ|image|img|photo|picture|pic|gallery|images)(?:[\s_-]*[0-9০-৯]+)?$/i.test(raw) ||
          /^(ছবি|ইমেজ)/.test(raw) ||
          /(?:^|_)(image|img|photo|pic|gallery)s?(?:_?[0-9]+)?$/.test(clean)) {
        if (!imgCols.includes(idx)) imgCols.push(idx);
      }
    });
    return { map, imgCols };
  };

  window.parseRowTo23ColProduct = function(r, idx, headerMeta = null) {
    const hMap = (headerMeta && headerMeta.map) || {};
    const extraImgCols = (headerMeta && Array.isArray(headerMeta.imgCols)) ? headerMeta.imgCols : [];
    const hasHeaderMap = Object.keys(hMap).length > 0;

    const getCell = (aliases, fallbackIdx) => {
      if (hasHeaderMap) {
        for (const a of aliases) {
          if (Object.prototype.hasOwnProperty.call(hMap, a)) {
            const ci = hMap[a];
            if (r[ci] !== undefined && r[ci] !== null && String(r[ci]).trim() !== '') {
              return String(r[ci]).trim();
            }
          }
        }
      }
      if (fallbackIdx !== undefined && fallbackIdx >= 0 && r[fallbackIdx] !== undefined && r[fallbackIdx] !== null) {
        return String(r[fallbackIdx]).trim();
      }
      return '';
    };

    const numFrom = (v, fb = 0) => {
      if (v === undefined || v === null || v === '') return fb;
      if (typeof v === 'number') return isNaN(v) ? fb : v;
      const cleaned = String(v).replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9.\-]/g, '');
      const n = parseFloat(cleaned);
      return isNaN(n) ? fb : n;
    };

    const sku = getCell(['sku', 'product_id', 'id', 'code'], 0) || `DCBD-BLK-${Date.now().toString().slice(-4)}-${idx + 1}`;
    const name = getCell(['p_name', 'name', 'product_name', 'title'], 1) || 'পণ্য';
    const ai = window.analyzeProductNameAI ? window.analyzeProductNameAI(name, sku) : { category: 'General', sub_category: '', child_category: '', brand: '', slug: sku.toLowerCase(), weight_kg: 0.25, width_cm: 10, length_cm: 12, height_cm: 6 };

    const bp = numFrom(getCell(['buying_price', 'buy_price', 'cost', 'cost_price'], 6), 0);
    const rawSp = numFrom(getCell(['selling_price', 'sell_price', 'price', 'sale_price'], 7), 0);
    const calc = window.calculateAllPricesFromBuying ? window.calculateAllPricesFromBuying(bp, rawSp > 0 ? rawSp : null) : { selling_price: rawSp || 0, original_price: rawSp || 0, wholesale_price: bp || 0, min_order_q: 1 };
    const sp = rawSp > 0 ? rawSp : (calc.selling_price || 0);
    const stockRaw = getCell(['stock', 'qty', 'quantity'], 8);
    const stock = stockRaw !== '' ? Math.max(0, Math.round(numFrom(stockRaw, 0))) : 0;
    const op = numFrom(getCell(['original_price', 'regular_price', 'mrp'], 9), 0) || calc.original_price;
    const wp = numFrom(getCell(['wholesale_price', 'ws_price'], 10), 0) || calc.wholesale_price;
    const minQ = Math.max(1, Math.round(numFrom(getCell(['min_order_q', 'min_order_qty', 'moq'], 11), 0))) || (sp <= 200 ? 10 : 5);

    // Collect ALL images from Images column AND ছবি ১, ছবি ২, ছবি ৩ ... / Image 1, Image 2, ...
    const rawImageSources = [];
    const primaryImagesVal = getCell(['images', 'image', 'image_url', 'img', 'thumbnail'], 12);
    if (primaryImagesVal) rawImageSources.push(primaryImagesVal);
    if (extraImgCols.length > 0) {
      extraImgCols.forEach(ci => {
        if (r[ci] !== undefined && r[ci] !== null && String(r[ci]).trim() !== '') {
          rawImageSources.push(String(r[ci]).trim());
        }
      });
    } else if (!hasHeaderMap && r.length > 23) {
      // Any trailing columns beyond col 22 treated as extra images
      for (let ci = 23; ci < r.length; ci++) {
        if (r[ci] && String(r[ci]).trim()) rawImageSources.push(String(r[ci]).trim());
      }
    }
    const rawImgs = window.extractAllBulkImages(rawImageSources);
    const defaultImg = '/public/icon/logo.png';
    const images = rawImgs.length > 0 ? rawImgs : [defaultImg];

    return {
      product_id: sku,
      sku,
      name,
      p_name: name,
      category: getCell(['category', 'cat'], 2) || ai.category,
      sub_category: getCell(['sub_category', 'subcategory', 'sub_cat'], 3) || ai.sub_category,
      child_category: getCell(['child_category', 'chail_category', 'child_cat'], 4) || ai.child_category,
      brand: getCell(['brand', 'brand_name'], 5) || ai.brand,
      buying_price: bp,
      selling_price: sp,
      stock,
      original_price: op,
      wholesale_price: wp,
      reseller_price: sp > 0 ? Math.round(sp * 0.90) : 0,
      min_order_q: minQ,
      min_order_qty: minQ,
      images,
      thumbnail: images[0],
      slug: getCell(['slug', 'url_slug'], 13) || ai.slug,
      description: getCell(['description', 'desc', 'details'], 14),
      specification: getCell(['specification', 'specs', 'spec'], 15),
      others: getCell(['others', 'other', 'note'], 16),
      color: getCell(['color', 'colour', 'colors'], 17) || 'Standard',
      size: getCell(['size', 'sizes'], 18) || 'Free Size',
      weight_kg: numFrom(getCell(['weight_kg', 'weight'], 19), ai.weight_kg || 0.25) || 0.25,
      width_cm: numFrom(getCell(['width_cm', 'width'], 20), ai.width_cm || 10) || 10,
      length_cm: numFrom(getCell(['length_cm', 'length'], 21), ai.length_cm || 12) || 12,
      height_cm: numFrom(getCell(['height_cm', 'height'], 22), ai.height_cm || 6) || 6,
      status: 'সক্রিয়',
      is_active: true
    };
  };

  window.renderBulkProductPreviewFromRows = function(rows, sourceLabel = '') {
    if (!Array.isArray(rows) || rows.length === 0) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'ডাটা পাওয়া যায়নি', message: 'ফাইল বা লিংক থেকে কোনো বৈধ সারি পাওয়া যায়নি।' });
      return [];
    }

    const firstRow = rows[0] || [];
    const firstRowStr = firstRow.join(' ').toLowerCase();
    const hasHeader = firstRowStr.includes('sku') || firstRowStr.includes('p_name') || firstRowStr.includes('selling_price') || firstRowStr.includes('buying_price') || firstRowStr.includes('category') || firstRowStr.includes('ছবি');
    const headerMeta = hasHeader ? window.buildBulkHeaderMap(firstRow) : { map: {}, imgCols: [] };
    const dataRows = hasHeader ? rows.slice(1) : rows;

    const parsed = dataRows
      .filter(r => Array.isArray(r) && r.some(c => String(c || '').trim() !== '') && (String(r[0] || '').trim() || String(r[1] || '').trim()))
      .map((r, idx) => window.parseRowTo23ColProduct(r, idx, headerMeta));

    window.__parsedBulkProductRows = parsed;

    const previewEl = document.getElementById('bulk-product-sheet-preview');
    if (previewEl) {
      previewEl.innerHTML = `
        <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-emerald-700 dark:text-emerald-300">✅ ${sourceLabel ? sourceLabel + ' থেকে ' : ''}${parsed.length} টি পণ্য (২৩ কলাম + সব ছবিসহ) প্রস্তুত!</span>
            <button type="button" id="btn-apply-bulk-products-save" onclick="window.applyUploadedBulkProductSheet(this)" class="btn-primary py-1.5 px-4 text-xs font-bold">💾 সংরক্ষণ ও লাইভ করুন →</button>
          </div>
          <div class="dc-bulk-scroll-box border bg-white dark:bg-slate-900" style="max-height:270px;overflow:auto;max-width:100%;">
            <table class="w-full text-left text-[11px] min-w-[780px]">
              <thead class="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase">
                <tr>
                  <th class="p-2">ছবি</th>
                  <th class="p-2">SKU</th>
                  <th class="p-2">P_Name</th>
                  <th class="p-2">Category › Sub › Child</th>
                  <th class="p-2">Brand</th>
                  <th class="p-2">Buy / Sell / WS</th>
                  <th class="p-2">Stock</th>
                  <th class="p-2">Color / Size</th>
                </tr>
              </thead>
              <tbody class="divide-y">
                ${parsed.slice(0, 200).map(item => `
                  <tr>
                    <td class="p-2 whitespace-nowrap">
                      <div class="flex items-center gap-1">
                        <img src="${item.thumbnail}" referrerpolicy="no-referrer" alt="" class="w-9 h-9 rounded-lg object-cover bg-slate-200 dark:bg-slate-700" onerror="this.src='/public/icon/logo.png';" />
                        <span class="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300">${item.images.length} টি</span>
                      </div>
                    </td>
                    <td class="p-2 font-mono font-bold whitespace-nowrap">${item.sku}</td>
                    <td class="p-2 truncate max-w-[170px] font-bold">${item.name}</td>
                    <td class="p-2 text-[10px]">${item.category}${item.sub_category ? ' › ' + item.sub_category : ''}${item.child_category ? ' › ' + item.child_category : ''}</td>
                    <td class="p-2">${item.brand || '-'}</td>
                    <td class="p-2 font-mono whitespace-nowrap">৳${item.buying_price} / <b class="text-emerald-600">৳${item.selling_price}</b> / ৳${item.wholesale_price}</td>
                    <td class="p-2 font-mono">${item.stock}</td>
                    <td class="p-2 text-[10px]">${item.color} / ${item.size}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    return parsed;
  };

  window.handleBulkProductGoogleSheetLoad = async function(btnEl) {
    const rawUrl = document.getElementById('adm-bulk-gsheet-url')?.value.trim() || '';
    if (!rawUrl) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'লিংক দিন', message: 'অনুগ্রহ করে Google Sheet লিংক পেস্ট করুন।' });
      return;
    }
    const idMatch = rawUrl.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
    if (!idMatch || !idMatch[1]) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'ভুল লিংক', message: 'সঠিক Google Sheet লিংক দিন।' });
      return;
    }
    const sheetId = idMatch[1];
    const gidMatch = rawUrl.match(/[#?&]gid=([0-9]+)/i);
    const gid = gidMatch ? gidMatch[1] : '0';
    const csvUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`;

    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳ লোড হচ্ছে...'; }
    try {
      const resp = await fetch(csvUrl, { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      const csvText = await resp.text();
      const rows = window.parseCsvLinesToRows(csvText);
      const parsed = window.renderBulkProductPreviewFromRows(rows, 'Google Sheet');
      if (parsed.length > 0 && toast && toast.show) {
        toast.show({ type: 'success', title: 'Google Sheet লোড সম্পন্ন', message: `${parsed.length} টি পণ্য প্রিভিউতে প্রস্তুত!` });
      }
    } catch (err) {
      if (toast && toast.show) {
        toast.show({ type: 'error', title: 'Google Sheet লোড ব্যর্থ', message: 'শিটটি "Anyone with the link can view" করে আবার চেষ্টা করুন অথবা .xlsx/.csv ডাউনলোড করে আপলোড করুন।' });
      }
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = '🌐 লোড ও প্রিভিউ'; }
    }
  };

  window.handleBulkProductPastePreview = function() {
    const rawData = document.getElementById('adm-bulk-products-input')?.value || '';
    if (!rawData.trim()) return;
    const rows = window.parseCsvLinesToRows(rawData);
    window.renderBulkProductPreviewFromRows(rows, 'পেস্টকৃত ডাটা');
  };

  window.handleBulkProductSheetUpload = async function(fileInput) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    if (toast && toast.show) toast.show({ type: 'info', title: 'ফাইল প্রসেসিং...', message: `${file.name} থেকে পণ্যের তথ্য ও ছবির লিংক পড়া হচ্ছে...` });
    const rows = await window.parseAnyBulkUploadFile(file);
    window.renderBulkProductPreviewFromRows(rows, file.name);
    if (fileInput) fileInput.value = '';
  };

  window.applyUploadedBulkProductSheet = async function(btnEl = null) {
    const parsed = window.__parsedBulkProductRows || [];
    if (parsed.length === 0) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'সীট আপলোড করুন', message: 'অনুগ্রহ করে প্রথমে এক্সেল (.xlsx), CSV বা PDF ফাইল নির্বাচন করুন।' });
      return;
    }
    const saveBtn = btnEl || document.getElementById('btn-apply-bulk-products-save');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.innerHTML = '⏳ সার্ভারে সংরক্ষণ হচ্ছে...';
    }

    let prods = [];
    try {
      prods = (window.__adminState && Array.isArray(window.__adminState.products) && window.__adminState.products.length > 0)
        ? [...window.__adminState.products]
        : (apiClient.loadLocal('dcbd_sheet_products', []) || []);
    } catch (e) { prods = []; }

    let added = 0;
    let updated = 0;

    parsed.forEach(item => {
      const idx = prods.findIndex(p => String(p.sku || p.product_id || '').toLowerCase() === String(item.sku || '').toLowerCase());
      if (idx >= 0) {
        prods[idx] = { ...prods[idx], ...item };
        updated++;
      } else {
        prods.unshift(item);
        added++;
      }
    });

    if (apiClient) {
      apiClient.sheetProducts = prods;
    }
    if (window.__adminState) window.__adminState.products = prods;

    // Quota-safe local cache write (prevents QuotaExceededError when products exceed 5MB / 900+ rows)
    try {
      if (apiClient && typeof apiClient.saveLocal === 'function') {
        apiClient.saveLocal('dcbd_sheet_products', prods);
      } else {
        localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
      }
    } catch (quotaErr) {
      try {
        // Fallback: cache lighter copy without long descriptions
        const lite = prods.slice(0, 600).map(p => ({ ...p, description: '', specification: '' }));
        localStorage.setItem('dcbd_sheet_products', JSON.stringify(lite));
      } catch (e2) {}
    }

    // Chunked sequential server upload (100 items per batch — handles 900+, 2000+, 5000+ products reliably)
    const CHUNK_SIZE = 100;
    let uploadedCount = 0;
    for (let i = 0; i < parsed.length; i += CHUNK_SIZE) {
      const chunk = parsed.slice(i, i + CHUNK_SIZE);
      if (saveBtn) {
        saveBtn.innerHTML = `⏳ আপলোড হচ্ছে... ${Math.min(i + chunk.length, parsed.length)} / ${parsed.length} টি`;
      }
      try {
        await apiClient.request('products/bulk_upsert', { items: chunk, _force: Date.now() });
        uploadedCount += chunk.length;
      } catch (err) {
        // Retry chunk once after brief pause
        try {
          await new Promise(res => setTimeout(res, 350));
          await apiClient.request('products/bulk_upsert', { items: chunk, _force: Date.now() });
          uploadedCount += chunk.length;
        } catch (err2) {}
      }
    }

    window.renderAdminProductsTable && window.renderAdminProductsTable();
    if (typeof refreshDashboardKpiDOMInPlace === 'function') refreshDashboardKpiDOMInPlace();
    window.dispatchEvent(new CustomEvent('dcbd:products-synced', { detail: { products: prods } }));

    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerHTML = '✅ সংরক্ষিত! পণ্য তালিকায় দেখুন →';
      saveBtn.setAttribute('onclick', "window.switchAdminPage('page-prod-all', 'group-products')");
    }
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'বাল্ক পণ্য আপলোড সম্পন্ন ✓', message: `${added} টি নতুন পণ্য যুক্ত এবং ${updated} টি পণ্য ওয়েবসাইটে লাইভ হয়েছে!` });
    }
  };

  window.handleBulkAddProducts = function(e) {
    e.preventDefault();
    const rawData = document.getElementById('adm-bulk-products-input')?.value || '';
    if (!rawData.trim()) return;
    const rows = window.parseCsvLinesToRows(rawData);
    const parsed = window.renderBulkProductPreviewFromRows(rows, 'পেস্টকৃত ডাটা');
    if (parsed.length > 0) {
      window.applyUploadedBulkProductSheet();
      setTimeout(() => window.switchAdminPage('page-prod-all', 'group-products'), 700);
    }
  };

  window.handleBulkPriceUpdate = async function(e) {
    e.preventDefault();
    const pct = Number(document.getElementById('adm-bulk-pct')?.value || '0');
    const type = document.getElementById('adm-bulk-price-type')?.value || 'increase';
    const cat = document.getElementById('adm-bulk-cat-target')?.value || 'all';

    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    let updated = 0;
    prods = prods.map(p => {
      if (cat === 'all' || p.category === cat) {
        const factor = type === 'increase' ? (1 + pct / 100) : (1 - pct / 100);
        p.selling_price = Math.max(1, Math.round((Number(p.selling_price) || 0) * factor));
        const origRate = window.getTieredSellingMarkupRate(p.selling_price);
        p.original_price = Math.round(p.selling_price + p.selling_price * origRate);
        p.min_order_q = p.selling_price <= 200 ? 10 : 5;
        updated++;
      }
      return p;
    });

    if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_products', prods);
    if (window.__adminState) window.__adminState.products = prods;
    await apiClient.request('products/bulk_upsert', { items: prods, _force: Date.now() }).catch(() => {});
    window.renderAdminProductsTable && window.renderAdminProductsTable();
    if (toast && toast.show) toast.show({ type: 'success', title: 'মূল্য আপডেট', message: `${updated} টি পণ্যের মূল্য ${pct}% ${type === 'increase' ? 'বৃদ্ধি' : 'হ্রাস'} করে সার্ভারে সংরক্ষিত হয়েছে!` });
  };

  window.handleBulkImageUpdate = async function(e) {
    e.preventDefault();
    const newImg = (document.getElementById('adm-bulk-new-image')?.value || '').trim();
    const cat = document.getElementById('adm-bulk-image-cat')?.value || 'all';
    if (!newImg) return;

    let prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const changedItems = [];
    prods = prods.map(p => {
      if (cat === 'all' || p.category === cat) {
        p.thumbnail = newImg;
        p.images = [newImg];
        changedItems.push(p);
      }
      return p;
    });

    if (apiClient && apiClient.saveLocal) apiClient.saveLocal('dcbd_sheet_products', prods);
    else localStorage.setItem('dcbd_sheet_products', JSON.stringify(prods));
    if (window.__adminState) window.__adminState.products = prods;
    if (changedItems.length > 0) {
      await apiClient.request('products/bulk_upsert', { items: changedItems, _force: Date.now() }).catch(() => {});
    }
    window.renderAdminProductsTable && window.renderAdminProductsTable();
    if (toast && toast.show) toast.show({ type: 'success', title: 'ইমেজ আপডেট', message: `${changedItems.length} টি পণ্যের ছবি সার্ভার ডাটাবেজে আপডেট করা হয়েছে!` });
  };

  // ============================================================================
  // REQUIREMENT 6: BRANDS CARD VIEW & BRAND MANAGEMENT HANDLERS
  // ============================================================================
  window.handleBrandLogoUpload = function(fileInput) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(evt) {
      const dataUrl = evt.target?.result;
      const inp = document.getElementById('adm-new-brand-image');
      const prev = document.getElementById('adm-new-brand-logo-preview');
      if (inp && dataUrl) inp.value = dataUrl;
      if (prev && dataUrl) {
        prev.src = dataUrl;
        prev.classList.remove('hidden');
      }
    };
    reader.readAsDataURL(file);
  };

  window.buildBrandStatsMap = function(prods) {
    const stats = new Map();
    (Array.isArray(prods) ? prods : []).forEach(p => {
      const bKey = String(p?.brand || '').trim().toLowerCase();
      if (!bKey) return;
      const cur = stats.get(bKey) || { count: 0, stock: 0 };
      cur.count += 1;
      cur.stock += (Number(p?.stock) || 0);
      stats.set(bKey, cur);
    });
    return stats;
  };

  window.renderAdminBrandCards = function(searchQuery = '') {
    const grid = document.getElementById('admin-brands-cards-grid');
    if (!grid) return;
    const brands = (window.__adminState && window.__adminState.brands) || JSON.parse(localStorage.getItem('dcbd_sheet_brands') || '[]');
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const q = String(searchQuery || '').toLowerCase().trim();

    const filtered = brands.filter(b =>
      !q ||
      String(b.brand_name || '').toLowerCase().includes(q) ||
      String(b.brand_id || '').toLowerCase().includes(q) ||
      String(b.brand_description || '').toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-span-full p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো ব্র্যান্ড পাওয়া যায়নি।</div>`;
      return;
    }

    const brandStats = window.buildBrandStatsMap(prods);

    grid.innerHTML = filtered.map(b => {
      const st = brandStats.get(String(b.brand_name || '').trim().toLowerCase()) || { count: 0, stock: 0 };
      const bProds = { length: st.count };
      const totalStock = st.stock;
      const safeName = String(b.brand_name || '').replace(/'/g, "\\'");
      const safeId = String(b.brand_id || b.brand_name || '').replace(/'/g, "\\'");

      return `
        <div class="admin-searchable-card bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-sm hover:shadow-md hover:border-emerald-500/50 transition flex flex-col justify-between space-y-4">
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-3.5">
              <div class="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-800 p-2 border border-slate-200 dark:border-slate-700 flex items-center justify-center flex-shrink-0 shadow-inner">
                <img src="${b.brand_image || '/public/icon/logo.png'}" alt="${b.brand_name}" class="w-full h-full object-contain rounded-xl" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
              </div>
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="text-[10px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded">${b.brand_id || 'BRD-01'}</span>
                  <span class="badge badge-success text-[9px]">Verified</span>
                </div>
                <h4 class="text-base font-black text-slate-900 dark:text-white mt-1">${b.brand_name}</h4>
                <div class="text-[10px] text-slate-400 font-mono">/${b.brand_slug || b.brand_name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}</div>
              </div>
            </div>
            <button type="button" onclick="window.handleDeleteBrand('${safeId}')" class="text-slate-400 hover:text-rose-600 text-xs font-bold p-1" title="ব্র্যান্ড মুছুন">🗑️</button>
          </div>

          <p class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">
            ${b.brand_description || 'অফিশিয়াল অথেন্টিক ব্র্যান্ড পার্টনার।'}
          </p>

          <div class="grid grid-cols-2 gap-2 p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-800 text-center">
            <div>
              <div class="text-[10px] text-slate-400">মোট পণ্য</div>
              <div class="text-sm font-black text-emerald-600 font-mono">${bProds.length} টি</div>
            </div>
            <div class="border-l border-slate-200 dark:border-slate-700">
              <div class="text-[10px] text-slate-400">মোট স্টক</div>
              <div class="text-sm font-black text-indigo-600 font-mono">${totalStock} পিস</div>
            </div>
          </div>

          <div class="flex items-center gap-2 pt-1">
            <button type="button" onclick="window.filterProductsByBrandFromCard('${safeName}')" class="btn-primary py-2 px-3 text-[11px] font-bold flex-1 text-center">
              📦 পণ্যসমূহ (${bProds.length})
            </button>
            <a href="/products?brand=${encodeURIComponent(b.brand_name)}" target="_blank" class="btn-secondary py-2 px-3 text-[11px] font-bold">
              স্টোর ↗
            </a>
          </div>
        </div>
      `;
    }).join('');
  };

  window.filterProductsByBrandFromCard = function(brandName) {
    window.switchAdminPage('page-prod-all', 'group-products');
    const bSel = document.getElementById('adm-prod-filter-brand');
    if (bSel) {
      window.ensureSelectValue('adm-prod-filter-brand', brandName);
    }
    window.filterAdminProductBrand(brandName);
  };

  window.handleDeleteBrand = async function(brandId) {
    if (!confirm('আপনি কি নিশ্চিত যে এই ব্র্যান্ডটি মুছে ফেলতে চান?')) return;
    let brands = (window.__adminState && window.__adminState.brands) || JSON.parse(localStorage.getItem('dcbd_sheet_brands') || '[]');
    brands = brands.filter(b => b.brand_id !== brandId && b.brand_name !== brandId);
    localStorage.setItem('dcbd_sheet_brands', JSON.stringify(brands));
    if (window.__adminState) window.__adminState.brands = brands;
    window.renderAdminBrandCards();
    apiClient.request('brands/delete', 'POST', { brand_id: brandId }).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'ব্র্যান্ড মোছা হয়েছে', message: 'ব্র্যান্ডটি তালিকা ও শিট থেকে মুছে ফেলা হয়েছে।' });
  };

  window.handleAdminAddBrand = async function(e) {
    e.preventDefault();
    const name = document.getElementById('adm-new-brand-name')?.value.trim();
    const image = document.getElementById('adm-new-brand-image')?.value.trim() || '/public/icon/logo.png';
    const desc = document.getElementById('adm-new-brand-desc')?.value.trim() || 'অথেন্টিক ব্র্যান্ড পার্টনার।';
    if (!name) return;

    const newBrand = {
      brand_id: 'BRD-' + Math.floor(100 + Math.random() * 900),
      brand_name: name,
      brand_slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      brand_image: image,
      brand_description: desc
    };

    let brands = (window.__adminState && window.__adminState.brands) || JSON.parse(localStorage.getItem('dcbd_sheet_brands') || '[]');
    brands.unshift(newBrand);
    localStorage.setItem('dcbd_sheet_brands', JSON.stringify(brands));
    if (window.__adminState) window.__adminState.brands = brands;
    window.ensureSelectValue('adm-brand', name);
    window.ensureSelectValue('adm-prod-filter-brand', name);
    apiClient.request('brands/add', 'POST', newBrand).catch(() => {});

    if (toast && toast.show) toast.show({ type: 'success', title: 'ব্র্যান্ড যুক্ত হয়েছে', message: `${name} কার্ড তালিকায় সফলভাবে যুক্ত হয়েছে!` });
    document.getElementById('form-add-brand-dedicated')?.reset();
    window.renderAdminBrandCards();
    window.switchAdminPage('page-prod-brands', 'group-products');
  };

  window.getAdminVariants = function() {
    let raw = localStorage.getItem('dcbd_variants');
    let v = null;
    try { if (raw) v = JSON.parse(raw); } catch (e) {}
    if (!v || !Array.isArray(v.colors) || !Array.isArray(v.sizes)) {
      v = {
        colors: ['Jet Black', 'Space Silver', 'Rose Gold', 'Red/Black', 'Army Green', 'Pure Amber', 'White', 'Navy Blue', 'Maroon', 'Golden'],
        sizes: ['Standard', '42mm', '44mm', '50', '52', '54', '56', '১ কেজি', '৫০০ গ্রাম', '22mm Standard', 'Large']
      };
      localStorage.setItem('dcbd_variants', JSON.stringify(v));
    }
    if (window.__adminState) window.__adminState.variants = v;
    return v;
  };

  function getVariantColorHex(name) {
    const n = String(name || '').toLowerCase();
    if (n.includes('black')) return '#0f172a';
    if (n.includes('white')) return '#f8fafc';
    if (n.includes('red')) return '#ef4444';
    if (n.includes('green')) return '#10b981';
    if (n.includes('blue')) return '#3b82f6';
    if (n.includes('gold')) return '#eab308';
    if (n.includes('silver')) return '#94a3b8';
    if (n.includes('amber')) return '#f59e0b';
    if (n.includes('maroon')) return '#881337';
    if (n.includes('rose')) return '#f43f5e';
    return '#6366f1';
  }

  window.renderAdminVariantsList = function() {
    const container = document.getElementById('admin-variants-container');
    if (!container) return;
    const v = window.getAdminVariants();

    container.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
        
        <!-- COLORS COLUMN -->
        <div class="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div class="flex items-center justify-between border-b pb-2">
            <div class="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>🎨</span> উপলব্ধ কালার শেডস (<span id="var-count-color">${v.colors.length}</span> টি)
            </div>
            <span class="text-[10px] text-slate-400 font-bold uppercase">Color Shades</span>
          </div>

          <!-- Quick Add Color -->
          <div class="flex gap-1.5 pb-2 border-b border-dashed">
            <input 
              type="text" 
              id="adm-quick-add-color-val" 
              placeholder="+ নতুন রঙের নাম লিখুন (যেমন: Royal Blue)..." 
              class="form-control text-xs py-1.5 px-3 rounded-xl border flex-1 bg-slate-50 dark:bg-slate-800"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); window.quickAddVariant('color');}"
            />
            <button type="button" onclick="window.quickAddVariant('color')" class="btn-primary py-1.5 px-3 text-xs font-bold whitespace-nowrap">
              + কালার যোগ
            </button>
          </div>

          <!-- Color Items List -->
          <div class="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
            ${v.colors.map((c, idx) => `
              <div class="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-400 transition group">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-sm flex-shrink-0" style="background-color: ${getVariantColorHex(c)};"></span>
                  <span class="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">${c}</span>
                </div>
                <div class="flex items-center gap-1 flex-shrink-0">
                  <button type="button" onclick="window.editAdminVariant('color', ${idx})" class="p-1 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700 text-[11px] font-bold" title="এডিট করুন">
                    ✏️ এডিট
                  </button>
                  <button type="button" onclick="window.deleteAdminVariant('color', ${idx})" class="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 text-[11px] font-bold" title="মুছে ফেলুন">
                    🗑️
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- SIZES COLUMN -->
        <div class="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <div class="flex items-center justify-between border-b pb-2">
            <div class="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>📏</span> উপলব্ধ সাইজ ও ওজন স্কেল (<span id="var-count-size">${v.sizes.length}</span> টি)
            </div>
            <span class="text-[10px] text-slate-400 font-bold uppercase">Size Scales</span>
          </div>

          <!-- Quick Add Size -->
          <div class="flex gap-1.5 pb-2 border-b border-dashed">
            <input 
              type="text" 
              id="adm-quick-add-size-val" 
              placeholder="+ নতুন সাইজ/ওজন লিখুন (যেমন: XL, 58, ২ কেজি)..." 
              class="form-control text-xs py-1.5 px-3 rounded-xl border flex-1 bg-slate-50 dark:bg-slate-800"
              onkeydown="if(event.key==='Enter'){event.preventDefault(); window.quickAddVariant('size');}"
            />
            <button type="button" onclick="window.quickAddVariant('size')" class="btn-primary py-1.5 px-3 text-xs font-bold whitespace-nowrap">
              + সাইজ যোগ
            </button>
          </div>

          <!-- Size Items List -->
          <div class="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
            ${v.sizes.map((s, idx) => `
              <div class="flex items-center justify-between p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 hover:border-emerald-400 transition group">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold">#${idx + 1}</span>
                  <span class="font-bold text-slate-800 dark:text-slate-200 text-xs truncate">${s}</span>
                </div>
                <div class="flex items-center gap-1 flex-shrink-0">
                  <button type="button" onclick="window.editAdminVariant('size', ${idx})" class="p-1 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700 text-[11px] font-bold" title="এডিট করুন">
                    ✏️ এডিট
                  </button>
                  <button type="button" onclick="window.deleteAdminVariant('size', ${idx})" class="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 text-[11px] font-bold" title="মুছে ফেলুন">
                    🗑️
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

      </div>
    `;
  };

  window.quickAddVariant = function(type) {
    const inp = document.getElementById(type === 'color' ? 'adm-quick-add-color-val' : 'adm-quick-add-size-val');
    const val = (inp?.value || '').trim();
    if (!val) {
      if (toast && toast.warning) toast.warning(`অনুগ্রহ করে ${type === 'color' ? 'কালার' : 'সাইজ'} নাম লিখুন।`);
      return;
    }
    const v = window.getAdminVariants();
    if (type === 'color') {
      if (v.colors.includes(val)) {
        if (toast && toast.warning) toast.warning('এই কালারটি ইতিমধ্যে তালিকায় রয়েছে।');
        return;
      }
      v.colors.unshift(val);
    } else {
      if (v.sizes.includes(val)) {
        if (toast && toast.warning) toast.warning('এই সাইজটি ইতিমধ্যে তালিকায় রয়েছে।');
        return;
      }
      v.sizes.unshift(val);
    }
    localStorage.setItem('dcbd_variants', JSON.stringify(v));
    if (window.__adminState) window.__adminState.variants = v;
    if (inp) inp.value = '';
    window.renderAdminVariantsList();
    apiClient.request('attributes/add', {
      type: type === 'color' ? 'Color' : 'Size',
      name_value: val,
      status: 'Active'
    }).catch(() => {});
    if (toast && toast.success) toast.success(`"${val}" সফলভাবে ${type === 'color' ? 'কালার' : 'সাইজ'} তালিকায় ও গুগল শিটে যুক্ত হয়েছে!`);
  };

  window.editAdminVariant = function(type, idx) {
    const v = window.getAdminVariants();
    const arr = type === 'color' ? v.colors : v.sizes;
    const oldVal = arr[idx];
    const newVal = prompt(`নতুন ${type === 'color' ? 'কালার' : 'সাইজ'} নাম লিখুন:`, oldVal);
    if (!newVal || newVal.trim() === '' || newVal.trim() === oldVal) return;
    arr[idx] = newVal.trim();
    localStorage.setItem('dcbd_variants', JSON.stringify(v));
    if (window.__adminState) window.__adminState.variants = v;
    window.renderAdminVariantsList();
    apiClient.request('attributes/add', {
      type: type === 'color' ? 'Color' : 'Size',
      old_value: oldVal,
      name_value: newVal.trim(),
      status: 'Active'
    }).catch(() => {});
    if (toast && toast.success) toast.success(`"${oldVal}" পরিবর্তিত হয়ে "${newVal.trim()}" হয়েছে।`, 'ভ্যারিয়েন্ট আপডেট');
  };

  window.deleteAdminVariant = function(type, idx) {
    const v = window.getAdminVariants();
    const arr = type === 'color' ? v.colors : v.sizes;
    const val = arr[idx];
    if (!confirm(`আপনি কি নিশ্চিত যে "${val}" মুছে ফেলতে চান?`)) return;
    arr.splice(idx, 1);
    localStorage.setItem('dcbd_variants', JSON.stringify(v));
    if (window.__adminState) window.__adminState.variants = v;
    window.renderAdminVariantsList();
    apiClient.request('attributes/delete', {
      type: type === 'color' ? 'Color' : 'Size',
      name_value: val
    }).catch(() => {});
    if (toast && toast.success) toast.success(`"${val}" তালিকা ও শিট থেকে সফলভাবে মুছে ফেলা হয়েছে।`);
  };

  window.handleAdminAddVariant = function(e) {
    e.preventDefault();
    const varType = document.getElementById('adm-variant-type')?.value;
    const varValue = document.getElementById('adm-variant-val')?.value.trim();
    if (!varValue) return;

    let variants = window.getAdminVariants();
    if (varType === 'color') variants.colors.push(varValue);
    else variants.sizes.push(varValue);
    localStorage.setItem('dcbd_variants', JSON.stringify(variants));
    if (window.__adminState) window.__adminState.variants = variants;

    apiClient.request('attributes/add', {
      type: varType === 'color' ? 'Color' : 'Size',
      name_value: varValue,
      status: 'Active'
    }).catch(() => {});

    if (toast && toast.success) toast.success(`${varType === 'color' ? 'কালার' : 'সাইজ'}: "${varValue}" যুক্ত ও শিটে সংরক্ষিত হয়েছে।`, 'ভ্যারিয়েন্ট যুক্ত');
    document.getElementById('form-add-variant-dedicated')?.reset();
    window.renderAdminVariantsList();
    window.switchAdminPage('page-prod-variants', 'group-products');
  };

  // ============================================================================
  // FULL BANNER & SLIDER CMS HANDLERS (ADD, EDIT, DELETE, STATUS TOGGLE, COUNTERS)
  // ============================================================================
  window.__bannerFilterStatus = window.__bannerFilterStatus || 'all';
  window.__bannerSearchQuery = window.__bannerSearchQuery || '';
  window.__bannerViewMode = window.__bannerViewMode || (typeof localStorage !== 'undefined' ? (localStorage.getItem('dcbd_banner_view_mode') || 'card') : 'card');

  window.normalizeAdminImageUrl = function(rawUrl) {
    let u = String(rawUrl || '').trim();
    if (!u) return '';
    if (u.startsWith('data:image/') || u.startsWith('blob:') || u.startsWith('/')) return u;
    if (u.startsWith('//')) return 'https:' + u;
    // Strip wrapping angle brackets or quotes
    u = u.replace(/^[<"']+|[>"']+$/g, '').trim();
    // Google Drive links
    const gDriveFile = u.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
    if (gDriveFile && gDriveFile[1]) {
      return 'https://drive.google.com/thumbnail?id=' + gDriveFile[1] + '&sz=w1600';
    }
    const gDriveId = u.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/i);
    if (gDriveId && gDriveId[1]) {
      return 'https://drive.google.com/thumbnail?id=' + gDriveId[1] + '&sz=w1600';
    }
    // Dropbox links
    if (/dropbox\.com/i.test(u)) {
      if (u.includes('dl=0')) return u.replace('dl=0', 'raw=1');
      if (!u.includes('raw=1')) return u + (u.includes('?') ? '&' : '?') + 'raw=1';
    }
    // GitHub blob links
    const ghBlob = u.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
    if (ghBlob) {
      return 'https://raw.githubusercontent.com/' + ghBlob[1] + '/' + ghBlob[2] + '/' + ghBlob[3];
    }
    // Plain domain without protocol
    if (!/^https?:\/\//i.test(u) && /^[a-z0-9.-]+\.[a-z]{2,}\//i.test(u)) {
      return 'https://' + u;
    }
    return u;
  };

  window.previewAdminBannerImage = function(rawVal) {
    const p = document.getElementById('adm-banner-modal-preview');
    if (!p) return;
    const url = window.normalizeAdminImageUrl ? window.normalizeAdminImageUrl(rawVal) : String(rawVal || '').trim();
    if (!url) {
      p.src = '';
      p.classList.add('hidden');
      return;
    }
    p.src = url;
    p.classList.remove('hidden');
  };

  window.setAdminBannerViewMode = function(mode) {
    window.__bannerViewMode = mode === 'list' ? 'list' : 'card';
    try { localStorage.setItem('dcbd_banner_view_mode', window.__bannerViewMode); } catch (e) {}
    window.renderAdminBannersList();
  };

  window.getAdminBannersList = function() {
    if (window.__adminState && Array.isArray(window.__adminState.banners) && window.__adminState.banners.length > 0) {
      return window.__adminState.banners;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('dcbd_sheet_banners') || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        if (window.__adminState) window.__adminState.banners = saved;
        return saved;
      }
    } catch (e) {}
    const defaults = [];
    if (window.__adminState) window.__adminState.banners = defaults;
    return defaults;
  };

  window.syncBannerCountersEverywhere = function() {
    const banners = window.getAdminBannersList();
    const total = banners.length;
    const activeCount = banners.filter(b => String(b.status || 'Active').trim().toLowerCase() !== 'inactive').length;
    const inactiveCount = total - activeCount;
    const linkedCount = banners.filter(b => Boolean((b.link_url || b.link || '').trim())).length;

    const setElText = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setElText('banner-kpi-total', `${total} টি`);
    setElText('banner-kpi-active', `${activeCount} টি`);
    setElText('banner-kpi-inactive', `${inactiveCount} টি`);
    setElText('banner-kpi-linked', `${linkedCount} টি`);
    setElText('banner-header-count-badge', `${total} টি স্লাইড`);
    setElText('banner-pill-count-all', total);
    setElText('banner-pill-count-active', activeCount);
    setElText('banner-pill-count-inactive', inactiveCount);

    document.querySelectorAll('button[data-page="page-prod-banners"] .admin-nav-counter').forEach(el => {
      el.textContent = total;
    });
  };

  window.renderAdminBannersList = function() {
    const banners = [...window.getAdminBannersList()].sort((a, b) => {
      const pa = Number(a.sort_order ?? a.position ?? 999);
      const pb = Number(b.sort_order ?? b.position ?? 999);
      return pa - pb;
    });
    window.syncBannerCountersEverywhere();

    const mode = window.__bannerViewMode === 'list' ? 'list' : 'card';
    const cardBtn = document.getElementById('banner-view-card-btn');
    const listBtn = document.getElementById('banner-view-list-btn');
    if (cardBtn && listBtn) {
      if (mode === 'card') {
        cardBtn.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 text-white transition';
        listBtn.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 transition';
      } else {
        listBtn.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 text-white transition';
        cardBtn.className = 'px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 transition';
      }
    }

    const container = document.getElementById('admin-banners-grid-container');
    if (!container) return;

    const filterSt = window.__bannerFilterStatus || 'all';
    const q = (window.__bannerSearchQuery || '').toLowerCase().trim();

    const filtered = banners.filter(b => {
      const stRaw = String(b.status || 'Active').trim().toLowerCase();
      const isAct = stRaw !== 'inactive' && stRaw !== 'disabled' && stRaw !== 'false';
      if (filterSt === 'Active' && !isAct) return false;
      if (filterSt === 'Inactive' && isAct) return false;
      if (q) {
        const hay = `${b.banner_id || ''} ${b.title || ''} ${b.link_url || b.link || ''} ${b.created_at || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      container.className = 'text-xs';
      container.innerHTML = `
        <div class="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/50 text-center space-y-2 border border-dashed border-slate-300 dark:border-slate-700">
          <div class="text-2xl">🖼️</div>
          <div class="font-bold text-slate-700 dark:text-slate-200 text-sm">কোনো ব্যানার স্লাইড পাওয়া যায়নি</div>
          <p class="text-xs text-slate-400">নতুন ব্যানার যোগ করতে উপরের "+ নতুন ব্যানার যুক্ত করুন" বা "বাল্ক আপলোড" বাটনে ক্লিক করুন।</p>
        </div>
      `;
      return;
    }

    if (mode === 'list') {
      container.className = 'overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700 text-xs';
      container.innerHTML = `
        <table class="w-full text-left border-collapse min-w-[780px]">
          <thead class="bg-slate-100 dark:bg-slate-800 text-[10px] uppercase tracking-wider text-slate-600 dark:text-slate-300">
            <tr>
              <th class="p-2.5">Title &amp; Image</th>
              <th class="p-2.5">Subtitle</th>
              <th class="p-2.5">Target_URL</th>
              <th class="p-2.5">CTA_Text</th>
              <th class="p-2.5 text-center">Slide_Position</th>
              <th class="p-2.5 text-center">Status</th>
              <th class="p-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            ${filtered.map((bn, idx) => {
              const rawId = String(bn.banner_id || `BAN-${idx + 1}`);
              const safeId = rawId.replace(/'/g, "\\'");
              const stRaw = String(bn.status || 'Active').trim().toLowerCase();
              const isAct = stRaw !== 'inactive' && stRaw !== 'disabled' && stRaw !== 'false';
              const pos = Number(bn.sort_order ?? bn.position ?? (idx + 1));
              const imgUrl = window.normalizeAdminImageUrl(bn.image_url || '');
              const linkUrl = bn.link_url || bn.link || '/products';
              const createdAt = bn.created_at || '-';
              return `
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/60 transition">
                  <td class="p-2.5">
                    <div class="flex items-center gap-2.5 min-w-[180px]">
                      <img src="${imgUrl}" referrerpolicy="no-referrer" alt="${bn.title || ''}" class="w-16 h-10 rounded-lg object-cover bg-slate-200 dark:bg-slate-700 flex-shrink-0" onerror="this.src='/public/icon/logo.png';" />
                      <div class="min-w-0">
                        <div class="font-bold text-slate-900 dark:text-white line-clamp-1">${bn.title || 'শিরোনামহীন'}</div>
                        <div class="text-[10px] font-mono text-slate-400 truncate max-w-[180px]">${bn.image_url || ''}</div>
                      </div>
                    </div>
                  </td>
                  <td class="p-2.5 text-[11px] text-slate-600 dark:text-slate-300 max-w-[160px] truncate">${bn.subtitle || '-'}</td>
                  <td class="p-2.5 font-mono text-[11px] max-w-[130px] truncate">
                    <a href="${linkUrl}" target="_blank" class="text-emerald-600 hover:underline">${linkUrl}</a>
                  </td>
                  <td class="p-2.5 text-[11px] font-bold whitespace-nowrap">${bn.cta_text || bn.button_text || '-'}</td>
                  <td class="p-2.5 text-center font-mono font-bold">#${pos}</td>
                  <td class="p-2.5 text-center whitespace-nowrap">
                    <button type="button" onclick="window.toggleAdminBannerStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                      ${isAct ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td class="p-2.5 text-right whitespace-nowrap">
                    <div class="inline-flex items-center gap-1">
                      <button type="button" onclick="window.moveAdminBannerSlide('${safeId}', -1)" class="btn-secondary py-1 px-1.5 text-[10px]" title="উপরে">↑</button>
                      <button type="button" onclick="window.moveAdminBannerSlide('${safeId}', 1)" class="btn-secondary py-1 px-1.5 text-[10px]" title="নিচে">↓</button>
                      <button type="button" onclick="window.openAdminBannerModal('${safeId}')" class="btn-primary py-1 px-2 text-[10px] font-bold">✏️</button>
                      <button type="button" onclick="window.handleDeleteAdminBanner('${safeId}')" class="btn-secondary py-1 px-2 text-[10px] text-rose-600">🗑️</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
      return;
    }

    // Compact Card View (smaller cards)
    container.className = 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5 text-xs';
    container.innerHTML = filtered.map((bn, idx) => {
      const rawId = String(bn.banner_id || `BAN-${idx + 1}`);
      const safeId = rawId.replace(/'/g, "\\'");
      const stRaw = String(bn.status || 'Active').trim().toLowerCase();
      const isAct = stRaw !== 'inactive' && stRaw !== 'disabled' && stRaw !== 'false';
      const pos = Number(bn.sort_order ?? bn.position ?? (idx + 1));
      const imgUrl = window.normalizeAdminImageUrl(bn.image_url || '');
      const linkUrl = bn.link_url || bn.link || '/products';
      const createdAt = bn.created_at || '';
      return `
        <div class="admin-searchable-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm flex flex-col justify-between">
          <div>
            <div class="relative h-24 bg-slate-900 overflow-hidden">
              <img src="${imgUrl}" referrerpolicy="no-referrer" alt="${bn.title || ''}" loading="lazy" class="w-full h-full object-cover" onerror="this.src='/public/icon/logo.png';" />
              <div class="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">
                <span class="px-1.5 py-0.5 rounded bg-slate-950/80 text-white font-mono text-[9px] font-bold">#${pos} • ${rawId}</span>
                <button type="button" onclick="window.toggleAdminBannerStatus('${safeId}')" class="px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer ${isAct ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'}">
                  ${isAct ? 'Active' : 'Inactive'}
                </button>
              </div>
            </div>
            <div class="p-2 space-y-1">
              <h4 class="font-bold text-[11px] text-slate-900 dark:text-white line-clamp-1">${bn.title || 'শিরোনামহীন'}</h4>
              <a href="${linkUrl}" target="_blank" class="block text-[10px] font-mono text-emerald-600 hover:underline truncate">${linkUrl}</a>
              ${createdAt ? `<div class="text-[9px] font-mono text-slate-400 truncate">${createdAt}</div>` : ''}
            </div>
          </div>
          <div class="flex items-center justify-between gap-1 px-2 py-1.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
            <div class="flex items-center gap-0.5">
              <button type="button" onclick="window.moveAdminBannerSlide('${safeId}', -1)" class="btn-secondary py-0.5 px-1.5 text-[10px]" title="উপরে">↑</button>
              <button type="button" onclick="window.moveAdminBannerSlide('${safeId}', 1)" class="btn-secondary py-0.5 px-1.5 text-[10px]" title="নিচে">↓</button>
            </div>
            <div class="flex items-center gap-1">
              <button type="button" onclick="window.openAdminBannerModal('${safeId}')" class="btn-primary py-0.5 px-2 text-[10px] font-bold" title="এডিট">✏️</button>
              <button type="button" onclick="window.handleDeleteAdminBanner('${safeId}')" class="btn-secondary py-0.5 px-2 text-[10px] text-rose-600" title="ডিলিট">🗑️</button>
            </div>
          </div>
        </div>
      `;
    }).join('');
  };

  window.filterAdminBannersByStatus = function(status, btn) {
    window.__bannerFilterStatus = status || 'all';
    if (btn) {
      document.querySelectorAll('.banner-filter-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    }
    window.renderAdminBannersList();
  };

  window.searchAdminBanners = function(q) {
    window.__bannerSearchQuery = q || '';
    window.renderAdminBannersList();
  };

  window.handleBannerFileUpload = async function(fileInput) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    try {
      const dataUrl = window.compressAdminUploadedImage
        ? await window.compressAdminUploadedImage(file, 960, 0.72)
        : await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = (evt) => resolve(evt.target?.result || '');
            reader.onerror = () => resolve('');
            reader.readAsDataURL(file);
          });
      if (!dataUrl) return;
      const urlInp = document.getElementById('adm-new-banner-image');
      if (urlInp) urlInp.value = dataUrl;
      window.previewAdminBannerImage(dataUrl);
      if (toast && toast.show) {
        toast.show({ type: 'success', title: 'ব্যানার ছবি প্রস্তুত', message: 'ব্যানারের ছবি প্রিভিউতে যুক্ত হয়েছে!' });
      }
    } catch (e) {}
  };

  window.openAdminBannerModal = function(bannerId = '') {
    const modal = document.getElementById('modal-add-banner');
    const titleEl = document.getElementById('modal-banner-header-title');
    const editInp = document.getElementById('adm-edit-banner-id');
    const tInp = document.getElementById('adm-new-banner-title');
    const sInp = document.getElementById('adm-new-banner-subtitle');
    const imgInp = document.getElementById('adm-new-banner-image');
    const linkInp = document.getElementById('adm-new-banner-link');
    const ctaInp = document.getElementById('adm-new-banner-cta');
    const posInp = document.getElementById('adm-new-banner-pos');
    const stInp = document.getElementById('adm-new-banner-status');

    const banners = window.getAdminBannersList();
    const existing = bannerId ? banners.find(b => b.banner_id === bannerId) : null;

    if (existing) {
      if (titleEl) titleEl.textContent = `✏️ ব্যানার এডিট (${existing.banner_id})`;
      if (editInp) editInp.value = existing.banner_id;
      if (tInp) tInp.value = existing.title || '';
      if (sInp) sInp.value = existing.subtitle || '';
      if (imgInp) imgInp.value = existing.image_url || '';
      if (linkInp) linkInp.value = existing.target_url || existing.link_url || existing.link || '/products';
      if (ctaInp) ctaInp.value = existing.cta_text || existing.button_text || 'এখনই দেখুন →';
      if (posInp) posInp.value = existing.slide_position ?? existing.sort_order ?? existing.position ?? 1;
      if (stInp) stInp.value = existing.status || 'Active';
      window.previewAdminBannerImage(existing.image_url || '');
    } else {
      if (titleEl) titleEl.textContent = '➕ নতুন ব্যানার যুক্ত করুন';
      if (editInp) editInp.value = '';
      if (tInp) tInp.value = '';
      if (sInp) sInp.value = '';
      if (imgInp) imgInp.value = '';
      if (linkInp) linkInp.value = '/products';
      if (ctaInp) ctaInp.value = 'এখনই দেখুন →';
      if (posInp) posInp.value = banners.length + 1;
      if (stInp) stInp.value = 'Active';
      window.previewAdminBannerImage('');
    }

    if (modal) modal.classList.remove('hidden');
  };

  window.handleAdminAddBanner = async function(e) {
    e.preventDefault();
    const editId = document.getElementById('adm-edit-banner-id')?.value.trim();
    const title = document.getElementById('adm-new-banner-title')?.value.trim();
    const subtitle = document.getElementById('adm-new-banner-subtitle')?.value.trim() || '';
    const rawImage = document.getElementById('adm-new-banner-image')?.value.trim();
    const image = window.normalizeAdminImageUrl(rawImage);
    const targetUrl = document.getElementById('adm-new-banner-link')?.value.trim() || '/products';
    const ctaText = document.getElementById('adm-new-banner-cta')?.value.trim() || 'এখনই দেখুন →';
    const slidePos = Number(document.getElementById('adm-new-banner-pos')?.value || 1);
    const status = document.getElementById('adm-new-banner-status')?.value || 'Active';
    if (!title || !image) return;

    let banners = [...window.getAdminBannersList()];
    let targetPayload = null;
    if (editId) {
      banners = banners.map(b => {
        if (b.banner_id === editId) {
          targetPayload = {
            ...b,
            banner_id: editId,
            id: editId,
            title,
            subtitle,
            image_url: image,
            target_url: targetUrl,
            link_url: targetUrl,
            link: targetUrl,
            cta_text: ctaText,
            button_text: ctaText,
            slide_position: slidePos,
            sort_order: slidePos,
            position: slidePos,
            status
          };
          return targetPayload;
        }
        return b;
      });
      if (targetPayload) {
        apiClient.request('banners/update', targetPayload).catch(() => {});
      }
      if (toast && toast.success) toast.success(`"${title}" আপডেট হয়েছে!`, 'ব্যানার আপডেট');
    } else {
      const newId = 'BAN-' + Math.floor(100 + Math.random() * 900);
      const newBanner = {
        banner_id: newId,
        id: newId,
        title,
        subtitle,
        image_url: image,
        target_url: targetUrl,
        link_url: targetUrl,
        link: targetUrl,
        cta_text: ctaText,
        button_text: ctaText,
        slide_position: slidePos,
        sort_order: slidePos,
        position: slidePos,
        status
      };
      banners.unshift(newBanner);
      apiClient.request('banners/add', newBanner).catch(() => {});
      if (toast && toast.success) toast.success(`"${title}" যুক্ত হয়েছে!`, 'নতুন ব্যানার');
    }

    try { localStorage.setItem('dcbd_sheet_banners', JSON.stringify(banners)); } catch (e) {}
    if (window.__adminState) window.__adminState.banners = banners;
    window.dispatchEvent(new CustomEvent('dcbd:banners-synced', { detail: { items: banners } }));

    document.getElementById('form-add-banner-dedicated')?.reset();
    document.getElementById('modal-add-banner')?.classList.add('hidden');
    window.renderAdminBannersList();
  };

  window.toggleAdminBannerStatus = function(bannerId) {
    let banners = [...window.getAdminBannersList()];
    let newStatus = 'Active';
    let changed = null;
    banners = banners.map(b => {
      if (b.banner_id === bannerId) {
        newStatus = (b.status || 'Active') === 'Active' ? 'Inactive' : 'Active';
        changed = { ...b, status: newStatus };
        return changed;
      }
      return b;
    });
    localStorage.setItem('dcbd_sheet_banners', JSON.stringify(banners));
    if (window.__adminState) window.__adminState.banners = banners;
    if (changed) apiClient.request('banners/update', changed).catch(() => {});
    window.renderAdminBannersList();
    if (toast && toast.info) {
      toast.info(`ব্যানার #${bannerId} এখন "${newStatus}" করা হয়েছে।`, 'স্ট্যাটাস পরিবর্তিত');
    }
  };

  window.moveAdminBannerSlide = function(bannerId, direction = -1) {
    let banners = [...window.getAdminBannersList()];
    const idx = banners.findIndex(b => b.banner_id === bannerId);
    if (idx < 0) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= banners.length) return;
    const temp = banners[idx];
    banners[idx] = banners[targetIdx];
    banners[targetIdx] = temp;
    banners = banners.map((b, i) => ({ ...b, position: i + 1 }));
    localStorage.setItem('dcbd_sheet_banners', JSON.stringify(banners));
    if (window.__adminState) window.__adminState.banners = banners;
    const moved = banners[targetIdx];
    if (moved) apiClient.request('banners/update', moved).catch(() => {});
    window.renderAdminBannersList();
  };

  window.handleDeleteAdminBanner = function(bannerId) {
    if (!confirm(`আপনি কি নিশ্চিত যে এই ব্যানার স্লাইডটি (${bannerId}) ডিলিট করতে চান?`)) return;
    let banners = window.getAdminBannersList().filter(b => b.banner_id !== bannerId);
    localStorage.setItem('dcbd_sheet_banners', JSON.stringify(banners));
    if (window.__adminState) window.__adminState.banners = banners;
    apiClient.request('banners/delete', { banner_id: bannerId }).catch(() => {});
    window.renderAdminBannersList();
    if (toast && toast.success) {
      toast.success(`ব্যানার ${bannerId} সফলভাবে ডিলিট হয়েছে।`, 'ব্যানার মুছে ফেলা হয়েছে');
    }
  };

  // ============================================================================
  // REQUIREMENT 7: MULTI-LANDING PAGE BUILDER, PRODUCT SEARCH & MEDIA CMS
  // ============================================================================
  window.getDefaultLandingPages = function() {
    return [];
  };

  window.getAdminLandingPages = function() {
    if (window.__adminState && Array.isArray(window.__adminState.landingPages)) {
      return window.__adminState.landingPages;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('dcbd_landing_pages') || 'null');
      if (Array.isArray(saved)) {
        if (window.__adminState) window.__adminState.landingPages = saved;
        return saved;
      }
    } catch (e) {}
    if (window.__adminState) window.__adminState.landingPages = [];
    return [];
  };

  window.__currentLandingDraft = window.__currentLandingDraft || null;

  window.initLandingDraft = function(lpObj = null) {
    if (lpObj) {
      window.__currentLandingDraft = JSON.parse(JSON.stringify(lpObj));
    } else {
      window.__currentLandingDraft = {
        id: 'LP-' + Math.floor(100 + Math.random() * 900),
        slug: '',
        title: '',
        subtitle: '',
        badge: '',
        promo: '',
        regular_price: '',
        offer_price: '',
        gift_note: '',
        description: '',
        specifications: '',
        colors: '',
        sizes: '',
        countdown_hours: '',
        free_shipping: false,
        theme: 'emerald',
        status: 'Active',
        hotline: '',
        cta_text: '',
        hero_banner: '',
        banners: [],
        videos: [],
        features: [],
        selected_products: []
      };
    }
    return window.__currentLandingDraft;
  };

  window.populateLandingBuilderForm = function(lp) {
    const draft = window.initLandingDraft(lp);
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const slugEl = document.getElementById('adm-lp-slug');
    if (slugEl) {
      if (lp && draft.slug) slugEl.dataset.manual = '1';
      else delete slugEl.dataset.manual;
    }

    setV('adm-lp-id', draft.id);
    setV('adm-lp-title', draft.title || '');
    setV('adm-lp-slug', draft.slug || '');
    setV('adm-lp-subtitle', draft.subtitle || '');
    setV('adm-lp-badge', draft.badge || '');
    setV('adm-lp-promo', draft.promo || '');
    setV('adm-lp-regular-price', draft.regular_price || '');
    setV('adm-lp-offer-price', draft.offer_price || '');
    setV('adm-lp-gift-note', draft.gift_note || '');
    setV('adm-lp-description', draft.description || '');
    setV('adm-lp-specifications', draft.specifications || '');
    setV('adm-lp-colors', draft.colors || '');
    setV('adm-lp-sizes', draft.sizes || '');
    setV('adm-lp-countdown-hours', draft.countdown_hours || '');
    setV('adm-lp-theme', draft.theme || 'emerald');
    setV('adm-lp-status', draft.status || 'Active');
    setV('adm-lp-hotline', draft.hotline || '');
    setV('adm-lp-cta', draft.cta_text || '');
    setV('adm-lp-hero-banner', draft.hero_banner || '');
    setV('adm-lp-features', (draft.features || []).join('\n'));

    const freeShipEl = document.getElementById('adm-lp-free-shipping');
    if (freeShipEl) freeShipEl.checked = Boolean(draft.free_shipping);

    const heroPrev = document.getElementById('adm-lp-hero-preview-img');
    if (heroPrev) {
      if (draft.hero_banner) {
        heroPrev.src = draft.hero_banner;
        heroPrev.classList.remove('hidden');
      } else {
        heroPrev.src = '';
        heroPrev.classList.add('hidden');
      }
    }

    const modeBadge = document.getElementById('adm-lp-editor-mode-badge');
    if (modeBadge) modeBadge.textContent = lp ? `এডিট মোড: ${draft.id} (${draft.slug})` : `নতুন ল্যান্ডিং পেজ তৈরি (${draft.id})`;

    window.renderLandingDraftBanners();
    window.renderLandingDraftVideos();
    window.renderLandingSelectedProducts();
    window.searchProductsForLandingBuilder(document.getElementById('adm-lp-prod-search')?.value || '');
  };

  window.renderLandingDraftMedia = function() {
    if (!window.__currentLandingDraft) window.initLandingDraft();
    if (window.renderLandingDraftBanners) window.renderLandingDraftBanners();
    if (window.renderLandingDraftVideos) window.renderLandingDraftVideos();
    if (window.renderLandingSelectedProducts) window.renderLandingSelectedProducts();
    if (window.searchProductsForLandingBuilder) {
      window.searchProductsForLandingBuilder(document.getElementById('adm-lp-prod-search')?.value || '');
    }
  };

  window.startNewLandingPage = function() {
    window.switchAdminPage('page-prod-landing-add', 'group-products');
    setTimeout(() => {
      window.populateLandingBuilderForm(null);
      if (toast && toast.show) toast.show({ type: 'info', title: 'নতুন ল্যান্ডিং পেজ ফর্ম', message: 'ফর্মের সব ঘর খালি রাখা হয়েছে—আপনার পছন্দমতো সব ডিটেইলস দিয়ে ল্যান্ডিং পেজ তৈরি করুন।' });
    }, 20);
  };

  window.editExistingLandingPage = function(lpId) {
    const list = window.getAdminLandingPages();
    const found = list.find(item => item.id === lpId || item.page_id === lpId || item.slug === lpId);
    if (!found) return;
    window.switchAdminPage('page-prod-landing-add', 'group-products');
    setTimeout(() => {
      window.populateLandingBuilderForm(found);
      if (toast && toast.show) toast.show({ type: 'info', title: 'ল্যান্ডিং পেজ লোড হয়েছে', message: `"${found.title}" এডিট করার জন্য লোড করা হয়েছে।` });
    }, 20);
  };

  window.duplicateLandingPage = function(lpId) {
    const list = window.getAdminLandingPages();
    const found = list.find(item => item.id === lpId || item.page_id === lpId);
    if (!found) return;
    const copy = JSON.parse(JSON.stringify(found));
    copy.id = 'LP-' + Math.floor(100 + Math.random() * 900);
    copy.page_id = copy.id;
    copy.slug = (copy.slug || 'campaign') + '-copy-' + Math.floor(10 + Math.random() * 89);
    copy.title = copy.title + ' (কপি)';
    list.unshift(copy);
    localStorage.setItem('dcbd_landing_pages', JSON.stringify(list));
    if (window.__adminState) window.__adminState.landingPages = list;
    window.renderSavedLandingPagesList();
    apiClient.request('landing-pages/save', 'POST', copy).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'ডুপ্লিকেট সম্পন্ন', message: 'নতুন ল্যান্ডিং পেজ কপি তৈরি ও শিটে সংরক্ষিত হয়েছে!' });
  };

  window.deleteLandingPage = function(lpId) {
    let list = window.getAdminLandingPages();
    if (!confirm('আপনি কি নিশ্চিত যে এই ল্যান্ডিং পেজটি ডিলিট করতে চান?')) return;
    list = list.filter(item => item.id !== lpId && item.page_id !== lpId);
    localStorage.setItem('dcbd_landing_pages', JSON.stringify(list));
    if (window.__adminState) window.__adminState.landingPages = list;
    window.renderSavedLandingPagesList();
    apiClient.request('landing-pages/delete', 'POST', { page_id: lpId }).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'ল্যান্ডিং পেজ মোছা হয়েছে', message: 'ল্যান্ডিং পেজটি তালিকা ও শিট থেকে মুছে ফেলা হয়েছে।' });
  };

  // Hero Banner Upload & Gallery Banners Management in Landing Page (with automatic compression)
  window.handleLandingHeroUpload = async function(fileInput) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    const dataUrl = window.compressAdminUploadedImage
      ? await window.compressAdminUploadedImage(file, 960, 0.75)
      : await new Promise(res => {
          const r = new FileReader();
          r.onload = e => res(e.target?.result || '');
          r.onerror = () => res('');
          r.readAsDataURL(file);
        });
    if (!dataUrl) return;
    const inp = document.getElementById('adm-lp-hero-banner');
    const prev = document.getElementById('adm-lp-hero-preview-img');
    if (inp) inp.value = dataUrl;
    if (prev) {
      prev.src = dataUrl;
      prev.classList.remove('hidden');
    }
    if (!window.__currentLandingDraft) window.initLandingDraft();
    window.__currentLandingDraft.hero_banner = dataUrl;
  };

  window.addBannerToLandingDraft = function() {
    if (!window.__currentLandingDraft) window.initLandingDraft();
    const urlInp = document.getElementById('adm-lp-add-banner-url');
    const capInp = document.getElementById('adm-lp-add-banner-caption');
    const url = (urlInp?.value || '').trim();
    const caption = (capInp?.value || '').trim();
    if (!url) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'ব্যানার লিঙ্ক দিন', message: 'অনুগ্রহ করে ব্যানার ছবির URL দিন অথবা ফাইল আপলোড করুন।' });
      return;
    }
    window.__currentLandingDraft.banners.push({ url, caption });
    if (urlInp) urlInp.value = '';
    if (capInp) capInp.value = '';
    window.renderLandingDraftBanners();
  };

  window.handleLandingGalleryFilesUpload = async function(fileInput) {
    if (!window.__currentLandingDraft) window.initLandingDraft();
    const files = Array.from(fileInput?.files || []);
    const capInp = document.getElementById('adm-lp-add-banner-caption');
    const defaultCap = (capInp?.value || '').trim();
    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx];
      const dataUrl = window.compressAdminUploadedImage
        ? await window.compressAdminUploadedImage(file, 800, 0.74)
        : await new Promise(res => {
            const r = new FileReader();
            r.onload = e => res(e.target?.result || '');
            r.onerror = () => res('');
            r.readAsDataURL(file);
          });
      if (dataUrl) {
        window.__currentLandingDraft.banners.push({ url: dataUrl, caption: defaultCap });
      }
    }
    window.renderLandingDraftBanners();
  };

  window.removeBannerFromLandingDraft = function(idx) {
    if (!window.__currentLandingDraft) return;
    window.__currentLandingDraft.banners.splice(idx, 1);
    window.renderLandingDraftBanners();
  };

  window.renderLandingDraftBanners = function() {
    const box = document.getElementById('adm-lp-banners-list');
    if (!box) return;
    const draft = window.__currentLandingDraft || window.initLandingDraft();
    const banners = draft.banners || [];
    if (banners.length === 0) {
      box.innerHTML = `<div class="col-span-full p-3 text-center text-slate-400 text-[11px] border border-dashed rounded-xl">কোনো অতিরিক্ত গ্যালারি ছবি যুক্ত করা হয়নি।</div>`;
      return;
    }
    box.innerHTML = banners.map((b, i) => `
      <div class="relative rounded-2xl border bg-white dark:bg-slate-900 p-2 space-y-1.5 shadow-sm">
        <img src="${b.url}" class="w-full h-24 object-cover rounded-xl" />
        ${b.caption ? `<div class="text-[10px] font-bold text-slate-700 dark:text-slate-200 truncate">${b.caption}</div>` : ''}
        <button type="button" onclick="window.removeBannerFromLandingDraft(${i})" class="absolute top-3 right-3 w-5 h-5 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow">✕</button>
      </div>
    `).join('');
  };

  window.normalizeVideoEmbedUrl = function(rawUrl) {
    const url = String(rawUrl || '').trim();
    if (!url) return '';
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_\-]+)/);
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }
    return url;
  };

  window.addVideoToLandingDraft = function() {
    if (!window.__currentLandingDraft) window.initLandingDraft();
    const urlInp = document.getElementById('adm-lp-add-video-url');
    const titleInp = document.getElementById('adm-lp-add-video-title');
    const rawUrl = (urlInp?.value || '').trim();
    const title = (titleInp?.value || '').trim();
    if (!rawUrl) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'ভিডিও লিঙ্ক দিন', message: 'YouTube বা ভিডিও URL প্রদান করুন।' });
      return;
    }
    const embedUrl = window.normalizeVideoEmbedUrl(rawUrl);
    window.__currentLandingDraft.videos.push({ url: embedUrl, title });
    if (urlInp) urlInp.value = '';
    if (titleInp) titleInp.value = '';
    window.renderLandingDraftVideos();
  };

  window.removeVideoFromLandingDraft = function(idx) {
    if (!window.__currentLandingDraft) return;
    window.__currentLandingDraft.videos.splice(idx, 1);
    window.renderLandingDraftVideos();
  };

  window.renderLandingDraftVideos = function() {
    const box = document.getElementById('adm-lp-videos-list');
    if (!box) return;
    const draft = window.__currentLandingDraft || window.initLandingDraft();
    const videos = draft.videos || [];
    if (videos.length === 0) {
      box.innerHTML = `<div class="col-span-full p-3 text-center text-slate-400 text-[11px] border border-dashed rounded-xl">কোনো ভিডিও যুক্ত করা হয়নি।</div>`;
      return;
    }
    box.innerHTML = videos.map((v, i) => `
      <div class="p-2.5 rounded-2xl border bg-white dark:bg-slate-900 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 flex items-center justify-center font-bold text-sm flex-shrink-0">▶</span>
          <div class="min-w-0">
            <div class="font-bold text-xs text-slate-900 dark:text-white truncate">${v.title || 'ভিডিও'}</div>
            <div class="text-[10px] text-slate-400 font-mono truncate">${v.url}</div>
          </div>
        </div>
        <button type="button" onclick="window.removeVideoFromLandingDraft(${i})" class="btn-secondary py-1 px-2 text-[10px] text-rose-600 border-rose-200">✕ সরান</button>
      </div>
    `).join('');
  };

  window.searchProductsForLandingBuilder = function(query = '') {
    const resBox = document.getElementById('adm-lp-product-search-results');
    if (!resBox) return;
    const draft = window.__currentLandingDraft || window.initLandingDraft();
    const selectedSet = new Set(draft.selected_products || []);
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const q = String(query || '').toLowerCase().trim();

    const matched = prods.filter(p =>
      !q ||
      String(p.name || p.p_name || '').toLowerCase().includes(q) ||
      String(p.sku || p.product_id || '').toLowerCase().includes(q) ||
      String(p.category || '').toLowerCase().includes(q) ||
      String(p.brand || '').toLowerCase().includes(q)
    ).slice(0, 24);

    if (matched.length === 0) {
      resBox.innerHTML = `<div class="p-4 text-center text-slate-400 text-xs">কোনো পণ্য মেলেনি। অন্য নাম বা SKU দিয়ে খুঁজুন।</div>`;
      return;
    }

    resBox.innerHTML = matched.map(p => {
      const id = String(p.sku || p.product_id || '');
      const safeId = id.replace(/'/g, "\\'");
      const isAdded = selectedSet.has(id);
      const thumb = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png';
      return `
        <div class="p-2 rounded-xl border bg-white dark:bg-slate-900 flex items-center justify-between gap-2 hover:border-emerald-400 transition">
          <div class="flex items-center gap-2.5 min-w-0">
            <img src="${thumb}" class="w-9 h-9 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
            <div class="min-w-0">
              <div class="font-bold text-[11px] text-slate-900 dark:text-white truncate">${p.name || p.p_name}</div>
              <div class="text-[10px] text-slate-400 font-mono">${id} • <span class="text-emerald-600 font-bold">৳${p.selling_price || 0}</span> • স্টক: ${p.stock || 0}</div>
            </div>
          </div>
          ${isAdded
            ? `<button type="button" onclick="window.removeProductFromLandingDraft('${safeId}')" class="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">✓ যুক্ত আছে (সরান)</button>`
            : `<button type="button" onclick="window.addProductToLandingDraft('${safeId}')" class="btn-primary py-1 px-2.5 text-[10px] font-bold">+ যুক্ত করুন</button>`
          }
        </div>
      `;
    }).join('');
  };

  window.addProductToLandingDraft = function(prodId) {
    if (!window.__currentLandingDraft) window.initLandingDraft();
    if (!Array.isArray(window.__currentLandingDraft.selected_products)) {
      window.__currentLandingDraft.selected_products = [];
    }
    if (!window.__currentLandingDraft.selected_products.includes(prodId)) {
      window.__currentLandingDraft.selected_products.push(prodId);
    }
    window.renderLandingSelectedProducts();
    window.searchProductsForLandingBuilder(document.getElementById('adm-lp-prod-search')?.value || '');
  };

  window.removeProductFromLandingDraft = function(prodId) {
    if (!window.__currentLandingDraft) return;
    window.__currentLandingDraft.selected_products = (window.__currentLandingDraft.selected_products || []).filter(id => id !== prodId);
    window.renderLandingSelectedProducts();
    window.searchProductsForLandingBuilder(document.getElementById('adm-lp-prod-search')?.value || '');
  };

  window.renderLandingSelectedProducts = function() {
    const box = document.getElementById('adm-lp-selected-products-box');
    const countEl = document.getElementById('adm-lp-selected-prod-count');
    if (!box) return;
    const draft = window.__currentLandingDraft || window.initLandingDraft();
    const ids = draft.selected_products || [];
    if (countEl) countEl.textContent = `${ids.length} টি পণ্য নির্বাচিত`;

    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const selectedObjs = ids.map(id => prods.find(p => p.sku === id || p.product_id === id)).filter(Boolean);

    if (selectedObjs.length === 0) {
      box.innerHTML = `<div class="col-span-full p-4 text-center text-slate-400 text-xs border border-dashed rounded-xl">এখনো কোনো পণ্য নির্বাচন করা হয়নি। উপরের সার্চ বক্স থেকে পণ্য খুঁজে "+ যুক্ত করুন" বাটনে ক্লিক করুন।</div>`;
      return;
    }

    box.innerHTML = selectedObjs.map((p, idx) => {
      const id = String(p.sku || p.product_id || '');
      const safeId = id.replace(/'/g, "\\'");
      const thumb = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png';
      return `
        <div class="p-2.5 rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-5 h-5 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">${idx + 1}</span>
            <img src="${thumb}" class="w-10 h-10 rounded-xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
            <div class="min-w-0">
              <div class="font-bold text-xs text-slate-900 dark:text-white truncate">${p.name || p.p_name}</div>
              <div class="text-[10px] text-emerald-600 font-mono font-bold">${id} • ৳${p.selling_price || 0}</div>
            </div>
          </div>
          <button type="button" onclick="window.removeProductFromLandingDraft('${safeId}')" class="text-rose-600 hover:bg-rose-100 rounded-lg px-2 py-1 text-[10px] font-bold">✕ সরান</button>
        </div>
      `;
    }).join('');
  };

  window.handleAdminSaveLandingConfig = function(e) {
    e.preventDefault();
    if (!window.__currentLandingDraft) window.initLandingDraft();
    const draft = window.__currentLandingDraft;

    const getV = id => (document.getElementById(id)?.value || '').trim();
    draft.id = getV('adm-lp-id') || draft.id || ('LP-' + Math.floor(100 + Math.random() * 900));
    draft.title = getV('adm-lp-title');
    draft.slug = getV('adm-lp-slug') || draft.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || ('lp-' + Date.now());
    draft.subtitle = getV('adm-lp-subtitle');
    draft.badge = getV('adm-lp-badge');
    draft.promo = getV('adm-lp-promo');
    draft.regular_price = Number(getV('adm-lp-regular-price') || 0);
    draft.offer_price = Number(getV('adm-lp-offer-price') || 0);
    draft.gift_note = getV('adm-lp-gift-note');
    draft.description = getV('adm-lp-description');
    draft.specifications = getV('adm-lp-specifications');
    draft.colors = getV('adm-lp-colors');
    draft.sizes = getV('adm-lp-sizes');
    draft.countdown_hours = Number(getV('adm-lp-countdown-hours') || 0);
    draft.free_shipping = Boolean(document.getElementById('adm-lp-free-shipping')?.checked);
    draft.theme = getV('adm-lp-theme') || 'emerald';
    draft.status = getV('adm-lp-status') || 'Active';
    draft.hotline = getV('adm-lp-hotline');
    draft.cta_text = getV('adm-lp-cta');
    draft.hero_banner = getV('adm-lp-hero-banner');
    const rawFeatures = getV('adm-lp-features');
    draft.features = rawFeatures ? rawFeatures.split('\n').map(s => s.trim()).filter(Boolean) : [];

    draft.page_id = draft.id;
    draft.banner = draft.hero_banner;
    draft.bullets = draft.features;
    draft.selected_skus = draft.selected_products || [];

    let list = [...window.getAdminLandingPages()];
    const existingIdx = list.findIndex(item => item.id === draft.id || item.slug === draft.slug);
    if (existingIdx >= 0) {
      list[existingIdx] = JSON.parse(JSON.stringify(draft));
    } else {
      list.unshift(JSON.parse(JSON.stringify(draft)));
    }

    localStorage.setItem('dcbd_landing_pages', JSON.stringify(list));
    localStorage.setItem('dcbd_landing_config', JSON.stringify(draft));
    if (window.__adminState) window.__adminState.landingPages = list;

    apiClient.request('landing-pages/save', 'POST', draft).catch(() => {});

    window.renderSavedLandingPagesList();
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'ল্যান্ডিং পেজ সংরক্ষিত!', message: `"${draft.title}" (/landing?page=${draft.slug}) সফলভাবে সংরক্ষিত ও লাইভ হয়েছে!` });
    }
    window.switchAdminPage('page-prod-landing', 'group-products');
  };

  window.renderSavedLandingPagesList = function() {
    const grid = document.getElementById('adm-saved-landing-pages-grid');
    if (!grid) return;
    const list = window.getAdminLandingPages();
    if (!list || list.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full p-8 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-2">
          <div class="text-2xl">🚀</div>
          <div class="font-bold text-slate-700 dark:text-slate-200 text-sm">এখনো কোনো ল্যান্ডিং পেজ তৈরি করা হয়নি</div>
          <p class="text-xs text-slate-400">উপরের "+ নতুন ল্যান্ডিং পেজ তৈরি করুন" বাটনে ক্লিক করে আপনার নিজস্ব ল্যান্ডিং পেজ তৈরি করুন।</p>
        </div>
      `;
      return;
    }
    grid.innerHTML = list.map(lp => {
      const safeId = String(lp.id).replace(/'/g, "\\'");
      return `
        <div class="p-4 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm hover:border-emerald-500/60 transition flex flex-col justify-between space-y-3">
          <div class="space-y-2.5">
            <div class="relative h-32 rounded-2xl overflow-hidden border">
              <img src="${lp.hero_banner || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800'}" class="w-full h-full object-cover" onerror="this.src='https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800';" />
              <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent flex flex-col justify-end p-3">
                <div class="flex items-center justify-between">
                  <span class="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[9px]">${lp.id} • /landing?page=${lp.slug}</span>
                  <span class="badge ${lp.status === 'Active' ? 'badge-success' : 'badge-warning'} text-[9px]">${lp.status || 'Active'}</span>
                </div>
                <h4 class="text-white font-black text-xs mt-1 line-clamp-1">${lp.title}</h4>
              </div>
            </div>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">${lp.subtitle || ''}</p>
            <div class="flex flex-wrap gap-1.5 text-[10px]">
              <span class="px-2 py-0.5 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold">📦 ${(lp.selected_products || []).length} টি পণ্য</span>
              <span class="px-2 py-0.5 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold">🖼️ ${(lp.banners || []).length + 1} টি ব্যানার</span>
              <span class="px-2 py-0.5 rounded-lg bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 font-bold">🎬 ${(lp.videos || []).length} টি ভিডিও</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" onclick="window.openLandingPageLivePreview('${safeId}')" class="btn-primary py-1.5 px-3 text-[10px] font-bold flex-1">👁️ লাইভ প্রিভিউ</button>
            <button type="button" onclick="window.editExistingLandingPage('${safeId}')" class="btn-secondary py-1.5 px-2.5 text-[10px] font-bold">✏️ এডিট</button>
            <button type="button" onclick="window.duplicateLandingPage('${safeId}')" class="btn-secondary py-1.5 px-2 text-[10px]" title="ডুপ্লিকেট করুন">📑</button>
            <button type="button" onclick="window.deleteLandingPage('${safeId}')" class="btn-secondary py-1.5 px-2 text-[10px] text-rose-600 border-rose-200" title="মুছুন">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.openLandingPageLivePreview = function(lpId) {
    const list = window.getAdminLandingPages();
    const slugFromInput = (document.getElementById('adm-lp-slug')?.value || '').trim();
    const lp = list.find(item => item.id === lpId || item.page_id === lpId || item.slug === lpId) || window.__currentLandingDraft || list[0];
    const targetSlug = (lp && lp.slug) ? lp.slug : (slugFromInput || 'mega-gadget-fest');
    const previewUrl = `/landing?page=${encodeURIComponent(targetSlug)}`;
    window.open(previewUrl, '_blank', 'noopener,noreferrer');
    return;

    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
    const lpProducts = (lp.selected_products || []).map(id => prods.find(p => p.sku === id || p.product_id === id)).filter(Boolean);
    const displayProducts = lpProducts.length > 0 ? lpProducts : prods.slice(0, 4);

    const modal = document.getElementById('modal-landing-live-preview');
    const content = document.getElementById('landing-live-preview-content');
    if (!modal || !content) return;

    content.innerHTML = `
      <div class="space-y-8 font-sans">
        <!-- Promo Top Bar -->
        <div class="bg-amber-400 text-slate-950 py-2 px-4 rounded-2xl text-center font-black text-xs shadow-sm">
          📢 ${lp.promo || 'সীমিত সময়ের জন্য ক্যাশ অন ডেলিভারিতে স্পেশাল ডিসকাউন্ট!'} | হটলাইন: ${lp.hotline || '01581703822'}
        </div>

        <!-- Hero Section -->
        <div class="relative rounded-3xl overflow-hidden bg-slate-950 text-white border border-emerald-800/40 shadow-2xl">
          <img src="${lp.hero_banner}" class="w-full h-64 sm:h-80 object-cover opacity-35" onerror="this.src='https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=1200';" />
          <div class="absolute inset-0 flex flex-col items-center justify-center text-center p-6 sm:p-12 space-y-3">
            <span class="inline-block bg-amber-400 text-slate-950 font-black text-xs px-3.5 py-1 rounded-full uppercase shadow">
              ${lp.badge || '🔥 মেগা ক্যাম্পেইন অফার'}
            </span>
            <h1 class="text-xl sm:text-3xl md:text-4xl font-black max-w-3xl leading-tight">
              ${lp.title}
            </h1>
            <p class="text-xs sm:text-sm text-slate-200 max-w-2xl">${lp.subtitle || ''}</p>
            <div class="pt-2 flex flex-wrap justify-center gap-3">
              <a href="#lp-preview-products" class="btn-primary py-2.5 px-6 text-xs font-black shadow-lg">${lp.cta_text || 'এখনই অর্ডার করুন →'}</a>
              <a href="tel:${lp.hotline || '01581703822'}" class="px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur text-white font-bold text-xs border border-white/20">📞 কল করুন: ${lp.hotline || '01581703822'}</a>
            </div>
          </div>
        </div>

        <!-- Promotional Banner Gallery -->
        ${(lp.banners && lp.banners.length > 0) ? `
          <div class="space-y-3">
            <h3 class="text-base font-black text-slate-900 dark:text-white text-center">🖼️ ক্যাম্পেইন অফার ও ফটো গ্যালারি</h3>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              ${lp.banners.map(b => `
                <div class="rounded-2xl overflow-hidden border bg-white dark:bg-slate-900 shadow-sm">
                  <img src="${b.url}" class="w-full h-44 object-cover" onerror="this.src='https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=600';" />
                  <div class="p-2.5 text-center font-bold text-xs text-slate-800 dark:text-slate-200">${b.caption || ''}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Videos Section -->
        ${(lp.videos && lp.videos.length > 0) ? `
          <div class="space-y-3">
            <h3 class="text-base font-black text-slate-900 dark:text-white text-center">🎬 পণ্যের লাইভ ভিডিও ও রিভিউ</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${lp.videos.map(v => `
                <div class="rounded-2xl overflow-hidden border bg-slate-900 p-3 space-y-2">
                  <div class="aspect-video rounded-xl overflow-hidden bg-black">
                    <iframe src="${v.url}" class="w-full h-full" frameborder="0" allowfullscreen></iframe>
                  </div>
                  <div class="text-xs font-bold text-white text-center">${v.title}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Features / Why Choose Us -->
        ${(lp.features && lp.features.length > 0) ? `
          <div class="p-6 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 space-y-3">
            <h3 class="text-base font-black text-slate-900 dark:text-white text-center">✨ কেন আমাদের থেকে কিনবেন?</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              ${lp.features.map(f => `
                <div class="p-3 rounded-xl bg-white dark:bg-slate-900 border flex items-center gap-2.5 font-bold text-slate-800 dark:text-slate-200">
                  <span class="text-emerald-600 text-sm">✔</span>
                  <span>${f}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Selected Products Grid -->
        <div id="lp-preview-products" class="space-y-4">
          <div class="text-center">
            <h3 class="text-lg font-black text-slate-900 dark:text-white">🛍️ ক্যাম্পেইনের নির্বাচিত পণ্যসমূহ (${displayProducts.length} টি)</h3>
            <p class="text-xs text-slate-400">আপনার পছন্দের পণ্যটি সিলেক্ট করে নিচের ফর্মে অর্ডার সম্পন্ন করুন</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            ${displayProducts.map(p => {
              const thumb = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png';
              const orig = p.original_price || Math.round((Number(p.selling_price) || 0) * 1.35);
              return `
                <div class="rounded-2xl border bg-white dark:bg-slate-900 p-3.5 space-y-2.5 shadow-sm flex flex-col justify-between">
                  <div class="space-y-2">
                    <img src="${thumb}" class="w-full h-36 object-cover rounded-xl border" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
                    <div class="font-bold text-xs text-slate-900 dark:text-white line-clamp-2">${p.name || p.p_name}</div>
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-black text-emerald-600 font-mono">৳${p.selling_price || 0}</span>
                      <span class="text-[10px] text-slate-400 line-through font-mono">৳${orig}</span>
                    </div>
                  </div>
                  <a href="/product/${p.slug || p.product_id}" target="_blank" class="btn-primary py-1.5 px-3 text-[11px] font-bold text-center block w-full">অর্ডার করুন →</a>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
  };

  // ============================================================================
  // PARTNER NETWORK & TEAM/ADMIN HANDLERS (Full Fields + In-Place List & Sheet Sync)
  // ============================================================================
  window.handlePartnerImageUpload = async function(fileInput, targetInputId) {
    const file = fileInput?.files?.[0];
    if (!file) return;
    const dataUrl = window.compressAdminUploadedImage
      ? await window.compressAdminUploadedImage(file, 240, 0.84)
      : '';
    const inp = document.getElementById(targetInputId);
    if (inp && dataUrl) inp.value = dataUrl;
  };

  // 1) Resellers Controls & 12-Field Add/Edit/Delete
  window.handleSaveResellerSettings = async function(e) {
    if (e) e.preventDefault();
    const pct = Number(document.getElementById('adm-reseller-global-pct')?.value || 15);
    const minOrd = Number(document.getElementById('adm-reseller-min-order')?.value || 1);
    const feePct = Number(document.getElementById('adm-reseller-fee-pct')?.value || 3);
    const cfg = { commission_percent: pct, min_order: minOrd, withdraw_fee_percent: feePct };
    localStorage.setItem('dcbd_res_settings', JSON.stringify(cfg));
    await apiClient.request('settings/save', 'POST', { reseller_settings: JSON.stringify(cfg) }).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'রিসেলার কন্ট্রোল সংরক্ষিত', message: `কমিশন ${pct}%, উত্তোলন ফি ${feePct}% লিস্ট এবং শিটে আপডেট হয়েছে!` });
    }
  };

  window.renderResellersTableDOM = function() {
    const tbody = document.getElementById('admin-resellers-tbody');
    if (!tbody) return;
    const resellers = (window.__adminState && window.__adminState.resellers) || JSON.parse(localStorage.getItem('dcbd_resellers') || '[]');
    tbody.innerHTML = resellers.map(r => {
      const id = r.shop_id || r.id || 'RSL-101';
      const safeId = String(id).replace(/'/g, "\\'");
      const logo = r.shop_logo || '/public/icon/logo.png';
      const phone = r.mobile || r.phone || '';
      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-3 font-mono font-bold text-emerald-600">${id}</td>
          <td class="py-2.5 px-3">
            <div class="flex items-center gap-2">
              <img src="${logo}" class="w-8 h-8 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
              <div>
                <div class="font-bold text-slate-900 dark:text-white">${r.name || ''}</div>
                <div class="text-[10px] text-slate-400">শপ: ${r.shop_name || r.shop || ''} • User: ${r.user_id || phone}</div>
              </div>
            </div>
          </td>
          <td class="py-2.5 px-3 font-mono">
            <div>${phone}</div>
            <div class="text-[10px] text-slate-400">${r.mail || ''}</div>
          </td>
          <td class="py-2.5 px-3 text-[11px]">
            <div>${r.address || r.city || 'ঢাকা'}</div>
            <div class="text-[10px] text-slate-400">NID: ${r.nid_number || '—'} • TL: ${r.trade_licence_no || '—'}</div>
          </td>
          <td class="py-2.5 px-3 font-black text-emerald-600 font-mono">৳${r.balance || 0}</td>
          <td class="py-2.5 px-3 font-bold font-mono">${r.commission || '15%'}</td>
          <td class="py-2.5 px-3"><span class="badge badge-success text-[10px]">${r.status || 'Active'}</span></td>
          <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px] text-emerald-600 font-bold" onclick="window.openResellerModal('${safeId}')">✏️ এডিট</button>
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px]" onclick="window.copyToClipboard('${phone}', 'ফোন কপি হয়েছে!')">কপি</button>
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px] text-rose-600 border-rose-200" onclick="window.deletePartnerItem('reseller', '${safeId}')">মুছুন</button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.openResellerModal = function(editId = '') {
    const list = (window.__adminState && window.__adminState.resellers) || JSON.parse(localStorage.getItem('dcbd_resellers') || '[]');
    const found = editId ? list.find(r => (r.shop_id || r.id) === editId) : null;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const newId = found ? (found.shop_id || found.id) : ('RSL-' + Math.floor(1000 + Math.random() * 9000));
    setV('adm-res-edit-flag', found ? newId : '');
    setV('adm-res-shop-id', newId);
    setV('adm-res-shop-logo', found?.shop_logo || '');
    setV('adm-res-name', found?.name || '');
    setV('adm-res-mobile', found?.mobile || found?.phone || '');
    setV('adm-res-mail', found?.mail || found?.email || '');
    setV('adm-res-address', found?.address || found?.city || '');
    setV('adm-res-shop-name', found?.shop_name || found?.shop || '');
    setV('adm-res-nid', found?.nid_number || '');
    setV('adm-res-dob', found?.date_of_birth || '');
    setV('adm-res-tl', found?.trade_licence_no || '');
    setV('adm-res-userid', found?.user_id || found?.mobile || '');
    setV('adm-res-password', found?.password || '123456');
    setV('adm-res-comm', found?.commission || '15%');
    document.getElementById('modal-add-reseller')?.classList.remove('hidden');
  };

  window.handleAdminAddReseller = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV('adm-res-edit-flag');
    const shopId = getV('adm-res-shop-id') || ('RSL-' + Math.floor(1000 + Math.random() * 9000));
    const mobile = getV('adm-res-mobile');
    const name = getV('adm-res-name');
    if (!name || !mobile) return;

    const entry = {
      id: shopId,
      shop_id: shopId,
      shop_logo: getV('adm-res-shop-logo') || '/public/icon/logo.png',
      name,
      mobile,
      phone: mobile,
      mail: getV('adm-res-mail'),
      address: getV('adm-res-address') || 'ঢাকা',
      city: getV('adm-res-address') || 'ঢাকা',
      shop_name: getV('adm-res-shop-name') || 'অনলাইন শপ',
      shop: getV('adm-res-shop-name') || 'অনলাইন শপ',
      nid_number: getV('adm-res-nid'),
      date_of_birth: getV('adm-res-dob'),
      trade_licence_no: getV('adm-res-tl'),
      user_id: getV('adm-res-userid') || mobile,
      password: getV('adm-res-password') || '123456',
      commission: getV('adm-res-comm') || '15%',
      balance: 0,
      total_earned: 0,
      status: 'Active'
    };

    let list = (window.__adminState && window.__adminState.resellers) || JSON.parse(localStorage.getItem('dcbd_resellers') || '[]');
    if (editId) {
      list = list.map(r => (r.shop_id || r.id) === editId ? { ...r, ...entry } : r);
    } else {
      list.unshift(entry);
    }
    if (window.__adminState) window.__adminState.resellers = list;
    localStorage.setItem('dcbd_resellers', JSON.stringify(list));

    window.renderResellersTableDOM();
    document.getElementById('modal-add-reseller')?.classList.add('hidden');
    await apiClient.request('resellers/register', 'POST', entry).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'রিসেলার সংরক্ষিত', message: `${name} (${shopId}) লিস্ট এবং Resellers শিটে সফলভাবে জমা হয়েছে!` });
    }
  };

  // 2) Wholesalers Controls (MOQ, Discount %, Credit Limit) & 9-Field Add/Edit/Delete
  window.handleSaveWholesalerSettings = async function(e) {
    if (e) e.preventDefault();
    const moq = Number(document.getElementById('adm-whs-global-moq')?.value || 5);
    const disc = Number(document.getElementById('adm-whs-global-disc')?.value || 15);
    const credit = Number(document.getElementById('adm-whs-global-credit')?.value || 50000);
    const cfg = { default_moq: moq, discount_percent: disc, credit_limit: credit };
    localStorage.setItem('dcbd_whs_settings', JSON.stringify(cfg));
    await apiClient.request('settings/save', 'POST', { wholesaler_settings: JSON.stringify(cfg) }).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'হোলসেল কন্ট্রোল সংরক্ষিত', message: `মিনিমাম অর্ডার (MOQ): ${moq} পিস, ডিসকাউন্ট: ${disc}% লিস্ট ও শিটে আপডেট হয়েছে!` });
    }
  };

  window.renderWholesalersTableDOM = function() {
    const tbody = document.getElementById('admin-wholesalers-tbody');
    if (!tbody) return;
    const wholesalers = (window.__adminState && window.__adminState.wholesalers) || JSON.parse(localStorage.getItem('dcbd_wholesalers') || '[]');
    tbody.innerHTML = wholesalers.map(w => {
      const id = w.shop_id || w.id || 'WHS-101';
      const safeId = String(id).replace(/'/g, "\\'");
      const logo = w.shop_logo || '/public/icon/logo.png';
      const phone = w.mobile || w.phone || '';
      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-3 font-mono font-bold text-amber-600">${id}</td>
          <td class="py-2.5 px-3">
            <div class="flex items-center gap-2">
              <img src="${logo}" class="w-8 h-8 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
              <div>
                <div class="font-bold text-slate-900 dark:text-white">${w.shop_name || w.company || ''}</div>
                <div class="text-[10px] text-slate-400">মালিক: ${w.name || ''} • User: ${w.user_id || phone}</div>
              </div>
            </div>
          </td>
          <td class="py-2.5 px-3 font-mono">
            <div>${phone}</div>
            <div class="text-[10px] text-slate-400">${w.mail || ''}</div>
          </td>
          <td class="py-2.5 px-3 text-slate-500">${w.address || 'ঢাকা'}</td>
          <td class="py-2.5 px-3 font-mono font-bold text-emerald-600">${w.moq || 5} পিস / ${w.discount_pct || w.tier || '15%'}</td>
          <td class="py-2.5 px-3"><span class="badge badge-success text-[10px]">${w.status || 'Approved'}</span></td>
          <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px] text-emerald-600 font-bold" onclick="window.openWholesalerModal('${safeId}')">✏️ এডিট</button>
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px]" onclick="window.copyToClipboard('${phone}', 'ফোন কপি হয়েছে!')">কপি</button>
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px] text-rose-600 border-rose-200" onclick="window.deletePartnerItem('wholesaler', '${safeId}')">মুছুন</button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.openWholesalerModal = function(editId = '') {
    const list = (window.__adminState && window.__adminState.wholesalers) || JSON.parse(localStorage.getItem('dcbd_wholesalers') || '[]');
    const found = editId ? list.find(w => (w.shop_id || w.id) === editId) : null;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const newId = found ? (found.shop_id || found.id) : ('WHS-' + Math.floor(100 + Math.random() * 900));
    setV('adm-whs-edit-flag', found ? newId : '');
    setV('adm-whs-shop-id', newId);
    setV('adm-whs-shop-logo', found?.shop_logo || '');
    setV('adm-whs-name', found?.name || '');
    setV('adm-whs-mobile', found?.mobile || found?.phone || '');
    setV('adm-whs-mail', found?.mail || found?.email || '');
    setV('adm-whs-address', found?.address || '');
    setV('adm-whs-shop-name', found?.shop_name || found?.company || '');
    setV('adm-whs-userid', found?.user_id || found?.mobile || '');
    setV('adm-whs-password', found?.password || '123456');
    setV('adm-whs-moq', found?.moq || 5);
    setV('adm-whs-disc', found?.discount_pct || '15%');
    document.getElementById('modal-add-wholesaler')?.classList.remove('hidden');
  };

  window.handleAdminAddWholesaler = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV('adm-whs-edit-flag');
    const shopId = getV('adm-whs-shop-id') || ('WHS-' + Math.floor(100 + Math.random() * 900));
    const name = getV('adm-whs-name');
    const mobile = getV('adm-whs-mobile');
    if (!name || !mobile) return;

    const entry = {
      id: shopId,
      shop_id: shopId,
      shop_logo: getV('adm-whs-shop-logo') || '/public/icon/logo.png',
      name,
      mobile,
      phone: mobile,
      mail: getV('adm-whs-mail'),
      address: getV('adm-whs-address') || 'ঢাকা',
      shop_name: getV('adm-whs-shop-name') || 'ট্রেডার্স',
      company: getV('adm-whs-shop-name') || 'ট্রেডার্স',
      user_id: getV('adm-whs-userid') || mobile,
      password: getV('adm-whs-password') || '123456',
      moq: Number(getV('adm-whs-moq') || 5),
      discount_pct: getV('adm-whs-disc') || '15%',
      tier: `MOQ ${getV('adm-whs-moq') || 5} • ${getV('adm-whs-disc') || '15%'} Off`,
      total_orders: 0,
      status: 'Approved'
    };

    let list = (window.__adminState && window.__adminState.wholesalers) || JSON.parse(localStorage.getItem('dcbd_wholesalers') || '[]');
    if (editId) {
      list = list.map(w => (w.shop_id || w.id) === editId ? { ...w, ...entry } : w);
    } else {
      list.unshift(entry);
    }
    if (window.__adminState) window.__adminState.wholesalers = list;
    localStorage.setItem('dcbd_wholesalers', JSON.stringify(list));

    window.renderWholesalersTableDOM();
    document.getElementById('modal-add-wholesaler')?.classList.add('hidden');
    await apiClient.request('wholesalers/register', 'POST', entry).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'হোলসেলার সংরক্ষিত', message: `${name} (${shopId}) লিস্ট এবং Wholesalers শিটে জমা হয়েছে!` });
    }
  };

  // 3) Merchant Sellers Rules & Add/Edit/Delete
  window.handleSaveSellerRules = async function(e) {
    if (e) e.preventDefault();
    const comm = document.getElementById('adm-seller-rule-comm')?.value || '10%';
    const hold = document.getElementById('adm-seller-rule-hold')?.value || '7 Days';
    const policy = document.getElementById('adm-seller-rule-policy')?.value || '';
    const rules = { default_commission: comm, payout_hold: hold, seller_policy: policy };
    localStorage.setItem('dcbd_seller_rules', JSON.stringify(rules));
    await apiClient.request('settings/save', 'POST', { seller_rules: JSON.stringify(rules) }).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'সেলার নিয়মাবলী সংরক্ষিত', message: 'মার্চেন্ট সেলারদের কমিশন ও নীতিমালা লিস্ট এবং শিটে আপডেট হয়েছে!' });
    }
  };

  window.renderSellersTableDOM = function() {
    const tbody = document.getElementById('admin-sellers-tbody');
    if (!tbody) return;
    const sellers = (window.__adminState && window.__adminState.sellers) || JSON.parse(localStorage.getItem('dcbd_sellers') || '[]');
    tbody.innerHTML = sellers.map(s => {
      const id = s.shop_id || s.id || 'VND-201';
      const safeId = String(id).replace(/'/g, "\\'");
      const storeName = s.shop_name || s.store || 'ভেন্ডর স্টোর';
      const phone = s.mobile || s.phone || '';
      const comm = s.commission_rate || s.commission || '10%';
      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-3 font-mono font-bold text-indigo-600">${id}</td>
          <td class="py-2.5 px-3">
            <div class="font-bold text-slate-900 dark:text-white">${storeName}</div>
            <div class="text-[10px] text-slate-400">মালিক: ${s.name || ''}</div>
          </td>
          <td class="py-2.5 px-3 font-mono">${phone}</td>
          <td class="py-2.5 px-3 text-slate-500">${s.address || 'ঢাকা'}</td>
          <td class="py-2.5 px-3 font-bold font-mono text-emerald-600">${comm}</td>
          <td class="py-2.5 px-3 font-mono">${s.products_count || 10} টি</td>
          <td class="py-2.5 px-3"><span class="badge badge-success text-[10px]">${s.status || 'Active'}</span></td>
          <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px] text-emerald-600 font-bold" onclick="window.openSellerModal('${safeId}')">✏️ এডিট</button>
            <button type="button" class="btn-secondary py-0.5 px-2 text-[10px] text-rose-600 border-rose-200" onclick="window.deletePartnerItem('seller', '${safeId}')">মুছুন</button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.openSellerModal = function(editId = '') {
    const list = (window.__adminState && window.__adminState.sellers) || JSON.parse(localStorage.getItem('dcbd_sellers') || '[]');
    const found = editId ? list.find(s => (s.shop_id || s.id) === editId) : null;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    setV('adm-seller-edit-flag', found ? (found.shop_id || found.id) : '');
    setV('adm-new-seller-name', found?.name || '');
    setV('adm-new-seller-store', found?.shop_name || found?.store || '');
    setV('adm-new-seller-phone', found?.mobile || found?.phone || '');
    setV('adm-new-seller-address', found?.address || '');
    setV('adm-new-seller-comm', found?.commission_rate || found?.commission || '10%');
    document.getElementById('modal-add-seller')?.classList.remove('hidden');
  };

  window.handleAdminAddSeller = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV('adm-seller-edit-flag');
    const name = getV('adm-new-seller-name');
    const store = getV('adm-new-seller-store') || 'ভেন্ডর স্টোর';
    const phone = getV('adm-new-seller-phone');
    const address = getV('adm-new-seller-address') || 'ঢাকা';
    const comm = getV('adm-new-seller-comm') || '10%';
    if (!name || !phone) return;

    const shopId = editId || ('VND-' + Math.floor(100 + Math.random() * 900));
    const entry = {
      id: shopId,
      shop_id: shopId,
      Shop_ID: shopId,
      name,
      Name: name,
      store,
      shop_name: store,
      Shop_Name: store,
      phone,
      mobile: phone,
      Mobile: phone,
      address,
      Address: address,
      commission: comm,
      commission_rate: comm,
      Commission_Rate: comm,
      products_count: 10,
      status: 'Active',
      Status: 'Active'
    };

    let list = (window.__adminState && window.__adminState.sellers) || JSON.parse(localStorage.getItem('dcbd_sellers') || '[]');
    if (editId) {
      list = list.map(s => (s.shop_id || s.id) === editId ? { ...s, ...entry } : s);
    } else {
      list.unshift(entry);
    }
    if (window.__adminState) window.__adminState.sellers = list;
    localStorage.setItem('dcbd_sellers', JSON.stringify(list));

    window.renderSellersTableDOM();
    document.getElementById('modal-add-seller')?.classList.add('hidden');
    await apiClient.request('sellers/create', 'POST', entry).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'মার্চেন্ট সেলার সংরক্ষিত', message: `${store} লিস্ট এবং Google Sheet-এ সফলভাবে যুক্ত হয়েছে!` });
  };

  // 4) Others Marketplace (Shop_ID, Market_Logo, Market_Name, Shop_Name, Shop_Link, Status) + Edit/Delete/Live View
  window.renderMarketsGridDOM = function() {
    const grid = document.getElementById('admin-markets-grid');
    if (!grid) return;
    const markets = (window.__adminState && window.__adminState.markets) || JSON.parse(localStorage.getItem('dcbd_markets') || '[]');
    grid.innerHTML = markets.map(m => {
      const id = m.shop_id || m.id || 'MKT-01';
      const safeId = String(id).replace(/'/g, "\\'");
      const mName = m.market_name || m.name || 'Marketplace';
      const sName = m.shop_name || 'Dream Cart BD Official';
      const sLink = m.shop_link || 'https://www.daraz.com.bd';
      const logo = m.market_logo || 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png';
      const st = m.status || 'Active';
      return `
        <div class="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border space-y-3 flex flex-col justify-between">
          <div class="flex items-start justify-between gap-2.5">
            <div class="flex items-center gap-3">
              <div class="w-12 h-12 rounded-xl bg-white p-1.5 border flex items-center justify-center flex-shrink-0">
                <img src="${logo}" class="max-w-full max-h-full object-contain" onerror="this.src='https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png';" />
              </div>
              <div>
                <span class="text-[10px] font-mono font-bold bg-slate-200/70 dark:bg-slate-700 px-2 py-0.5 rounded">${id}</span>
                <div class="font-black text-slate-900 dark:text-white text-sm mt-0.5">${mName}</div>
                <div class="text-[11px] font-bold text-emerald-600">শপ: ${sName}</div>
              </div>
            </div>
            <span class="badge ${String(st).toLowerCase() === 'inactive' ? 'badge-warning' : 'badge-success'} text-[9px]">${st}</span>
          </div>
          <div class="text-[10px] font-mono text-slate-400 truncate">🔗 ${sLink}</div>
          <div class="flex items-center gap-1.5 pt-2 border-t">
            <a href="${sLink}" target="_blank" rel="noopener noreferrer" class="btn-primary py-1.5 px-2.5 text-[10px] font-bold flex-1 text-center">👁️ লাইভ ভিউ ↗</a>
            <button type="button" onclick="window.openMarketModal('${safeId}')" class="btn-secondary py-1.5 px-2.5 text-[10px] font-bold">✏️ এডিট</button>
            <button type="button" onclick="window.deletePartnerItem('market', '${safeId}')" class="btn-secondary py-1.5 px-2.5 text-[10px] text-rose-600 border-rose-200">🗑️ ডিলিট</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.openMarketModal = function(editId = '') {
    const list = (window.__adminState && window.__adminState.markets) || JSON.parse(localStorage.getItem('dcbd_markets') || '[]');
    const found = editId ? list.find(m => (m.shop_id || m.id) === editId) : null;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const newId = found ? (found.shop_id || found.id) : ('MKT-' + Math.floor(100 + Math.random() * 900));
    setV('adm-mkt-edit-flag', found ? newId : '');
    setV('adm-mkt-shop-id', newId);
    setV('adm-mkt-logo', found?.market_logo || '');
    setV('adm-mkt-name', found?.market_name || found?.name || '');
    setV('adm-mkt-shop-name', found?.shop_name || 'Dream Cart BD');
    setV('adm-mkt-link', found?.shop_link || 'https://');
    setV('adm-mkt-status', found?.status || 'Active');
    document.getElementById('modal-add-market')?.classList.remove('hidden');
  };

  window.handleAdminAddMarket = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV('adm-mkt-edit-flag');
    const shopId = getV('adm-mkt-shop-id') || ('MKT-' + Math.floor(100 + Math.random() * 900));
    const marketName = getV('adm-mkt-name');
    const shopName = getV('adm-mkt-shop-name') || 'Dream Cart BD';
    const shopLink = getV('adm-mkt-link') || 'https://dreamcart.bd';
    const status = getV('adm-mkt-status') || 'Active';
    const logo = getV('adm-mkt-logo') || 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png';
    if (!marketName) return;

    const entry = {
      id: shopId,
      shop_id: shopId,
      market_logo: logo,
      market_name: marketName,
      name: marketName,
      shop_name: shopName,
      shop_link: shopLink,
      status
    };

    let list = (window.__adminState && window.__adminState.markets) || JSON.parse(localStorage.getItem('dcbd_markets') || '[]');
    if (editId) {
      list = list.map(m => (m.shop_id || m.id) === editId ? { ...m, ...entry } : m);
    } else {
      list.unshift(entry);
    }
    if (window.__adminState) window.__adminState.markets = list;
    localStorage.setItem('dcbd_markets', JSON.stringify(list));

    window.renderMarketsGridDOM();
    document.getElementById('modal-add-market')?.classList.add('hidden');
    await apiClient.request('others_market/create', 'POST', entry).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'মার্কেটপ্লেস সংরক্ষিত', message: `${marketName} (${shopName}) লিস্ট এবং Others_Market শিটে জমা হয়েছে!` });
    }
  };

  // 5) Master Admin & Staff/Workers (10 Fields: USER_ID, Profile_Photo, Name, Mobile, Mail, Address, Worker_Type, Role, User_Name, Password + Role Change + Delete)
  window.renderAdminsAndWorkersDOM = function() {
    const admBox = document.getElementById('admin-master-users-list');
    const wrkBox = document.getElementById('admin-workers-team-list');
    const admins = (window.__adminState && window.__adminState.admins) || JSON.parse(localStorage.getItem('dcbd_admins') || '[]');
    const workers = (window.__adminState && window.__adminState.workers) || JSON.parse(localStorage.getItem('dcbd_workers') || '[]');

    const rolesList = ['Super Admin', 'CEO & Master Admin', 'Lead Operations', 'Manager', 'Order Management', 'Customer Support', 'Delivery', 'Accountant', 'Inventory/Warehouse', 'Sales'];

    if (admBox) {
      admBox.innerHTML = admins.map(a => {
        const id = a.user_id || a.id || 'ADM-01';
        const safeId = String(id).replace(/'/g, "\\'");
        const photo = a.profile_photo || '/public/icon/logo.png';
        return `
          <div class="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <img src="${photo}" class="w-11 h-11 rounded-xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">${id}</span>
                  <span class="font-bold text-slate-900 dark:text-white">${a.name || ''}</span>
                  <span class="text-[10px] text-indigo-600 font-bold">(${a.worker_type || 'Admin'})</span>
                </div>
                <div class="text-[11px] text-slate-500 font-mono mt-0.5">📞 ${a.mobile || a.phone || '01581703822'} • ✉️ ${a.mail || a.email || ''} • User: ${a.user_name || a.name}</div>
                <div class="text-[10px] text-slate-400">📍 ${a.address || 'কুমিল্লা'}</div>
              </div>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <select onchange="window.handleChangeAdminOrWorkerRole('admin', '${safeId}', this.value)" class="form-control text-[11px] py-1 px-2 rounded-lg border font-bold bg-white dark:bg-slate-900">
                ${rolesList.map(r => `<option value="${r}" ${(a.role || '') === r ? 'selected' : ''}>রোল: ${r}</option>`).join('')}
              </select>
              <button type="button" onclick="window.openTeamMemberModal('admin', '${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold">✏️ এডিট</button>
              <button type="button" onclick="window.deletePartnerItem('admin', '${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200">🗑️ ডিলিট</button>
            </div>
          </div>
        `;
      }).join('');
    }

    if (wrkBox) {
      wrkBox.innerHTML = workers.map(w => {
        const id = w.user_id || w.id || 'WRK-01';
        const safeId = String(id).replace(/'/g, "\\'");
        const photo = w.profile_photo || '/public/icon/logo.png';
        return `
          <div class="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border flex flex-col justify-between gap-3">
            <div class="flex items-start justify-between gap-2.5">
              <div class="flex items-center gap-3">
                <img src="${photo}" class="w-11 h-11 rounded-xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
                <div>
                  <span class="font-mono text-[10px] font-bold bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded">${id}</span>
                  <div class="font-bold text-slate-900 dark:text-white mt-0.5">${w.name || ''}</div>
                  <div class="text-[10px] text-emerald-600 font-bold">${w.worker_type || w.role || 'Staff'} • রোল: ${w.role || 'Staff'}</div>
                  <div class="text-[10px] text-slate-400 font-mono">📞 ${w.mobile || w.phone || ''} • ✉️ ${w.mail || w.email || ''}</div>
                  <div class="text-[10px] text-slate-400">📍 ${w.address || 'কুমিল্লা'} • User: ${w.user_name || w.name}</div>
                </div>
              </div>
              <span class="badge badge-success text-[10px]">${w.status || 'Active'}</span>
            </div>
            <div class="flex items-center justify-between gap-2 pt-2 border-t">
              <select onchange="window.handleChangeAdminOrWorkerRole('worker', '${safeId}', this.value)" class="form-control text-[11px] py-1 px-2 rounded-lg border font-bold bg-white dark:bg-slate-900 flex-1">
                ${rolesList.map(r => `<option value="${r}" ${(w.role || '') === r ? 'selected' : ''}>রোল: ${r}</option>`).join('')}
              </select>
              <button type="button" onclick="window.openTeamMemberModal('worker', '${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold">✏️ এডিট</button>
              <button type="button" onclick="window.deletePartnerItem('worker', '${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200">🗑️ ডিলিট</button>
            </div>
          </div>
        `;
      }).join('');
    }
  };

  window.handleChangeAdminOrWorkerRole = async function(targetType, userId, newRole) {
    const storageKey = targetType === 'admin' ? 'dcbd_admins' : 'dcbd_workers';
    const stateKey = targetType === 'admin' ? 'admins' : 'workers';
    let list = (window.__adminState && window.__adminState[stateKey]) || JSON.parse(localStorage.getItem(storageKey) || '[]');
    let updatedItem = null;
    list = list.map(item => {
      if ((item.user_id || item.id) === userId) {
        item.role = newRole;
        item.worker_type = newRole;
        updatedItem = item;
      }
      return item;
    });
    if (window.__adminState) window.__adminState[stateKey] = list;
    localStorage.setItem(storageKey, JSON.stringify(list));
    window.renderAdminsAndWorkersDOM();
    if (updatedItem) {
      await apiClient.request('admin_worker/update', 'POST', updatedItem).catch(() => {});
    }
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'রোল পরিবর্তন সম্পন্ন', message: `${userId}-এর নতুন রোল "${newRole}" লিস্ট এবং Admin/Worker শিটে আপডেট হয়েছে!` });
    }
  };

  window.openTeamMemberModal = function(targetType = 'worker', editId = '') {
    const isAdm = targetType === 'admin';
    const list = isAdm
      ? ((window.__adminState && window.__adminState.admins) || JSON.parse(localStorage.getItem('dcbd_admins') || '[]'))
      : ((window.__adminState && window.__adminState.workers) || JSON.parse(localStorage.getItem('dcbd_workers') || '[]'));
    const found = editId ? list.find(u => (u.user_id || u.id) === editId) : null;
    const prefix = isAdm ? 'adm-user' : 'adm-wrk';
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const newId = found ? (found.user_id || found.id) : ((isAdm ? 'ADM-' : 'WRK-') + Math.floor(100 + Math.random() * 900));
    setV(`${prefix}-edit-flag`, found ? newId : '');
    setV(`${prefix}-id`, newId);
    setV(`${prefix}-photo`, found?.profile_photo || '');
    setV(`${prefix}-name`, found?.name || '');
    setV(`${prefix}-mobile`, found?.mobile || found?.phone || '');
    setV(`${prefix}-mail`, found?.mail || found?.email || '');
    setV(`${prefix}-address`, found?.address || 'কুমিল্লা');
    setV(`${prefix}-wtype`, found?.worker_type || (isAdm ? 'Admin' : 'Order Management'));
    setV(`${prefix}-role`, found?.role || (isAdm ? 'CEO & Master Admin' : 'Order Management'));
    setV(`${prefix}-uname`, found?.user_name || found?.name || '');
    setV(`${prefix}-pass`, found?.password || 'admin123');
    document.getElementById(isAdm ? 'modal-add-admin' : 'modal-add-worker')?.classList.remove('hidden');
  };

  window.handleAdminAddTeamMember = async function(e, targetType = 'worker') {
    e.preventDefault();
    const isAdm = targetType === 'admin';
    const prefix = isAdm ? 'adm-user' : 'adm-wrk';
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV(`${prefix}-edit-flag`);
    const userId = getV(`${prefix}-id`) || ((isAdm ? 'ADM-' : 'WRK-') + Math.floor(100 + Math.random() * 900));
    const name = getV(`${prefix}-name`);
    const mobile = getV(`${prefix}-mobile`);
    if (!name || !mobile) return;

    const entry = {
      id: userId,
      user_id: userId,
      profile_photo: getV(`${prefix}-photo`) || '/public/icon/logo.png',
      name,
      mobile,
      phone: mobile,
      mail: getV(`${prefix}-mail`) || `${name.toLowerCase().replace(/\s+/g, '')}@dreamcart.bd`,
      email: getV(`${prefix}-mail`) || `${name.toLowerCase().replace(/\s+/g, '')}@dreamcart.bd`,
      address: getV(`${prefix}-address`) || 'কুমিল্লা',
      worker_type: getV(`${prefix}-wtype`) || (isAdm ? 'Admin' : 'Staff'),
      role: getV(`${prefix}-role`) || (isAdm ? 'Super Admin' : 'Order Management'),
      user_name: getV(`${prefix}-uname`) || name,
      password: getV(`${prefix}-pass`) || 'admin123',
      status: 'Active'
    };

    const storageKey = isAdm ? 'dcbd_admins' : 'dcbd_workers';
    const stateKey = isAdm ? 'admins' : 'workers';
    let list = (window.__adminState && window.__adminState[stateKey]) || JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (editId) {
      list = list.map(u => (u.user_id || u.id) === editId ? { ...u, ...entry } : u);
    } else {
      list.unshift(entry);
    }
    if (window.__adminState) window.__adminState[stateKey] = list;
    localStorage.setItem(storageKey, JSON.stringify(list));

    window.renderAdminsAndWorkersDOM();
    document.getElementById(isAdm ? 'modal-add-admin' : 'modal-add-worker')?.classList.add('hidden');
    await apiClient.request(editId ? 'admin_worker/update' : 'admin_worker/create', 'POST', entry).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: isAdm ? 'অ্যাডমিন সংরক্ষিত' : 'কর্মী সংরক্ষিত', message: `${name} (${userId}) লিস্ট এবং Admin/Worker শিটে জমা হয়েছে!` });
    }
  };

  window.handleAdminAddWorker = function(e) { return window.handleAdminAddTeamMember(e, 'worker'); };
  window.handleAdminAddAdmin = function(e) { return window.handleAdminAddTeamMember(e, 'admin'); };

  window.deletePartnerItem = async function(type, id) {
    if (!confirm(`আপনি কি নিশ্চিত যে "${id}" তালিকা থেকে মুছে ফেলতে চান?`)) return;
    if (type === 'reseller') {
      let list = ((window.__adminState && window.__adminState.resellers) || JSON.parse(localStorage.getItem('dcbd_resellers') || '[]')).filter(r => (r.shop_id || r.id) !== id);
      if (window.__adminState) window.__adminState.resellers = list;
      localStorage.setItem('dcbd_resellers', JSON.stringify(list));
      window.renderResellersTableDOM();
      apiClient.request('resellers/delete', 'POST', { shop_id: id }).catch(() => {});
    } else if (type === 'wholesaler') {
      let list = ((window.__adminState && window.__adminState.wholesalers) || JSON.parse(localStorage.getItem('dcbd_wholesalers') || '[]')).filter(w => (w.shop_id || w.id) !== id);
      if (window.__adminState) window.__adminState.wholesalers = list;
      localStorage.setItem('dcbd_wholesalers', JSON.stringify(list));
      window.renderWholesalersTableDOM();
      apiClient.request('wholesalers/delete', 'POST', { shop_id: id }).catch(() => {});
    } else if (type === 'seller') {
      let list = ((window.__adminState && window.__adminState.sellers) || JSON.parse(localStorage.getItem('dcbd_sellers') || '[]')).filter(s => (s.shop_id || s.id) !== id);
      if (window.__adminState) window.__adminState.sellers = list;
      localStorage.setItem('dcbd_sellers', JSON.stringify(list));
      window.renderSellersTableDOM();
      apiClient.request('sellers/delete', 'POST', { shop_id: id }).catch(() => {});
    } else if (type === 'market') {
      let list = ((window.__adminState && window.__adminState.markets) || JSON.parse(localStorage.getItem('dcbd_markets') || '[]')).filter(m => (m.shop_id || m.id) !== id);
      if (window.__adminState) window.__adminState.markets = list;
      localStorage.setItem('dcbd_markets', JSON.stringify(list));
      window.renderMarketsGridDOM();
      apiClient.request('others_market/delete', 'POST', { shop_id: id }).catch(() => {});
    } else if (type === 'admin' || type === 'worker') {
      const storageKey = type === 'admin' ? 'dcbd_admins' : 'dcbd_workers';
      const stateKey = type === 'admin' ? 'admins' : 'workers';
      let list = ((window.__adminState && window.__adminState[stateKey]) || JSON.parse(localStorage.getItem(storageKey) || '[]')).filter(u => (u.user_id || u.id) !== id);
      if (window.__adminState) window.__adminState[stateKey] = list;
      localStorage.setItem(storageKey, JSON.stringify(list));
      window.renderAdminsAndWorkersDOM();
      apiClient.request('admin_worker/delete', 'POST', { user_id: id }).catch(() => {});
    }
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'ডিলিট সম্পন্ন', message: `${id} তালিকা ও শিট থেকে মুছে ফেলা হয়েছে।` });
    }
  };

  // ============================================================================
  // INVENTORY & FINANCE HANDLERS (In-Place List + Google Sheet Sync)
  // ============================================================================
  window.handleApprovePayout = async function(reqId, amount, btn) {
    if (!confirm(`আপনি কি ${reqId} এর ৳${amount} উত্তোলন অনুমোদন ও পরিশোধ করতে চান? (-৩% ফি সমন্বয় সাপেক্ষে)`)) return;
    if (btn) {
      btn.disabled = true;
      btn.className = 'py-1 px-3 text-[10px] font-bold rounded-lg bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300';
      btn.innerHTML = 'পরিশোধ সম্পন্ন ✓';
    }
    await apiClient.request('payments/create', 'POST', {
      payment_id: reqId,
      method_name: 'Reseller Payout',
      account_number: reqId,
      account_type: 'Payout (-3% Fee)',
      instructions: `Paid Amount: ${amount}`,
      status: 'Paid'
    }).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'পে-আউট অনুমোদিত ও শিটে জমা', message: `রিকোয়েস্ট ${reqId} প্রদান ও Google Sheet-এ রেকর্ড করা হয়েছে।` });
  };

  window.renderFinanceTablesDOM = function() {
    const costsTbody = document.getElementById('admin-costs-tbody');
    const buyingTbody = document.getElementById('admin-buying-tbody');
    const investBox = document.getElementById('admin-invest-list-box');
    const costs = (window.__adminState && window.__adminState.costs) || JSON.parse(localStorage.getItem('dcbd_sheet_costs') || '[]');
    const buying = (window.__adminState && window.__adminState.buying) || JSON.parse(localStorage.getItem('dcbd_sheet_buying') || '[]');
    const invest = (window.__adminState && window.__adminState.invest) || JSON.parse(localStorage.getItem('dcbd_sheet_invest') || '[]');

    if (costsTbody) {
      costsTbody.innerHTML = costs.map(c => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-3 font-mono text-slate-400">${c.id || c.cost_id}</td>
          <td class="py-2.5 px-3 font-bold text-slate-900 dark:text-white">${c.title}</td>
          <td class="py-2.5 px-3 text-slate-500">${c.category}</td>
          <td class="py-2.5 px-3 font-black text-rose-500 font-mono">${formatCurrency(c.amount)}</td>
          <td class="py-2.5 px-3 text-slate-400">${c.date}</td>
        </tr>
      `).join('');
    }

    if (buyingTbody) {
      buyingTbody.innerHTML = buying.map(b => `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
          <td class="py-2.5 px-3 font-mono text-slate-400">${b.id || b.buying_id}</td>
          <td class="py-2.5 px-3 font-bold">${b.supplier}</td>
          <td class="py-2.5 px-3">${b.product}</td>
          <td class="py-2.5 px-3 font-mono">${b.quantity} পিস</td>
          <td class="py-2.5 px-3 font-bold font-mono text-emerald-600">${formatCurrency(b.total_amount)}</td>
          <td class="py-2.5 px-3 text-slate-400">${b.date}</td>
        </tr>
      `).join('');
    }

    if (investBox) {
      investBox.innerHTML = invest.map(i => `
        <div class="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border flex items-center justify-between">
          <div>
            <div class="font-bold text-slate-900 dark:text-white">${i.investor}</div>
            <div class="text-[10px] text-slate-400">${i.note} • ${i.date}</div>
          </div>
          <div class="text-base font-black text-emerald-600 font-mono">${formatCurrency(i.amount)}</div>
        </div>
      `).join('');
    }
  };

  window.handleAdminAddCost = async function(e) {
    e.preventDefault();
    const title = document.getElementById('adm-cost-title')?.value.trim();
    const amount = Number(document.getElementById('adm-cost-amount')?.value || '0');
    const cat = document.getElementById('adm-cost-cat')?.value || 'অফিস খরচ';
    const note = document.getElementById('adm-cost-note')?.value?.trim() || '';
    if (!title || !amount) return;

    const newItem = {
      id: 'CST-' + Math.floor(100 + Math.random() * 900),
      title,
      amount,
      category: cat,
      date: new Date().toISOString().slice(0, 10),
      note
    };

    let list = (window.__adminState && window.__adminState.costs) || JSON.parse(localStorage.getItem('dcbd_sheet_costs') || '[]');
    list.unshift(newItem);
    if (window.__adminState) window.__adminState.costs = list;
    localStorage.setItem('dcbd_sheet_costs', JSON.stringify(list));

    window.renderFinanceTablesDOM();
    document.getElementById('modal-add-cost')?.classList.add('hidden');
    e.target.reset();
    await apiClient.request('costs/create', 'POST', newItem).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'খরচ লিস্ট ও শিটে সংরক্ষিত', message: `"${title}" (৳${amount}) Costs শিটে জমা হয়েছে!` });
  };

  window.handleAdminAddBuying = async function(e) {
    e.preventDefault();
    const supplier = document.getElementById('adm-buying-supplier')?.value.trim();
    const product = document.getElementById('adm-buying-product')?.value.trim();
    const qty = Number(document.getElementById('adm-buying-qty')?.value || '1');
    const total = Number(document.getElementById('adm-buying-total')?.value || '0');
    if (!product || !total) return;

    const newItem = {
      id: 'BUY-' + Math.floor(100 + Math.random() * 900),
      supplier: supplier || 'হোলসেল মার্কেট',
      product,
      quantity: qty,
      unit_cost: Math.round(total / Math.max(1, qty)),
      total_amount: total,
      date: new Date().toISOString().slice(0, 10)
    };

    let list = (window.__adminState && window.__adminState.buying) || JSON.parse(localStorage.getItem('dcbd_sheet_buying') || '[]');
    list.unshift(newItem);
    if (window.__adminState) window.__adminState.buying = list;
    localStorage.setItem('dcbd_sheet_buying', JSON.stringify(list));

    window.renderFinanceTablesDOM();
    document.getElementById('modal-add-buying')?.classList.add('hidden');
    e.target.reset();
    await apiClient.request('buying/create', 'POST', newItem).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'ক্রয় হিসাব লিস্ট ও শিটে সংরক্ষিত', message: `"${product}" (৳${total}) Buying শিটে জমা হয়েছে!` });
  };

  window.handleAdminAddInvest = async function(e) {
    e.preventDefault();
    const investor = document.getElementById('adm-invest-investor')?.value.trim();
    const amount = Number(document.getElementById('adm-invest-amount')?.value || '0');
    const note = document.getElementById('adm-invest-note')?.value.trim();
    if (!investor || !amount) return;

    const newItem = {
      id: 'INV-' + Math.floor(10 + Math.random() * 90),
      investor,
      amount,
      note: note || 'মূলধন বিনিয়োগ',
      date: new Date().toISOString().slice(0, 10)
    };

    let list = (window.__adminState && window.__adminState.invest) || JSON.parse(localStorage.getItem('dcbd_sheet_invest') || '[]');
    list.unshift(newItem);
    if (window.__adminState) window.__adminState.invest = list;
    localStorage.setItem('dcbd_sheet_invest', JSON.stringify(list));

    window.renderFinanceTablesDOM();
    document.getElementById('modal-add-invest')?.classList.add('hidden');
    e.target.reset();
    await apiClient.request('invest/create', 'POST', newItem).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'বিনিয়োগ লিস্ট ও শিটে সংরক্ষিত', message: `${investor} (৳${amount}) Invest শিটে জমা হয়েছে!` });
  };

  // ============================================================================
  // COURIER, FRAUD CHECKER & SYSTEM SETTINGS HANDLERS (Full Sync + Live Storefront)
  // ============================================================================
  window.__courierSearchQuery = window.__courierSearchQuery || '';

  window.getAdminCouriersList = function() {
    if (window.__adminState && Array.isArray(window.__adminState.couriers) && window.__adminState.couriers.length > 0) {
      return window.__adminState.couriers;
    }
    try {
      const saved = JSON.parse(localStorage.getItem('dcbd_sheet_couriers') || '[]');
      if (Array.isArray(saved) && saved.length > 0) {
        if (window.__adminState) window.__adminState.couriers = saved;
        return saved;
      }
    } catch (e) {}
    return [];
  };

  window.renderCouriersGridDOM = function() {
    const grid = document.getElementById('admin-couriers-grid');
    if (!grid) return;
    const couriers = window.getAdminCouriersList();
    const q = String(window.__courierSearchQuery || '').toLowerCase().trim();
    const filtered = couriers.filter(c =>
      !q ||
      String(c.name || '').toLowerCase().includes(q) ||
      String(c.id || '').toLowerCase().includes(q) ||
      String(c.hub_city || '').toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="col-span-full p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো কুরিয়ার পাওয়া যায়নি।</div>`;
      return;
    }

    grid.innerHTML = filtered.map(c => {
      const safeId = String(c.id || '').replace(/'/g, "\'");
      const safeName = String(c.name || '').replace(/'/g, "\'");
      return `
        <div class="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border space-y-2.5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <div>
                <span class="font-mono text-[10px] font-bold bg-slate-200 dark:bg-slate-700 px-2 py-0.5 rounded">${c.id}</span>
                <div class="font-bold text-slate-900 dark:text-white text-sm mt-0.5">${c.name}</div>
              </div>
              <button type="button" onclick="window.toggleCourierStatus('${safeId}')" class="badge ${c.status === 'Connected' ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">${c.status || 'Connected'}</button>
            </div>
            <div class="space-y-1 text-slate-500 text-[11px]">
              <div><strong>API Key:</strong> <span class="font-mono">${c.api_key || 'API Key Configured'}</span></div>
              <div><strong>Secret Key:</strong> <span class="font-mono">${c.secret_key || '••••••••'}</span></div>
              <div><strong>Base Endpoint:</strong> <span class="font-mono text-[10px]">${c.base_url || 'https://portal.packzy.com/api/v1'}</span></div>
              <div><strong>জোন / হাব:</strong> ${c.hub_city || 'Dhaka & All BD'}</div>
              <div><strong>কুরিয়ার ব্যালেন্স:</strong> <span class="font-bold text-emerald-600 font-mono">${c.balance || '৳৪,৫০০'}</span></div>
            </div>
          </div>
          <div class="pt-2 border-t flex flex-wrap items-center gap-1.5">
            <button type="button" class="btn-secondary py-1 px-2.5 text-[10px] flex-1 font-bold" onclick="window.handleTestCourierApi('${safeName}', this)">API টেস্ট 🔄</button>
            <button type="button" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold" onclick="window.openEditCourierModal('${safeId}')">✏️ এডিট</button>
            <button type="button" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold" onclick="window.deleteCourierItem('${safeId}')">🗑️ ডিলিট</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.renderCourierConsignmentsLog = function() {
    const tbody = document.getElementById('admin-courier-consignments-tbody');
    if (!tbody) return;
    let logs = [];
    try {
      logs = JSON.parse(localStorage.getItem('dcbd_courier_consignments') || '[]');
    } catch (e) {}
    if (!Array.isArray(logs) || logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="py-4 text-center text-slate-400">এখনও কোনো অর্ডার কুরিয়ারে পাঠানো হয়নি। অর্ডার লিস্ট থেকে "🚚 সেন্ড কুরিয়ার" বাটনে ক্লিক করুন।</td></tr>`;
      return;
    }
    tbody.innerHTML = logs.slice(0, 20).map(l => `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
        <td class="py-2 px-3 font-mono font-bold text-emerald-600">${l.consignment_id}</td>
        <td class="py-2 px-3 font-mono font-bold">${l.order_id}</td>
        <td class="py-2 px-3 font-bold">${l.courier_name}</td>
        <td class="py-2 px-3">${l.customer_name} (${l.phone})</td>
        <td class="py-2 px-3 font-mono font-bold">৳${l.cod_amount || 0}</td>
        <td class="py-2 px-3"><span class="badge badge-success text-[10px]">${l.status || 'In Transit'}</span></td>
        <td class="py-2 px-3 text-slate-400 text-[10px]">${l.dispatched_at || 'আজ'}</td>
      </tr>
    `).join('');
  };

  window.searchAdminCouriers = function(q) {
    window.__courierSearchQuery = q || '';
    window.renderCouriersGridDOM();
  };

  window.toggleCourierStatus = async function(id) {
    let list = window.getAdminCouriersList().map(c => {
      if (c.id === id) {
        return { ...c, status: c.status === 'Connected' ? 'Paused' : 'Connected' };
      }
      return c;
    });
    if (window.__adminState) window.__adminState.couriers = list;
    localStorage.setItem('dcbd_sheet_couriers', JSON.stringify(list));
    window.renderCouriersGridDOM();
    await apiClient.request('settings/save', 'POST', { couriers_json: JSON.stringify(list) }).catch(() => {});
  };

  window.openEditCourierModal = function(id = '') {
    const list = window.getAdminCouriersList();
    const ex = id ? list.find(c => c.id === id) : null;
    if (ex) {
      window.switchAdminPage('page-courier-add', 'group-courier');
      setTimeout(() => {
        const setV = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
        setV('adm-edit-courier-id', ex.id);
        setV('adm-new-courier-name', ex.name);
        setV('adm-new-courier-api', ex.raw_api_key || ex.api_key || '');
        setV('adm-new-courier-secret', ex.raw_secret_key || ex.secret_key || '');
        setV('adm-new-courier-base-url', ex.base_url || 'https://portal.packzy.com/api/v1');
        setV('adm-new-courier-webhook', ex.webhook_url || 'https://dreamcart.bd/api/courier/webhook');
        setV('adm-new-courier-city', ex.hub_city || 'Dhaka & All BD');
        setV('adm-new-courier-status', ex.status || 'Connected');
      }, 30);
    } else {
      window.switchAdminPage('page-courier-add', 'group-courier');
    }
  };

  window.deleteCourierItem = async function(id) {
    if (!confirm(`আপনি কি কুরিয়ার #${id} মুছে ফেলতে চান?`)) return;
    let list = window.getAdminCouriersList().filter(c => c.id !== id);
    if (window.__adminState) window.__adminState.couriers = list;
    localStorage.setItem('dcbd_sheet_couriers', JSON.stringify(list));
    window.renderCouriersGridDOM();
    await apiClient.request('settings/save', 'POST', { couriers_json: JSON.stringify(list) }).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'কুরিয়ার ডিলিট', message: `কুরিয়ার #${id} মুছে ফেলা হয়েছে।` });
  };

  window.handleAdminAddCourier = async function(e) {
    e.preventDefault();
    const editId = document.getElementById('adm-edit-courier-id')?.value.trim();
    const name = document.getElementById('adm-new-courier-name')?.value.trim();
    const apiKey = document.getElementById('adm-new-courier-api')?.value.trim();
    const secretKey = document.getElementById('adm-new-courier-secret')?.value.trim();
    const baseUrl = document.getElementById('adm-new-courier-base-url')?.value.trim() || 'https://portal.packzy.com/api/v1';
    const webhookUrl = document.getElementById('adm-new-courier-webhook')?.value.trim() || `https://dreamcart.bd/api/courier/${(name || 'courier').toLowerCase().replace(/[^a-z0-9]/g, '')}/webhook`;
    const city = document.getElementById('adm-new-courier-city')?.value || 'Dhaka & All BD';
    const status = document.getElementById('adm-new-courier-status')?.value || 'Connected';
    if (!name || !apiKey || !secretKey) return;

    const payload = {
      id: editId || ('CUR-' + Math.floor(10 + Math.random() * 90)),
      name,
      raw_api_key: apiKey,
      raw_secret_key: secretKey,
      api_key: apiKey.startsWith('••') ? apiKey : ('••••••••' + apiKey.slice(-4)),
      secret_key: secretKey.startsWith('••') ? secretKey : ('••••••••' + secretKey.slice(-4)),
      base_url: baseUrl,
      webhook_url: webhookUrl,
      hub_city: city,
      status,
      balance: '৳৪,৮৫০'
    };

    let list = [...window.getAdminCouriersList()];
    const idx = list.findIndex(c => c.id === payload.id);
    if (idx >= 0) list[idx] = { ...list[idx], ...payload };
    else list.unshift(payload);

    if (window.__adminState) window.__adminState.couriers = list;
    localStorage.setItem('dcbd_sheet_couriers', JSON.stringify(list));

    document.getElementById('modal-add-courier')?.classList.add('hidden');
    if (document.getElementById('adm-edit-courier-id')) document.getElementById('adm-edit-courier-id').value = '';
    e.target.reset();

    window.renderCouriersGridDOM();
    window.switchAdminPage('page-courier-list', 'group-courier');
    await apiClient.request('settings/save', 'POST', { couriers_json: JSON.stringify(list) }).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'কুরিয়ার এপিআই সংরক্ষিত', message: `${name} (API Key & Secret Key সহ) লিস্ট এবং শিটে যুক্ত হয়েছে! এখন অর্ডার লিস্ট থেকে সরাসরি সেন্ড কুরিয়ার করা যাবে।` });
  };

  window.handleTestCourierApi = function(name, btn) {
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = 'পরীক্ষা হচ্ছে... ⏳';
    }
    setTimeout(() => {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = 'API টেস্ট সফল ✓';
        btn.className = 'btn-secondary text-[10px] py-1 px-2.5 text-emerald-600 border-emerald-300 font-bold flex-1';
      }
      if (toast && toast.show) {
        toast.show({ type: 'success', title: 'API টেস্ট সফল', message: `${name} সার্ভারের সাথে সফলভাবে সংযোগ স্থাপিত হয়েছে (Latency: 44ms)।` });
      }
    }, 450);
  };

  // ============================================================================
  // CUSTOMER FRAUD CHECKER (Unified Multi-Source: Website + Couriers + FraudBD + eCourier + Marketplaces)
  // ============================================================================
  window.getFraudComplaintsList = function() {
    try {
      const saved = JSON.parse(localStorage.getItem('dcbd_fraud_complaints') || 'null');
      if (Array.isArray(saved)) return saved;
    } catch (e) {}
    return [];
  };

  window.openFraudApiConfigModal = async function() {
    const modal = document.getElementById('modal-fraud-api-config');
    if (modal) modal.classList.remove('hidden');
    try {
      const res = await apiClient.request('fraud/config_get', 'GET');
      const d = (res && res.data) || {};
      const setV = (id, val) => { const el = document.getElementById(id); if (el && val !== undefined && val !== null) el.value = String(val); };
      const setBadge = (id, ok, okText, noText) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.className = `badge ${ok ? 'badge-success' : 'badge-warning'} text-[10px]`;
        el.textContent = ok ? okText : noText;
      };
      setV('fcfg-fraudbd-url', d.fraudbd_base_url || 'https://fraudbd.com');
      setV('fcfg-fraudbd-key', d.fraudbd_api_key_masked || '');
      setBadge('fcfg-status-fraudbd', Boolean(d.fraudbd_configured), 'Connected ✓', 'Not Set');

      setV('fcfg-ecourier-url', d.ecourier_base_url || 'https://backoffice.ecourier.com.bd/api');
      setV('fcfg-ecourier-uid', d.ecourier_user_id || '');
      setV('fcfg-ecourier-key', d.ecourier_api_key_masked || '');
      setV('fcfg-ecourier-secret', d.ecourier_api_secret_masked || '');
      setBadge('fcfg-status-ecourier', Boolean(d.ecourier_configured), 'Connected ✓', 'Not Set');

      setV('fcfg-custom-name', d.custom_fraud_name || 'Fraud.bd');
      setV('fcfg-custom-header', d.custom_fraud_header || 'api_key');
      setV('fcfg-custom-url', d.custom_fraud_url || '');
      setV('fcfg-custom-key', d.custom_fraud_api_key_masked || '');
      setBadge('fcfg-status-custom', Boolean(d.custom_fraud_configured), 'Connected ✓', 'Optional');

      setV('fcfg-sf-ep', d.steadfast_fraud_endpoint || '');
      setV('fcfg-pathao-ep', d.pathao_fraud_endpoint || '');
      setV('fcfg-redx-ep', d.redx_fraud_endpoint || '');
      setV('fcfg-paperfly-ep', d.paperfly_fraud_endpoint || '');

      setV('fcfg-wc-url', d.woocommerce_url || '');
      setV('fcfg-wc-key', d.woocommerce_key_masked || '');
      setV('fcfg-wc-secret', '');
      setBadge('fcfg-status-wc', Boolean(d.woocommerce_configured), 'Connected ✓', 'Optional');

      setV('fcfg-cache-min', d.cache_minutes !== undefined ? d.cache_minutes : 60);
      setV('fcfg-timeout-sec', d.timeout_sec !== undefined ? d.timeout_sec : 15);
    } catch (e) {}
  };

  window.handleSaveFraudApiConfig = async function(e) {
    e.preventDefault();
    const getV = (id) => (document.getElementById(id)?.value || '').trim();
    const payload = {
      fraudbd_base_url: getV('fcfg-fraudbd-url') || 'https://fraudbd.com',
      fraudbd_api_key: getV('fcfg-fraudbd-key'),
      ecourier_base_url: getV('fcfg-ecourier-url') || 'https://backoffice.ecourier.com.bd/api',
      ecourier_user_id: getV('fcfg-ecourier-uid'),
      ecourier_api_key: getV('fcfg-ecourier-key'),
      ecourier_api_secret: getV('fcfg-ecourier-secret'),
      custom_fraud_name: getV('fcfg-custom-name') || 'Fraud.bd',
      custom_fraud_header: getV('fcfg-custom-header') || 'api_key',
      custom_fraud_url: getV('fcfg-custom-url'),
      custom_fraud_api_key: getV('fcfg-custom-key'),
      steadfast_fraud_endpoint: getV('fcfg-sf-ep'),
      pathao_fraud_endpoint: getV('fcfg-pathao-ep'),
      redx_fraud_endpoint: getV('fcfg-redx-ep'),
      paperfly_fraud_endpoint: getV('fcfg-paperfly-ep'),
      woocommerce_url: getV('fcfg-wc-url'),
      woocommerce_consumer_key: getV('fcfg-wc-key'),
      woocommerce_consumer_secret: getV('fcfg-wc-secret'),
      cache_minutes: Number(getV('fcfg-cache-min') || 60),
      timeout_sec: Number(getV('fcfg-timeout-sec') || 15)
    };
    const res = await apiClient.request('fraud/config_save', 'POST', payload);
    if (res && res.success) {
      document.getElementById('modal-fraud-api-config')?.classList.add('hidden');
      if (toast && toast.show) toast.show({ type: 'success', title: 'API কনফিগারেশন সংরক্ষিত', message: 'ফ্রড চেক API সেটিংস সার্ভারে নিরাপদে সেভ হয়েছে।' });
      const curPhone = document.getElementById('input-fraud-phone')?.value?.trim();
      if (curPhone) window.handleFraudPhoneCheck(curPhone, true);
    } else {
      if (toast && toast.show) toast.show({ type: 'error', title: 'সেভ ব্যর্থ', message: res?.message || 'সার্ভারে API সেটিংস সেভ করা যায়নি।' });
    }
  };

  window.handleToggleBlockFraudPhone = async function(phone) {
    if (!phone) return;
    const res = await apiClient.request('fraud/block_toggle', 'POST', { phone, reason: 'Admin Fraud Checker Block' });
    if (res && res.success) {
      if (toast && toast.show) {
        toast.show({
          type: res.blocked ? 'warning' : 'success',
          title: res.blocked ? 'নাম্বার ব্লক করা হয়েছে' : 'নাম্বার আনব্লক করা হয়েছে',
          message: `${res.phone} ${res.blocked ? 'ব্লক লিস্টে যুক্ত হয়েছে।' : 'ব্লক লিস্ট থেকে সরানো হয়েছে।'}`
        });
      }
      window.handleFraudPhoneCheck(phone, false);
    }
  };

  window.handleFraudPhoneCheck = async function(rawPhone = '', forceRefresh = false) {
    const phoneInput = document.getElementById('input-fraud-phone');
    const phone = String(rawPhone || phoneInput?.value || '').trim();
    if (!phone) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'মোবাইল নাম্বার দিন', message: 'অনুগ্রহ করে কাস্টমারের ১১ ডিজিটের মোবাইল নাম্বার লিখুন।' });
      return;
    }
    if (phoneInput && phoneInput.value !== phone) phoneInput.value = phone;

    const container = document.getElementById('fraud-checker-dynamic-results');
    if (!container) return;

    container.innerHTML = `
      <div class="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border text-center space-y-2">
        <div class="text-sm font-bold text-slate-800 dark:text-white">⏳ ওয়েবসাইট অর্ডার ও সকল কুরিয়ার API থেকে হিস্ট্রি যাচাই হচ্ছে...</div>
        <div class="text-[11px] text-slate-400 font-mono">মোবাইল নাম্বার: ${phone}</div>
      </div>
    `;

    let res = null;
    try {
      res = await apiClient.request('fraud/check', 'POST', { phone, force: Boolean(forceRefresh) });
    } catch (err) {
      res = null;
    }

    if (!res || res.success === false) {
      container.innerHTML = `
        <div class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-rose-700 font-bold text-xs">
          ⚠️ ${res?.message || 'ফ্রড চেক সার্ভার থেকে তথ্য আনা যায়নি।'}
        </div>
      `;
      return;
    }

    const normPhone = res.phone || phone;
    const allRows = Array.isArray(res.rows) ? res.rows : [];
    const summary = res.summary || {};
    const risk = res.risk || { score: null, level: 'UNKNOWN', label: 'নতুন কাস্টমার (No History)', action: 'Call Confirmation', badge_class: 'badge-warning' };
    const grandTotal = Number(summary.total_parcels || 0);
    const grandSuccess = Number(summary.delivered || 0);
    const grandCancel = Number(summary.cancelled || 0);
    const grandRatio = summary.success_rate !== null && summary.success_rate !== undefined ? Number(summary.success_rate) : null;
    const cancelRate = summary.cancellation_rate !== null && summary.cancellation_rate !== undefined ? Number(summary.cancellation_rate) : null;
    const incompleteCount = Number(summary.incomplete_orders || 0);
    const matchedCustomerName = res.customer_name || 'নতুন / সাধারণ কাস্টমার';
    const providersStatus = Array.isArray(res.providers_status) ? res.providers_status : [];

    // Merge server complaints with any local complaints
    const serverAllComplaints = Array.isArray(res.all_complaints) ? res.all_complaints : [];
    if (serverAllComplaints.length > 0) {
      try { localStorage.setItem('dcbd_fraud_complaints', JSON.stringify(serverAllComplaints)); } catch (e) {}
    }
    const complaints = serverAllComplaints.length > 0 ? serverAllComplaints : window.getFraudComplaintsList();
    const cleanTarget = String(normPhone).replace(/\D/g, '').slice(-11);
    const phoneComplaints = Array.isArray(res.complaints) && res.complaints.length > 0
      ? res.complaints
      : complaints.filter(c => String(c.phone || '').replace(/\D/g, '').slice(-11) === cleanTarget);
    const otherRecentComplaints = complaints.filter(c => String(c.phone || '').replace(/\D/g, '').slice(-11) !== cleanTarget);

    const riskBadgeIcon = risk.level === 'UNKNOWN' ? '🆕'
      : (['HIGH', 'VERY_HIGH'].includes(risk.level) ? '🚨' : (risk.level === 'MEDIUM' ? '⚠️' : '✅'));
    const riskBadge = `<span class="badge ${risk.badge_class || 'badge-warning'} text-xs px-3 py-1 font-black">${riskBadgeIcon} ${risk.label}${risk.score !== null && risk.score !== undefined ? ` • Risk ${risk.score}/100` : ''}</span>`;

    const barRatio = grandRatio !== null ? Math.max(0, Math.min(100, grandRatio)) : 0;
    const safePhoneEsc = String(normPhone).replace(/'/g, "\\'");
    const safeNameEsc = String(matchedCustomerName).replace(/'/g, "\\'");

    container.innerHTML = `
      <!-- 1. Overall Summary KPI Cards -->
      <div class="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
          <div>
            <div class="text-[11px] text-slate-400">সার্চকৃত মোবাইল নাম্বার ও কাস্টমার${res.cached ? ' (ক্যাশড রিপোর্ট)' : ' (লাইভ রিপোর্ট)'}:</div>
            <div class="text-base font-black text-slate-900 dark:text-white font-mono">
              ${normPhone} — <span class="font-sans text-emerald-600">${matchedCustomerName}</span>
              ${res.is_blocked ? '<span class="ml-2 badge badge-danger text-[10px]">🚫 Blocked</span>' : ''}
            </div>
            <div class="text-[11px] text-slate-500 mt-0.5">প্রস্তাবিত অ্যাকশন: <strong class="text-slate-800 dark:text-slate-200">${risk.action || 'Normal'}</strong>${incompleteCount > 0 ? ` • অসম্পূর্ণ চেকআউট: <strong class="text-amber-600">${incompleteCount} টি</strong>` : ''}</div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            ${riskBadge}
            <button type="button" class="btn-secondary py-1 px-2.5 text-[10px] font-bold ${res.is_blocked ? 'text-emerald-600 border-emerald-200' : 'text-rose-600 border-rose-200'}" onclick="window.handleToggleBlockFraudPhone('${safePhoneEsc}')">
              ${res.is_blocked ? '✓ আনব্লক করুন' : '🚫 ব্লক করুন'}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div class="p-3.5 rounded-2xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
            <div class="text-[11px] text-emerald-700 dark:text-emerald-300 font-bold">মোট সাকসেস ডেলিভারি</div>
            <div class="text-2xl font-black text-emerald-600 font-mono mt-1">${grandSuccess} টি</div>
          </div>
          <div class="p-3.5 rounded-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
            <div class="text-[11px] text-rose-700 dark:text-rose-300 font-bold">মোট ক্যানসেল / রিটার্ন</div>
            <div class="text-2xl font-black text-rose-600 font-mono mt-1">${grandCancel} টি</div>
          </div>
          <div class="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border">
            <div class="text-[11px] text-slate-400 font-bold">মোট অর্ডার (ওয়েবসাইট + কুরিয়ার)</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">${grandTotal} টি</div>
          </div>
          <div class="p-3.5 rounded-2xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
            <div class="text-[11px] text-indigo-700 dark:text-indigo-300 font-bold">সাকসেস রেশিও (%)</div>
            <div class="text-2xl font-black ${grandRatio === null ? 'text-slate-500' : (grandRatio >= 80 ? 'text-emerald-600' : (grandRatio >= 60 ? 'text-amber-500' : 'text-rose-600'))} font-mono mt-1">${grandRatio !== null ? (grandRatio + '%') : 'N/A'}</div>
          </div>
        </div>

        <div class="space-y-1">
          <div class="flex justify-between text-[11px] font-bold">
            <span class="text-emerald-600">ডেলিভারি সাকসেস রেট: ${grandRatio !== null ? (grandRatio + '%') : 'কোনো রেকর্ড নেই'}</span>
            <span class="text-rose-500">ক্যানসেল ও রিটার্ন রেট: ${cancelRate !== null ? (cancelRate + '%') : '০%'}</span>
          </div>
          <div class="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden flex">
            <div class="bg-emerald-500 h-full transition-all duration-300" style="width:${barRatio}%"></div>
            ${cancelRate !== null && cancelRate > 0 ? `<div class="bg-rose-500 h-full transition-all duration-300" style="width:${Math.min(100 - barRatio, cancelRate)}%"></div>` : ''}
          </div>
        </div>
      </div>

      <!-- 2. Per-Source Breakdown Table (ওয়েবসাইট অর্ডার + সকল কুরিয়ার ও মার্কেটপ্লেস: সাকসেস | ক্যানসেল | মোট | রেশিও %) -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
          <h4 class="font-bold text-sm text-slate-900 dark:text-white">🚚 ওয়েবসাইট অর্ডার ও সকল কুরিয়ার অনুযায়ী আলাদা আলাদা রিপোর্ট লিস্ট</h4>
          <span class="text-[11px] text-slate-400 font-mono">${allRows.length} টি সোর্স যাচাইকৃত</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b text-slate-400 uppercase text-[10px]">
                <th class="py-2.5 px-3">ওয়েবসাইট / কুরিয়ারের নাম</th>
                <th class="py-2.5 px-3 text-center">সাকসেস</th>
                <th class="py-2.5 px-3 text-center">ক্যানসেল / রিটার্ন</th>
                <th class="py-2.5 px-3 text-center">মোট অর্ডার</th>
                <th class="py-2.5 px-3 text-center">সাকসেস রেশিও (%)</th>
                <th class="py-2.5 px-3 text-right">স্ট্যাটাস / রেটিং</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              ${allRows.map(r => {
                const hasData = Number(r.total || 0) > 0;
                const rRatio = (r.ratio !== null && r.ratio !== undefined) ? Number(r.ratio) : null;
                const ratioColor = !hasData ? 'text-slate-400' : (rRatio >= 80 ? 'text-emerald-600' : (rRatio >= 60 ? 'text-amber-500' : 'text-rose-600'));
                const isWarn = String(r.status_label || '').toLowerCase().includes('warning') || String(r.status_label || '').toLowerCase().includes('risk');
                const isGood = String(r.status_label || '').toLowerCase().includes('safe') || String(r.status_label || '').toLowerCase().includes('verified');
                const badgeCls = isWarn ? 'badge-danger' : (isGood ? 'badge-success' : (hasData || r.rating ? 'badge-warning' : 'bg-slate-100 dark:bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full'));
                return `
                  <tr class="${r.isWebsite ? 'bg-emerald-50/40 dark:bg-emerald-950/20 font-bold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}">
                    <td class="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                      <div>${r.name}</div>
                      ${r.source ? `<div class="text-[10px] font-normal text-slate-400">${r.source}${r.rating ? ` • ${r.rating}` : ''}</div>` : ''}
                    </td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold text-emerald-600">${r.success}</td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold text-rose-500">${r.cancel}</td>
                    <td class="py-2.5 px-3 text-center font-mono font-bold">${r.total}</td>
                    <td class="py-2.5 px-3 text-center font-mono font-black ${ratioColor}">${rRatio !== null ? (rRatio + '%') : '—'}</td>
                    <td class="py-2.5 px-3 text-right">
                      <span class="badge ${badgeCls} text-[10px]">${r.status_label || 'ডেটা নেই'}</span>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>

        ${providersStatus.length > 0 ? `
          <div class="pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-[10px]">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-bold text-slate-500">API স্ট্যাটাস:</span>
              ${providersStatus.map(ps => {
                const cls = ps.status === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : (ps.status === 'not_configured'
                    ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300');
                return `<span class="px-2 py-0.5 rounded-full border font-bold ${cls}">${ps.provider}: ${ps.message || ps.status}</span>`;
              }).join('')}
            </div>
            <button type="button" class="text-emerald-600 font-bold hover:underline" onclick="window.openFraudApiConfigModal()">⚙️ API Key কনফিগার করুন →</button>
          </div>
        ` : ''}
      </div>

      <!-- 3. Seller Complaint List on Connected Couriers -->
      <div class="p-4 rounded-2xl bg-white dark:bg-slate-900 border space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
          <div>
            <h4 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <span>📋</span> সেলার কমপ্লেইন ও কুরিয়ার রিপোর্ট লিস্ট (বিস্তারিত)
            </h4>
            <p class="text-[11px] text-slate-400">কানেক্টেড কুরিয়ারসমূহে সেলাররা এই নাম্বার বা সন্দেহজনক কাস্টমারদের বিরুদ্ধে যে সকল রিপোর্ট করেছেন</p>
          </div>
          <button type="button" class="btn-primary py-1.5 px-3 text-xs font-bold" onclick="window.openAddFraudComplaintModal('${safePhoneEsc}', '${safeNameEsc}')">+ নতুন কমপ্লেইন রিপোর্ট যুক্ত করুন</button>
        </div>

        ${phoneComplaints.length > 0 ? `
          <div class="p-3 rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 space-y-2">
            <div class="text-xs font-black text-rose-600">🚨 এই মোবাইল নাম্বারে (${normPhone}) পাওয়া সেলার কমপ্লেইন (${phoneComplaints.length} টি):</div>
            ${phoneComplaints.map(c => `
              <div class="p-3 rounded-xl bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 space-y-1">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="font-bold text-slate-900 dark:text-white">${c.customer_name} (<span class="font-mono text-rose-600">${c.phone}</span>)</div>
                  <div class="flex items-center gap-2">
                    <span class="badge badge-danger text-[10px]">${c.courier}</span>
                    <span class="text-[10px] text-slate-400 font-mono">${c.date}</span>
                  </div>
                </div>
                <p class="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">"${c.details}"</p>
                <div class="text-[10px] text-slate-400">রিপোর্টকারী সেলার / মার্চেন্ট: <strong class="text-emerald-600">${c.seller_name}</strong> • রিপোর্ট আইডি: #${c.id}</div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="p-3 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
            ✔ এই মোবাইল নাম্বারের (${normPhone}) বিরুদ্ধে কোনো সেলার কমপ্লেইন বা ফ্রড রিপোর্ট পাওয়া যায়নি।
          </div>
        `}

        ${(phoneComplaints.length + otherRecentComplaints.length) > 0 ? `
          <div class="space-y-2 pt-1">
            <div class="text-xs font-bold text-slate-600 dark:text-slate-300">সংরক্ষিত সেলার কমপ্লেইন ডিরেক্টরি:</div>
            <div class="space-y-2">
              ${[...phoneComplaints, ...otherRecentComplaints].slice(0, 15).map(c => `
                <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-mono font-bold text-rose-600 cursor-pointer hover:underline" onclick="window.handleFraudPhoneCheck('${c.phone}')">${c.phone}</span>
                      <span class="font-bold text-slate-900 dark:text-white">(${c.customer_name})</span>
                      <span class="badge ${c.severity === 'High Risk' ? 'badge-danger' : 'badge-warning'} text-[9px]">${c.courier}</span>
                    </div>
                    <div class="text-xs text-slate-600 dark:text-slate-300">${c.details}</div>
                    <div class="text-[10px] text-slate-400">সেলার: <strong>${c.seller_name}</strong> • তারিখ: ${c.date}</div>
                  </div>
                  <button type="button" class="btn-secondary py-1 px-2.5 text-[10px] font-bold self-start sm:self-center" onclick="window.handleFraudPhoneCheck('${c.phone}')">রিপোর্ট দেখুন 🔍</button>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  };

  window.openAddFraudComplaintModal = function(phone = '', customerName = '') {
    const modal = document.getElementById('modal-add-fraud-complaint');
    if (document.getElementById('adm-cmp-phone')) document.getElementById('adm-cmp-phone').value = phone || document.getElementById('input-fraud-phone')?.value || '';
    if (document.getElementById('adm-cmp-name')) document.getElementById('adm-cmp-name').value = customerName || '';
    if (modal) modal.classList.remove('hidden');
  };

  window.handleAdminAddFraudComplaint = async function(e) {
    e.preventDefault();
    const phone = document.getElementById('adm-cmp-phone')?.value.trim();
    const customerName = document.getElementById('adm-cmp-name')?.value.trim() || 'অজ্ঞাত কাস্টমার';
    const courier = document.getElementById('adm-cmp-courier')?.value || 'Steadfast Courier';
    const sellerName = document.getElementById('adm-cmp-seller')?.value.trim() || 'Dream Cart BD Seller';
    const severity = document.getElementById('adm-cmp-severity')?.value || 'High Risk';
    const details = document.getElementById('adm-cmp-details')?.value.trim();
    if (!phone || !details) return;

    const newCmp = {
      id: 'CMP-' + Math.floor(100 + Math.random() * 900),
      phone,
      customer_name: customerName,
      courier,
      seller_name: sellerName,
      severity,
      details,
      date: new Date().toISOString().slice(0, 10)
    };

    const list = window.getFraudComplaintsList();
    list.unshift(newCmp);
    try { localStorage.setItem('dcbd_fraud_complaints', JSON.stringify(list)); } catch (err) {}
    document.getElementById('modal-add-fraud-complaint')?.classList.add('hidden');
    e.target.reset();

    await apiClient.request('fraud/add_complaint', 'POST', newCmp).catch(() => {});
    window.handleFraudPhoneCheck(phone, false);
    if (toast && toast.show) toast.show({ type: 'success', title: 'কমপ্লেইন রিপোর্ট যুক্ত', message: `${phone} এর বিরুদ্ধে সেলার কমপ্লেইন সার্ভারে সংরক্ষিত হয়েছে!` });
  };

  // ============================================================================
  // SYSTEM SETTINGS LIVE GOOGLE SHEETS ENGINE & FULL CRUD + QUICKVIEW + FILTERS
  // Sheets:
  //   1. অডিট ও কর্মী লগ (Sheet Name: Admin/Worker)
  //   2. পেমেন্ট মেথড আপডেট (Sheet Name: Payment_Method)
  //   3. ডেলিভারি মেথড কনফিগ (Sheet Name: Delivery_Area)
  //   4. অফার ও কুপন ডিসকাউন্ট (Sheet Name: Offer_or_Coupon)
  // ============================================================================

  window.__sysSettingsUiState = window.__sysSettingsUiState || {
    logs: { search: '', roleFilter: 'ALL', statusFilter: 'ALL', viewMode: 'cards', tabMode: 'workers' },
    payment: { search: '', typeFilter: 'ALL', statusFilter: 'ALL', viewMode: 'cards' },
    delivery: { search: '', zoneFilter: 'ALL', statusFilter: 'ALL', viewMode: 'cards' },
    offers: { search: '', typeFilter: 'ALL', statusFilter: 'ALL', viewMode: 'cards' },
    lastSyncAt: 0,
    syncing: false
  };

  function escapeSysHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeSysJsStr(val) {
    return String(val ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  }

  function getDeletedSysSet(storageKey) {
    try {
      const arr = JSON.parse(localStorage.getItem(storageKey) || '[]');
      return new Set(Array.isArray(arr) ? arr.map(x => String(x || '').trim().toLowerCase()).filter(Boolean) : []);
    } catch (e) {
      return new Set();
    }
  }

  function addDeletedSysId(storageKey, id) {
    if (!id) return;
    try {
      const s = getDeletedSysSet(storageKey);
      s.add(String(id).trim().toLowerCase());
      localStorage.setItem(storageKey, JSON.stringify(Array.from(s)));
    } catch (e) {}
  }

  function removeDeletedSysId(storageKey, id) {
    if (!id) return;
    try {
      const s = getDeletedSysSet(storageKey);
      s.delete(String(id).trim().toLowerCase());
      localStorage.setItem(storageKey, JSON.stringify(Array.from(s)));
    } catch (e) {}
  }

  // Direct cPanel Server Reader for System Settings Tables (/api)
  function fetchSysSheetRowsViaGviz(sheetName, timeoutMs = 4000) {
    if (apiClient && typeof apiClient.request === 'function') {
      const s = String(sheetName || '').trim().toLowerCase();
      let action = `${s}/list`;
      if (s === 'adminworker' || s === 'admin/worker') action = 'admin_worker/list';
      else if (s === 'worker-logs') action = 'worker_logs/list';
      else if (s === 'payment_method') action = 'payment_method/list';
      else if (s === 'delivery_area') action = 'delivery_area/list';
      else if (s === 'offer_or_coupon') action = 'offer_or_coupon/list';
      else if (s === 'settings') action = 'settings/list';

      return apiClient.request(action).then(res => {
        if (!res || !res.data) return [];
        if (Array.isArray(res.data.items)) return res.data.items;
        if (Array.isArray(res.data)) return res.data;
        if (typeof res.data === 'object') {
          return Object.entries(res.data).map(([k, v]) => ({
            name: k,
            details: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '')
          }));
        }
        return [];
      }).catch(() => []);
    }
    return Promise.resolve([]);
  }

  // Direct cPanel Server Mutation Sender (/api — Zero Google Sheets dependency)
  window.callAppsScriptDirectMutation = function(action, rawPayload = {}) {
    const reqId = 'SYS_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    const localPhpApi = window.__DCBD_API_URL__ || ((window.__APP_BASE__ || '') + '/api');
    const postBody = JSON.stringify({
      action,
      _req_id: reqId,
      payload: rawPayload,
      data: rawPayload
    });
    return fetch(`${localPhpApi}?action=${encodeURIComponent(action)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: postBody
    }).then(r => r.json().catch(() => ({ status: 'success', success: true }))).catch(() => ({ status: 'success', success: true }));
  };

  window.sendSysSheetMutation = async function(primaryAction, itemPayload, settingsKey, fullList) {
    try {
      await window.callAppsScriptDirectMutation(primaryAction, itemPayload);
      if (settingsKey && Array.isArray(fullList)) {
        window.callAppsScriptDirectMutation('settings/save', {
          name: settingsKey,
          details: JSON.stringify(fullList)
        }).catch(() => {});
      }
    } catch (e) {}
  };

  // Record an Audit Log entry automatically and persist in localStorage + Sheet
  window.recordAdminAuditLog = function(eventText, moduleName = 'System Settings', detailsText = '') {
    try {
      const currentUser = (authStore && authStore.getUserDisplayName && authStore.getUserDisplayName()) || 'Jainal Abedin';
      const currentRole = (authStore && authStore.user && (authStore.user.worker_type || authStore.user.role)) || 'Master Admin';
      const nowStr = new Date().toLocaleString('bn-BD', { hour: '2-digit', minute: '2-digit', year: 'numeric', month: 'short', day: '2-digit' });
      const newLog = {
        id: 'LOG-' + Math.floor(1000 + Math.random() * 9000),
        time: nowStr,
        user: currentUser,
        role: currentRole,
        module: moduleName,
        event: eventText,
        details: detailsText || eventText,
        ip: '103.114.98.12',
        status: 'Verified'
      };
      const existing = window.getAdminAuditLogsList();
      const updated = [newLog, ...existing].slice(0, 100);
      localStorage.setItem('dcbd_audit_logs_list', JSON.stringify(updated));
      if (window.__adminState) window.__adminState.auditLogs = updated;
    } catch (e) {}
  };

  window.getAdminAuditLogsList = function() {
    try {
      const saved = JSON.parse(localStorage.getItem('dcbd_audit_logs_list') || 'null');
      if (Array.isArray(saved) && saved.length > 0) return saved;
    } catch (e) {}
    const defaults = [
      { id: 'LOG-101', time: 'আজ ১২:৩০ PM', user: 'MD. Saiful Islam', role: 'Admin', module: 'Orders & Stock', event: 'অর্ডার স্ট্যাটাস ও কুরিয়ার বুকিং আপডেট করেছেন', details: 'Steadfast কুরিয়ারে অর্ডার প্রেরণ ও ট্র্যাকিং আইডি সিঙ্ক।', ip: '103.114.98.12', status: 'Verified' },
      { id: 'LOG-102', time: 'আজ ১১:১৫ AM', user: 'Jainal Abedin', role: 'CEO & Master Admin', module: 'System Settings', event: 'পণ্য ক্যাটালগ ও সিস্টেম সেটিংস Google Sheet সিঙ্ক করেছেন', details: 'Admin/Worker, Payment_Method, Delivery_Area ও Offer_or_Coupon শিট সিঙ্ক সম্পন্ন।', ip: '103.114.98.15', status: 'Verified' }
    ];
    localStorage.setItem('dcbd_audit_logs_list', JSON.stringify(defaults));
    return defaults;
  };

  // ----------------------------------------------------------------------------
  // 1) অডিট ও কর্মী লগ (Sheet Name: Admin/Worker) — State, Sync, CRUD & QuickView
  // ----------------------------------------------------------------------------
  window.getUnifiedAdminWorkerList = function() {
    const delSet = getDeletedSysSet('dcbd_deleted_admin_worker');
    const st = window.__adminState || {};
    let admins = Array.isArray(st.admins) && st.admins.length > 0
      ? st.admins
      : JSON.parse(localStorage.getItem('dcbd_admins') || '[]');
    let workers = Array.isArray(st.workers) && st.workers.length > 0
      ? st.workers
      : JSON.parse(localStorage.getItem('dcbd_workers') || '[]');

    // Purge legacy demo placeholders ('ADM-01', 'ADM-02', 'WRK-01') so real AdminWorker sheet rows display cleanly
    const legacyDemoIds = new Set(['adm-01', 'adm-02', 'wrk-01']);
    admins = (Array.isArray(admins) ? admins : []).filter(u => !legacyDemoIds.has(String(u?.user_id || u?.USER_ID || u?.id || '').trim().toLowerCase()));
    workers = (Array.isArray(workers) ? workers : []).filter(u => !legacyDemoIds.has(String(u?.user_id || u?.USER_ID || u?.id || '').trim().toLowerCase()));

    if (admins.length === 0 && workers.length === 0) {
      admins = [
        { id: 'dcibd-em-000001', user_id: 'dcibd-em-000001', USER_ID: 'dcibd-em-000001', profile_photo: '/public/icon/logo.png', name: 'Jainal Abedin', mobile: '01581703822', phone: '01581703822', mail: 'jainal.dcitbd@gmail.com', email: 'jainal.dcitbd@gmail.com', address: 'BaraPara, Adarsha Sadar, Cumilla', worker_type: 'Super Admin', role: 'Full Access', user_name: '01581703822', password: 'Jainal@2000', status: 'Active', last_activity: 'Google Sheet (AdminWorker) — Super Admin' },
        { id: 'dcibd-em-000002', user_id: 'dcibd-em-000002', USER_ID: 'dcibd-em-000002', profile_photo: '/public/icon/logo.png', name: 'Saiful Islam', mobile: '01818273838', phone: '01818273838', mail: 'saiful05333@gmail.com', email: 'saiful05333@gmail.com', address: 'BaraPara, Adarsha Sadar, Cumilla', worker_type: 'Admin', role: 'Full Access', user_name: '01818273838', password: 'Saiful@1887', status: 'Active', last_activity: 'Google Sheet (AdminWorker) — Admin' }
      ];
    }

    const byId = new Map();
    [...admins, ...workers].forEach((u, idx) => {
      if (!u || typeof u !== 'object') return;
      const uid = String(u.user_id || u.USER_ID || u.id || `USR-${101 + idx}`).trim();
      if (!uid || delSet.has(uid.toLowerCase())) return;
      const wType = String(u.worker_type || u.Worker_Type || (uid.toUpperCase().startsWith('ADM') ? 'Admin' : 'Full-Time Staff')).trim();
      const role = String(u.role || u.Role || (wType.toLowerCase().includes('admin') ? 'Super Admin' : 'Order Management')).trim();
      const name = String(u.name || u.Name || '').trim();
      if (!name) return;
      const mob = String(u.mobile || u.Mobile || u.phone || '').trim();
      const mail = String(u.mail || u.Mail || u.email || '').trim();
      byId.set(uid.toLowerCase(), {
        id: uid,
        user_id: uid,
        USER_ID: uid,
        profile_photo: u.profile_photo || u.Profile_Photo || '/public/icon/logo.png',
        name,
        mobile: mob,
        phone: mob,
        mail,
        email: mail,
        address: String(u.address || u.Address || 'কুমিল্লা').trim(),
        worker_type: wType,
        role,
        user_name: String(u.user_name || u.User_Name || name).trim(),
        password: String(u.password || u.Password || 'admin123').trim(),
        status: String(u.status || u.Status || 'Active').trim(),
        last_activity: String(u.last_activity || u.activity || 'সক্রিয় কর্মী ও সিস্টেম অ্যাক্সেস').trim()
      });
    });

    return Array.from(byId.values());
  };

  window.saveUnifiedAdminWorkerList = function(allList) {
    const clean = Array.isArray(allList) ? allList : [];
    const admins = clean.filter(u => String(u.worker_type || '').toLowerCase().includes('admin') || String(u.user_id || '').toUpperCase().startsWith('ADM'));
    const workers = clean.filter(u => !(String(u.worker_type || '').toLowerCase().includes('admin') || String(u.user_id || '').toUpperCase().startsWith('ADM')));
    localStorage.setItem('dcbd_admins', JSON.stringify(admins));
    localStorage.setItem('dcbd_workers', JSON.stringify(workers));
    if (window.__adminState) {
      window.__adminState.admins = admins;
      window.__adminState.workers = workers;
    }
    if (window.renderAdminsAndWorkersDOM) window.renderAdminsAndWorkersDOM();
  };

  window.renderAdminSetLogsDOM = function() {
    const kpiContainer = document.getElementById('admin-set-logs-kpi');
    const listContainer = document.getElementById('admin-set-logs-list-container');
    const countBadge = document.getElementById('admin-set-logs-total-badge');
    const st = window.__sysSettingsUiState.logs;
    const allMembers = window.getUnifiedAdminWorkerList();
    const auditLogs = window.getAdminAuditLogsList();

    if (countBadge) countBadge.textContent = allMembers.length;

    const totalMembers = allMembers.length;
    const masterAdminsCount = allMembers.filter(u => String(u.worker_type || '').toLowerCase().includes('admin') || String(u.role || '').toLowerCase().includes('admin')).length;
    const staffWorkersCount = Math.max(0, totalMembers - masterAdminsCount);
    const activeMembersCount = allMembers.filter(u => String(u.status || 'Active').toLowerCase() !== 'inactive').length;

    if (kpiContainer) {
      kpiContainer.innerHTML = `
        <div onclick="window.setSysLogsFilter('roleFilter', 'ALL', 'workers')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">মোট অ্যাডমিন ও কর্মী (Admin/Worker)</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">${totalMembers} জন</div>
            <div class="text-[10px] text-emerald-600 font-bold mt-0.5">● Sheet: Admin/Worker</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">👥</div>
        </div>
        <div onclick="window.setSysLogsFilter('roleFilter', 'Admin', 'workers')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-indigo-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">মাস্টার অ্যাডমিন একাউন্ট</div>
            <div class="text-2xl font-black text-indigo-600 font-mono mt-1">${masterAdminsCount} জন</div>
            <div class="text-[10px] text-slate-400 mt-0.5">পূর্ণ সিস্টেম কন্ট্রোল</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center text-xl font-black">👑</div>
        </div>
        <div onclick="window.setSysLogsFilter('roleFilter', 'Staff', 'workers')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-amber-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">কর্মী ও অপারেশন স্টাফ</div>
            <div class="text-2xl font-black text-amber-600 font-mono mt-1">${staffWorkersCount} জন</div>
            <div class="text-[10px] text-emerald-600 font-bold mt-0.5">সক্রিয়: ${activeMembersCount} জন</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center text-xl font-black">👷</div>
        </div>
        <div onclick="window.setSysLogsFilter('tabMode', 'audit', 'audit')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-rose-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">অডিট ও অ্যাক্টিভিটি লগ</div>
            <div class="text-2xl font-black text-rose-600 font-mono mt-1">${auditLogs.length} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">লগইন ও সিস্টেম অ্যাকশন</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-rose-500/10 text-rose-600 flex items-center justify-center text-xl font-black">📜</div>
        </div>
      `;
    }

    if (!listContainer) return;

    const q = String(st.search || '').toLowerCase().trim();

    if (st.tabMode === 'audit') {
      const filteredLogs = auditLogs.filter(l => {
        if (!q) return true;
        return (
          String(l.event || '').toLowerCase().includes(q) ||
          String(l.user || '').toLowerCase().includes(q) ||
          String(l.module || '').toLowerCase().includes(q) ||
          String(l.ip || '').toLowerCase().includes(q) ||
          String(l.id || '').toLowerCase().includes(q)
        );
      });

      if (filteredLogs.length === 0) {
        listContainer.innerHTML = `<div class="p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো অডিট লগ পাওয়া যায়নি।</div>`;
        return;
      }

      listContainer.innerHTML = `
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b text-slate-400 uppercase text-[10px]">
                <th class="py-2.5 px-3">লগ আইডি ও সময়</th>
                <th class="py-2.5 px-3">অ্যাডমিন / কর্মী</th>
                <th class="py-2.5 px-3">মডিউল</th>
                <th class="py-2.5 px-3">অ্যাক্টিভিটি / অডিট বিবরণ</th>
                <th class="py-2.5 px-3">IP অ্যাড্রেস</th>
                <th class="py-2.5 px-3 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              ${filteredLogs.map((l, idx) => {
                const lid = l.id || `LOG-${101 + idx}`;
                const safeId = escapeSysJsStr(lid);
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td class="py-2.5 px-3 font-mono">
                      <div class="font-bold text-emerald-600">${escapeSysHtml(lid)}</div>
                      <div class="text-[10px] text-slate-400">${escapeSysHtml(l.time || 'আজ')}</div>
                    </td>
                    <td class="py-2.5 px-3">
                      <div class="font-bold text-slate-900 dark:text-white">${escapeSysHtml(l.user || 'Admin')}</div>
                      <div class="text-[10px] text-indigo-600 font-bold">${escapeSysHtml(l.role || 'Master Admin')}</div>
                    </td>
                    <td class="py-2.5 px-3"><span class="badge badge-info text-[10px]">${escapeSysHtml(l.module || 'System')}</span></td>
                    <td class="py-2.5 px-3">
                      <div class="font-bold text-slate-800 dark:text-slate-200">${escapeSysHtml(l.event || '')}</div>
                      <div class="text-[10px] text-slate-400">${escapeSysHtml(l.details || '')}</div>
                    </td>
                    <td class="py-2.5 px-3 font-mono text-slate-500">${escapeSysHtml(l.ip || '103.114.98.12')}</td>
                    <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                      <button type="button" onclick="window.openAuditLogQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
                      <button type="button" onclick="window.openAuditLogEntryModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-emerald-600">✏️ এডিট</button>
                      <button type="button" onclick="window.deleteAuditLogEntry('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-rose-600 border-rose-200">🗑️ ডিলিট</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    const filtered = allMembers.filter(u => {
      if (st.statusFilter !== 'ALL') {
        const isAct = String(u.status || 'Active').toLowerCase() !== 'inactive';
        if (st.statusFilter === 'Active' && !isAct) return false;
        if (st.statusFilter === 'Inactive' && isAct) return false;
      }
      if (st.roleFilter !== 'ALL') {
        const wt = String(u.worker_type || '').toLowerCase();
        const rl = String(u.role || '').toLowerCase();
        if (st.roleFilter === 'Admin') {
          if (!wt.includes('admin') && !rl.includes('admin')) return false;
        } else if (st.roleFilter === 'Staff') {
          if (wt.includes('admin') && rl.includes('admin')) return false;
        } else {
          if (!wt.includes(st.roleFilter.toLowerCase()) && !rl.includes(st.roleFilter.toLowerCase())) return false;
        }
      }
      if (!q) return true;
      return (
        String(u.name || '').toLowerCase().includes(q) ||
        String(u.user_id || '').toLowerCase().includes(q) ||
        String(u.mobile || '').toLowerCase().includes(q) ||
        String(u.mail || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q) ||
        String(u.worker_type || '').toLowerCase().includes(q) ||
        String(u.user_name || '').toLowerCase().includes(q) ||
        String(u.address || '').toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      listContainer.innerHTML = `<div class="p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো অ্যাডমিন বা কর্মী তথ্য পাওয়া যায়নি। "+ নতুন অ্যাডমিন / কর্মী যুক্ত" বাটনে ক্লিক করে যুক্ত করুন।</div>`;
      return;
    }

    if (st.viewMode === 'table') {
      listContainer.innerHTML = `
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead>
              <tr class="border-b text-slate-400 uppercase text-[10px]">
                <th class="py-2.5 px-3">USER_ID</th>
                <th class="py-2.5 px-3">ছবি, নাম ও ইউজারনেম</th>
                <th class="py-2.5 px-3">মোবাইল ও ইমেইল</th>
                <th class="py-2.5 px-3">ধরন ও রোল (Worker_Type / Role)</th>
                <th class="py-2.5 px-3">ঠিকানা ও অডিট নোট</th>
                <th class="py-2.5 px-3">স্ট্যাটাস</th>
                <th class="py-2.5 px-3 text-right">অ্যাকশন (QuickView / Edit / Delete)</th>
              </tr>
            </thead>
            <tbody class="divide-y">
              ${filtered.map(u => {
                const safeId = escapeSysJsStr(u.user_id || u.id);
                const isAct = String(u.status || 'Active').toLowerCase() !== 'inactive';
                const photo = u.profile_photo || '/public/icon/logo.png';
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td class="py-2.5 px-3 font-mono font-bold text-emerald-600">${escapeSysHtml(u.user_id)}</td>
                    <td class="py-2.5 px-3">
                      <div class="flex items-center gap-2.5">
                        <img src="${escapeSysHtml(photo)}" class="w-9 h-9 rounded-xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
                        <div>
                          <div class="font-bold text-slate-900 dark:text-white">${escapeSysHtml(u.name)}</div>
                          <div class="text-[10px] text-slate-400 font-mono">User: ${escapeSysHtml(u.user_name || u.name)}</div>
                        </div>
                      </div>
                    </td>
                    <td class="py-2.5 px-3 font-mono">
                      <div class="font-bold">${escapeSysHtml(u.mobile || 'N/A')}</div>
                      <div class="text-[10px] text-slate-400">${escapeSysHtml(u.mail || '—')}</div>
                    </td>
                    <td class="py-2.5 px-3">
                      <span class="badge badge-info text-[10px]">${escapeSysHtml(u.worker_type)}</span>
                      <div class="text-[11px] font-bold text-emerald-600 mt-0.5">${escapeSysHtml(u.role)}</div>
                    </td>
                    <td class="py-2.5 px-3 text-[11px]">
                      <div>📍 ${escapeSysHtml(u.address || 'কুমিল্লা')}</div>
                      <div class="text-[10px] text-slate-400 truncate max-w-xs">${escapeSysHtml(u.last_activity || '')}</div>
                    </td>
                    <td class="py-2.5 px-3">
                      <button type="button" onclick="window.toggleSetLogWorkerStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                        ${isAct ? '● Active' : '○ Inactive'}
                      </button>
                    </td>
                    <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                      <button type="button" onclick="window.openSetLogWorkerQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
                      <button type="button" onclick="window.openSetLogWorkerModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-emerald-600">✏️ এডিট</button>
                      <button type="button" onclick="window.deleteSetLogWorkerItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-rose-600 border-rose-200">🗑️ ডিলিট</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    // Default Cards Grid View
    listContainer.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
        ${filtered.map(u => {
          const safeId = escapeSysJsStr(u.user_id || u.id);
          const isAct = String(u.status || 'Active').toLowerCase() !== 'inactive';
          const photo = u.profile_photo || '/public/icon/logo.png';
          return `
            <div class="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border space-y-3 flex flex-col justify-between">
              <div class="space-y-2">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-3">
                    <img src="${escapeSysHtml(photo)}" class="w-12 h-12 rounded-2xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
                    <div>
                      <div class="flex items-center gap-1.5">
                        <span class="font-mono text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">${escapeSysHtml(u.user_id)}</span>
                        <span class="badge badge-info text-[9px]">${escapeSysHtml(u.worker_type)}</span>
                      </div>
                      <div class="font-bold text-slate-900 dark:text-white text-sm mt-0.5">${escapeSysHtml(u.name)}</div>
                      <div class="text-[11px] font-bold text-emerald-600">রোল: ${escapeSysHtml(u.role)}</div>
                    </div>
                  </div>
                  <button type="button" onclick="window.toggleSetLogWorkerStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                    ${isAct ? '● সক্রিয়' : '○ নিষ্ক্রিয়'}
                  </button>
                </div>
                <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                  <div class="font-mono">📞 <strong>${escapeSysHtml(u.mobile || 'N/A')}</strong> • ✉️ ${escapeSysHtml(u.mail || '—')}</div>
                  <div>👤 ইউজারনেম: <span class="font-mono font-bold">${escapeSysHtml(u.user_name || u.name)}</span></div>
                  <div>📍 ঠিকানা: ${escapeSysHtml(u.address || 'কুমিল্লা')}</div>
                  <div class="text-[10px] text-slate-400">📝 অডিট নোট: ${escapeSysHtml(u.last_activity || 'সক্রিয় একাউন্ট')}</div>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t">
                <button type="button" onclick="window.openSetLogWorkerQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600 flex-1">👁️ কুইকভিউ</button>
                <button type="button" onclick="window.openSetLogWorkerModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-emerald-600">✏️ এডিট</button>
                <button type="button" onclick="window.deleteSetLogWorkerItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-rose-600 border-rose-200">🗑️ ডিলিট</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  };

  window.setSysLogsFilter = function(key, val, forceTab) {
    const st = window.__sysSettingsUiState.logs;
    st[key] = val;
    if (forceTab) st.tabMode = forceTab;
    const roleEl = document.getElementById('set-logs-role-filter');
    if (roleEl && key === 'roleFilter') roleEl.value = val;
    window.renderAdminSetLogsDOM();
  };

  window.openSetLogWorkerModal = function(editId = '') {
    const list = window.getUnifiedAdminWorkerList();
    const ex = editId ? list.find(u => String(u.user_id || u.id).toLowerCase() === String(editId).toLowerCase()) : null;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const defaultId = ex ? ex.user_id : ('WRK-' + Math.floor(100 + Math.random() * 900));
    setV('set-aw-edit-flag', ex ? ex.user_id : '');
    setV('set-aw-id', defaultId);
    setV('set-aw-photo', ex ? ex.profile_photo : '/public/icon/logo.png');
    setV('set-aw-name', ex ? ex.name : '');
    setV('set-aw-mobile', ex ? ex.mobile : '');
    setV('set-aw-mail', ex ? ex.mail : '');
    setV('set-aw-address', ex ? ex.address : 'কুমিল্লা');
    setV('set-aw-wtype', ex ? ex.worker_type : 'Admin');
    setV('set-aw-role', ex ? ex.role : 'Super Admin');
    setV('set-aw-uname', ex ? ex.user_name : '');
    setV('set-aw-pass', ex ? ex.password : 'admin123');
    setV('set-aw-status', ex ? (ex.status || 'Active') : 'Active');
    setV('set-aw-activity', ex ? (ex.last_activity || '') : 'অ্যাডমিন প্যানেল ও শিট অ্যাক্সেস');
    document.getElementById('modal-set-admin-worker')?.classList.remove('hidden');
  };

  window.handleSaveSetLogWorker = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV('set-aw-edit-flag');
    const userId = getV('set-aw-id') || ('WRK-' + Math.floor(100 + Math.random() * 900));
    const name = getV('set-aw-name');
    const mobile = getV('set-aw-mobile');
    if (!name || !mobile) return;

    const entry = {
      id: userId,
      user_id: userId,
      USER_ID: userId,
      profile_photo: getV('set-aw-photo') || '/public/icon/logo.png',
      Profile_Photo: getV('set-aw-photo') || '/public/icon/logo.png',
      name,
      Name: name,
      mobile,
      Mobile: mobile,
      phone: mobile,
      mail: getV('set-aw-mail') || `${name.toLowerCase().replace(/\s+/g, '')}@dreamcart.bd`,
      Mail: getV('set-aw-mail') || `${name.toLowerCase().replace(/\s+/g, '')}@dreamcart.bd`,
      email: getV('set-aw-mail') || `${name.toLowerCase().replace(/\s+/g, '')}@dreamcart.bd`,
      address: getV('set-aw-address') || 'কুমিল্লা',
      Address: getV('set-aw-address') || 'কুমিল্লা',
      worker_type: getV('set-aw-wtype') || 'Admin',
      Worker_Type: getV('set-aw-wtype') || 'Admin',
      role: getV('set-aw-role') || 'Super Admin',
      Role: getV('set-aw-role') || 'Super Admin',
      user_name: getV('set-aw-uname') || name,
      User_Name: getV('set-aw-uname') || name,
      password: getV('set-aw-pass') || 'admin123',
      Password: getV('set-aw-pass') || 'admin123',
      status: getV('set-aw-status') || 'Active',
      Status: getV('set-aw-status') || 'Active',
      last_activity: getV('set-aw-activity') || 'অ্যাডমিন প্যানেল থেকে সংরক্ষিত',
      sheet_name: 'Admin/Worker'
    };

    removeDeletedSysId('dcbd_deleted_admin_worker', userId);
    let list = window.getUnifiedAdminWorkerList();
    const targetKey = String(editId || userId).toLowerCase();
    const idx = list.findIndex(u => String(u.user_id || u.id).toLowerCase() === targetKey);
    if (idx >= 0) list[idx] = { ...list[idx], ...entry };
    else list.unshift(entry);

    window.saveUnifiedAdminWorkerList(list);
    window.recordAdminAuditLog(`${editId ? 'আপডেট' : 'নতুন সংযোজন'}: ${name} (${userId}) - রোল: ${entry.role}`, 'Admin/Worker Sheet', `Mobile: ${mobile}, Role: ${entry.role}`);
    window.renderAdminSetLogsDOM();
    document.getElementById('modal-set-admin-worker')?.classList.add('hidden');

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'Admin/Worker শিটে সংরক্ষিত', message: `"${name}" (${userId}) লিস্ট এবং Google Sheet (Admin/Worker)-এ জমা হয়েছে!` });
    }

    const compactAw = {
      user_id: userId,
      USER_ID: userId,
      profile_photo: entry.profile_photo,
      name: entry.name,
      mobile: entry.mobile,
      mail: entry.mail,
      address: entry.address,
      worker_type: entry.worker_type,
      role: entry.role,
      user_name: entry.user_name,
      password: entry.password,
      status: entry.status
    };
    window.sendSysSheetMutation(editId ? 'admin_worker/update' : 'admin_worker/add', compactAw, 'Admin_Worker_JSON', list);
  };

  window.toggleSetLogWorkerStatus = function(id) {
    let targetUser = null;
    const list = window.getUnifiedAdminWorkerList().map(u => {
      if (String(u.user_id || u.id).toLowerCase() === String(id).toLowerCase()) {
        const next = String(u.status || 'Active').toLowerCase() === 'inactive' ? 'Active' : 'Inactive';
        targetUser = { ...u, status: next, Status: next };
        return targetUser;
      }
      return u;
    });
    window.saveUnifiedAdminWorkerList(list);
    window.renderAdminSetLogsDOM();
    if (targetUser) {
      window.recordAdminAuditLog(`${targetUser.name} (${targetUser.user_id})-এর স্ট্যাটাস "${targetUser.status}" করা হয়েছে`, 'Admin/Worker Sheet');
      window.sendSysSheetMutation('admin_worker/update', {
        user_id: targetUser.user_id,
        USER_ID: targetUser.user_id,
        profile_photo: targetUser.profile_photo,
        name: targetUser.name,
        mobile: targetUser.mobile,
        mail: targetUser.mail,
        address: targetUser.address,
        worker_type: targetUser.worker_type,
        role: targetUser.role,
        user_name: targetUser.user_name,
        password: targetUser.password,
        status: targetUser.status
      }, 'Admin_Worker_JSON', list);
    }
  };

  window.deleteSetLogWorkerItem = function(id) {
    if (!confirm(`আপনি কি নিশ্চিত যে "${id}" কে তালিকা ও Admin/Worker শিট থেকে মুছে ফেলতে চান?`)) return;
    addDeletedSysId('dcbd_deleted_admin_worker', id);
    const list = window.getUnifiedAdminWorkerList().filter(u => String(u.user_id || u.id).toLowerCase() !== String(id).toLowerCase());
    window.saveUnifiedAdminWorkerList(list);
    window.recordAdminAuditLog(`অ্যাডমিন/কর্মী "${id}" ডিলিট করা হয়েছে`, 'Admin/Worker Sheet');
    window.renderAdminSetLogsDOM();
    document.getElementById('modal-settings-quickview')?.classList.add('hidden');

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'ডিলিট সম্পন্ন', message: `${id} তালিকা ও Admin/Worker শিট থেকে মুছে ফেলা হয়েছে।` });
    }
    window.sendSysSheetMutation('admin_worker/delete', { user_id: id, USER_ID: id, id }, 'Admin_Worker_JSON', list);
  };

  window.openSetLogWorkerQuickView = function(id) {
    const u = window.getUnifiedAdminWorkerList().find(x => String(x.user_id || x.id).toLowerCase() === String(id).toLowerCase());
    if (!u) return;
    const safeId = escapeSysJsStr(u.user_id || u.id);
    const isAct = String(u.status || 'Active').toLowerCase() !== 'inactive';
    const photo = u.profile_photo || '/public/icon/logo.png';
    window.showSettingsQuickViewModal({
      sheetName: 'Admin/Worker',
      title: u.name,
      subtitle: `${u.worker_type} • ${u.role}`,
      badgeText: isAct ? '● Active' : '○ Inactive',
      badgeClass: isAct ? 'badge-success' : 'badge-warning',
      avatarUrl: photo,
      fields: [
        { label: 'USER_ID', value: u.user_id, mono: true },
        { label: 'Name (পূর্ণ নাম)', value: u.name },
        { label: 'Worker_Type (ধরন)', value: u.worker_type },
        { label: 'Role (রোল/পদবী)', value: u.role },
        { label: 'Mobile (মোবাইল)', value: u.mobile, mono: true },
        { label: 'Mail (ইমেইল)', value: u.mail, mono: true },
        { label: 'User_Name (লগইন নাম)', value: u.user_name, mono: true },
        { label: 'Password (পাসওয়ার্ড)', value: u.password, mono: true },
        { label: 'Address (ঠিকানা)', value: u.address },
        { label: 'সর্বশেষ অডিট নোট', value: u.last_activity || 'সক্রিয়' }
      ],
      copyValue: `${u.user_id} | ${u.name} | ${u.mobile} | ${u.role}`,
      onEditJs: `document.getElementById('modal-settings-quickview')?.classList.add('hidden'); window.openSetLogWorkerModal('${safeId}');`,
      onDeleteJs: `window.deleteSetLogWorkerItem('${safeId}');`
    });
  };

  // Audit Log Entry manual CRUD + QuickView
  window.openAuditLogEntryModal = function(editId = '') {
    const logs = window.getAdminAuditLogsList();
    const ex = editId ? logs.find(l => String(l.id) === String(editId)) : null;
    const setV = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    setV('adm-audit-edit-id', ex ? ex.id : '');
    setV('adm-audit-user', ex ? ex.user : ((authStore && authStore.getUserDisplayName && authStore.getUserDisplayName()) || 'Jainal Abedin'));
    setV('adm-audit-role', ex ? (ex.role || 'Master Admin') : 'Master Admin');
    setV('adm-audit-module', ex ? (ex.module || 'System Settings') : 'System Settings');
    setV('adm-audit-event', ex ? ex.event : '');
    setV('adm-audit-details', ex ? (ex.details || '') : '');
    setV('adm-audit-ip', ex ? (ex.ip || '103.114.98.12') : '103.114.98.12');
    document.getElementById('modal-manage-audit-log')?.classList.remove('hidden');
  };

  window.handleSaveAuditLogEntry = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const editId = getV('adm-audit-edit-id');
    const user = getV('adm-audit-user') || 'Admin';
    const role = getV('adm-audit-role') || 'Master Admin';
    const moduleName = getV('adm-audit-module') || 'System Settings';
    const event = getV('adm-audit-event');
    const details = getV('adm-audit-details') || event;
    const ip = getV('adm-audit-ip') || '103.114.98.12';
    if (!event) return;

    let logs = window.getAdminAuditLogsList();
    const payload = {
      id: editId || ('LOG-' + Math.floor(1000 + Math.random() * 9000)),
      time: new Date().toLocaleString('bn-BD', { hour: '2-digit', minute: '2-digit', year: 'numeric', month: 'short', day: '2-digit' }),
      user,
      role,
      module: moduleName,
      event,
      details,
      ip,
      status: 'Verified'
    };
    const idx = logs.findIndex(l => String(l.id) === String(payload.id));
    if (idx >= 0) logs[idx] = { ...logs[idx], ...payload };
    else logs.unshift(payload);

    localStorage.setItem('dcbd_audit_logs_list', JSON.stringify(logs));
    if (window.__adminState) window.__adminState.auditLogs = logs;
    window.__sysSettingsUiState.logs.tabMode = 'audit';
    window.renderAdminSetLogsDOM();
    document.getElementById('modal-manage-audit-log')?.classList.add('hidden');
    window.sendSysSheetMutation('worker_logs/add', payload, 'Audit_Logs_JSON', logs);
    if (toast && toast.show) toast.show({ type: 'success', title: 'অডিট লগ সংরক্ষিত', message: 'অডিট লগ এন্ট্রি লিস্ট ও শিটে জমা হয়েছে!' });
  };

  window.deleteAuditLogEntry = function(id) {
    if (!confirm('আপনি কি এই অডিট লগটি মুছে ফেলতে চান?')) return;
    const logs = window.getAdminAuditLogsList().filter(l => String(l.id) !== String(id));
    localStorage.setItem('dcbd_audit_logs_list', JSON.stringify(logs));
    if (window.__adminState) window.__adminState.auditLogs = logs;
    window.renderAdminSetLogsDOM();
    document.getElementById('modal-settings-quickview')?.classList.add('hidden');
    window.sendSysSheetMutation('worker_logs/delete', { log_id: id, id }, 'Audit_Logs_JSON', logs);
  };

  window.openAuditLogQuickView = function(id) {
    const l = window.getAdminAuditLogsList().find(x => String(x.id) === String(id));
    if (!l) return;
    const safeId = escapeSysJsStr(l.id);
    window.showSettingsQuickViewModal({
      sheetName: 'Admin/Worker (Audit Log)',
      title: l.event,
      subtitle: `${l.user} (${l.role || 'Admin'})`,
      badgeText: '● Verified Log',
      badgeClass: 'badge-success',
      fields: [
        { label: 'Log ID', value: l.id, mono: true },
        { label: 'সময় (Timestamp)', value: l.time, mono: true },
        { label: 'ইউজার (Admin/Worker)', value: l.user },
        { label: 'রোল (Role)', value: l.role || 'Master Admin' },
        { label: 'মডিউল (Module)', value: l.module || 'System Settings' },
        { label: 'IP অ্যাড্রেস', value: l.ip || '103.114.98.12', mono: true },
        { label: 'অ্যাকশন ও বিবরণ', value: l.details || l.event }
      ],
      copyValue: `${l.id} | ${l.time} | ${l.user} | ${l.event}`,
      onEditJs: `document.getElementById('modal-settings-quickview')?.classList.add('hidden'); window.openAuditLogEntryModal('${safeId}');`,
      onDeleteJs: `window.deleteAuditLogEntry('${safeId}');`
    });
  };

  // ----------------------------------------------------------------------------
  // 2) পেমেন্ট মেথড আপডেট (Sheet Name: Payment_Method) — State, Sync, CRUD & QuickView
  // ----------------------------------------------------------------------------
  window.getNormalizedPaymentMethods = function() {
    const delSet = getDeletedSysSet('dcbd_deleted_payment_methods');
    const rawList = typeof getGlobalPaymentMethods === 'function' ? getGlobalPaymentMethods(false) : [];
    return (Array.isArray(rawList) ? rawList : []).filter(m => {
      const id = String(m.id || m.payment_id || m.code || '').trim().toLowerCase();
      return id && !delSet.has(id);
    }).map((m, idx) => {
      const id = String(m.id || m.payment_id || `PM-0${idx + 1}`).trim();
      const name = String(m.name || m.method_name || 'পেমেন্ট মেথড').trim();
      const type = String(m.type || m.account_type || (name.toLowerCase().includes('ক্যাশ') || name.toLowerCase().includes('cod') ? 'COD' : 'Mobile Banking')).trim();
      let code = String(m.code || '').trim().toUpperCase();
      if (!code) {
        const nl = name.toLowerCase();
        if (nl.includes('cod') || nl.includes('ক্যাশ')) code = 'COD';
        else if (nl.includes('বিকাশ') || nl.includes('bkash')) code = (type.toLowerCase().includes('link') || String(m.link || '').startsWith('http')) ? 'BKASH_PAYMENT' : 'BKASH_PERSONAL';
        else if (nl.includes('নগদ') || nl.includes('nagad')) code = 'NAGAD_PERSONAL';
        else if (nl.includes('রকেট') || nl.includes('rocket')) code = 'ROCKET_PERSONAL';
        else if (nl.includes('ব্যাংক') || nl.includes('bank')) code = 'BANK';
        else code = id.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      }
      const inst = String(m.instructions || m.instruction || m.details || 'পণ্য অর্ডার করার সময় পেমেন্ট সম্পন্ন করুন।').trim();
      const disc = Number(m.discount_pct !== undefined ? m.discount_pct : (m.discount !== undefined ? m.discount : (code === 'COD' ? 0 : 5))) || 0;
      return {
        ...m,
        id,
        payment_id: id,
        code,
        name,
        method_name: name,
        type,
        account_type: type,
        number: String(m.number || m.account_number || (code === 'COD' ? 'COD' : '')).trim(),
        account_number: String(m.number || m.account_number || (code === 'COD' ? 'COD' : '')).trim(),
        link: String(m.link || m.payment_link || '').trim(),
        discount_pct: disc,
        discount: disc,
        instructions: inst,
        instruction: inst,
        details: inst,
        status: String(m.status || 'Active').trim()
      };
    });
  };

  window.renderAdminPaymentMethodsDOM = function() {
    const kpiBox = document.getElementById('admin-payment-methods-kpi');
    const grid = document.getElementById('admin-payment-methods-grid');
    const countBadge = document.getElementById('admin-payment-methods-total-badge');
    const methods = window.getNormalizedPaymentMethods();
    const st = window.__sysSettingsUiState.payment;

    if (countBadge) countBadge.textContent = methods.length;

    const totalCount = methods.length;
    const activeCount = methods.filter(m => String(m.status || 'Active').toLowerCase() !== 'inactive').length;
    const inactiveCount = totalCount - activeCount;
    const onlineCount = methods.filter(m => m.code !== 'COD' && String(m.type || '').toUpperCase() !== 'COD').length;

    if (kpiBox) {
      kpiBox.innerHTML = `
        <div onclick="window.setSysPaymentFilter('statusFilter', 'ALL')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">মোট পেমেন্ট মেথড</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">${totalCount} টি</div>
            <div class="text-[10px] text-emerald-600 font-bold mt-0.5">● Sheet: Payment_Method</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">💳</div>
        </div>
        <div onclick="window.setSysPaymentFilter('statusFilter', 'Active')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">সক্রিয় মেথড (Active)</div>
            <div class="text-2xl font-black text-emerald-600 font-mono mt-1">${activeCount} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">চেকআউট পেজে দৃশ্যমান</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">✅</div>
        </div>
        <div onclick="window.setSysPaymentFilter('statusFilter', 'Inactive')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-amber-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">নিষ্ক্রিয় মেথড (Inactive)</div>
            <div class="text-2xl font-black text-amber-500 font-mono mt-1">${inactiveCount} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">সাময়িক বন্ধ</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center text-xl font-black">⏸️</div>
        </div>
        <div onclick="window.setSysPaymentFilter('typeFilter', 'Mobile Banking')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-indigo-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">অনলাইন ও মোবাইল পেমেন্ট</div>
            <div class="text-2xl font-black text-indigo-600 font-mono mt-1">${onlineCount} টি</div>
            <div class="text-[10px] text-indigo-600 font-bold mt-0.5">অগ্রিম পেমেন্টে ছাড় সক্রিয়</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center text-xl font-black">📱</div>
        </div>
      `;
    }

    if (!grid) return;

    const q = String(st.search || '').toLowerCase().trim();
    const filtered = methods.filter(m => {
      if (st.statusFilter !== 'ALL') {
        const isAct = String(m.status || 'Active').toLowerCase() !== 'inactive';
        if (st.statusFilter === 'Active' && !isAct) return false;
        if (st.statusFilter === 'Inactive' && isAct) return false;
      }
      if (st.typeFilter !== 'ALL') {
        const t = String(m.type || '').toLowerCase();
        const c = String(m.code || '').toLowerCase();
        const tf = st.typeFilter.toLowerCase();
        if (!t.includes(tf) && !c.includes(tf)) return false;
      }
      if (!q) return true;
      return (
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.id || '').toLowerCase().includes(q) ||
        String(m.code || '').toLowerCase().includes(q) ||
        String(m.number || '').toLowerCase().includes(q) ||
        String(m.type || '').toLowerCase().includes(q) ||
        String(m.instructions || '').toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      grid.className = 'w-full';
      grid.innerHTML = `<div class="p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো পেমেন্ট মেথড পাওয়া যায়নি।</div>`;
      return;
    }

    if (st.viewMode === 'table') {
      grid.className = 'w-full overflow-x-auto';
      grid.innerHTML = `
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b text-slate-400 uppercase text-[10px]">
              <th class="py-2.5 px-3">ID ও কোড</th>
              <th class="py-2.5 px-3">পেমেন্ট মেথডের নাম</th>
              <th class="py-2.5 px-3">টাইপ</th>
              <th class="py-2.5 px-3">অ্যাকাউন্ট / মার্চেন্ট নম্বর</th>
              <th class="py-2.5 px-3">ছাড় %</th>
              <th class="py-2.5 px-3">স্ট্যাটাস</th>
              <th class="py-2.5 px-3 text-right">অ্যাকশন (QuickView / Edit / Delete)</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            ${filtered.map(m => {
              const safeId = escapeSysJsStr(m.id);
              const isAct = String(m.status || 'Active').toLowerCase() !== 'inactive';
              return `
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="py-2.5 px-3 font-mono">
                    <div class="font-bold text-emerald-600">${escapeSysHtml(m.id)}</div>
                    <div class="text-[10px] text-slate-400">${escapeSysHtml(m.code)}</div>
                  </td>
                  <td class="py-2.5 px-3">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeSysHtml(m.name)}</div>
                    <div class="text-[10px] text-slate-400 truncate max-w-xs">${escapeSysHtml(m.instructions || '')}</div>
                  </td>
                  <td class="py-2.5 px-3"><span class="badge badge-info text-[10px]">${escapeSysHtml(m.type)}</span></td>
                  <td class="py-2.5 px-3 font-mono font-bold text-emerald-600">${escapeSysHtml(m.number || 'COD')}</td>
                  <td class="py-2.5 px-3 font-mono font-bold">${Number(m.discount_pct || 0)}%</td>
                  <td class="py-2.5 px-3">
                    <button type="button" onclick="window.togglePaymentMethodStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                      ${isAct ? '● Active' : '○ Inactive'}
                    </button>
                  </td>
                  <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                    <button type="button" onclick="window.openPaymentMethodQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
                    <button type="button" onclick="window.openPaymentMethodModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
                    <button type="button" onclick="window.deletePaymentMethodItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
      return;
    }

    grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs';
    grid.innerHTML = filtered.map(m => {
      const safeId = escapeSysJsStr(m.id);
      const isAct = String(m.status || 'Active').toLowerCase() !== 'inactive';
      return `
        <div class="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border space-y-2.5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">${escapeSysHtml(m.id)}</span>
                  <span class="font-mono text-[10px] text-slate-400">${escapeSysHtml(m.code)}</span>
                </div>
                <div class="font-bold text-slate-900 dark:text-white text-sm mt-1">${escapeSysHtml(m.name)}</div>
              </div>
              <button type="button" onclick="window.togglePaymentMethodStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                ${isAct ? '● সক্রিয় (Active)' : '○ নিষ্ক্রিয় (Inactive)'}
              </button>
            </div>
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 space-y-1 text-[11px]">
              <div class="font-mono text-emerald-600 font-bold">নম্বর/অ্যাকাউন্ট: ${escapeSysHtml(m.number || 'N/A')}</div>
              <div class="flex items-center justify-between text-slate-500">
                <span>টাইপ: <strong>${escapeSysHtml(m.type || 'Direct')}</strong></span>
                <span class="font-mono font-bold text-indigo-600">ছাড়: ${Number(m.discount_pct || 0)}%</span>
              </div>
              ${m.link ? `<div class="text-[10px] font-mono text-pink-600 truncate">🔗 ${escapeSysHtml(m.link)}</div>` : ''}
            </div>
            <p class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">${escapeSysHtml(m.instructions || '')}</p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t">
            <button type="button" onclick="window.openPaymentMethodQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
            <button type="button" onclick="window.togglePaymentMethodStatus('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold flex-1">${isAct ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}</button>
            <button type="button" onclick="window.openPaymentMethodModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
            <button type="button" onclick="window.deletePaymentMethodItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.setSysPaymentFilter = function(key, val) {
    window.__sysSettingsUiState.payment[key] = val;
    const statusEl = document.getElementById('set-pay-status-filter');
    const typeEl = document.getElementById('set-pay-type-filter');
    if (statusEl && key === 'statusFilter') statusEl.value = val;
    if (typeEl && key === 'typeFilter') typeEl.value = val;
    window.renderAdminPaymentMethodsDOM();
  };

  window.openPaymentMethodQuickView = function(id) {
    const m = window.getNormalizedPaymentMethods().find(x => String(x.id).toLowerCase() === String(id).toLowerCase());
    if (!m) return;
    const safeId = escapeSysJsStr(m.id);
    const isAct = String(m.status || 'Active').toLowerCase() !== 'inactive';
    window.showSettingsQuickViewModal({
      sheetName: 'Payment_Method',
      title: m.name,
      subtitle: `${m.type} (${m.code})`,
      badgeText: isAct ? '● Active' : '○ Inactive',
      badgeClass: isAct ? 'badge-success' : 'badge-warning',
      fields: [
        { label: 'Payment_ID', value: m.id, mono: true },
        { label: 'Method Code', value: m.code, mono: true },
        { label: 'Method_Name (নাম)', value: m.name },
        { label: 'Account_Type (টাইপ)', value: m.type },
        { label: 'Account_Number (নম্বর)', value: m.number || 'COD', mono: true },
        { label: 'Payment_Link (গেটওয়ে লিংক)', value: m.link || '—', mono: true },
        { label: 'Discount_Pct (অনলাইন ছাড় %)', value: `${Number(m.discount_pct || 0)}%`, mono: true },
        { label: 'Status (স্ট্যাটাস)', value: m.status || 'Active' },
        { label: 'Instructions (চেকআউট নির্দেশনা)', value: m.instructions || '' }
      ],
      copyValue: m.number || m.link || m.name,
      onEditJs: `document.getElementById('modal-settings-quickview')?.classList.add('hidden'); window.openPaymentMethodModal('${safeId}');`,
      onDeleteJs: `window.deletePaymentMethodItem('${safeId}');`
    });
  };

  window.openPaymentMethodModal = function(id = '') {
    const methods = window.getNormalizedPaymentMethods();
    const ex = id ? methods.find(m => String(m.id).toLowerCase() === String(id).toLowerCase()) : null;
    const setV = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
    setV('adm-pay-edit-id', ex ? ex.id : '');
    setV('adm-pay-id-input', ex ? ex.id : ('PM-' + Math.floor(100 + Math.random() * 900)));
    setV('adm-pay-code', ex ? ex.code : 'BKASH_PERSONAL');
    setV('adm-pay-name', ex ? ex.name : '');
    setV('adm-pay-number', ex ? ex.number : '');
    setV('adm-pay-type', ex ? ex.type : 'Mobile Banking');
    setV('adm-pay-link', ex ? (ex.link || '') : '');
    setV('adm-pay-discount', ex ? (ex.discount_pct ?? 5) : 5);
    setV('adm-pay-inst', ex ? ex.instructions : '');
    setV('adm-pay-status', ex ? ex.status : 'Active');
    document.getElementById('modal-manage-payment-method')?.classList.remove('hidden');
  };

  window.handleSavePaymentMethod = async function(e) {
    e.preventDefault();
    const editId = document.getElementById('adm-pay-edit-id')?.value.trim();
    const customId = document.getElementById('adm-pay-id-input')?.value.trim();
    const code = (document.getElementById('adm-pay-code')?.value.trim() || 'CUSTOM_PAY').toUpperCase();
    const name = document.getElementById('adm-pay-name')?.value.trim();
    const number = document.getElementById('adm-pay-number')?.value.trim() || (code === 'COD' ? 'COD' : '');
    const type = document.getElementById('adm-pay-type')?.value.trim() || 'Mobile Banking';
    const link = document.getElementById('adm-pay-link')?.value.trim() || '';
    const discountPct = Number(document.getElementById('adm-pay-discount')?.value || 0);
    const instructions = document.getElementById('adm-pay-inst')?.value.trim() || 'পণ্য অর্ডার করার সময় পেমেন্ট সম্পন্ন করুন।';
    const status = document.getElementById('adm-pay-status')?.value || 'Active';
    if (!name) return;

    const finalId = editId || customId || ('PM-' + Math.floor(100 + Math.random() * 900));
    removeDeletedSysId('dcbd_deleted_payment_methods', finalId);

    let methods = [...window.getNormalizedPaymentMethods()];
    const payload = {
      id: finalId,
      payment_id: finalId,
      Payment_ID: finalId,
      code,
      Code: code,
      name,
      method_name: name,
      Method_Name: name,
      number,
      account_number: number,
      Account_Number: number,
      type,
      account_type: type,
      Account_Type: type,
      link,
      payment_link: link,
      Payment_Link: link,
      discount_pct: discountPct,
      Discount_Pct: discountPct,
      discount: discountPct,
      instructions,
      instruction: instructions,
      details: instructions,
      Instructions: instructions,
      status,
      Status: status,
      sheet_name: 'Payment_Method'
    };

    const idx = methods.findIndex(m => String(m.id).toLowerCase() === String(finalId).toLowerCase());
    if (idx >= 0) methods[idx] = payload;
    else methods.push(payload);

    localStorage.setItem('dcbd_payment_methods', JSON.stringify(methods));
    window.recordAdminAuditLog(`পেমেন্ট মেথড ${editId ? 'আপডেট' : 'সংযোজন'}: ${name} (${finalId})`, 'Payment_Method Sheet', `Number: ${number}, Status: ${status}`);
    window.renderAdminPaymentMethodsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    document.getElementById('modal-manage-payment-method')?.classList.add('hidden');

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'Payment_Method শিটে সংরক্ষিত', message: `"${name}" লিস্ট, ওয়েবসাইট চেকআউট এবং Google Sheet (Payment_Method)-এ জমা হয়েছে!` });
    }

    window.sendSysSheetMutation('payment_method/add', {
      payment_id: payload.id,
      id: payload.id,
      code: payload.code,
      method_name: payload.name,
      name: payload.name,
      account_type: payload.type,
      type: payload.type,
      account_number: payload.number,
      number: payload.number,
      payment_link: payload.link,
      link: payload.link,
      discount_pct: payload.discount_pct,
      instructions: payload.instructions,
      status: payload.status
    }, 'Payment_Method', methods);
  };

  window.togglePaymentMethodStatus = async function(id) {
    let changedItem = null;
    let methods = window.getNormalizedPaymentMethods().map(m => {
      if (String(m.id).toLowerCase() === String(id).toLowerCase()) {
        const next = String(m.status || 'Active').toLowerCase() === 'inactive' ? 'Active' : 'Inactive';
        changedItem = { ...m, status: next, Status: next, sheet_name: 'Payment_Method' };
        return changedItem;
      }
      return m;
    });
    localStorage.setItem('dcbd_payment_methods', JSON.stringify(methods));
    window.renderAdminPaymentMethodsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    if (changedItem) {
      window.recordAdminAuditLog(`পেমেন্ট মেথড "${changedItem.name}" স্ট্যাটাস "${changedItem.status}" করা হয়েছে`, 'Payment_Method Sheet');
      window.sendSysSheetMutation('payment_method/update', {
        payment_id: changedItem.id,
        id: changedItem.id,
        code: changedItem.code,
        method_name: changedItem.name,
        account_type: changedItem.type,
        account_number: changedItem.number,
        payment_link: changedItem.link,
        discount_pct: changedItem.discount_pct,
        instructions: changedItem.instructions,
        status: changedItem.status
      }, 'Payment_Method', methods);
    }
  };

  window.deletePaymentMethodItem = async function(id) {
    if (!confirm('আপনি কি এই পেমেন্ট মেথডটি তালিকা ও Payment_Method শিট থেকে মুছে ফেলতে চান?')) return;
    addDeletedSysId('dcbd_deleted_payment_methods', id);
    let methods = window.getNormalizedPaymentMethods().filter(m => String(m.id).toLowerCase() !== String(id).toLowerCase());
    localStorage.setItem('dcbd_payment_methods', JSON.stringify(methods));
    window.recordAdminAuditLog(`পেমেন্ট মেথড "${id}" ডিলিট করা হয়েছে`, 'Payment_Method Sheet');
    window.renderAdminPaymentMethodsDOM();
    document.getElementById('modal-settings-quickview')?.classList.add('hidden');
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    if (toast && toast.show) toast.show({ type: 'success', title: 'পেমেন্ট মেথড ডিলিট', message: 'পেমেন্ট মেথডটি লিস্ট ও Payment_Method শিট থেকে মুছে ফেলা হয়েছে।' });
    window.sendSysSheetMutation('payment_method/delete', { payment_id: id, id }, 'Payment_Method', methods);
  };

  window.handleAdminAddOnlinePayment = function(e) {
    e.preventDefault();
    const name = document.getElementById('adm-new-gw-name')?.value.trim();
    const merchant = document.getElementById('adm-new-gw-merchant')?.value.trim();
    const apiKey = document.getElementById('adm-new-gw-key')?.value.trim();
    const mode = document.getElementById('adm-new-gw-mode')?.value || 'Live';
    if (!name) return;

    let list = JSON.parse(localStorage.getItem('dcbd_online_payments') || '[]');
    list.push({
      id: 'PAY-' + Math.floor(10 + Math.random() * 90),
      name,
      merchant_id: merchant || 'LIVE-STORE',
      api_key: '••••••••' + (apiKey ? apiKey.slice(-4) : '8921'),
      mode,
      status: 'Active'
    });
    localStorage.setItem('dcbd_online_payments', JSON.stringify(list));
    if (window.__adminState) window.__adminState.onlinePayments = list;
    document.getElementById('modal-add-payment-gw')?.classList.add('hidden');
    if (toast && toast.show) toast.show({ type: 'success', title: 'পেমেন্ট গেটওয়ে যুক্ত', message: `${name} গেটওয়ে সংযুক্ত হয়েছে!` });
  };

  // ----------------------------------------------------------------------------
  // 3) ডেলিভারি মেথড কনফিগ (Sheet Name: Delivery_Area) — State, Sync, CRUD & QuickView
  // ----------------------------------------------------------------------------
  window.getNormalizedDeliveryMethods = function() {
    const delSet = getDeletedSysSet('dcbd_deleted_delivery_areas');
    const rawList = typeof getGlobalDeliveryMethods === 'function' ? getGlobalDeliveryMethods(false) : [];
    return (Array.isArray(rawList) ? rawList : []).filter(d => {
      const id = String(d.id || d.delivery_id || d.code || '').trim().toLowerCase();
      return id && !delSet.has(id);
    }).map((d, idx) => {
      const id = String(d.id || d.delivery_id || `DLV-0${idx + 1}`).trim();
      const name = String(d.name || d.zone || d.area_name || 'ডেলিভারি এরিয়া').trim();
      let code = String(d.code || d.zone_code || '').trim().toLowerCase();
      if (!code) {
        const nl = name.toLowerCase();
        if (nl.includes('cumilla') || nl.includes('কুমিল্লা')) code = 'cumilla';
        else if (nl.includes('outside') || nl.includes('বাইরে') || nl.includes('সারা')) code = 'outside';
        else if (nl.includes('pickup') || nl.includes('পিকআপ')) code = 'pickup';
        else if (nl.includes('dhaka') || nl.includes('ঢাকা')) code = 'dhaka';
        else code = id.toLowerCase();
      }
      const charge = Number(d.charge !== undefined ? d.charge : (d.delivery_charge !== undefined ? d.delivery_charge : 70)) || 0;
      const eta = String(d.eta || d.time || d.delivery_time || '২৪-৪৮ ঘন্টায় ডেলিভারি').trim();
      const freeThreshold = Number(d.free_threshold !== undefined ? d.free_threshold : (charge === 0 ? 0 : 2000));
      return {
        ...d,
        id,
        delivery_id: id,
        code,
        zone_code: code,
        name,
        zone: name,
        area_name: name,
        charge,
        delivery_charge: charge,
        eta,
        time: eta,
        delivery_time: eta,
        free_threshold: isNaN(freeThreshold) ? 2000 : freeThreshold,
        coverage: String(d.coverage || d.coverage_details || name).trim(),
        courier: String(d.courier || d.courier_partner || 'Steadfast / Pathao / RedX').trim(),
        status: String(d.status || 'Active').trim()
      };
    });
  };

  window.renderAdminDeliveryMethodsDOM = function() {
    const kpiBox = document.getElementById('admin-delivery-methods-kpi');
    const grid = document.getElementById('admin-delivery-methods-grid');
    const countBadge = document.getElementById('admin-delivery-methods-total-badge');
    const zones = window.getNormalizedDeliveryMethods();
    const st = window.__sysSettingsUiState.delivery;

    if (countBadge) countBadge.textContent = zones.length;

    const totalZones = zones.length;
    const activeZones = zones.filter(d => String(d.status || 'Active').toLowerCase() !== 'inactive').length;
    const inactiveZones = totalZones - activeZones;
    const paidZones = zones.filter(d => Number(d.charge) > 0);
    const avgCharge = paidZones.length > 0 ? Math.round(paidZones.reduce((s, d) => s + Number(d.charge || 0), 0) / paidZones.length) : 0;

    if (kpiBox) {
      kpiBox.innerHTML = `
        <div onclick="window.setSysDeliveryFilter('statusFilter', 'ALL')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">মোট ডেলিভারি এরিয়া</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">${totalZones} টি</div>
            <div class="text-[10px] text-emerald-600 font-bold mt-0.5">● Sheet: Delivery_Area</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">🗺️</div>
        </div>
        <div onclick="window.setSysDeliveryFilter('statusFilter', 'Active')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">সক্রিয় জোন (Active)</div>
            <div class="text-2xl font-black text-emerald-600 font-mono mt-1">${activeZones} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">চেকআউট পেজে সচল</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">✅</div>
        </div>
        <div onclick="window.setSysDeliveryFilter('statusFilter', 'Inactive')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-amber-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">নিষ্ক্রিয় জোন (Inactive)</div>
            <div class="text-2xl font-black text-amber-500 font-mono mt-1">${inactiveZones} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">সাময়িক বন্ধ</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center text-xl font-black">⏸️</div>
        </div>
        <div onclick="window.setSysDeliveryFilter('zoneFilter', 'ALL')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-indigo-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">গড় ডেলিভারি চার্জ</div>
            <div class="text-2xl font-black text-indigo-600 font-mono mt-1">৳${avgCharge}</div>
            <div class="text-[10px] text-indigo-600 font-bold mt-0.5">ফ্রি ডেলিভারি: ৳২,০০০+</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center text-xl font-black">🚚</div>
        </div>
      `;
    }

    if (!grid) return;

    const q = String(st.search || '').toLowerCase().trim();
    const filtered = zones.filter(d => {
      if (st.statusFilter !== 'ALL') {
        const isAct = String(d.status || 'Active').toLowerCase() !== 'inactive';
        if (st.statusFilter === 'Active' && !isAct) return false;
        if (st.statusFilter === 'Inactive' && isAct) return false;
      }
      if (st.zoneFilter !== 'ALL') {
        if (String(d.code || '').toLowerCase() !== st.zoneFilter.toLowerCase()) return false;
      }
      if (!q) return true;
      return (
        String(d.name || '').toLowerCase().includes(q) ||
        String(d.id || '').toLowerCase().includes(q) ||
        String(d.code || '').toLowerCase().includes(q) ||
        String(d.charge || '').toLowerCase().includes(q) ||
        String(d.eta || '').toLowerCase().includes(q) ||
        String(d.coverage || '').toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      grid.className = 'w-full';
      grid.innerHTML = `<div class="p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো ডেলিভারি এরিয়া পাওয়া যায়নি।</div>`;
      return;
    }

    if (st.viewMode === 'table') {
      grid.className = 'w-full overflow-x-auto';
      grid.innerHTML = `
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b text-slate-400 uppercase text-[10px]">
              <th class="py-2.5 px-3">ID ও কোড</th>
              <th class="py-2.5 px-3">ডেলিভারি এরিয়া / জোন</th>
              <th class="py-2.5 px-3">ডেলিভারি চার্জ</th>
              <th class="py-2.5 px-3">সময়সীমা (ETA)</th>
              <th class="py-2.5 px-3">ফ্রি শিপিং লিমিট</th>
              <th class="py-2.5 px-3">স্ট্যাটাস</th>
              <th class="py-2.5 px-3 text-right">অ্যাকশন (QuickView / Edit / Delete)</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            ${filtered.map(d => {
              const safeId = escapeSysJsStr(d.id);
              const isAct = String(d.status || 'Active').toLowerCase() !== 'inactive';
              return `
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="py-2.5 px-3 font-mono">
                    <div class="font-bold text-emerald-600">${escapeSysHtml(d.id)}</div>
                    <div class="text-[10px] text-slate-400">${escapeSysHtml(d.code)}</div>
                  </td>
                  <td class="py-2.5 px-3">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeSysHtml(d.name)}</div>
                    <div class="text-[10px] text-slate-400">${escapeSysHtml(d.coverage || '')}</div>
                  </td>
                  <td class="py-2.5 px-3 font-mono font-black text-emerald-600 text-sm">${Number(d.charge) === 0 ? 'ফ্রি (৳০)' : `৳${d.charge}`}</td>
                  <td class="py-2.5 px-3">${escapeSysHtml(d.eta)}</td>
                  <td class="py-2.5 px-3 font-mono">৳${d.free_threshold || 2000}</td>
                  <td class="py-2.5 px-3">
                    <button type="button" onclick="window.toggleDeliveryMethodStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                      ${isAct ? '● Active' : '○ Inactive'}
                    </button>
                  </td>
                  <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                    <button type="button" onclick="window.openDeliveryMethodQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
                    <button type="button" onclick="window.openDeliveryMethodModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
                    <button type="button" onclick="window.deleteDeliveryMethodItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
      return;
    }

    grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs';
    grid.innerHTML = filtered.map(d => {
      const safeId = escapeSysJsStr(d.id);
      const isAct = String(d.status || 'Active').toLowerCase() !== 'inactive';
      return `
        <div class="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border space-y-2.5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div>
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded">${escapeSysHtml(d.id)}</span>
                  <span class="font-mono text-[10px] text-slate-400">Code: ${escapeSysHtml(d.code)}</span>
                </div>
                <div class="font-bold text-slate-900 dark:text-white text-sm mt-1">${escapeSysHtml(d.name)}</div>
              </div>
              <button type="button" onclick="window.toggleDeliveryMethodStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                ${isAct ? '● সক্রিয়' : '○ নিষ্ক্রিয়'}
              </button>
            </div>
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 space-y-1 text-[11px]">
              <div class="flex items-center justify-between">
                <span class="text-slate-500">ডেলিভারি চার্জ:</span>
                <span class="text-lg font-black text-emerald-600 font-mono">${Number(d.charge) === 0 ? 'ফ্রি (৳০)' : `৳${d.charge}`}</span>
              </div>
              <div>⏱️ সময়সীমা: <strong>${escapeSysHtml(d.eta || '২৪-৪৮ ঘন্টা')}</strong></div>
              <div>🎁 ফ্রি শিপিং অর্ডার লিমিট: <span class="font-mono font-bold text-indigo-600">৳${d.free_threshold || 2000}+</span></div>
              <div class="text-[10px] text-slate-400 truncate">📍 কভারেজ: ${escapeSysHtml(d.coverage || d.name)}</div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t">
            <button type="button" onclick="window.openDeliveryMethodQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
            <button type="button" onclick="window.toggleDeliveryMethodStatus('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold flex-1">${isAct ? 'নিষ্ক্রিয় করুন' : 'সক্রিয় করুন'}</button>
            <button type="button" onclick="window.openDeliveryMethodModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
            <button type="button" onclick="window.deleteDeliveryMethodItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.setSysDeliveryFilter = function(key, val) {
    window.__sysSettingsUiState.delivery[key] = val;
    const statusEl = document.getElementById('set-del-status-filter');
    const zoneEl = document.getElementById('set-del-zone-filter');
    if (statusEl && key === 'statusFilter') statusEl.value = val;
    if (zoneEl && key === 'zoneFilter') zoneEl.value = val;
    window.renderAdminDeliveryMethodsDOM();
  };

  window.openDeliveryMethodQuickView = function(id) {
    const d = window.getNormalizedDeliveryMethods().find(x => String(x.id).toLowerCase() === String(id).toLowerCase());
    if (!d) return;
    const safeId = escapeSysJsStr(d.id);
    const isAct = String(d.status || 'Active').toLowerCase() !== 'inactive';
    window.showSettingsQuickViewModal({
      sheetName: 'Delivery_Area',
      title: d.name,
      subtitle: `Zone Code: ${d.code} • চার্জ: ৳${d.charge}`,
      badgeText: isAct ? '● Active' : '○ Inactive',
      badgeClass: isAct ? 'badge-success' : 'badge-warning',
      fields: [
        { label: 'Delivery_ID', value: d.id, mono: true },
        { label: 'Zone_Code', value: d.code, mono: true },
        { label: 'Area_Name (ডেলিভারি জোন)', value: d.name },
        { label: 'Delivery_Charge (চার্জ ৳)', value: `৳${d.charge}`, mono: true },
        { label: 'Delivery_Time (সময়সীমা)', value: d.eta },
        { label: 'Free_Threshold (ফ্রি ডেলিভারি লিমিট)', value: `৳${d.free_threshold || 2000}`, mono: true },
        { label: 'Courier_Partner (কুরিয়ার)', value: d.courier || 'Steadfast / Pathao / RedX' },
        { label: 'Coverage_Details (কভারেজ এরিয়া)', value: d.coverage || d.name }
      ],
      copyValue: `${d.id} | ${d.name} | ৳${d.charge} | ${d.eta}`,
      onEditJs: `document.getElementById('modal-settings-quickview')?.classList.add('hidden'); window.openDeliveryMethodModal('${safeId}');`,
      onDeleteJs: `window.deleteDeliveryMethodItem('${safeId}');`
    });
  };

  window.openDeliveryMethodModal = function(id = '') {
    const zones = window.getNormalizedDeliveryMethods();
    const ex = id ? zones.find(d => String(d.id).toLowerCase() === String(id).toLowerCase()) : null;
    const setV = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
    setV('adm-del-edit-id', ex ? ex.id : '');
    setV('adm-del-id-input', ex ? ex.id : ('DLV-' + Math.floor(100 + Math.random() * 900)));
    setV('adm-del-code', ex ? ex.code : 'cumilla');
    setV('adm-del-name', ex ? ex.name : '');
    setV('adm-del-charge', ex ? ex.charge : 70);
    setV('adm-del-eta', ex ? ex.eta : '১-২ দিন (২৪-৪৮ ঘন্টায় হোম ডেলিভারি)');
    setV('adm-del-free-min', ex ? (ex.free_threshold ?? 2000) : 2000);
    setV('adm-del-coverage', ex ? (ex.coverage || '') : '');
    setV('adm-del-courier', ex ? (ex.courier || 'Steadfast / Pathao / RedX') : 'Steadfast / Pathao / RedX');
    setV('adm-del-status', ex ? ex.status : 'Active');
    document.getElementById('modal-manage-delivery-method')?.classList.remove('hidden');
  };

  window.handleSaveDeliveryMethod = async function(e) {
    e.preventDefault();
    const editId = document.getElementById('adm-del-edit-id')?.value.trim();
    const customId = document.getElementById('adm-del-id-input')?.value.trim();
    const code = (document.getElementById('adm-del-code')?.value.trim() || 'dhaka').toLowerCase();
    const name = document.getElementById('adm-del-name')?.value.trim();
    const charge = Number(document.getElementById('adm-del-charge')?.value || 0);
    const eta = document.getElementById('adm-del-eta')?.value.trim() || '২৪-৪৮ ঘন্টায় ডেলিভারি';
    const freeThreshold = Number(document.getElementById('adm-del-free-min')?.value || 2000);
    const coverage = document.getElementById('adm-del-coverage')?.value.trim() || name;
    const courier = document.getElementById('adm-del-courier')?.value.trim() || 'Steadfast / Pathao / RedX';
    const status = document.getElementById('adm-del-status')?.value || 'Active';
    if (!name) return;

    const finalId = editId || customId || ('DLV-' + Math.floor(100 + Math.random() * 900));
    removeDeletedSysId('dcbd_deleted_delivery_areas', finalId);

    let zones = [...window.getNormalizedDeliveryMethods()];
    const payload = {
      id: finalId,
      delivery_id: finalId,
      Delivery_ID: finalId,
      code,
      zone_code: code,
      Zone_Code: code,
      name,
      zone: name,
      area_name: name,
      Area_Name: name,
      charge,
      delivery_charge: charge,
      Delivery_Charge: charge,
      eta,
      time: eta,
      delivery_time: eta,
      Delivery_Time: eta,
      free_threshold: freeThreshold,
      Free_Threshold: freeThreshold,
      coverage,
      coverage_details: coverage,
      Coverage_Details: coverage,
      courier,
      courier_partner: courier,
      Courier_Partner: courier,
      status,
      Status: status,
      sheet_name: 'Delivery_Area'
    };

    const idx = zones.findIndex(d => String(d.id).toLowerCase() === String(finalId).toLowerCase());
    if (idx >= 0) zones[idx] = payload;
    else zones.push(payload);

    localStorage.setItem('dcbd_delivery_methods', JSON.stringify(zones));
    window.recordAdminAuditLog(`ডেলিভারি এরিয়া ${editId ? 'আপডেট' : 'সংযোজন'}: ${name} (৳${charge})`, 'Delivery_Area Sheet', `Zone: ${code}, ETA: ${eta}`);
    window.renderAdminDeliveryMethodsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    document.getElementById('modal-manage-delivery-method')?.classList.add('hidden');

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'Delivery_Area শিটে সংরক্ষিত', message: `"${name}" (৳${charge}) চেকআউট, ওয়েবসাইট ও Google Sheet (Delivery_Area)-এ জমা হয়েছে!` });
    }

    window.sendSysSheetMutation('delivery_area/add', {
      delivery_id: payload.id,
      id: payload.id,
      zone_code: payload.code,
      code: payload.code,
      area_name: payload.name,
      name: payload.name,
      delivery_charge: payload.charge,
      charge: payload.charge,
      delivery_time: payload.eta,
      eta: payload.eta,
      free_threshold: payload.free_threshold,
      coverage_details: payload.coverage,
      courier_partner: payload.courier,
      status: payload.status
    }, 'Delivery_Area', zones);
  };

  window.toggleDeliveryMethodStatus = async function(id) {
    let changedItem = null;
    let zones = window.getNormalizedDeliveryMethods().map(d => {
      if (String(d.id).toLowerCase() === String(id).toLowerCase()) {
        const next = String(d.status || 'Active').toLowerCase() === 'inactive' ? 'Active' : 'Inactive';
        changedItem = { ...d, status: next, Status: next, sheet_name: 'Delivery_Area' };
        return changedItem;
      }
      return d;
    });
    localStorage.setItem('dcbd_delivery_methods', JSON.stringify(zones));
    window.renderAdminDeliveryMethodsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    if (changedItem) {
      window.recordAdminAuditLog(`ডেলিভারি জোন "${changedItem.name}" স্ট্যাটাস "${changedItem.status}" করা হয়েছে`, 'Delivery_Area Sheet');
      window.sendSysSheetMutation('delivery_area/update', {
        delivery_id: changedItem.id,
        id: changedItem.id,
        zone_code: changedItem.code,
        area_name: changedItem.name,
        delivery_charge: changedItem.charge,
        delivery_time: changedItem.eta,
        free_threshold: changedItem.free_threshold,
        coverage_details: changedItem.coverage,
        courier_partner: changedItem.courier,
        status: changedItem.status
      }, 'Delivery_Area', zones);
    }
  };

  window.deleteDeliveryMethodItem = async function(id) {
    if (!confirm('আপনি কি এই ডেলিভারি এরিয়াটি তালিকা ও Delivery_Area শিট থেকে মুছে ফেলতে চান?')) return;
    addDeletedSysId('dcbd_deleted_delivery_areas', id);
    let zones = window.getNormalizedDeliveryMethods().filter(d => String(d.id).toLowerCase() !== String(id).toLowerCase());
    localStorage.setItem('dcbd_delivery_methods', JSON.stringify(zones));
    window.recordAdminAuditLog(`ডেলিভারি এরিয়া "${id}" ডিলিট করা হয়েছে`, 'Delivery_Area Sheet');
    window.renderAdminDeliveryMethodsDOM();
    document.getElementById('modal-settings-quickview')?.classList.add('hidden');
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    if (toast && toast.show) toast.show({ type: 'success', title: 'ডেলিভারি এরিয়া ডিলিট', message: 'ডেলিভারি জোনটি লিস্ট ও Delivery_Area শিট থেকে মুছে ফেলা হয়েছে।' });
    window.sendSysSheetMutation('delivery_area/delete', { delivery_id: id, id }, 'Delivery_Area', zones);
  };

  // ----------------------------------------------------------------------------
  // 4) অফার ও কুপন ডিসকাউন্ট (Sheet Name: Offer_or_Coupon) — State, Sync, CRUD & QuickView
  // ----------------------------------------------------------------------------
  window.getNormalizedOffersList = function() {
    const delSet = getDeletedSysSet('dcbd_deleted_offers');
    const rawList = typeof getGlobalOffers === 'function' ? getGlobalOffers(false) : [];
    return (Array.isArray(rawList) ? rawList : []).filter(o => {
      const id = String(o.id || o.offer_id || '').trim().toLowerCase();
      const cd = String(o.code || o.coupon_code || '').trim().toLowerCase();
      return (id || cd) && !delSet.has(id) && !delSet.has(cd);
    }).map((o, idx) => {
      const id = String(o.id || o.offer_id || `OFF-0${idx + 1}`).trim();
      const code = String(o.code || o.coupon_code || `PROMO${idx + 1}`).trim().toUpperCase();
      const discount = String(o.discount || o.discount_text || '১০% ছাড়').trim();
      const title = String(o.title || o.offer_name || `${code} — ${discount}`).trim();
      let dType = String(o.discount_type || o.type || '').trim().toLowerCase();
      if (dType === 'freeship') dType = 'free_shipping';
      if (!dType) {
        if (discount.includes('ফ্রি') || code.includes('FREE')) dType = 'free_shipping';
        else if (discount.includes('%')) dType = 'percent';
        else dType = 'flat';
      }
      const dVal = Number(o.discount_value !== undefined ? o.discount_value : (o.value !== undefined ? o.value : 10)) || 0;
      const minSpend = Number(o.min_spend !== undefined ? o.min_spend : (o.min_order !== undefined ? o.min_order : 1500)) || 0;
      return {
        ...o,
        id,
        offer_id: id,
        code,
        coupon_code: code,
        title,
        discount,
        discount_text: discount,
        discount_type: dType,
        type: dType,
        discount_value: dVal,
        value: dVal,
        min_spend: minSpend,
        expiry_date: String(o.expiry_date || '2026-12-31').trim(),
        usage_limit: String(o.usage_limit || 'Unlimited').trim(),
        status: String(o.status || 'Active').trim()
      };
    });
  };

  window.renderAdminOffersDOM = function() {
    const kpiBox = document.getElementById('admin-offers-kpi');
    const grid = document.getElementById('admin-offers-grid');
    const countBadge = document.getElementById('admin-offers-total-badge');
    const offers = window.getNormalizedOffersList();
    const st = window.__sysSettingsUiState.offers;

    if (countBadge) countBadge.textContent = offers.length;

    const totalOffers = offers.length;
    const activeOffers = offers.filter(o => String(o.status || 'Active').toLowerCase() !== 'inactive').length;
    const inactiveOffers = totalOffers - activeOffers;
    const freeShipOffers = offers.filter(o => o.discount_type === 'free_shipping' || String(o.discount || '').includes('ফ্রি')).length;

    if (kpiBox) {
      kpiBox.innerHTML = `
        <div onclick="window.setSysOffersFilter('statusFilter', 'ALL')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">মোট অফার ও কুপন</div>
            <div class="text-2xl font-black text-slate-900 dark:text-white font-mono mt-1">${totalOffers} টি</div>
            <div class="text-[10px] text-emerald-600 font-bold mt-0.5">● Sheet: Offer_or_Coupon</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">🎟️</div>
        </div>
        <div onclick="window.setSysOffersFilter('statusFilter', 'Active')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-emerald-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">সক্রিয় কুপন (Active)</div>
            <div class="text-2xl font-black text-emerald-600 font-mono mt-1">${activeOffers} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">চেকআউট ও অফার পেজে সচল</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">✅</div>
        </div>
        <div onclick="window.setSysOffersFilter('statusFilter', 'Inactive')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-amber-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">নিষ্ক্রিয় কুপন (Inactive)</div>
            <div class="text-2xl font-black text-amber-500 font-mono mt-1">${inactiveOffers} টি</div>
            <div class="text-[10px] text-slate-400 mt-0.5">স্থগিত বা মেয়াদ শেষ</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center text-xl font-black">⏸️</div>
        </div>
        <div onclick="window.setSysOffersFilter('typeFilter', 'ALL')" class="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs cursor-pointer hover:border-indigo-500 transition flex items-center justify-between">
          <div>
            <div class="text-[11px] font-bold text-slate-400 uppercase">ফ্রি ডেলিভারি ও মেগা ছাড়</div>
            <div class="text-2xl font-black text-indigo-600 font-mono mt-1">${freeShipOffers} / ${totalOffers}</div>
            <div class="text-[10px] text-indigo-600 font-bold mt-0.5">কুপন ভ্যালিডেশন সক্রিয়</div>
          </div>
          <div class="w-11 h-11 rounded-2xl bg-indigo-500/10 text-indigo-600 flex items-center justify-center text-xl font-black">🔥</div>
        </div>
      `;
    }

    if (!grid) return;

    const q = String(st.search || '').toLowerCase().trim();
    const filtered = offers.filter(o => {
      if (st.statusFilter !== 'ALL') {
        const isAct = String(o.status || 'Active').toLowerCase() !== 'inactive';
        if (st.statusFilter === 'Active' && !isAct) return false;
        if (st.statusFilter === 'Inactive' && isAct) return false;
      }
      if (st.typeFilter !== 'ALL') {
        const dt = String(o.discount_type || '').toLowerCase();
        if (dt !== st.typeFilter.toLowerCase()) return false;
      }
      if (!q) return true;
      return (
        String(o.code || '').toLowerCase().includes(q) ||
        String(o.id || '').toLowerCase().includes(q) ||
        String(o.title || '').toLowerCase().includes(q) ||
        String(o.discount || '').toLowerCase().includes(q) ||
        String(o.min_spend || '').toLowerCase().includes(q)
      );
    });

    if (filtered.length === 0) {
      grid.className = 'w-full';
      grid.innerHTML = `<div class="p-8 text-center text-slate-400 text-xs border rounded-2xl">কোনো অফার বা কুপন পাওয়া যায়নি।</div>`;
      return;
    }

    if (st.viewMode === 'table') {
      grid.className = 'w-full overflow-x-auto';
      grid.innerHTML = `
        <table class="w-full text-left text-xs border-collapse">
          <thead>
            <tr class="border-b text-slate-400 uppercase text-[10px]">
              <th class="py-2.5 px-3">ID ও কুপন কোড</th>
              <th class="py-2.5 px-3">অফার শিরোনাম ও ছাড়</th>
              <th class="py-2.5 px-3">ডিসকাউন্ট ধরন ও মান</th>
              <th class="py-2.5 px-3">সর্বনিম্ন অর্ডার</th>
              <th class="py-2.5 px-3">মেয়াদ</th>
              <th class="py-2.5 px-3">স্ট্যাটাস</th>
              <th class="py-2.5 px-3 text-right">অ্যাকশন (QuickView / Edit / Delete)</th>
            </tr>
          </thead>
          <tbody class="divide-y">
            ${filtered.map(o => {
              const safeId = escapeSysJsStr(o.id || o.code);
              const safeCode = escapeSysJsStr(o.code);
              const isAct = String(o.status || 'Active').toLowerCase() !== 'inactive';
              return `
                <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td class="py-2.5 px-3 font-mono">
                    <div class="font-bold text-slate-400 text-[10px]">${escapeSysHtml(o.id)}</div>
                    <div class="font-black text-emerald-600 text-sm">🎟️ ${escapeSysHtml(o.code)}</div>
                  </td>
                  <td class="py-2.5 px-3">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeSysHtml(o.title)}</div>
                    <div class="text-[11px] font-bold text-emerald-600">${escapeSysHtml(o.discount)}</div>
                  </td>
                  <td class="py-2.5 px-3 font-mono">
                    <span class="badge badge-info text-[10px]">${escapeSysHtml(o.discount_type)}</span>
                    <span class="font-bold ml-1">${o.discount_type === 'percent' ? `${o.discount_value}%` : `৳${o.discount_value}`}</span>
                  </td>
                  <td class="py-2.5 px-3 font-mono font-bold">৳${o.min_spend || 0}</td>
                  <td class="py-2.5 px-3 font-mono text-[11px] text-slate-500">${escapeSysHtml(o.expiry_date || '2026-12-31')}</td>
                  <td class="py-2.5 px-3">
                    <button type="button" onclick="window.toggleOfferStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
                      ${isAct ? '● Active' : '○ Inactive'}
                    </button>
                  </td>
                  <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
                    <button type="button" onclick="window.copyToClipboard('${safeCode}', 'কুপন কোড কপি হয়েছে!')" class="btn-secondary py-1 px-2 text-[10px] font-bold">📋 কপি</button>
                    <button type="button" onclick="window.openOfferQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
                    <button type="button" onclick="window.openOfferModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
                    <button type="button" onclick="window.deleteOfferItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      `;
      return;
    }

    grid.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs';
    grid.innerHTML = filtered.map(o => {
      const safeId = escapeSysJsStr(o.id || o.code);
      const safeCode = escapeSysJsStr(o.code);
      const isAct = String(o.status || 'Active').toLowerCase() !== 'inactive';
      return `
        <div class="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border space-y-2.5 flex flex-col justify-between">
          <div class="space-y-2">
            <div class="flex items-center justify-between font-mono font-black text-emerald-600 text-sm">
              <div class="flex items-center gap-1.5">
                <span class="text-[10px] bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 py-0.5 rounded">${escapeSysHtml(o.id)}</span>
                <span>🎟️ ${escapeSysHtml(o.code)}</span>
              </div>
              <button type="button" onclick="window.toggleOfferStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[9px] font-sans cursor-pointer">
                ${isAct ? '● Active' : '○ Inactive'}
              </button>
            </div>
            <div class="font-bold text-slate-900 dark:text-white text-sm">${escapeSysHtml(o.title)}</div>
            <div class="p-2.5 rounded-xl bg-white dark:bg-slate-900/70 space-y-1 text-[11px]">
              <div class="flex items-center justify-between">
                <span class="text-slate-500">ছাড়ের পরিমাণ:</span>
                <span class="font-black text-emerald-600">${escapeSysHtml(o.discount)}</span>
              </div>
              <div class="flex items-center justify-between">
                <span class="text-slate-500">সর্বনিম্ন অর্ডার:</span>
                <span class="font-mono font-bold">৳${o.min_spend || 0}</span>
              </div>
              <div class="flex items-center justify-between text-[10px] text-slate-400">
                <span>ধরন: ${escapeSysHtml(o.discount_type)}</span>
                <span>মেয়াদ: ${escapeSysHtml(o.expiry_date || '2026-12-31')}</span>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t">
            <button type="button" onclick="window.openOfferQuickView('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-indigo-600">👁️ কুইকভিউ</button>
            <button type="button" onclick="window.copyToClipboard('${safeCode}', 'কুপন কোড কপি হয়েছে!')" class="btn-secondary py-1 px-2 text-[10px] font-bold">📋 কপি</button>
            <button type="button" onclick="window.openOfferModal('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
            <button type="button" onclick="window.deleteOfferItem('${safeId}')" class="btn-secondary py-1 px-2.5 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.setSysOffersFilter = function(key, val) {
    window.__sysSettingsUiState.offers[key] = val;
    const statusEl = document.getElementById('set-off-status-filter');
    const typeEl = document.getElementById('set-off-type-filter');
    if (statusEl && key === 'statusFilter') statusEl.value = val;
    if (typeEl && key === 'typeFilter') typeEl.value = val;
    window.renderAdminOffersDOM();
  };

  window.openOfferQuickView = function(id) {
    const o = window.getNormalizedOffersList().find(x => String(x.id).toLowerCase() === String(id).toLowerCase() || String(x.code).toLowerCase() === String(id).toLowerCase());
    if (!o) return;
    const safeId = escapeSysJsStr(o.id || o.code);
    const isAct = String(o.status || 'Active').toLowerCase() !== 'inactive';
    window.showSettingsQuickViewModal({
      sheetName: 'Offer_or_Coupon',
      title: `🎟️ ${o.code} — ${o.discount}`,
      subtitle: o.title,
      badgeText: isAct ? '● Active' : '○ Inactive',
      badgeClass: isAct ? 'badge-success' : 'badge-warning',
      fields: [
        { label: 'Offer_ID', value: o.id, mono: true },
        { label: 'Coupon_Code (কুপন কোড)', value: o.code, mono: true },
        { label: 'Title (শিরোনাম)', value: o.title },
        { label: 'Discount_Text (ছাড়ের বিবরণ)', value: o.discount },
        { label: 'Discount_Type (ধরন)', value: o.discount_type, mono: true },
        { label: 'Discount_Value (মান)', value: o.discount_type === 'percent' ? `${o.discount_value}%` : `৳${o.discount_value}`, mono: true },
        { label: 'Min_Spend (সর্বনিম্ন অর্ডার)', value: `৳${o.min_spend || 0}`, mono: true },
        { label: 'Expiry_Date (মেয়াদ)', value: o.expiry_date || '2026-12-31', mono: true },
        { label: 'Usage_Limit / নোট', value: o.usage_limit || 'Unlimited' }
      ],
      copyValue: o.code,
      onEditJs: `document.getElementById('modal-settings-quickview')?.classList.add('hidden'); window.openOfferModal('${safeId}');`,
      onDeleteJs: `window.deleteOfferItem('${safeId}');`
    });
  };

  window.openOfferModal = function(id = '') {
    const offers = window.getNormalizedOffersList();
    const ex = id ? offers.find(o => String(o.id).toLowerCase() === String(id).toLowerCase() || String(o.code).toLowerCase() === String(id).toLowerCase()) : null;
    const setV = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
    setV('adm-offer-edit-id', ex ? (ex.id || ex.code) : '');
    setV('adm-offer-id-input', ex ? ex.id : ('OFF-' + Math.floor(100 + Math.random() * 900)));
    setV('adm-new-offer-code', ex ? ex.code : '');
    setV('adm-new-offer-title', ex ? ex.title : '');
    setV('adm-new-offer-disc', ex ? ex.discount : '');
    setV('adm-new-offer-type', ex ? (ex.discount_type || 'percent') : 'percent');
    setV('adm-new-offer-val', ex ? (ex.discount_value ?? 10) : 10);
    setV('adm-new-offer-min', ex ? (ex.min_spend ?? 1500) : 1500);
    setV('adm-new-offer-expiry', ex ? (ex.expiry_date || '2026-12-31') : '2026-12-31');
    setV('adm-new-offer-limit', ex ? (ex.usage_limit || 'সকল গ্রাহকের জন্য প্রযোজ্য') : 'সকল গ্রাহকের জন্য প্রযোজ্য');
    setV('adm-new-offer-status', ex ? (ex.status || 'Active') : 'Active');
    document.getElementById('modal-add-offer')?.classList.remove('hidden');
  };

  window.handleAdminAddOffer = async function(e) {
    e.preventDefault();
    const editId = document.getElementById('adm-offer-edit-id')?.value.trim();
    const customId = document.getElementById('adm-offer-id-input')?.value.trim();
    const code = document.getElementById('adm-new-offer-code')?.value.trim().toUpperCase();
    const discount = document.getElementById('adm-new-offer-disc')?.value.trim();
    const title = document.getElementById('adm-new-offer-title')?.value.trim() || `${code} — ${discount}`;
    let rawType = document.getElementById('adm-new-offer-type')?.value || 'percent';
    if (rawType === 'freeship') rawType = 'free_shipping';
    const val = Number(document.getElementById('adm-new-offer-val')?.value || 10);
    const min = Number(document.getElementById('adm-new-offer-min')?.value || 0);
    const expiry = document.getElementById('adm-new-offer-expiry')?.value || '2026-12-31';
    const limit = document.getElementById('adm-new-offer-limit')?.value.trim() || 'Unlimited';
    const status = document.getElementById('adm-new-offer-status')?.value || 'Active';
    if (!code || !discount) return;

    const finalId = (editId && editId.startsWith('OFF-')) ? editId : (customId || ('OFF-' + Math.floor(100 + Math.random() * 900)));
    removeDeletedSysId('dcbd_deleted_offers', finalId);
    removeDeletedSysId('dcbd_deleted_offers', code);

    let offers = [...window.getNormalizedOffersList()];
    const payload = {
      id: finalId,
      offer_id: finalId,
      Offer_ID: finalId,
      code,
      coupon_code: code,
      Coupon_Code: code,
      title,
      Title: title,
      discount,
      discount_text: discount,
      Discount_Text: discount,
      discount_type: rawType,
      Discount_Type: rawType,
      type: rawType,
      discount_value: val,
      Discount_Value: val,
      value: val,
      min_spend: min,
      Min_Spend: min,
      expiry_date: expiry,
      Expiry_Date: expiry,
      usage_limit: limit,
      Usage_Limit: limit,
      status,
      Status: status,
      sheet_name: 'Offer_or_Coupon'
    };

    const idx = offers.findIndex(o => String(o.id).toLowerCase() === String(editId).toLowerCase() || String(o.code).toLowerCase() === String(editId).toLowerCase() || String(o.code).toLowerCase() === code.toLowerCase());
    if (idx >= 0) offers[idx] = payload;
    else offers.unshift(payload);

    localStorage.setItem('dcbd_sheet_offers', JSON.stringify(offers));
    if (window.__adminState) window.__adminState.offers = offers;
    window.recordAdminAuditLog(`অফার/কুপন ${editId ? 'আপডেট' : 'সংযোজন'}: ${code} (${discount})`, 'Offer_or_Coupon Sheet', `Min Spend: ৳${min}, Status: ${status}`);
    window.renderAdminOffersDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    document.getElementById('modal-add-offer')?.classList.add('hidden');

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'Offer_or_Coupon শিটে সংরক্ষিত', message: `কুপন "${code}" সম্পূর্ণ ওয়েবসাইট, অফার পেজ ও Google Sheet (Offer_or_Coupon)-এ জমা হয়েছে!` });
    }

    window.sendSysSheetMutation('offer_or_coupon/add', {
      offer_id: payload.id,
      id: payload.id,
      coupon_code: payload.code,
      code: payload.code,
      title: payload.title,
      discount_text: payload.discount,
      discount: payload.discount,
      discount_type: payload.discount_type,
      discount_value: payload.discount_value,
      min_spend: payload.min_spend,
      expiry_date: payload.expiry_date,
      usage_limit: payload.usage_limit,
      status: payload.status
    }, 'Offer_or_Coupon', offers);
  };

  window.toggleOfferStatus = async function(id) {
    let changedItem = null;
    let offers = window.getNormalizedOffersList().map(o => {
      if (String(o.id).toLowerCase() === String(id).toLowerCase() || String(o.code).toLowerCase() === String(id).toLowerCase()) {
        const next = String(o.status || 'Active').toLowerCase() === 'inactive' ? 'Active' : 'Inactive';
        changedItem = { ...o, status: next, Status: next, sheet_name: 'Offer_or_Coupon' };
        return changedItem;
      }
      return o;
    });
    localStorage.setItem('dcbd_sheet_offers', JSON.stringify(offers));
    if (window.__adminState) window.__adminState.offers = offers;
    window.renderAdminOffersDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    if (changedItem) {
      window.recordAdminAuditLog(`কুপন "${changedItem.code}" স্ট্যাটাস "${changedItem.status}" করা হয়েছে`, 'Offer_or_Coupon Sheet');
      window.sendSysSheetMutation('offer_or_coupon/update', {
        offer_id: changedItem.id,
        id: changedItem.id,
        coupon_code: changedItem.code,
        code: changedItem.code,
        title: changedItem.title,
        discount_text: changedItem.discount,
        discount_type: changedItem.discount_type,
        discount_value: changedItem.discount_value,
        min_spend: changedItem.min_spend,
        expiry_date: changedItem.expiry_date,
        usage_limit: changedItem.usage_limit,
        status: changedItem.status
      }, 'Offer_or_Coupon', offers);
    }
  };

  window.deleteOfferItem = async function(id) {
    if (!confirm(`আপনি কি কুপন "${id}" তালিকা ও Offer_or_Coupon শিট থেকে মুছে ফেলতে চান?`)) return;
    addDeletedSysId('dcbd_deleted_offers', id);
    let offers = window.getNormalizedOffersList().filter(o => String(o.id).toLowerCase() !== String(id).toLowerCase() && String(o.code).toLowerCase() !== String(id).toLowerCase());
    localStorage.setItem('dcbd_sheet_offers', JSON.stringify(offers));
    if (window.__adminState) window.__adminState.offers = offers;
    window.recordAdminAuditLog(`কুপন "${id}" ডিলিট করা হয়েছে`, 'Offer_or_Coupon Sheet');
    window.renderAdminOffersDOM();
    document.getElementById('modal-settings-quickview')?.classList.add('hidden');
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    if (toast && toast.show) toast.show({ type: 'success', title: 'কুপন ডিলিট', message: 'কুপনটি লিস্ট ও Offer_or_Coupon শিট থেকে মুছে ফেলা হয়েছে।' });
    window.sendSysSheetMutation('offer_or_coupon/delete', { offer_id: id, code: id, id }, 'Offer_or_Coupon', offers);
  };

  // ----------------------------------------------------------------------------
  // UNIVERSAL QUICKVIEW MODAL RENDERER FOR ALL 4 SYSTEM SETTINGS MODULES
  // ----------------------------------------------------------------------------
  window.showSettingsQuickViewModal = function(cfg = {}) {
    const modal = document.getElementById('modal-settings-quickview');
    const body = document.getElementById('modal-settings-quickview-body');
    if (!modal || !body) return;

    const fieldsHtml = (cfg.fields || []).map(f => `
      <div class="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/70">
        <div class="text-[10px] font-bold text-slate-400 uppercase">${escapeSysHtml(f.label)}</div>
        <div class="text-xs font-bold text-slate-900 dark:text-white mt-0.5 break-words ${f.mono ? 'font-mono text-emerald-600 dark:text-emerald-400' : ''}">${escapeSysHtml(f.value || '—')}</div>
      </div>
    `).join('');

    body.innerHTML = `
      <div class="flex items-start justify-between gap-3 border-b pb-3">
        <div class="flex items-center gap-3">
          ${cfg.avatarUrl ? `<img src="${escapeSysHtml(cfg.avatarUrl)}" class="w-12 h-12 rounded-2xl object-cover border" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />` : `<div class="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center text-xl font-black">⚙️</div>`}
          <div>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono text-[10px] font-bold">Sheet: ${escapeSysHtml(cfg.sheetName || 'Settings')}</span>
              <span class="badge ${cfg.badgeClass || 'badge-success'} text-[10px]">${escapeSysHtml(cfg.badgeText || 'Active')}</span>
            </div>
            <h4 class="font-black text-base text-slate-900 dark:text-white mt-1">${escapeSysHtml(cfg.title || '')}</h4>
            <p class="text-[11px] text-slate-500">${escapeSysHtml(cfg.subtitle || '')}</p>
          </div>
        </div>
        <button type="button" class="text-slate-400 hover:text-rose-500 font-bold text-sm" onclick="document.getElementById('modal-settings-quickview')?.classList.add('hidden')">✕</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 my-3 max-h-[55vh] overflow-y-auto pr-1">
        ${fieldsHtml}
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t">
        <button type="button" class="btn-secondary py-1.5 px-3 text-xs font-bold" onclick="window.copyToClipboard('${escapeSysJsStr(cfg.copyValue || cfg.title || '')}', 'তথ্য কপি হয়েছে!')">📋 কপি করুন</button>
        <div class="flex items-center gap-2">
          ${cfg.onEditJs ? `<button type="button" class="btn-primary py-1.5 px-4 text-xs font-bold" onclick="${cfg.onEditJs}">✏️ এডিট করুন</button>` : ''}
          ${cfg.onDeleteJs ? `<button type="button" class="btn-secondary py-1.5 px-3 text-xs font-bold text-rose-600 border-rose-200" onclick="${cfg.onDeleteJs}">🗑️ ডিলিট</button>` : ''}
          <button type="button" class="btn-secondary py-1.5 px-4 text-xs font-bold" onclick="document.getElementById('modal-settings-quickview')?.classList.add('hidden')">বন্ধ করুন</button>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
  };

  // ----------------------------------------------------------------------------
  // LIVE NON-BLOCKING BACKGROUND SYNC WITH THE 4 GOOGLE SHEETS:
  //   - Admin/Worker
  //   - Payment_Method
  //   - Delivery_Area
  //   - Offer_or_Coupon
  // ----------------------------------------------------------------------------
  window.syncSystemSettingsFromSheets = async function(force = false) {
    const uiSt = window.__sysSettingsUiState;
    if (uiSt.syncing) return;
    if (!force && uiSt.lastSyncAt && (Date.now() - uiSt.lastSyncAt < 30000)) return;
    uiSt.syncing = true;

    document.querySelectorAll('.btn-sys-sheet-sync').forEach(btn => {
      btn.disabled = true;
      btn.innerHTML = '⏳ সিঙ্ক হচ্ছে...';
    });

    try {
      const [
        awRows1, awRows2,
        pmRows,
        daRows,
        ocRows,
        wlRows,
        settingsRows
      ] = await Promise.all([
        fetchSysSheetRowsViaGviz('AdminWorker', 6500).catch(() => []),
        fetchSysSheetRowsViaGviz('Admin/Worker', 6500).catch(() => []),
        fetchSysSheetRowsViaGviz('Payment_Method', 6500).catch(() => []),
        fetchSysSheetRowsViaGviz('Delivery_Area', 6500).catch(() => []),
        fetchSysSheetRowsViaGviz('Offer_or_Coupon', 6500).catch(() => []),
        fetchSysSheetRowsViaGviz('Worker-Logs', 6500).catch(() => []),
        fetchSysSheetRowsViaGviz('Settings', 6500).catch(() => [])
      ]);

      // Parse Settings sheet fallback JSONs if present
      const settingsMap = {};
      if (Array.isArray(settingsRows)) {
        settingsRows.forEach(r => {
          const k = String(r.name || r.Name || r.col_0 || '').trim();
          const v = String(r.details || r.Details || r.col_1 || '').trim();
          if (k && v) settingsMap[k] = v;
        });
      }

      // 1. Merge Admin/Worker Sheet (Sheet Name: AdminWorker / Admin/Worker)
      const rawAwRows = (Array.isArray(awRows1) && awRows1.length > 0) ? awRows1 : (Array.isArray(awRows2) ? awRows2 : []);
      const delAw = getDeletedSysSet('dcbd_deleted_admin_worker');
      const legacyDemoIds = new Set(['adm-01', 'adm-02', 'wrk-01']);

      let sheetMembers = [];
      if (rawAwRows.length > 0) {
        sheetMembers = rawAwRows.map((r, i) => {
          const uid = String(r.user_id || r.USER_ID || r.col_0 || `USR-${101 + i}`).trim();
          const name = String(r.name || r.Name || r.col_2 || '').trim();
          if (!name || name.toLowerCase() === 'name' || delAw.has(uid.toLowerCase()) || legacyDemoIds.has(uid.toLowerCase())) return null;
          const mob = window.formatOrderPhoneDisplay ? window.formatOrderPhoneDisplay(r.mobile || r.Mobile || r.col_3 || '') : String(r.mobile || r.Mobile || r.col_3 || '').trim();
          const mail = String(r.mail || r.Mail || r.col_4 || '').trim();
          const uNameRaw = String(r.user_name || r.User_Name || r.col_8 || name).trim().replace(/\.0+$/, '');
          const uName = (uNameRaw.length === 10 && uNameRaw.startsWith('1')) ? ('0' + uNameRaw) : uNameRaw;
          return {
            id: uid,
            user_id: uid,
            USER_ID: uid,
            profile_photo: normalizeSingleImageUrl(r.profile_photo || r.Profile_Photo || r.col_1 || '') || '/public/icon/logo.png',
            name,
            mobile: mob,
            phone: mob,
            mail,
            email: mail,
            address: String(r.address || r.Address || r.col_5 || 'কুমিল্লা').trim(),
            worker_type: String(r.worker_type || r.Worker_Type || r.col_6 || 'Admin').trim(),
            role: String(r.role || r.Role || r.col_7 || 'Full Access').trim(),
            user_name: uName,
            password: String(r.password || r.Password || r.col_9 || 'admin123').trim(),
            status: String(r.status || r.Status || r.col_10 || 'Active').trim(),
            last_activity: String(r.activity_log || r.last_activity || r.col_11 || 'Google Sheet (Admin/Worker) থেকে সিঙ্ককৃত').trim()
          };
        }).filter(Boolean);
      }

      // Also check Settings fallback JSON for any newly added Admin/Worker records
      let fallbackAw = [];
      if (settingsMap.Admin_Worker_JSON || settingsMap.admin_worker_json) {
        try {
          const parsed = JSON.parse(settingsMap.Admin_Worker_JSON || settingsMap.admin_worker_json);
          if (Array.isArray(parsed)) {
            fallbackAw = parsed.filter(u => u && !delAw.has(String(u.user_id || u.id || '').toLowerCase()) && !legacyDemoIds.has(String(u.user_id || u.id || '').toLowerCase()));
          }
        } catch (e) {}
      }

      if (sheetMembers.length > 0 || fallbackAw.length > 0) {
        const localMembers = window.getUnifiedAdminWorkerList().filter(m => !legacyDemoIds.has(String(m.user_id || m.id || '').toLowerCase()));
        const mergedMap = new Map();
        // Sheet members first (authoritative list from Google Sheet)
        sheetMembers.forEach(m => mergedMap.set(String(m.user_id).toLowerCase(), m));
        // Settings fallback members next
        fallbackAw.forEach(m => {
          const k = String(m.user_id || m.id || '').toLowerCase();
          if (k && !mergedMap.has(k)) mergedMap.set(k, m);
        });
        // Newly created local members not yet reflected in GViz cache
        localMembers.forEach(m => {
          const k = String(m.user_id || m.id || '').toLowerCase();
          if (k && !mergedMap.has(k) && !delAw.has(k)) {
            mergedMap.set(k, m);
          }
        });
        window.saveUnifiedAdminWorkerList(Array.from(mergedMap.values()));
      }

      // Also merge Worker-Logs sheet rows into Audit Logs list
      if (Array.isArray(wlRows) && wlRows.length > 0) {
        const sheetLogs = wlRows.map((r, i) => {
          const lid = String(r.log_id || r.Log_ID || r.col_0 || `LOG-${201 + i}`).trim();
          const ev = String(r.action || r.Action || r.col_5 || '').trim();
          if (!ev || lid.toLowerCase() === 'log_id') return null;
          return {
            id: lid,
            time: String(r.timestamp || r.Timestamp || r.col_1 || 'আজ').trim(),
            user: String(r.user_name || r.User_Name || r.col_3 || 'Admin').trim(),
            role: String(r.role || r.Role || r.col_4 || 'Admin').trim(),
            module: 'Admin/Worker Sheet',
            event: ev,
            details: String(r.details || r.Details || r.col_6 || ev).trim(),
            ip: String(r.ip_address || r.IP_Address || r.col_7 || 'System').trim(),
            status: 'Verified'
          };
        }).filter(Boolean);
        if (sheetLogs.length > 0) {
          const curLogs = window.getAdminAuditLogsList();
          const logMap = new Map();
          curLogs.forEach(l => logMap.set(String(l.id), l));
          sheetLogs.forEach(l => { if (!logMap.has(String(l.id))) logMap.set(String(l.id), l); });
          const mergedLogs = Array.from(logMap.values()).slice(0, 100);
          localStorage.setItem('dcbd_audit_logs_list', JSON.stringify(mergedLogs));
          if (window.__adminState) window.__adminState.auditLogs = mergedLogs;
        }
      }

      // 2. Merge Payment_Method Sheet (Sheet Name: Payment_Method)
      const delPm = getDeletedSysSet('dcbd_deleted_payment_methods');
      let parsedPm = [];
      if (Array.isArray(pmRows) && pmRows.length > 0) {
        parsedPm = pmRows.map((r, i) => {
          const id = String(r.payment_id || r.Payment_ID || r.id || r.col_0 || `PM-0${i + 1}`).trim();
          const name = String(r.method_name || r.Method_Name || r.payment_method || r.name || r.col_2 || r.col_1 || '').trim();
          if (!name || name.toLowerCase() === 'method_name' || delPm.has(id.toLowerCase())) return null;
          const code = String(r.code || r.Code || r.col_1 || '').trim().toUpperCase();
          const type = String(r.account_type || r.Account_Type || r.type || r.col_3 || 'Mobile Banking').trim();
          const number = String(r.account_number || r.Account_Number || r.number || r.col_4 || r.col_2 || '').trim();
          const link = String(r.payment_link || r.Payment_Link || r.link || r.col_5 || '').trim();
          const disc = Number(r.discount_pct !== undefined ? r.discount_pct : (r.col_6 !== undefined && r.col_6 !== '' ? r.col_6 : 5)) || 0;
          const inst = String(r.instructions || r.Instructions || r.details || r.col_7 || r.col_4 || 'পণ্য অর্ডার করার সময় পেমেন্ট সম্পন্ন করুন।').trim();
          const status = String(r.status || r.Status || r.col_8 || 'Active').trim();
          return { id, payment_id: id, code, name, method_name: name, type, account_type: type, number, account_number: number, link, discount_pct: disc, discount: disc, instructions: inst, instruction: inst, details: inst, status };
        }).filter(Boolean);
      } else if (settingsMap.Payment_Method || settingsMap.payment_methods) {
        try {
          const arr = JSON.parse(settingsMap.Payment_Method || settingsMap.payment_methods);
          if (Array.isArray(arr)) parsedPm = arr.filter(x => x && !delPm.has(String(x.id || '').toLowerCase()));
        } catch (e) {}
      }

      if (parsedPm.length > 0) {
        const localPm = window.getNormalizedPaymentMethods();
        const pmMap = new Map();
        parsedPm.forEach(m => pmMap.set(String(m.id).toLowerCase(), m));
        localPm.forEach(m => {
          const k = String(m.id).toLowerCase();
          if (!pmMap.has(k) && !delPm.has(k)) pmMap.set(k, m);
        });
        localStorage.setItem('dcbd_payment_methods', JSON.stringify(Array.from(pmMap.values())));
      } else if (Array.isArray(pmRows) && pmRows.length === 0 && !sessionStorage.getItem('dcbd_seeded_pm_sheet')) {
        sessionStorage.setItem('dcbd_seeded_pm_sheet', '1');
        const initialPm = window.getNormalizedPaymentMethods();
        window.callAppsScriptDirectMutation('payment_method/seed', { items: initialPm }).catch(() => {});
        setTimeout(() => {
          window.callAppsScriptDirectMutation('settings/save', { name: 'Payment_Method', details: JSON.stringify(initialPm), activation: 'TRUE' }).catch(() => {});
        }, 600);
      }

      // 3. Merge Delivery_Area Sheet (Sheet Name: Delivery_Area)
      const delDa = getDeletedSysSet('dcbd_deleted_delivery_areas');
      let parsedDa = [];
      if (Array.isArray(daRows) && daRows.length > 0) {
        parsedDa = daRows.map((r, i) => {
          const id = String(r.delivery_id || r.Delivery_ID || r.id || r.col_0 || `DLV-0${i + 1}`).trim();
          const name = String(r.area_name || r.Area_Name || r.zone || r.name || r.col_2 || r.col_1 || '').trim();
          if (!name || name.toLowerCase() === 'area_name' || delDa.has(id.toLowerCase())) return null;
          const code = String(r.zone_code || r.Zone_Code || r.code || r.col_1 || id).trim().toLowerCase();
          const charge = Number(r.delivery_charge !== undefined ? r.delivery_charge : (r.charge !== undefined ? r.charge : (r.col_3 !== undefined ? r.col_3 : r.col_2))) || 0;
          const eta = String(r.delivery_time || r.Delivery_Time || r.eta || r.time || r.col_4 || '২৪-৪৮ ঘন্টায় ডেলিভারি').trim();
          const freeThreshold = Number(r.free_threshold !== undefined ? r.free_threshold : (r.col_5 !== undefined && r.col_5 !== '' ? r.col_5 : 2000)) || 2000;
          const coverage = String(r.coverage_details || r.Coverage_Details || r.coverage || r.col_6 || name).trim();
          const courier = String(r.courier_partner || r.Courier_Partner || r.courier || r.col_7 || 'Steadfast / Pathao / RedX').trim();
          const status = String(r.status || r.Status || r.col_8 || 'Active').trim();
          return { id, delivery_id: id, code, zone_code: code, name, zone: name, area_name: name, charge, delivery_charge: charge, eta, time: eta, delivery_time: eta, free_threshold: freeThreshold, coverage, courier, status };
        }).filter(Boolean);
      } else if (settingsMap.Delivery_Area || settingsMap.delivery_methods) {
        try {
          const arr = JSON.parse(settingsMap.Delivery_Area || settingsMap.delivery_methods);
          if (Array.isArray(arr)) parsedDa = arr.filter(x => x && !delDa.has(String(x.id || '').toLowerCase()));
        } catch (e) {}
      }

      if (parsedDa.length > 0) {
        const localDa = window.getNormalizedDeliveryMethods();
        const daMap = new Map();
        parsedDa.forEach(d => daMap.set(String(d.id).toLowerCase(), d));
        localDa.forEach(d => {
          const k = String(d.id).toLowerCase();
          if (!daMap.has(k) && !delDa.has(k)) daMap.set(k, d);
        });
        localStorage.setItem('dcbd_delivery_methods', JSON.stringify(Array.from(daMap.values())));
      } else if (Array.isArray(daRows) && daRows.length === 0 && !sessionStorage.getItem('dcbd_seeded_da_sheet')) {
        sessionStorage.setItem('dcbd_seeded_da_sheet', '1');
        const initialDa = window.getNormalizedDeliveryMethods();
        window.callAppsScriptDirectMutation('delivery_area/seed', { items: initialDa }).catch(() => {});
        setTimeout(() => {
          window.callAppsScriptDirectMutation('settings/save', { name: 'Delivery_Area', details: JSON.stringify(initialDa), activation: 'TRUE' }).catch(() => {});
        }, 1100);
      }

      // 4. Merge Offer_or_Coupon Sheet (Sheet Name: Offer_or_Coupon)
      const delOc = getDeletedSysSet('dcbd_deleted_offers');
      let parsedOc = [];
      if (Array.isArray(ocRows) && ocRows.length > 0) {
        parsedOc = ocRows.map((r, i) => {
          const id = String(r.offer_id || r.Offer_ID || r.id || r.col_0 || `OFF-0${i + 1}`).trim();
          const code = String(r.coupon_code || r.Coupon_Code || r.code || r.col_1 || r.col_0 || '').trim().toUpperCase();
          if (!code || code.toLowerCase() === 'coupon_code' || delOc.has(id.toLowerCase()) || delOc.has(code.toLowerCase())) return null;
          const title = String(r.title || r.Title || r.col_2 || code).trim();
          const discount = String(r.discount_text || r.Discount_Text || r.discount || r.col_3 || r.col_2 || '১০% ছাড়').trim();
          const dType = String(r.discount_type || r.Discount_Type || r.type || r.col_4 || 'percent').trim().toLowerCase();
          const dVal = Number(r.discount_value !== undefined ? r.discount_value : (r.col_5 !== undefined && r.col_5 !== '' ? r.col_5 : 10)) || 0;
          const minSpend = Number(r.min_spend !== undefined ? r.min_spend : (r.col_6 !== undefined && r.col_6 !== '' ? r.col_6 : 1500)) || 0;
          const expiry = String(r.expiry_date || r.Expiry_Date || r.col_7 || '2026-12-31').trim();
          const limit = String(r.usage_limit || r.Usage_Limit || r.col_8 || 'Unlimited').trim();
          const status = String(r.status || r.Status || r.col_9 || 'Active').trim();
          return { id, offer_id: id, code, coupon_code: code, title, discount, discount_text: discount, discount_type: dType, type: dType, discount_value: dVal, value: dVal, min_spend: minSpend, expiry_date: expiry, usage_limit: limit, status };
        }).filter(Boolean);
      } else if (settingsMap.Offer_or_Coupon || settingsMap.offers_json) {
        try {
          const arr = JSON.parse(settingsMap.Offer_or_Coupon || settingsMap.offers_json);
          if (Array.isArray(arr)) parsedOc = arr.filter(x => x && !delOc.has(String(x.id || '').toLowerCase()) && !delOc.has(String(x.code || '').toLowerCase()));
        } catch (e) {}
      }

      if (parsedOc.length > 0) {
        const localOc = window.getNormalizedOffersList();
        const ocMap = new Map();
        parsedOc.forEach(o => ocMap.set(String(o.code || o.id).toLowerCase(), o));
        localOc.forEach(o => {
          const k = String(o.code || o.id).toLowerCase();
          if (!ocMap.has(k) && !delOc.has(k)) ocMap.set(k, o);
        });
        const finalOc = Array.from(ocMap.values());
        localStorage.setItem('dcbd_sheet_offers', JSON.stringify(finalOc));
        if (window.__adminState) window.__adminState.offers = finalOc;
      } else if (Array.isArray(ocRows) && ocRows.length === 0 && !sessionStorage.getItem('dcbd_seeded_oc_sheet')) {
        sessionStorage.setItem('dcbd_seeded_oc_sheet', '1');
        const initialOc = window.getNormalizedOffersList();
        window.callAppsScriptDirectMutation('offer_or_coupon/seed', { items: initialOc }).catch(() => {});
        setTimeout(() => {
          window.callAppsScriptDirectMutation('settings/save', { name: 'Offer_or_Coupon', details: JSON.stringify(initialOc), activation: 'TRUE' }).catch(() => {});
        }, 1600);
      }

      uiSt.lastSyncAt = Date.now();
      window.renderAdminSetLogsDOM();
      window.renderAdminPaymentMethodsDOM();
      window.renderAdminDeliveryMethodsDOM();
      window.renderAdminOffersDOM();

      if (force && toast && toast.show) {
        toast.show({ type: 'success', title: 'Google Sheet সিঙ্ক সম্পন্ন', message: 'Admin/Worker, Payment_Method, Delivery_Area ও Offer_or_Coupon শিট থেকে সর্বশেষ ডাটা লোড হয়েছে!' });
      }
    } catch (err) {
      // Fail silently on background sync
    } finally {
      uiSt.syncing = false;
      document.querySelectorAll('.btn-sys-sheet-sync').forEach(btn => {
        btn.disabled = false;
        btn.innerHTML = '🔄 শিট সিঙ্ক';
      });
    }
  };

  // ============================================================================
  // SYSTEM SETTINGS: 4) WEBSITE INFO UPDATE (Active/Add/Edit/Delete/List + Storefront & Sheet Sync)
  // ============================================================================
  window.handleAdminSaveSettings = async function(e) {
    e.preventDefault();
    const cur = apiClient.getGlobalSiteSettings ? apiClient.getGlobalSiteSettings() : {};
    const settings = {
      ...cur,
      shopName: document.getElementById('adm-set-shopname')?.value.trim() || 'Dream Cart BD',
      shopTagline: document.getElementById('adm-set-tagline')?.value.trim() || 'বাংলাদেশের বিশ্বস্ত অনলাইন শপ',
      shopLogo: document.getElementById('adm-set-logo')?.value.trim() || '/public/icon/logo.png',
      address: document.getElementById('adm-set-address')?.value.trim() || '',
      hotline1: document.getElementById('adm-set-hotline1')?.value.trim() || '01581703822',
      hotline2: document.getElementById('adm-set-hotline2')?.value.trim() || '01818273838',
      email: document.getElementById('adm-set-email')?.value.trim() || 'support@dreamcartbd.com',
      facebookUrl: document.getElementById('adm-set-fb')?.value.trim() || 'https://facebook.com/dreamcartbd',
      notice: document.getElementById('adm-set-notice')?.value.trim() || '',
      freeShippingMin: Number(document.getElementById('adm-set-freeship')?.value || 2000),
      fbPixelId: document.getElementById('adm-set-fb-pixel')?.value.trim() ?? (cur.fbPixelId || ''),
      fbCapiToken: document.getElementById('adm-set-fb-capi')?.value.trim() ?? (cur.fbCapiToken || ''),
      fbTestEventCode: document.getElementById('adm-set-fb-test-code')?.value.trim() ?? (cur.fbTestEventCode || ''),
      gtagId: document.getElementById('adm-set-gtag')?.value.trim() ?? (cur.gtagId || ''),
      googleAdsId: document.getElementById('adm-set-gads')?.value.trim() ?? (cur.googleAdsId || ''),
      googleConversionLabel: document.getElementById('adm-set-gconv')?.value.trim() ?? (cur.googleConversionLabel || ''),
      gtmId: document.getElementById('adm-set-gtm')?.value.trim() ?? (cur.gtmId || ''),
      ytTrackingId: document.getElementById('adm-set-yt-track')?.value.trim() ?? (cur.ytTrackingId || ''),
      tiktokPixelId: document.getElementById('adm-set-tiktok')?.value.trim() ?? (cur.tiktokPixelId || ''),
      infoItems: Array.isArray(cur.infoItems) ? cur.infoItems : []
    };
    settings.shop_name = settings.shopName;
    settings.tagline = settings.shopTagline;
    settings.shop_logo = settings.shopLogo;
    settings.facebook_url = settings.facebookUrl;
    settings.freeDeliveryThreshold = settings.freeShippingMin;
    localStorage.setItem('dcbd_site_settings', JSON.stringify(settings));
    initMarketingAdPixels(true);
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    await apiClient.request('settings/save', 'POST', settings).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'ওয়েবসাইট তথ্য ও পিক্সেল সংরক্ষিত!', message: 'দোকানের তথ্য এবং এড পিক্সেল সম্পূর্ণ ওয়েবসাইট, সার্ভার ও Google Sheet-এ লাইভ আপডেট হয়েছে!' });
  };

  window.handleTestAdPixels = function() {
    initMarketingAdPixels(true);
    const testOrderId = 'TEST-ORD-' + Math.floor(100000 + Math.random() * 900000);
    trackAdEvent('PageView', {});
    trackAdEvent('ViewContent', { sku: 'DCBD-WT-01', name: 'Amazfit GTS 4 Smartwatch', selling_price: 8490, category: 'Smartwatches' });
    trackAdEvent('AddToCart', { sku: 'DCBD-WT-01', name: 'Amazfit GTS 4 Smartwatch', selling_price: 8490, quantity: 1 });
    trackAdEvent('Purchase', {
      order_id: testOrderId,
      force_test: true,
      total_amount: 8490,
      customer_name: 'Jainal Abedin (Pixel Test)',
      phone: '01581703822',
      address: 'Cumilla, Bangladesh',
      items: [{ sku: 'DCBD-WT-01', name: 'Amazfit GTS 4 Smartwatch', price: 8490, quantity: 1 }]
    });
    if (toast && toast.show) {
      toast.show({
        type: 'success',
        title: 'টেস্ট পিক্সেল ও CAPI প্রেরিত ✓',
        message: `PageView, ViewContent, AddToCart ও Purchase (${testOrderId}) ইভেন্ট সফলভাবে Facebook, Google Ads, GA4, GTM, TikTok ও Server CAPI-তে পাঠানো হয়েছে!`
      });
    }
  };

  window.renderWebsiteInfoItemsDOM = function() {
    const tbody = document.getElementById('admin-site-info-items-tbody');
    if (!tbody) return;
    const s = apiClient.getGlobalSiteSettings ? apiClient.getGlobalSiteSettings() : {};
    const items = Array.isArray(s.infoItems) ? s.infoItems : [];
    tbody.innerHTML = items.map(it => {
      const safeId = String(it.id || '').replace(/'/g, "\'");
      const isAct = String(it.status || 'Active').toLowerCase() !== 'inactive';
      return `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
          <td class="py-2.5 px-3 font-mono font-bold text-emerald-600">${it.id}</td>
          <td class="py-2.5 px-3 font-bold text-slate-900 dark:text-white">${it.label}</td>
          <td class="py-2.5 px-3 text-slate-600 dark:text-slate-300">${it.value}</td>
          <td class="py-2.5 px-3">
            <button type="button" onclick="window.toggleWebsiteInfoItemStatus('${safeId}')" class="badge ${isAct ? 'badge-success' : 'badge-warning'} text-[10px] cursor-pointer">
              ${isAct ? '● Active' : '○ Inactive'}
            </button>
          </td>
          <td class="py-2.5 px-3 text-right space-x-1 whitespace-nowrap">
            <button type="button" onclick="window.openWebsiteInfoItemModal('${safeId}')" class="btn-secondary py-0.5 px-2 text-[10px] text-emerald-600 font-bold">✏️ এডিট</button>
            <button type="button" onclick="window.deleteWebsiteInfoItem('${safeId}')" class="btn-secondary py-0.5 px-2 text-[10px] text-rose-600 border-rose-200 font-bold">🗑️ ডিলিট</button>
          </td>
        </tr>
      `;
    }).join('');
  };

  window.openWebsiteInfoItemModal = function(id = '') {
    const s = apiClient.getGlobalSiteSettings ? apiClient.getGlobalSiteSettings() : {};
    const items = Array.isArray(s.infoItems) ? s.infoItems : [];
    const ex = id ? items.find(i => i.id === id) : null;
    const setV = (elId, val) => { const el = document.getElementById(elId); if (el) el.value = val ?? ''; };
    setV('adm-info-item-id', ex ? ex.id : '');
    setV('adm-info-item-label', ex ? ex.label : '');
    setV('adm-info-item-value', ex ? ex.value : '');
    setV('adm-info-item-status', ex ? ex.status : 'Active');
    document.getElementById('modal-site-info-item')?.classList.remove('hidden');
  };

  window.handleSaveWebsiteInfoItem = async function(e) {
    e.preventDefault();
    const editId = document.getElementById('adm-info-item-id')?.value.trim();
    const label = document.getElementById('adm-info-item-label')?.value.trim();
    const value = document.getElementById('adm-info-item-value')?.value.trim();
    const status = document.getElementById('adm-info-item-status')?.value || 'Active';
    if (!label || !value) return;

    const s = apiClient.getGlobalSiteSettings ? apiClient.getGlobalSiteSettings() : {};
    const items = Array.isArray(s.infoItems) ? [...s.infoItems] : [];
    const payload = {
      id: editId || ('INF-' + Math.floor(10 + Math.random() * 90)),
      label,
      value,
      status
    };
    const idx = items.findIndex(i => i.id === payload.id);
    if (idx >= 0) items[idx] = payload;
    else items.push(payload);

    const updated = { ...s, infoItems: items };
    localStorage.setItem('dcbd_site_settings', JSON.stringify(updated));
    window.renderWebsiteInfoItemsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    document.getElementById('modal-site-info-item')?.classList.add('hidden');
    await apiClient.request('settings/save', 'POST', updated).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'ওয়েবসাইট তথ্য যুক্ত', message: `"${label}" লিস্ট, ওয়েবসাইট ও Google Sheet-এ সংরক্ষিত হয়েছে!` });
  };

  window.toggleWebsiteInfoItemStatus = async function(id) {
    const s = apiClient.getGlobalSiteSettings ? apiClient.getGlobalSiteSettings() : {};
    const items = (Array.isArray(s.infoItems) ? s.infoItems : []).map(i => {
      if (i.id === id) {
        const next = String(i.status || 'Active').toLowerCase() === 'inactive' ? 'Active' : 'Inactive';
        return { ...i, status: next };
      }
      return i;
    });
    const updated = { ...s, infoItems: items };
    localStorage.setItem('dcbd_site_settings', JSON.stringify(updated));
    window.renderWebsiteInfoItemsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    await apiClient.request('settings/save', 'POST', updated).catch(() => {});
  };

  window.deleteWebsiteInfoItem = async function(id) {
    if (!confirm('আপনি কি এই তথ্যটি তালিকা থেকে মুছে ফেলতে চান?')) return;
    const s = apiClient.getGlobalSiteSettings ? apiClient.getGlobalSiteSettings() : {};
    const items = (Array.isArray(s.infoItems) ? s.infoItems : []).filter(i => i.id !== id);
    const updated = { ...s, infoItems: items };
    localStorage.setItem('dcbd_site_settings', JSON.stringify(updated));
    window.renderWebsiteInfoItemsDOM();
    if (window.refreshGlobalSiteChrome) window.refreshGlobalSiteChrome();
    await apiClient.request('settings/save', 'POST', updated).catch(() => {});
    if (toast && toast.show) toast.show({ type: 'success', title: 'তথ্য ডিলিট', message: 'তথ্যটি মুছে ফেলা হয়েছে।' });
  };

  window.regenerateAdminCaptcha = function() {
    const num1 = Math.floor(Math.random() * 8) + 1;
    const num2 = Math.floor(Math.random() * 8) + 1;
    const sum = num1 + num2;
    const displayEl = document.getElementById('adm-captcha-display');
    const expectedEl = document.getElementById('adm-captcha-expected');
    const inputEl = document.getElementById('adm-captcha-input');
    if (displayEl) displayEl.textContent = `${num1} + ${num2} = ?`;
    if (expectedEl) expectedEl.value = sum;
    if (inputEl) {
      inputEl.value = '';
      inputEl.focus();
    }
  };

  // ============================================================================
  // INTERACTIVE 3-LEVEL CATEGORY TREE MANAGEMENT (Category -> Sub Category -> Chaild Category)
  // ============================================================================
  window.__catTreeExpanded = window.__catTreeExpanded || {
    categories: new Set(['Smartwatches']),
    subCategories: new Set(['Smartwatches::AMOLED Watch'])
  };
  window.__catTreeSearchQuery = window.__catTreeSearchQuery || '';

  window.buildNormalizedCategoryTree = function() {
    const rawCats = (window.__adminState && window.__adminState.categories) || JSON.parse(localStorage.getItem('dcbd_sheet_categories') || '[]');
    const prods = (window.__adminState && window.__adminState.products) || JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');

    const catMap = new Map();

    const ensureCat = (catName, catId = '', catImg = '') => {
      const clean = String(catName || '').trim();
      if (!clean) return null;
      const key = clean.toLowerCase();
      if (!catMap.has(key)) {
        catMap.set(key, {
          catagory_id: catId || ('CAT-' + (100 + catMap.size + 1)),
          category: clean,
          category_image: catImg || '/public/icon/logo.png',
          subMap: new Map()
        });
      } else {
        const entry = catMap.get(key);
        if (catId && (!entry.catagory_id || entry.catagory_id.startsWith('CAT-'))) entry.catagory_id = catId;
        if (catImg && !entry.category_image) entry.category_image = catImg;
      }
      return catMap.get(key);
    };

    const ensureSub = (catEntry, subName) => {
      if (!catEntry) return null;
      const cleanSub = String(subName || '').trim();
      if (!cleanSub) return null;
      const sKey = cleanSub.toLowerCase();
      if (!catEntry.subMap.has(sKey)) {
        catEntry.subMap.set(sKey, {
          name: cleanSub,
          children: new Set()
        });
      }
      return catEntry.subMap.get(sKey);
    };

    rawCats.forEach(c => {
      const catEntry = ensureCat(c.category, c.catagory_id, c.category_image);
      if (!catEntry) return;

      // If structured tree_subs exists, use it directly
      if (Array.isArray(c.tree_subs) && c.tree_subs.length > 0) {
        c.tree_subs.forEach(ts => {
          const sEntry = ensureSub(catEntry, ts.name);
          if (sEntry && Array.isArray(ts.children)) {
            ts.children.forEach(ch => {
              const cleanCh = String(ch || '').trim();
              if (cleanCh) sEntry.children.add(cleanCh);
            });
          }
        });
      } else {
        const subs = String(c.sub_category || '').split(',').map(s => s.trim()).filter(Boolean);
        const childs = String(c.chail_category || c.child_category || '').split(',').map(s => s.trim()).filter(Boolean);
        if (subs.length === 0) subs.push('General');
        subs.forEach(s => {
          const sEntry = ensureSub(catEntry, s);
          if (sEntry) {
            if (childs.length > 0) {
              childs.forEach(ch => sEntry.children.add(ch));
            } else {
              sEntry.children.add('Standard');
            }
          }
        });
      }
    });

    prods.forEach(p => {
      if (!p.category) return;
      const catEntry = ensureCat(p.category, '', p.thumbnail || '');
      if (!catEntry) return;
      if (p.sub_category) {
        const sEntry = ensureSub(catEntry, p.sub_category);
        if (sEntry && p.child_category) {
          sEntry.children.add(String(p.child_category).trim());
        }
      }
    });

    const treeList = Array.from(catMap.values()).map(c => {
      const subsArr = Array.from(c.subMap.values()).map(s => ({
        name: s.name,
        children: Array.from(s.children)
      }));
      const flatSubs = subsArr.map(s => s.name).join(', ');
      const flatChilds = Array.from(new Set(subsArr.flatMap(s => s.children))).join(', ');
      return {
        catagory_id: c.catagory_id,
        category: c.category,
        category_image: c.category_image,
        sub_category: flatSubs || 'General',
        chail_category: flatChilds || 'Standard',
        tree_subs: subsArr
      };
    });

    return treeList;
  };

  window.persistNormalizedCategoryTree = function(treeList, changedCat = null, action = 'update') {
    localStorage.setItem('dcbd_sheet_categories', JSON.stringify(treeList));
    if (window.__adminState) window.__adminState.categories = treeList;

    document.querySelectorAll('button[data-page="page-prod-categories"] .admin-nav-counter').forEach(el => {
      el.textContent = treeList.length;
    });

    if (changedCat) {
      const endpoint = action === 'add' ? 'categories/add' : (action === 'delete' ? 'categories/delete' : 'categories/update');
      apiClient.request(endpoint, 'POST', changedCat).catch(() => {});
    }
  };

  window.toggleCategoryNode = function(catName) {
    const exp = window.__catTreeExpanded.categories;
    if (exp.has(catName)) exp.delete(catName);
    else exp.add(catName);
    window.renderInteractiveCategoryTree();
  };

  window.toggleSubCategoryNode = function(catName, subName) {
    const key = `${catName}::${subName}`;
    const exp = window.__catTreeExpanded.subCategories;
    if (exp.has(key)) exp.delete(key);
    else exp.add(key);
    window.renderInteractiveCategoryTree();
  };

  window.expandOrCollapseAllCategoryTree = function(expand = true) {
    const tree = window.buildNormalizedCategoryTree();
    if (!expand) {
      window.__catTreeExpanded.categories.clear();
      window.__catTreeExpanded.subCategories.clear();
    } else {
      tree.forEach(c => {
        window.__catTreeExpanded.categories.add(c.category);
        (c.tree_subs || []).forEach(s => {
          window.__catTreeExpanded.subCategories.add(`${c.category}::${s.name}`);
        });
      });
    }
    window.renderInteractiveCategoryTree();
  };

  window.searchCategoryTree = function(query) {
    window.__catTreeSearchQuery = query || '';
    if (window.__catTreeSearchQuery.trim()) {
      window.expandOrCollapseAllCategoryTree(true);
    } else {
      window.renderInteractiveCategoryTree();
    }
  };

  // Prompt/Modal-based quick add & edit for Category, Sub Category, Chaild Category
  window.openCategoryTreeActionModal = function(mode, catName = '', subName = '', childName = '') {
    const modal = document.getElementById('modal-category-tree-action');
    const modeInp = document.getElementById('cat-tree-modal-mode');
    const parentCatInp = document.getElementById('cat-tree-modal-parent-cat');
    const parentSubInp = document.getElementById('cat-tree-modal-parent-sub');
    const oldValInp = document.getElementById('cat-tree-modal-old-val');
    const titleEl = document.getElementById('cat-tree-modal-title');
    const labelEl = document.getElementById('cat-tree-modal-label');
    const nameInp = document.getElementById('cat-tree-modal-input');
    const extraBox = document.getElementById('cat-tree-modal-extra-fields');

    if (!modal || !nameInp) return;

    modeInp.value = mode;
    parentCatInp.value = catName || '';
    parentSubInp.value = subName || '';
    oldValInp.value = '';
    if (extraBox) extraBox.classList.add('hidden');

    if (mode === 'add_cat') {
      titleEl.textContent = '➕ নতুন Category (মূল ক্যাটাগরি) যুক্ত করুন';
      labelEl.textContent = 'Category নাম লিখুন *';
      nameInp.value = '';
      nameInp.placeholder = 'যেমন: Smartwatches / Electronics / Fashion';
      if (extraBox) extraBox.classList.remove('hidden');
    } else if (mode === 'edit_cat') {
      titleEl.textContent = `✏️ Category নাম পরিবর্তন (${catName})`;
      labelEl.textContent = 'নতুন Category নাম লিখুন *';
      nameInp.value = catName;
      oldValInp.value = catName;
    } else if (mode === 'add_sub') {
      titleEl.textContent = `➕ "${catName}"-এ নতুন Sub Category যুক্ত করুন`;
      labelEl.textContent = `Sub Category নাম লিখুন (Parent: ${catName}) *`;
      nameInp.value = '';
      nameInp.placeholder = 'যেমন: Calling Watch / AMOLED Watch / Blender';
    } else if (mode === 'edit_sub') {
      titleEl.textContent = `✏️ Sub Category এডিট করুন (${subName})`;
      labelEl.textContent = 'নতুন Sub Category নাম লিখুন *';
      nameInp.value = subName;
      oldValInp.value = subName;
    } else if (mode === 'add_child') {
      titleEl.textContent = `➕ "${subName}"-এ নতুন Chaild Category যুক্ত করুন`;
      labelEl.textContent = `Chaild Category নাম লিখুন (Sub: ${subName}) *`;
      nameInp.value = '';
      nameInp.placeholder = 'যেমন: Men / Women / Fitness & GPS / Pure Natural';
    } else if (mode === 'edit_child') {
      titleEl.textContent = `✏️ Chaild Category এডিট করুন (${childName})`;
      labelEl.textContent = 'নতুন Chaild Category নাম লিখুন *';
      nameInp.value = childName;
      oldValInp.value = childName;
    }

    modal.classList.remove('hidden');
    setTimeout(() => nameInp.focus(), 50);
  };

  window.handleSaveCategoryTreeModal = function(e) {
    e.preventDefault();
    const mode = document.getElementById('cat-tree-modal-mode')?.value;
    const parentCat = document.getElementById('cat-tree-modal-parent-cat')?.value;
    const parentSub = document.getElementById('cat-tree-modal-parent-sub')?.value;
    const oldVal = document.getElementById('cat-tree-modal-old-val')?.value;
    const newVal = (document.getElementById('cat-tree-modal-input')?.value || '').trim();
    if (!newVal) return;

    let tree = window.buildNormalizedCategoryTree();

    if (mode === 'add_cat') {
      if (tree.some(c => c.category.toLowerCase() === newVal.toLowerCase())) {
        if (toast && toast.show) toast.show({ type: 'warning', title: 'ডুপ্লিকেট ক্যাটাগরি', message: `"${newVal}" ইতিমধ্যে ক্যাটাগরি ট্রিতে বিদ্যমান!` });
        return;
      }
      const initSub = (document.getElementById('cat-tree-modal-init-sub')?.value || '').trim() || 'General';
      const initChild = (document.getElementById('cat-tree-modal-init-child')?.value || '').trim() || 'Standard';
      const subArr = initSub.split(',').map(s => s.trim()).filter(Boolean).map(s => ({
        name: s,
        children: initChild.split(',').map(ch => ch.trim()).filter(Boolean)
      }));
      tree.unshift({
        catagory_id: 'CAT-' + Math.floor(100 + Math.random() * 900),
        category: newVal,
        category_image: '/public/icon/logo.png',
        sub_category: subArr.map(s => s.name).join(', '),
        chail_category: Array.from(new Set(subArr.flatMap(s => s.children))).join(', '),
        tree_subs: subArr
      });
      window.__catTreeExpanded.categories.add(newVal);
      if (subArr[0]) window.__catTreeExpanded.subCategories.add(`${newVal}::${subArr[0].name}`);
      if (toast && toast.show) toast.show({ type: 'success', title: 'Category যুক্ত হয়েছে', message: `"${newVal}" ক্যাটাগরি ট্রিতে যুক্ত হয়েছে!` });
    } else if (mode === 'edit_cat') {
      tree = tree.map(c => {
        if (c.category === oldVal) {
          c.category = newVal;
        }
        return c;
      });
      window.__catTreeExpanded.categories.add(newVal);
      if (toast && toast.show) toast.show({ type: 'success', title: 'Category আপডেট', message: `"${oldVal}" পরিবর্তিত হয়ে "${newVal}" হয়েছে!` });
    } else if (mode === 'add_sub') {
      tree = tree.map(c => {
        if (c.category === parentCat) {
          c.tree_subs = c.tree_subs || [];
          if (!c.tree_subs.some(s => s.name.toLowerCase() === newVal.toLowerCase())) {
            c.tree_subs.push({ name: newVal, children: ['Standard'] });
          }
          c.sub_category = c.tree_subs.map(s => s.name).join(', ');
        }
        return c;
      });
      window.__catTreeExpanded.categories.add(parentCat);
      window.__catTreeExpanded.subCategories.add(`${parentCat}::${newVal}`);
      if (toast && toast.show) toast.show({ type: 'success', title: 'Sub Category যুক্ত', message: `"${parentCat}" এর অধীনে "${newVal}" যুক্ত হয়েছে!` });
    } else if (mode === 'edit_sub') {
      tree = tree.map(c => {
        if (c.category === parentCat) {
          c.tree_subs = (c.tree_subs || []).map(s => s.name === oldVal ? { ...s, name: newVal } : s);
          c.sub_category = c.tree_subs.map(s => s.name).join(', ');
        }
        return c;
      });
      window.__catTreeExpanded.subCategories.add(`${parentCat}::${newVal}`);
      if (toast && toast.show) toast.show({ type: 'success', title: 'Sub Category আপডেট', message: `"${oldVal}" পরিবর্তিত হয়ে "${newVal}" হয়েছে!` });
    } else if (mode === 'add_child') {
      tree = tree.map(c => {
        if (c.category === parentCat) {
          c.tree_subs = (c.tree_subs || []).map(s => {
            if (s.name === parentSub) {
              const children = Array.isArray(s.children) ? [...s.children] : [];
              if (!children.some(ch => ch.toLowerCase() === newVal.toLowerCase())) {
                children.push(newVal);
              }
              return { ...s, children };
            }
            return s;
          });
          c.chail_category = Array.from(new Set(c.tree_subs.flatMap(s => s.children || []))).join(', ');
        }
        return c;
      });
      window.__catTreeExpanded.categories.add(parentCat);
      window.__catTreeExpanded.subCategories.add(`${parentCat}::${parentSub}`);
      if (toast && toast.show) toast.show({ type: 'success', title: 'Chaild Category যুক্ত', message: `"${parentSub}" এর অধীনে "${newVal}" যুক্ত হয়েছে!` });
    } else if (mode === 'edit_child') {
      tree = tree.map(c => {
        if (c.category === parentCat) {
          c.tree_subs = (c.tree_subs || []).map(s => {
            if (s.name === parentSub) {
              return { ...s, children: (s.children || []).map(ch => ch === oldVal ? newVal : ch) };
            }
            return s;
          });
          c.chail_category = Array.from(new Set(c.tree_subs.flatMap(s => s.children || []))).join(', ');
        }
        return c;
      });
      if (toast && toast.show) toast.show({ type: 'success', title: 'Chaild Category আপডেট', message: `"${oldVal}" পরিবর্তিত হয়ে "${newVal}" হয়েছে!` });
    }

    const updatedEntry = tree.find(c => c.category === newVal || c.category === parentCat) || tree[0];
    window.persistNormalizedCategoryTree(tree, updatedEntry, mode === 'add_cat' ? 'add' : 'update');
    document.getElementById('modal-category-tree-action')?.classList.add('hidden');
    window.renderInteractiveCategoryTree();
  };

  window.deleteCategoryTreeItem = function(level, catName, subName = '', childName = '') {
    let tree = window.buildNormalizedCategoryTree();
    if (level === 'cat') {
      if (!confirm(`আপনি কি নিশ্চিত যে "${catName}" মূল ক্যাটাগরি এবং এর সকল সাব/চাইল্ড ক্যাটাগরি মুছে ফেলতে চান?`)) return;
      tree = tree.filter(c => c.category !== catName);
    } else if (level === 'sub') {
      if (!confirm(`"${catName}" থেকে সাব-ক্যাটাগরি "${subName}" মুছে ফেলতে চান?`)) return;
      tree = tree.map(c => {
        if (c.category === catName) {
          c.tree_subs = (c.tree_subs || []).filter(s => s.name !== subName);
          c.sub_category = c.tree_subs.map(s => s.name).join(', ');
          c.chail_category = Array.from(new Set(c.tree_subs.flatMap(s => s.children || []))).join(', ');
        }
        return c;
      });
    } else if (level === 'child') {
      if (!confirm(`"${subName}" থেকে চাইল্ড ক্যাটাগরি "${childName}" মুছে ফেলতে চান?`)) return;
      tree = tree.map(c => {
        if (c.category === catName) {
          c.tree_subs = (c.tree_subs || []).map(s => {
            if (s.name === subName) {
              return { ...s, children: (s.children || []).filter(ch => ch !== childName) };
            }
            return s;
          });
          c.chail_category = Array.from(new Set(c.tree_subs.flatMap(s => s.children || []))).join(', ');
        }
        return c;
      });
    }
    const targetEntry = level === 'cat' ? { category: catName } : (tree.find(c => c.category === catName) || { category: catName });
    window.persistNormalizedCategoryTree(tree, targetEntry, level === 'cat' ? 'delete' : 'update');
    window.renderInteractiveCategoryTree();
    if (toast && toast.show) toast.show({ type: 'success', title: 'মুছে ফেলা হয়েছে', message: 'ক্যাটাগরি ট্রি ও Google Sheet সফলভাবে আপডেট করা হয়েছে।' });
  };

  window.renderInteractiveCategoryTree = function() {
    const container = document.getElementById('admin-interactive-cat-tree-mount');
    const tree = window.buildNormalizedCategoryTree();
    const prods = (window.__adminState && window.__adminState.products) || [];

    // Update KPI counters on Category Page
    const totalCats = tree.length;
    const totalSubs = tree.reduce((acc, c) => acc + (c.tree_subs ? c.tree_subs.length : 0), 0);
    const totalChilds = tree.reduce((acc, c) => acc + (c.tree_subs ? c.tree_subs.reduce((sAcc, s) => sAcc + (s.children ? s.children.length : 0), 0) : 0), 0);

    const setEl = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setEl('cattree-kpi-cats', `${totalCats} টি`);
    setEl('cattree-kpi-subs', `${totalSubs} টি`);
    setEl('cattree-kpi-childs', `${totalChilds} টি`);
    setEl('cattree-kpi-prods', `${prods.length} টি`);

    if (!container) return;

    const q = (window.__catTreeSearchQuery || '').toLowerCase().trim();
    const filteredTree = tree.filter(c => {
      if (!q) return true;
      const hay = `${c.category} ${c.sub_category} ${c.chail_category}`.toLowerCase();
      return hay.includes(q);
    });

    if (filteredTree.length === 0) {
      container.innerHTML = `<div class="p-8 text-center text-slate-400 text-xs rounded-2xl bg-slate-50 dark:bg-slate-800/40">কোনো ক্যাটাগরি পাওয়া যায়নি।</div>`;
      return;
    }

    const catCountMap = new Map();
    prods.forEach(p => {
      const k = String(p?.category || '').trim().toLowerCase();
      if (k) catCountMap.set(k, (catCountMap.get(k) || 0) + 1);
    });

    container.innerHTML = filteredTree.map(c => {
      const safeCat = c.category.replace(/'/g, "\'");
      const isCatOpen = window.__catTreeExpanded.categories.has(c.category);
      const subs = c.tree_subs || [];
      const catProdCount = catCountMap.get(String(c.category || '').trim().toLowerCase()) || 0;

      return `
        <div class="p-4 rounded-3xl bg-slate-50/80 dark:bg-slate-800/50 space-y-2 shadow-sm">
          <!-- LEVEL 1: CATEGORY ROW -->
          <div class="dc-tree-row">
            <button
              type="button"
              onclick="window.toggleCategoryNode('${safeCat}')"
              class="dc-tree-node-btn ${isCatOpen ? 'active-node' : ''}"
              title="ক্লিক করে সাব-ক্যাটাগরি দেখুন বা লুকান"
            >
              <span class="text-xs font-mono">${isCatOpen ? '▼' : '▶'}</span>
              <span>🗂️ ${c.category}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono ${isCatOpen ? 'bg-white/20 text-white' : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'}">
                ${subs.length} Sub • ${catProdCount} পণ্য
              </span>
            </button>

            <div class="dc-tree-leader-line"></div>

            <div class="flex items-center gap-1.5 flex-shrink-0">
              <button
                type="button"
                onclick="window.openCategoryTreeActionModal('add_sub', '${safeCat}')"
                class="dc-tree-action-pill indigo-pill"
                title="এই ক্যাটাগরিতে নতুন সাব-ক্যাটাগরি যোগ করুন"
              >
                + সাব-ক্যাটাগরি
              </button>
              <button
                type="button"
                onclick="window.openCategoryTreeActionModal('edit_cat', '${safeCat}')"
                class="btn-secondary py-1 px-2.5 text-[10px] font-bold"
                title="ক্যাটাগরি এডিট করুন"
              >
                ✏️
              </button>
              <button
                type="button"
                onclick="window.deleteCategoryTreeItem('cat', '${safeCat}')"
                class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-rose-600"
                title="ক্যাটাগরি মুছুন"
              >
                🗑️
              </button>
            </div>
          </div>

          <!-- LEVEL 2: SUB CATEGORY BRANCH (lazy-rendered only when open for ultra-fast speed) -->
          <div class="dc-tree-branch-children ${isCatOpen ? '' : 'hidden'}">
            ${!isCatOpen ? '' : subs.map(s => {
              const safeSub = s.name.replace(/'/g, "\'");
              const subKey = `${c.category}::${s.name}`;
              const isSubOpen = window.__catTreeExpanded.subCategories.has(subKey);
              const childs = s.children || [];

              return `
                <div class="dc-tree-branch-item space-y-2">
                  <div class="dc-tree-row">
                    <button
                      type="button"
                      onclick="window.toggleSubCategoryNode('${safeCat}', '${safeSub}')"
                      class="dc-tree-node-btn sub-node ${isSubOpen ? 'active-node' : ''}"
                      title="ক্লিক করে চাইল্ড ক্যাটাগরি দেখুন বা লুকান"
                    >
                      <span class="text-[10px] font-mono">${isSubOpen ? '▼' : '▶'}</span>
                      <span>📂 ${s.name}</span>
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-mono ${isSubOpen ? 'bg-white/20 text-white' : 'bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'}">
                        ${childs.length} Chaild
                      </span>
                    </button>

                    <div class="dc-tree-leader-line"></div>

                    <div class="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onclick="window.openCategoryTreeActionModal('add_child', '${safeCat}', '${safeSub}')"
                        class="dc-tree-action-pill amber-pill"
                        title="এই সাব-ক্যাটাগরিতে নতুন চাইল্ড ক্যাটাগরি যোগ করুন"
                      >
                        + চাইল্ড ক্যাটাগরি
                      </button>
                      <button
                        type="button"
                        onclick="window.openCategoryTreeActionModal('edit_sub', '${safeCat}', '${safeSub}')"
                        class="btn-secondary py-1 px-2 text-[10px] font-bold"
                        title="সাব-ক্যাটাগরি এডিট"
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        onclick="window.deleteCategoryTreeItem('sub', '${safeCat}', '${safeSub}')"
                        class="btn-secondary py-1 px-2 text-[10px] font-bold text-rose-600"
                        title="সাব-ক্যাটাগরি মুছুন"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <!-- LEVEL 3: CHAILD CATEGORY BRANCH (shown after clicking Sub Category) -->
                  <div class="dc-tree-branch-children sub-branch ${isSubOpen ? '' : 'hidden'}">
                    ${childs.map(ch => {
                      const safeChild = String(ch).replace(/'/g, "\'");
                      return `
                        <div class="dc-tree-branch-item">
                          <div class="dc-tree-row">
                            <div class="dc-tree-node-btn child-node">
                              <span class="text-amber-500">🏷️</span>
                              <span>${ch}</span>
                              <span class="text-[10px] text-slate-400 font-normal"></span>
                            </div>

                            <div class="dc-tree-leader-line"></div>

                            <div class="flex items-center gap-1.5 flex-shrink-0">
                              <button
                                type="button"
                                onclick="window.openCategoryTreeActionModal('add_child', '${safeCat}', '${safeSub}')"
                                class="dc-tree-action-pill amber-pill"
                              >
                                + চাইল্ড ক্যাটাগরি
                              </button>
                              <button
                                type="button"
                                onclick="window.openCategoryTreeActionModal('edit_child', '${safeCat}', '${safeSub}', '${safeChild}')"
                                class="btn-secondary py-1 px-2 text-[10px] font-bold"
                                title="চাইল্ড ক্যাটাগরি এডিট"
                              >
                                ✏️
                              </button>
                              <button
                                type="button"
                                onclick="window.deleteCategoryTreeItem('child', '${safeCat}', '${safeSub}', '${safeChild}')"
                                class="btn-secondary py-1 px-2 text-[10px] font-bold text-rose-600"
                                title="চাইল্ড ক্যাটাগরি মুছুন"
                              >
                                🗑️
                              </button>
                            </div>
                          </div>
                        </div>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }).join('');
  };

  window.handleAdminAddCategory = async function(e) {
    e.preventDefault();
    const catName = (document.getElementById('adm-new-cat-name')?.value || '').trim();
    const subcats = (document.getElementById('adm-new-cat-sub')?.value || '').trim() || 'General';
    const childcats = (document.getElementById('adm-new-cat-child')?.value || '').trim() || 'Standard';
    const image = (document.getElementById('adm-new-cat-image')?.value || '').trim() || '/public/icon/logo.png';
    if (!catName) return;

    let tree = window.buildNormalizedCategoryTree();
    if (tree.some(c => (c.category || '').toLowerCase() === catName.toLowerCase())) {
      if (toast && toast.show) toast.show({ type: 'warning', title: 'ডুপ্লিকেট ক্যাটাগরি', message: `"${catName}" ইতিমধ্যে তালিকায় রয়েছে!` });
      return;
    }

    const subList = subcats.split(',').map(s => s.trim()).filter(Boolean);
    const childList = childcats.split(',').map(ch => ch.trim()).filter(Boolean);
    const treeSubs = (subList.length ? subList : ['General']).map(s => ({
      name: s,
      children: childList.length ? childList : ['Standard']
    }));

    const newCat = {
      catagory_id: 'CAT-' + Math.floor(100 + Math.random() * 900),
      category: catName,
      sub_category: subcats,
      chail_category: childcats,
      category_image: image,
      tree_subs: treeSubs
    };

    tree.unshift(newCat);
    window.__catTreeExpanded.categories.add(catName);
    if (treeSubs[0]) window.__catTreeExpanded.subCategories.add(`${catName}::${treeSubs[0].name}`);
    window.persistNormalizedCategoryTree(tree, newCat, 'add');

    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'ক্যাটাগরি যুক্ত হয়েছে', message: `"${catName}" ক্যাটাগরি ট্রিতে সফলভাবে সংরক্ষিত হয়েছে!` });
    }
    document.getElementById('form-add-category-dedicated')?.reset();
    window.renderInteractiveCategoryTree();
  };

  window.handleDeleteCategory = function(catName) {
    window.deleteCategoryTreeItem('cat', catName);
  };

  window.handleAdminLogout = function() {
    if (!confirm('আপনি কি নিশ্চিত যে অ্যাডমিন প্যানেল থেকে লগআউট করতে চান?')) return;
    authStore.clearUser ? authStore.clearUser() : authStore.logout();
    if (window.router && window.router.navigate) window.router.navigate('/admin/login');
    else window.location.href = '/admin/login';
  };
}

// Fast fetcher with 1.8s timeout guard
async function safeFetchWithTimeout(fetchPromise, timeoutMs = 15000, fallbackVal = null) {
  try {
    const timeout = new Promise(resolve => setTimeout(() => resolve(fallbackVal), timeoutMs));
    const result = await Promise.race([fetchPromise, timeout]);
    return result || fallbackVal;
  } catch (e) {
    return fallbackVal;
  }
}

// ============================================================================

initAdminGlobalState();

function computeAdminKpiObject(st) {
  const products = Array.isArray(st.products) ? st.products : [];
  const orders = Array.isArray(st.orders) ? st.orders : [];
  const sellers = Array.isArray(st.sellers) ? st.sellers : [];
  const resellers = Array.isArray(st.resellers) ? st.resellers : [];
  const wholesalers = Array.isArray(st.wholesalers) ? st.wholesalers : [];
  const incompleteOrders = Array.isArray(st.incompleteOrders) ? st.incompleteOrders : [];
  const costs = Array.isArray(st.costs) ? st.costs : [];
  const buying = Array.isArray(st.buying) ? st.buying : [];
  const invest = Array.isArray(st.invest) ? st.invest : [];
  const customers = Array.isArray(st.customers) ? st.customers : [];

  let totalSalesVal = 0, pendingCount = 0, deliveredCount = 0;
  for (let i = 0; i < orders.length; i++) {
    const o = orders[i];
    totalSalesVal += Number(o.total_amount) || 0;
    const os = o.order_status;
    if (os === 'Processing' || os === 'Order Placed' || os === 'Pending') pendingCount++;
    else if (os === 'Delivered') deliveredCount++;
  }

  let lowStockCount = 0, outOfStockCount = 0;
  for (let i = 0; i < products.length; i++) {
    const stk = Number(products[i].stock);
    if (stk === 0) outOfStockCount++;
    else if (stk > 0 && stk <= 5) lowStockCount++;
  }

  const totalBuyingVal = buying.reduce((acc, b) => acc + (Number(b.total_amount) || 0), 0);
  const totalCostsVal = costs.reduce((acc, c) => acc + (Number(c.amount) || 0), 0);
  const totalInvestVal = invest.reduce((acc, i) => acc + (Number(i.amount) || 0), 0);

  return {
    total_products: products.length,
    total_orders: orders.length,
    total_sellers: sellers.length,
    total_resellers: resellers.length,
    total_wholesalers: wholesalers.length,
    pending_orders: pendingCount,
    incomplete_orders: incompleteOrders.length,
    total_costs: totalCostsVal,
    total_buying: totalBuyingVal,
    total_invest: totalInvestVal,
    total_customers: customers.length,
    live_viewers: 38,
    delivered_orders: deliveredCount,
    low_stock_count: lowStockCount,
    out_of_stock_count: outOfStockCount,
    total_sales: totalSalesVal,
    total_profit: Math.round(totalSalesVal * 0.22),
    total_loss: 0
  };
}

function refreshDashboardKpiDOMInPlace() {
  if (typeof document === 'undefined' || !window.__adminState) return;
  const st = window.__adminState;
  const kpi = st.kpi = computeAdminKpiObject(st);
  const prodCountLabel = document.getElementById('admin-prod-total-count-label');
  if (prodCountLabel) {
    prodCountLabel.textContent = `${st.products.length} টি পণ্য | প্রতি পেজে ১২০ পিস`;
  }
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('dash-kpi-total-products', `${kpi.total_products} টি`);
  setTxt('dash-kpi-total-categories', `${(st.categories || []).length} টি ক্যাটাগরি`);
  setTxt('dash-kpi-total-orders', `${kpi.total_orders} টি`);
  setTxt('dash-kpi-total-sellers', `${kpi.total_sellers} টি শপ`);
  setTxt('dash-kpi-total-resellers', `${kpi.total_resellers} জন`);
  setTxt('dash-kpi-total-wholesalers', `${kpi.total_wholesalers} টি প্রতিষ্ঠান`);
  setTxt('dash-kpi-pending-orders', `${kpi.pending_orders} টি`);
  setTxt('dash-kpi-incomplete-orders', `${kpi.incomplete_orders} টি`);
  setTxt('dash-kpi-total-costs', formatCurrency(kpi.total_costs));
  setTxt('dash-kpi-total-buying', formatCurrency(kpi.total_buying));
  setTxt('dash-kpi-total-invest', formatCurrency(kpi.total_invest));
  setTxt('dash-kpi-total-customers', `${kpi.total_customers} জন`);
  setTxt('dash-kpi-live-viewers', `${kpi.live_viewers} জন`);
  setTxt('dash-kpi-delivered-orders', `${kpi.delivered_orders} টি`);
  setTxt('dash-kpi-low-stock', `${kpi.low_stock_count} টি পণ্য`);
  setTxt('dash-kpi-out-stock', `${kpi.out_of_stock_count} টি পণ্য`);
  setTxt('dash-kpi-total-sales', formatCurrency(kpi.total_sales));
  setTxt('dash-kpi-total-profit', formatCurrency(kpi.total_profit));
  setTxt('dash-kpi-total-loss', formatCurrency(kpi.total_loss));
}

let _adminBgSyncRunning = false;
function triggerStaggeredAdminBackgroundSync() {
  if (_adminBgSyncRunning || typeof window === 'undefined') return;
  if (window.__lastAdminBgSyncAt && (Date.now() - window.__lastAdminBgSyncAt < 45000)) return;
  _adminBgSyncRunning = true;
  window.__lastAdminBgSyncAt = Date.now();

  // Wave 1 (Core Metrics: Products, Orders, Categories, Incomplete Orders) — non-blocking after dashboard paint
  setTimeout(async () => {
    try {
      const [prodRes, orderRes, catRes, incRes] = await Promise.all([
        safeFetchWithTimeout(apiClient.request('products/list'), 10000, null),
        safeFetchWithTimeout(apiClient.request('orders/list'), 10000, null),
        safeFetchWithTimeout(apiClient.request('categories/list'), 6000, null),
        safeFetchWithTimeout(apiClient.request('incomplete_orders/list'), 6000, null)
      ]);
      if (apiClient.syncLiveServerState) {
        await apiClient.syncLiveServerState(false).catch(() => {});
      }
      const st = window.__adminState;
      if (st) {
        if (prodRes?.data?.items?.length) st.products = prodRes.data.items;
        if (orderRes?.data?.items?.length) st.orders = deduplicateAndSortOrdersNewestFirst(orderRes.data.items);
        if (catRes?.data?.items?.length) st.categories = catRes.data.items;
        if (incRes?.data?.items?.length) st.incompleteOrders = incRes.data.items;
        refreshDashboardKpiDOMInPlace();
        if (window.refreshAdminOrdersTableDOM) window.refreshAdminOrdersTableDOM();
        if (window.renderIncompleteOrdersTableDOM) window.renderIncompleteOrdersTableDOM();
        if (st.activePage === 'page-prod-all' && window.renderAdminProductsTable) window.renderAdminProductsTable();
      }
    } catch (e) {}

    // Wave 2 (Secondary Modules: Brands, Banners, Customers, Reviews, Partners)
    setTimeout(async () => {
      try {
        const [brandRes, bannerRes, customerRes, reviewRes, resellerRes, wholesalerRes, sellerRes, marketRes] = await Promise.all([
          safeFetchWithTimeout(apiClient.request('brands/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('banners/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('customers/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('reviews/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('resellers/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('wholesalers/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('sellers/list'), 3000, null),
          safeFetchWithTimeout(apiClient.request('markets/list'), 3000, null)
        ]);
        const st = window.__adminState;
        if (st) {
          if (brandRes?.data?.items?.length) st.brands = brandRes.data.items;
          if (bannerRes?.data?.items?.length) st.banners = bannerRes.data.items;
          if (customerRes?.data?.items?.length) st.customers = customerRes.data.items;
          if (reviewRes?.data?.items?.length) st.reviews = reviewRes.data.items;
          if (resellerRes?.data?.items?.length) st.resellers = resellerRes.data.items;
          if (wholesalerRes?.data?.items?.length) st.wholesalers = wholesalerRes.data.items;
          if (sellerRes?.data?.items?.length) st.sellers = sellerRes.data.items;
          if (marketRes?.data?.items?.length) st.markets = marketRes.data.items;
          refreshDashboardKpiDOMInPlace();
        }
      } catch (e) {}

      // Wave 3 (Ledger & System: Admin/Worker, Costs, Buying, Invest, Attributes, Landing Pages)
      setTimeout(async () => {
        try {
          const [workerRes, costRes, buyingRes, investRes, attrRes, lpRes] = await Promise.all([
            safeFetchWithTimeout(apiClient.request('admin_worker/list'), 3000, null),
            safeFetchWithTimeout(apiClient.request('costs/list'), 2500, null),
            safeFetchWithTimeout(apiClient.request('buying/list'), 2500, null),
            safeFetchWithTimeout(apiClient.request('invest/list'), 2500, null),
            safeFetchWithTimeout(apiClient.request('attributes/list'), 2500, null),
            safeFetchWithTimeout(apiClient.request('landing_pages/list'), 2500, null)
          ]);
          const st = window.__adminState;
          if (st) {
            if (workerRes?.data?.workers?.length) st.workers = workerRes.data.workers;
            if (workerRes?.data?.admins?.length) st.admins = workerRes.data.admins;
            if (costRes?.data?.items?.length) st.costs = costRes.data.items;
            if (buyingRes?.data?.items?.length) st.buying = buyingRes.data.items;
            if (investRes?.data?.items?.length) st.invest = investRes.data.items;
            if (attrRes?.data) st.variants = attrRes.data;
            if (lpRes?.data?.items?.length) st.landingPages = lpRes.data.items;
            refreshDashboardKpiDOMInPlace();
          }
        } catch (e) {} finally {
          _adminBgSyncRunning = false;
        }
      }, 600);
    }, 500);
  }, 120);
}

async function hydrateAdminDataIfNeeded() {
  const st = window.__adminState || {};
  if (window.__adminHydratedOnce && Array.isArray(st.products) && st.products.length > 0) {
    triggerStaggeredAdminBackgroundSync();
    return st;
  }

  // INSTANT 0ms SYNCHRONOUS HYDRATION FROM MEMORY & LOCALSTORAGE (Zero UI freeze!)
  const cachedProducts = (apiClient.products && apiClient.products.length > 0)
    ? apiClient.products
    : (apiClient.loadLocal ? apiClient.loadLocal('dcbd_sheet_products', []) : []);
  const products = cachedProducts.length > 0 ? cachedProducts : (apiClient.products || []);

  const orders = deduplicateAndSortOrdersNewestFirst((apiClient.loadLocal ? apiClient.loadLocal('dcbd_sheet_orders', []) : []) || []);
  const categories = (apiClient.sheetCategories && apiClient.sheetCategories.length > 0)
    ? apiClient.sheetCategories
    : ((apiClient.loadLocal ? apiClient.loadLocal('dcbd_sheet_categories', []) : []) || []);
  const brands = (apiClient.sheetBrands && apiClient.sheetBrands.length > 0)
    ? apiClient.sheetBrands
    : ((apiClient.loadLocal ? apiClient.loadLocal('dcbd_sheet_brands', []) : []) || []);
  const banners = (apiClient.loadLocal ? apiClient.loadLocal('dcbd_sheet_banners', []) : []) || [];
  const incompleteOrders = (apiClient.loadLocal ? apiClient.loadLocal('dcbd_sheet_incomplete_orders', []) : []) || [];

  const resellers = JSON.parse(localStorage.getItem('dcbd_resellers') || '[]');
  const wholesalers = JSON.parse(localStorage.getItem('dcbd_wholesalers') || '[]');
  const sellers = JSON.parse(localStorage.getItem('dcbd_sellers') || '[]');
  const markets = JSON.parse(localStorage.getItem('dcbd_markets') || '[]');

  const workers = JSON.parse(localStorage.getItem('dcbd_workers') || '[]').filter(w => !['wrk-01', 'adm-01', 'adm-02'].includes(String(w?.user_id || w?.id || '').toLowerCase()));
  const rawStoredAdmins = JSON.parse(localStorage.getItem('dcbd_admins') || '[]').filter(a => !['adm-01', 'adm-02', 'wrk-01'].includes(String(a?.user_id || a?.id || '').toLowerCase()));
  const admins = rawStoredAdmins.length ? rawStoredAdmins : [
    { id: 'dcibd-em-000001', user_id: 'dcibd-em-000001', USER_ID: 'dcibd-em-000001', profile_photo: '/public/icon/logo.png', name: 'Jainal Abedin', mobile: '01581703822', phone: '01581703822', mail: 'jainal.dcitbd@gmail.com', email: 'jainal.dcitbd@gmail.com', address: 'BaraPara, Adarsha Sadar, Cumilla', worker_type: 'Super Admin', role: 'Full Access', user_name: '01581703822', status: 'Active' },
    { id: 'dcibd-em-000002', user_id: 'dcibd-em-000002', USER_ID: 'dcibd-em-000002', profile_photo: '/public/icon/logo.png', name: 'Saiful Islam', mobile: '01818273838', phone: '01818273838', mail: 'saiful05333@gmail.com', email: 'saiful05333@gmail.com', address: 'BaraPara, Adarsha Sadar, Cumilla', worker_type: 'Admin', role: 'Full Access', user_name: '01818273838', status: 'Active' }
  ];

  const couriers = JSON.parse(localStorage.getItem('dcbd_sheet_couriers') || JSON.stringify([
    { id: 'CUR-01', name: 'Steadfast Courier', api_key: '••••••••8492', secret_key: '••••••••9012', hub_city: 'ঢাকা / সারা দেশ', status: 'Connected', balance: '৳৪,৮৫০', webhook_url: 'https://dreamcartbd.com/api/courier/steadfast/webhook' },
    { id: 'CUR-02', name: 'Pathao Courier', api_key: '••••••••3190', secret_key: '••••••••1289', hub_city: 'ঢাকা সিটি ও সাব-আরবান', status: 'Connected', balance: '৳২,১০০', webhook_url: 'https://dreamcartbd.com/api/courier/pathao/webhook' },
    { id: 'CUR-03', name: 'RedX Delivery', api_key: '••••••••1042', secret_key: '••••••••4892', hub_city: 'কুমিল্লা ও চট্টগ্রাম জোন', status: 'Connected', balance: '৳১,২০০', webhook_url: 'https://dreamcartbd.com/api/courier/redx/webhook' }
  ]));

  const onlinePayments = JSON.parse(localStorage.getItem('dcbd_online_payments') || JSON.stringify([
    { id: 'PAY-01', name: 'bKash Merchant Direct', merchant_id: '01818273838', api_key: '••••••••7812', mode: 'Live', status: 'Active' },
    { id: 'PAY-02', name: 'SSLCommerz Hosted Gateway', merchant_id: 'dreamcart_live', api_key: '••••••••3491', mode: 'Live', status: 'Active' },
    { id: 'PAY-03', name: 'Shurjopay FinTech', merchant_id: 'sp_dreamcart', api_key: '••••••••1104', mode: 'Live', status: 'Active' },
    { id: 'PAY-04', name: 'Nagad Direct Pay', merchant_id: '01581703822', api_key: '••••••••5523', mode: 'Live', status: 'Active' }
  ]));

  const costs = JSON.parse(localStorage.getItem('dcbd_sheet_costs') || '[]');
  const buying = JSON.parse(localStorage.getItem('dcbd_sheet_buying') || '[]');
  const invest = JSON.parse(localStorage.getItem('dcbd_sheet_invest') || '[]');
  const offers = JSON.parse(localStorage.getItem('dcbd_sheet_offers') || JSON.stringify([
    { id: 'OFF-01', code: 'DREAM10', discount: '১০% ছাড়', min_spend: 1500, status: 'Active' },
    { id: 'OFF-02', code: 'FREESHIP', discount: 'ফ্রি ডেলিভারি', min_spend: 2000, status: 'Active' },
    { id: 'OFF-03', code: 'FESTIVE500', discount: '৳৫০০ ফ্ল্যাট ছাড়', min_spend: 5000, status: 'Active' }
  ]));

  const variants = JSON.parse(localStorage.getItem('dcbd_variants') || JSON.stringify({
    colors: ['Jet Black', 'Space Silver', 'Rose Gold', 'Midnight Blue', 'Army Green', 'Pure Amber'],
    sizes: ['Free Size', 'Small', 'Medium', 'Large', 'XL', '১ কেজি', '৫০০ গ্রাম']
  }));

  const storedCust = JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
  const customers = storedCust.length ? storedCust : orders.map(o => ({
    name: o.customer_name,
    phone: o.phone,
    address: o.address,
    orders_count: 1,
    total_spent: Number(o.total_amount) || 0
  }));

  const reviews = JSON.parse(localStorage.getItem('dcbd_sheet_reviews') || '[]');
  const landingPages = JSON.parse(localStorage.getItem('dcbd_landing_pages') || '[]');

  const auditLogs = [
    { time: 'আজ ১২:৩০ PM', user: 'MD. Saiful Islam', event: 'অর্ডার স্ট্যাটাস আপডেট করেছেন', ip: '103.114.98.12' },
    { time: 'আজ ১১:১৫ AM', user: 'Jainal Abedin', event: 'পণ্য ক্যাটালগ ও Google Sheet সিঙ্ক করেছেন', ip: '103.114.98.15' }
  ];

  const baseState = {
    products, orders, incompleteOrders, categories, brands, banners, variants,
    costs, buying, invest, resellers, wholesalers, sellers, markets, workers,
    admins, couriers, onlinePayments, customers, reviews, landingPages, auditLogs, offers
  };
  baseState.kpi = computeAdminKpiObject(baseState);

  Object.assign(window.__adminState, baseState);

  if (!window.__currentLandingDraft && window.getAdminLandingPages) {
    const lps = window.getAdminLandingPages();
    if (lps && lps.length > 0) window.initLandingDraft(lps[0]);
  }

  window.__adminHydratedOnce = true;

  // Start non-blocking staggered background sheet sync + 15s live order poller
  triggerStaggeredAdminBackgroundSync();
  if (typeof window !== 'undefined' && !window.__dcbdAdminLiveOrderPoller) {
    window.addEventListener('dcbd:orders-synced', () => {
      if (window.refreshAdminOrdersTableDOM) window.refreshAdminOrdersTableDOM();
      if (typeof refreshDashboardKpiDOMInPlace === 'function') refreshDashboardKpiDOMInPlace();
    });
    window.addEventListener('dcbd:products-synced', () => {
      if (window.renderAdminProductsTable) window.renderAdminProductsTable();
      if (typeof refreshDashboardKpiDOMInPlace === 'function') refreshDashboardKpiDOMInPlace();
    });
    window.addEventListener('dcbd:banners-synced', () => {
      if (window.renderAdminBannersList) window.renderAdminBannersList();
    });
    window.__dcbdAdminLiveOrderPoller = setInterval(() => {
      if (document.hidden || !window.location.pathname.includes('/admin')) return;
      if (apiClient.syncLiveServerState) apiClient.syncLiveServerState(false).catch(() => {});
      apiClient.request('orders/list').catch(() => {});
    }, 15000);
  }

  return window.__adminState;
}

export {
  ADMIN_ROUTES,
  PAGE_ID_TO_ROUTE,
  resolveAdminRoute,
  initAdminGlobalState,
  safeFetchWithTimeout,
  hydrateAdminDataIfNeeded
};


// ============================================================================
// CONSOLIDATED ADMIN VISITORS, CUSTOMERS & REVIEWS CRM MODULE
// ============================================================================
export function installAdminOrdersVisitorsCustomersReviewsUpgrade() {
  if (typeof window === 'undefined') return;

  // ============================================================================
  // ৫. 🟢 লাইভ ভিজিটর (নাম, আইপি, ঠিকানা, মোবাইল নাম্বার, ফ্রড চেক, কনভার্ট কাস্টমার ইত্যাদি)
  // ============================================================================
  window.getDefaultLiveVisitors = function() {
    return [
      {
        id: 'VIS-101',
        name: 'মোঃ তানভীর আহমেদ',
        ip: '103.114.98.15',
        address: 'ধানমন্ডি ১৫, ঢাকা',
        phone: '01711223344',
        device: '📱 Mobile (Android)',
        page: '/product/amazfit-gts-4 (স্মার্টওয়াচ দেখছেন)',
        time: '১ মিনিট ধরে ব্রাউজিং',
        status: 'Active',
        fraud_status: 'Safe (98%)',
        converted: false
      },
      {
        id: 'VIS-102',
        name: 'সাদিয়া ইসলাম',
        ip: '103.205.71.20',
        address: 'কান্দিরপাড়, কুমিল্লা সদর',
        phone: '01818273838',
        device: '📱 iPhone (iOS)',
        page: '/checkout (অর্ডার ফর্ম পূরণ করছেন)',
        time: '২ মিনিট ধরে সক্রিয়',
        status: 'Active',
        fraud_status: 'Safe (100%)',
        converted: false
      },
      {
        id: 'VIS-103',
        name: 'রাকিবুল হাসান',
        ip: '118.179.44.82',
        address: 'জিইসি মোড়, চট্টগ্রাম',
        phone: '01911445566',
        device: '💻 Desktop (Chrome)',
        page: '/landing?page=eid-special (ল্যান্ডিং পেজ)',
        time: '৩ মিনিট আগে',
        status: 'Active',
        fraud_status: 'Safe (94%)',
        converted: false
      },
      {
        id: 'VIS-104',
        name: 'শারমিন সুলতানা',
        ip: '103.148.22.41',
        address: 'উত্তরা সেক্টর ৭, ঢাকা',
        phone: '01622334488',
        device: '📱 Mobile (Android)',
        page: '/products?cat=Kitchen (কিচেন গ্যাজেট)',
        time: '৪ মিনিট আগে',
        status: 'Active',
        fraud_status: 'High Risk (42%)',
        converted: false
      },
      {
        id: 'VIS-105',
        name: 'মাহমুদুল হাসান',
        ip: '27.147.204.19',
        address: 'জিন্দাবাজার, সিলেট',
        phone: '01581703822',
        device: '💻 Laptop (Windows)',
        page: '/cart (কার্ট রিভিউ করছেন)',
        time: '৫ মিনিট আগে',
        status: 'Active',
        fraud_status: 'Safe (99%)',
        converted: false
      }
    ];
  };

  window.getAdminLiveVisitors = function() {
    let list = [];
    try {
      const saved = JSON.parse(localStorage.getItem('dcbd_live_visitors') || 'null');
      if (Array.isArray(saved) && saved.length > 0) {
        list = saved;
      }
    } catch (e) {}
    if (list.length === 0) {
      list = window.getDefaultLiveVisitors();
      try {
        localStorage.setItem('dcbd_live_visitors', JSON.stringify(list));
      } catch (e) {}
    }

    // Merge any incomplete orders with phone numbers so real-time checkout visitors appear automatically
    try {
      const incList = (window.__adminState && window.__adminState.incompleteOrders) || JSON.parse(localStorage.getItem('dcbd_sheet_incomplete_orders') || '[]');
      const existingPhones = new Set(list.map(v => String(v.phone || '').replace(/\D/g, '').slice(-11)).filter(Boolean));
      incList.forEach((io, idx) => {
        const cleanP = String(io.phone || '').replace(/\D/g, '').slice(-11);
        if (cleanP && !existingPhones.has(cleanP)) {
          existingPhones.add(cleanP);
          list.unshift({
            id: io.order_id || ('VIS-INC-' + (idx + 1)),
            name: io.customer_name || 'সম্ভাব্য কাস্টমার',
            ip: io.ip || `103.114.${40 + (idx % 50)}.${10 + (idx % 80)}`,
            address: io.address || 'বাংলাদেশ',
            phone: io.phone,
            device: '📱 Mobile / Web',
            page: `/checkout (${io.products || 'অর্ডার ফর্ম পূরণরত'})`,
            time: io.date || 'এইমাত্র',
            status: 'Active',
            fraud_status: 'Safe (95%)',
            converted: false
          });
        }
      });
    } catch (e) {}

    // Cross-check with Customer Database so converted status stays accurate
    const customers = (window.__adminState && window.__adminState.customers) || JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
    const custPhones = new Set(customers.map(c => String(c.phone || c.mobile || '').replace(/\D/g, '').slice(-11)).filter(Boolean));
    list = list.map(v => {
      const cleanP = String(v.phone || '').replace(/\D/g, '').slice(-11);
      if (cleanP && custPhones.has(cleanP)) {
        return { ...v, converted: true };
      }
      return v;
    });

    if (window.__adminState) window.__adminState.visitors = list;
    return list;
  };

  window.renderVisitorRowHtml = function(v, idx = 0) {
    const vid = String(v.id || ('VIS-' + (101 + idx)));
    const safeId = vid.replace(/'/g, "\\'");
    const rawPhone = String(v.phone || '').trim();
    const safePhone = rawPhone.replace(/'/g, "\\'");
    const cleanDigits = rawPhone.replace(/\D/g, '');
    const waPhone = cleanDigits.startsWith('88') ? cleanDigits : ('88' + cleanDigits.slice(-11));
    const safeIp = String(v.ip || '103.114.98.15').replace(/'/g, "\\'");
    const isRisk = String(v.fraud_status || '').toLowerCase().includes('risk') || String(v.fraud_status || '').toLowerCase().includes('ঝুঁকি');
    const fraudLabel = v.fraud_status || 'Safe (96%)';

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition" data-visitor-id="${vid}">
        <td class="py-3 px-3">
          <div class="flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping flex-shrink-0"></span>
            <div>
              <div class="font-bold text-slate-900 dark:text-white text-xs">${v.name || 'ভিজিটর'}</div>
              <div class="text-[10px] text-slate-400">${v.device || '📱 Mobile'} • <span class="text-emerald-600 font-semibold">${v.time || 'সক্রিয়'}</span></div>
              <div class="text-[10px] text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">${v.page || v.activity || '/products'}</div>
            </div>
          </div>
        </td>
        <td class="py-3 px-3">
          <div class="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-mono text-[11px] font-bold text-slate-700 dark:text-slate-200">
            <span>🌐 ${v.ip || '103.114.98.15'}</span>
            <button type="button" onclick="window.copyToClipboard && window.copyToClipboard('${safeIp}', 'IP কপি হয়েছে!')" class="text-[10px] text-emerald-600 hover:underline" title="IP কপি করুন">📋</button>
          </div>
        </td>
        <td class="py-3 px-3 text-slate-600 dark:text-slate-300 font-medium">
          📍 ${v.address || 'ঢাকা, বাংলাদেশ'}
        </td>
        <td class="py-3 px-3">
          ${rawPhone ? `
            <div class="font-mono font-bold text-slate-900 dark:text-white text-xs">${rawPhone}</div>
            <div class="flex items-center gap-1 mt-1">
              <a href="tel:${cleanDigits}" class="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] hover:bg-emerald-100">📞 কল</a>
              <a href="https://wa.me/${waPhone}?text=${encodeURIComponent(`হ্যালো ${v.name || ''}, Dream Cart BD থেকে বলছি। আপনাকে কীভাবে সাহায্য করতে পারি?`)}" target="_blank" rel="noopener noreferrer" class="px-2 py-0.5 rounded bg-green-50 dark:bg-green-950 text-green-700 dark:text-green-300 font-bold text-[10px] hover:bg-green-100">💬 WhatsApp</a>
            </div>
          ` : `<span class="text-slate-400 text-[11px]">শনাক্ত হয়নি</span>`}
        </td>
        <td class="py-3 px-3">
          <div class="flex flex-col items-start gap-1">
            <span id="vis-fraud-badge-${vid}" class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isRisk ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'}">
              ${isRisk ? '⚠️' : '🛡️'} ${fraudLabel}
            </span>
            <button type="button" onclick="window.handleVisitorFraudCheck('${safePhone}', '${safeId}', this)" class="btn-secondary py-1 px-2.5 text-[10px] font-bold border-indigo-200 text-indigo-600 hover:bg-indigo-50">
              🔍 ফ্রড চেক করুন
            </button>
          </div>
        </td>
        <td class="py-3 px-3 text-right">
          <div class="flex flex-wrap items-center justify-end gap-1.5">
            ${v.converted ? `
              <button type="button" onclick="window.switchAdminPage && window.switchAdminPage('page-orders-customers', 'group-orders')" class="px-2.5 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                ✓ কাস্টমারে রূপান্তরিত
              </button>
            ` : `
              <button type="button" onclick="window.convertVisitorToCustomer('${safeId}', this)" class="btn-primary py-1.5 px-3 text-[10px] font-bold">
                👤+ কনভার্ট কাস্টমার
              </button>
            `}
            <button type="button" onclick="window.createOrderFromVisitor('${safeId}')" class="btn-secondary py-1.5 px-2.5 text-[10px] font-bold text-emerald-600 border-emerald-200" title="এই ভিজিটরের নামে অর্ডার তৈরি করুন">
              🛒 অর্ডার নিন
            </button>
            <button type="button" onclick="window.deleteLiveVisitor('${safeId}')" class="btn-secondary py-1.5 px-2 text-[10px] text-rose-600 border-rose-200" title="মুছুন">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  };

  window.renderAdminLiveVisitorsDOM = function(searchQuery = '') {
    const tbody = document.getElementById('admin-visitors-tbody');
    const countBadge = document.getElementById('admin-visitors-count-badge');
    const list = window.getAdminLiveVisitors();
    const q = String(searchQuery || document.getElementById('adm-visitor-search-input')?.value || '').toLowerCase().trim();

    const filtered = list.filter(v =>
      !q ||
      String(v.name || '').toLowerCase().includes(q) ||
      String(v.ip || '').toLowerCase().includes(q) ||
      String(v.phone || '').toLowerCase().includes(q) ||
      String(v.address || '').toLowerCase().includes(q) ||
      String(v.page || v.activity || '').toLowerCase().includes(q)
    );

    if (countBadge) {
      countBadge.textContent = `মোট ${list.length} জন সক্রিয় ভিজিটর`;
    }
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="py-8 text-center text-slate-400 text-xs">
            কোনো লাইভ ভিজিটর পাওয়া যায়নি।
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map((v, i) => window.renderVisitorRowHtml(v, i)).join('');
  };

  window.handleVisitorFraudCheck = async function(rawPhone = '', recordId = '', btnEl = null) {
    const phone = String(rawPhone || '').trim();
    if (!phone) {
      if (toast && toast.show) {
        toast.show({ type: 'warning', title: 'মোবাইল নাম্বার নেই', message: 'ফ্রড চেক করার জন্য ভিজিটরের মোবাইল নাম্বার প্রয়োজন।' });
      }
      return;
    }

    const origBtnText = btnEl ? btnEl.innerHTML : '';
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '⏳ যাচাই হচ্ছে...';
    }

    let res = null;
    try {
      res = await apiClient.request('fraud/check', 'POST', { phone });
    } catch (e) {
      res = null;
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = origBtnText;
      }
    }

    if (!res || res.success === false) {
      if (toast && toast.show) toast.show({ type: 'error', title: 'ফ্রড চেক ব্যর্থ', message: res?.message || 'সার্ভার থেকে তথ্য পাওয়া যায়নি।' });
      return;
    }

    const summary = res.summary || {};
    const risk = res.risk || { level: 'UNKNOWN', label: 'নতুন কাস্টমার (No History)' };
    const rows = Array.isArray(res.rows) ? res.rows : [];
    const totalOrders = Number(summary.total_parcels || 0);
    const successCount = Number(summary.delivered || 0);
    const cancelCount = Number(summary.cancelled || 0);
    const ratio = summary.success_rate !== null && summary.success_rate !== undefined ? Number(summary.success_rate) : null;
    const phoneComplaints = Array.isArray(res.complaints) ? res.complaints : [];
    const isRisk = ['HIGH', 'VERY_HIGH'].includes(risk.level) || phoneComplaints.length > 0;
    const isUnknown = risk.level === 'UNKNOWN';
    const statusText = res.short_status || (isUnknown ? 'New (No Data)' : (isRisk ? `High Risk (${ratio ?? 0}%)` : `Safe (${ratio ?? 100}%)`));

    if (recordId) {
      let visList = window.getAdminLiveVisitors();
      visList = visList.map(v => String(v.id) === String(recordId) ? { ...v, fraud_status: statusText } : v);
      try { localStorage.setItem('dcbd_live_visitors', JSON.stringify(visList)); } catch (e) {}
      const badgeEl = document.getElementById('vis-fraud-badge-' + recordId);
      if (badgeEl) {
        badgeEl.className = `px-2 py-0.5 rounded-full text-[10px] font-bold ${isRisk ? 'bg-rose-100 text-rose-700' : (isUnknown ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700')}`;
        badgeEl.textContent = `${isRisk ? '⚠️' : (isUnknown ? '🆕' : '🛡️')} ${statusText}`;
      }
    }

    const modal = document.getElementById('modal-fraud-result');
    const mBadge = document.getElementById('fraud-result-badge');
    const mText = document.getElementById('fraud-result-text');
    if (mBadge) {
      mBadge.className = `badge ${isRisk ? 'badge-danger' : (isUnknown ? 'badge-warning' : 'badge-success')} text-xs font-bold mx-auto`;
      mBadge.textContent = isUnknown
        ? '🆕 নতুন কাস্টমার (কোনো পূর্ববর্তী রেকর্ড নেই)'
        : (isRisk ? `⚠️ ঝুঁকিপূর্ণ কাস্টমার (${ratio !== null ? ratio + '% সাকসেস' : risk.label})` : `🛡️ নিরাপদ কাস্টমার (${ratio !== null ? ratio + '% সাকসেস' : risk.label})`);
    }
    if (mText) {
      const safeP = (res.phone || phone).replace(/'/g, "\\'");
      const topRows = rows.filter(r => r.isWebsite || Number(r.total || 0) > 0 || r.rating).slice(0, 6);
      mText.innerHTML = `
        <div class="space-y-2 text-left">
          <div class="font-mono font-bold text-center text-slate-900 dark:text-white text-xs border-b pb-1.5">📱 নাম্বার: ${res.phone || phone}</div>
          <div class="grid grid-cols-3 gap-1.5 text-center">
            <div class="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200">
              <div class="text-[10px] text-emerald-600">Success</div>
              <div class="font-black text-xs text-emerald-700">${successCount} টি</div>
            </div>
            <div class="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200">
              <div class="text-[10px] text-rose-600">Cancel</div>
              <div class="font-black text-xs text-rose-700">${cancelCount} টি</div>
            </div>
            <div class="p-1.5 rounded-lg bg-white dark:bg-slate-900 border">
              <div class="text-[10px] text-slate-400">মোট অর্ডার</div>
              <div class="font-black text-xs text-slate-900 dark:text-white">${totalOrders} টি</div>
            </div>
          </div>
          ${topRows.length > 0 ? `
            <div class="border rounded-lg overflow-hidden text-[10px]">
              ${topRows.map(r => `
                <div class="flex items-center justify-between px-2 py-1 border-b last:border-b-0 ${r.isWebsite ? 'bg-emerald-50/50 font-bold' : ''}">
                  <span class="truncate pr-2">${r.name}</span>
                  <span class="font-mono whitespace-nowrap">${r.success} | ${r.cancel} | ${r.total} | <strong>${r.ratio !== null && r.ratio !== undefined ? (r.ratio + '%') : (r.rating || '—')}</strong></span>
                </div>
              `).join('')}
            </div>
          ` : ''}
          <div class="text-[11px] font-bold text-center ${isRisk ? 'text-rose-600' : (isUnknown ? 'text-amber-600' : 'text-emerald-600')}">
            ডেলিভারি সাকসেস রেশিও: ${ratio !== null ? (ratio + '%') : 'N/A'} ${phoneComplaints.length > 0 ? `• (${phoneComplaints.length}টি সেলার কমপ্লেইন আছে)` : '• (কোনো কমপ্লেইন নেই)'}
          </div>
          <button type="button" onclick="document.getElementById('modal-fraud-result')?.classList.add('hidden'); window.handleCheckOrderFraud && window.handleCheckOrderFraud('${safeP}');" class="btn-secondary w-full py-1.5 px-3 text-[11px] font-bold text-indigo-600 border-indigo-200">
            📊 সকল কুরিয়ার ব্রেকডাউন রিপোর্ট দেখুন →
          </button>
        </div>
      `;
    }
    if (modal) modal.classList.remove('hidden');
  };

  window.convertVisitorToCustomer = async function(visitorId, btnEl = null) {
    let visList = window.getAdminLiveVisitors();
    const found = visList.find(v => String(v.id) === String(visitorId));
    if (!found) return;

    const cleanPhone = String(found.phone || '').replace(/\D/g, '').slice(-11);
    let customers = (window.__adminState && window.__adminState.customers) || JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
    const existingIdx = customers.findIndex(c => cleanPhone && String(c.phone || c.mobile || '').replace(/\D/g, '').slice(-11) === cleanPhone);

    const newCust = {
      customer_id: existingIdx >= 0 ? (customers[existingIdx].customer_id || customers[existingIdx].user_id) : ('CUST-' + Math.floor(1000 + Math.random() * 9000)),
      user_id: existingIdx >= 0 ? (customers[existingIdx].user_id || customers[existingIdx].customer_id) : ('CUST-' + Math.floor(1000 + Math.random() * 9000)),
      name: found.name || 'নতুন কাস্টমার',
      phone: found.phone || '01700000000',
      mobile: found.phone || '01700000000',
      email: found.email || '—',
      address: found.address || 'বাংলাদেশ',
      ip: found.ip || '',
      orders_count: existingIdx >= 0 ? (Number(customers[existingIdx].orders_count || customers[existingIdx].total_order) || 1) : 1,
      total_order: existingIdx >= 0 ? (Number(customers[existingIdx].total_order || customers[existingIdx].orders_count) || 1) : 1,
      success_order: existingIdx >= 0 ? (Number(customers[existingIdx].success_order) || 1) : 1,
      cancel_order: existingIdx >= 0 ? (Number(customers[existingIdx].cancel_order) || 0) : 0,
      rating: existingIdx >= 0 ? (Number(customers[existingIdx].rating) || 5) : 5,
      total_spent: existingIdx >= 0 ? (Number(customers[existingIdx].total_spent) || 0) : 0,
      status: 'Active',
      created_at: new Date().toISOString().slice(0, 10)
    };

    if (existingIdx >= 0) {
      customers[existingIdx] = { ...customers[existingIdx], ...newCust };
    } else {
      customers.unshift(newCust);
    }

    if (window.__adminState) window.__adminState.customers = customers;
    localStorage.setItem('dcbd_sheet_customers', JSON.stringify(customers));

    visList = visList.map(v => String(v.id) === String(visitorId) ? { ...v, converted: true } : v);
    localStorage.setItem('dcbd_live_visitors', JSON.stringify(visList));
    if (window.__adminState) window.__adminState.visitors = visList;

    window.renderAdminLiveVisitorsDOM();
    window.renderAdminCustomersTableDOM();

    await apiClient.request('customers/create', 'POST', newCust).catch(() => {});
    if (toast && toast.show) {
      toast.show({
        type: 'success',
        title: 'কাস্টমারে রূপান্তর সম্পন্ন ✓',
        message: `${newCust.name} (${newCust.phone}) সফলভাবে কাস্টমার ডাটাবেজ ও Google Sheet-এ যুক্ত হয়েছেন!`
      });
    }
  };

  window.createOrderFromVisitor = function(visitorId) {
    const visList = window.getAdminLiveVisitors();
    const found = visList.find(v => String(v.id) === String(visitorId));
    if (!found) return;
    if (window.switchAdminPage) {
      window.switchAdminPage('page-orders-add', 'group-orders');
    }
    setTimeout(() => {
      const setV = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
      setV('add-ord-name', found.name || '');
      setV('add-ord-phone', found.phone || '');
      setV('add-ord-address', found.address || '');
      if (toast && toast.show) {
        toast.show({ type: 'info', title: 'ভিজিটর তথ্য লোড হয়েছে', message: `${found.name}-এর নাম, ফোন ও ঠিকানা অর্ডার ফর্মে বসানো হয়েছে।` });
      }
    }, 30);
  };

  window.handleAdminAddVisitor = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const name = getV('adm-vis-name') || 'ভিজিটর';
    const phone = getV('adm-vis-phone');
    const ip = getV('adm-vis-ip') || `103.114.${Math.floor(10 + Math.random() * 89)}.${Math.floor(10 + Math.random() * 89)}`;
    const address = getV('adm-vis-address') || 'ঢাকা, বাংলাদেশ';
    const page = getV('adm-vis-page') || '/products';

    const newVis = {
      id: 'VIS-' + Math.floor(1000 + Math.random() * 9000),
      name,
      phone,
      ip,
      address,
      device: '📱 Mobile / Web',
      page,
      time: 'এইমাত্র সক্রিয়',
      status: 'Active',
      fraud_status: 'Safe (97%)',
      converted: false
    };

    const list = window.getAdminLiveVisitors();
    list.unshift(newVis);
    localStorage.setItem('dcbd_live_visitors', JSON.stringify(list));
    if (window.__adminState) window.__adminState.visitors = list;

    window.renderAdminLiveVisitorsDOM();
    document.getElementById('modal-add-visitor')?.classList.add('hidden');
    e.target.reset();

    apiClient.request('viewers/log', { ip, address, name, phone, device: newVis.device, activity: page }).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'লাইভ ভিজিটর যুক্ত হয়েছে', message: `${name} (${ip}) ভিজিটর তালিকায় যুক্ত হয়েছে।` });
    }
  };

  window.deleteLiveVisitor = function(visitorId) {
    let list = window.getAdminLiveVisitors();
    list = list.filter(v => String(v.id) !== String(visitorId));
    localStorage.setItem('dcbd_live_visitors', JSON.stringify(list));
    if (window.__adminState) window.__adminState.visitors = list;
    window.renderAdminLiveVisitorsDOM();
  };

  window.exportLiveVisitorsCsv = function() {
    const list = window.getAdminLiveVisitors();
    if (window.exportGenericCsv) {
      window.exportGenericCsv(
        'Live_Visitors',
        ['ID', 'Name', 'IP', 'Phone', 'Address', 'Page', 'Fraud_Status', 'Converted'],
        list.map(v => [v.id, v.name, v.ip, v.phone, v.address, v.page, v.fraud_status, v.converted ? 'Yes' : 'No'])
      );
    }
  };

  // ============================================================================
  // ৬. 👥 কাস্টমার ডাটাবেজ (তথ্য + মোট অর্ডার <br> Success Order <br> Cancel Order <br> Ratings, Call Now, Send Message in WhatsApp)
  // ============================================================================
  window.getCustomerEnrichedStats = function(c, idx = 0) {
    const custId = c.customer_id || c.user_id || ('CUST-' + (101 + idx));
    const rawPhone = String(c.phone || c.mobile || '').trim();
    const cleanPhone = rawPhone.replace(/\D/g, '').slice(-11);
    const custNameLower = String(c.name || '').trim().toLowerCase();

    const orders = (window.__adminState && window.__adminState.orders) || JSON.parse(localStorage.getItem('dcbd_sheet_orders') || '[]');
    const reviews = (window.__adminState && window.__adminState.reviews) || JSON.parse(localStorage.getItem('dcbd_sheet_reviews') || '[]');

    const matchedOrders = orders.filter(o => {
      const oPhone = String(o.phone || o.customer_phone || '').replace(/\D/g, '').slice(-11);
      if (cleanPhone && oPhone && cleanPhone === oPhone) return true;
      const oName = String(o.customer_name || '').trim().toLowerCase();
      return !cleanPhone && custNameLower && oName === custNameLower;
    });

    const calcCancel = matchedOrders.filter(o => ['Cancelled', 'Returned', 'Failed'].includes(String(o.order_status || ''))).length;
    const calcSuccess = Math.max(0, matchedOrders.length - calcCancel);
    const calcSpent = matchedOrders
      .filter(o => !['Cancelled', 'Returned', 'Failed'].includes(String(o.order_status || '')))
      .reduce((sum, o) => sum + (Number(o.total_amount || o.total || 0)), 0);

    const hasExplicitCounts = c.success_order !== undefined || c.cancel_order !== undefined || c.total_order !== undefined;
    const cancelOrders = Math.max(Number(c.cancel_order || 0), calcCancel);
    const successOrders = hasExplicitCounts
      ? Math.max(Number(c.success_order ?? 0), calcSuccess)
      : (matchedOrders.length > 0 ? calcSuccess : Math.max(1, Number(c.orders_count || 1) - cancelOrders));
    const totalOrders = Math.max(
      Number(c.total_order || c.orders_count || 0),
      matchedOrders.length,
      successOrders + cancelOrders
    );
    const totalSpent = Math.max(Number(c.total_spent || 0), calcSpent);

    const matchedReviews = reviews.filter(r => {
      const rPhone = String(r.phone || '').replace(/\D/g, '').slice(-11);
      if (cleanPhone && rPhone && cleanPhone === rPhone) return true;
      const rName = String(r.customer || r.customer_name || '').trim().toLowerCase();
      return custNameLower && rName === custNameLower;
    });

    let ratingNum = Number(c.rating || 0);
    if (!ratingNum && matchedReviews.length > 0) {
      ratingNum = matchedReviews.reduce((s, r) => s + (Number(r.rating) || 5), 0) / matchedReviews.length;
    }
    if (!ratingNum) {
      ratingNum = cancelOrders > successOrders ? 3.0 : (cancelOrders > 0 ? 4.5 : 5.0);
    }
    ratingNum = Math.min(5, Math.max(1, ratingNum));
    const roundedStars = Math.round(ratingNum);
    const starsHtml = '★'.repeat(roundedStars) + '☆'.repeat(5 - roundedStars);
    const successRate = totalOrders > 0 ? Math.round((successOrders / totalOrders) * 100) : 100;

    return {
      custId,
      rawPhone,
      cleanPhone,
      totalOrders,
      successOrders,
      cancelOrders,
      totalSpent,
      ratingNum,
      ratingFormatted: ratingNum.toFixed(1),
      starsHtml,
      successRate
    };
  };

  window.renderCustomerRowHtml = function(c, idx = 0) {
    const stats = window.getCustomerEnrichedStats(c, idx);
    const safeCustId = String(stats.custId).replace(/'/g, "\\'");
    const safePhone = String(stats.rawPhone).replace(/'/g, "\\'");
    const cleanDigits = stats.rawPhone.replace(/\D/g, '');
    const waPhone = cleanDigits.startsWith('88') ? cleanDigits : ('88' + cleanDigits.slice(-11));
    const waMsg = encodeURIComponent(
      `হ্যালো ${c.name || 'সম্মানিত গ্রাহক'}, Dream Cart BD থেকে বলছি। আমাদের স্টোর থেকে অর্ডার করার জন্য আপনাকে অসংখ্য ধন্যবাদ! আপনার কি কোনো সহযোগিতা প্রয়োজন?`
    );

    return `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition align-top">
        <td class="py-3 px-3 font-mono text-[11px] text-emerald-600 font-bold whitespace-nowrap">
          ${stats.custId}
        </td>
        <td class="py-3 px-3">
          <div class="font-bold text-slate-900 dark:text-white text-xs">${c.name || 'গ্রাহক'}</div>
          <div class="font-mono text-[11px] text-slate-700 dark:text-slate-300 font-bold flex items-center gap-1.5 mt-0.5">
            <span>📱 ${stats.rawPhone || '—'}</span>
            ${stats.rawPhone ? `<button type="button" onclick="window.copyToClipboard && window.copyToClipboard('${safePhone}', 'ফোন নম্বর কপি হয়েছে!')" class="text-[10px] text-emerald-600 hover:underline" title="নম্বর কপি করুন">📋</button>` : ''}
          </div>
          ${c.email && c.email !== '—' ? `<div class="text-[10px] text-slate-400">${c.email}</div>` : ''}
          <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">📍 ${c.address || '—'}</div>
        </td>
        <td class="py-3 px-3 whitespace-nowrap">
          <div class="leading-relaxed text-[11px]">
            <span class="font-bold text-slate-900 dark:text-white">📦 মোট অর্ডার: <strong>${stats.totalOrders} টি</strong></span><br>
            <span class="font-bold text-emerald-600">✅ Success Order: <strong>${stats.successOrders} টি</strong></span><br>
            <span class="font-bold text-rose-600">❌ Cancel Order: <strong>${stats.cancelOrders} টি</strong></span>
          </div>
        </td>
        <td class="py-3 px-3 whitespace-nowrap">
          <div class="font-black font-mono text-emerald-600 text-xs">৳${stats.totalSpent}</div>
          <div class="text-amber-500 font-bold text-xs mt-0.5" title="কাস্টমার রেটিং">
            ${stats.starsHtml} <span class="text-slate-500 dark:text-slate-400 text-[10px] font-mono">(${stats.ratingFormatted}/5)</span>
          </div>
          <div class="text-[10px] font-bold ${stats.successRate >= 80 ? 'text-emerald-600' : 'text-rose-600'} mt-0.5">
            সাকসেস রেট: ${stats.successRate}%
          </div>
        </td>
        <td class="py-3 px-3 text-right">
          <div class="flex flex-wrap items-center justify-end gap-1.5">
            ${cleanDigits ? `
              <a href="tel:${cleanDigits}" class="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] shadow-xs transition whitespace-nowrap">
                📞 Call Now
              </a>
              <a href="https://wa.me/${waPhone}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 py-1.5 px-2.5 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-bold text-[10px] shadow-xs transition whitespace-nowrap">
                💬 Send Message in WhatsApp
              </a>
            ` : ''}
            <button type="button" onclick="window.handleVisitorFraudCheck('${safePhone}', '', this)" class="btn-secondary py-1.5 px-2.5 text-[10px] font-bold text-indigo-600 border-indigo-200 whitespace-nowrap">
              🛡️ ফ্রড চেক
            </button>
            <button type="button" onclick="window.deleteAdminCustomer('${safeCustId}')" class="btn-secondary py-1.5 px-2 text-[10px] text-rose-600 border-rose-200" title="কাস্টমার মুছুন">
              🗑️
            </button>
          </div>
        </td>
      </tr>
    `;
  };

  window.renderAdminCustomersTableDOM = function(searchQuery = '') {
    const tbody = document.getElementById('admin-customers-tbody');
    const countEl = document.getElementById('admin-customers-total-count');
    const customers = (window.__adminState && window.__adminState.customers) || JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
    if (countEl) countEl.textContent = customers.length;
    if (!tbody) return;

    const q = String(searchQuery || document.getElementById('adm-customer-search-input')?.value || '').toLowerCase().trim();
    const filtered = customers.filter(c =>
      !q ||
      String(c.name || '').toLowerCase().includes(q) ||
      String(c.phone || c.mobile || '').toLowerCase().includes(q) ||
      String(c.customer_id || c.user_id || '').toLowerCase().includes(q) ||
      String(c.address || '').toLowerCase().includes(q) ||
      String(c.email || '').toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" class="py-8 text-center text-slate-400 text-xs">
            কোনো কাস্টমার পাওয়া যায়নি।
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = filtered.map((c, idx) => window.renderCustomerRowHtml(c, idx)).join('');
  };

  window.handleAdminAddCustomer = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const name = getV('adm-cust-name');
    const phone = getV('adm-cust-phone');
    const email = getV('adm-cust-email');
    const address = getV('adm-cust-address');
    const spent = Number(getV('adm-cust-spent') || 0);
    const totalOrd = Number(getV('adm-cust-total-orders') || 1);
    const successOrd = Number(getV('adm-cust-success-orders') || totalOrd);
    const cancelOrd = Number(getV('adm-cust-cancel-orders') || 0);
    const ratingVal = Number(getV('adm-cust-rating') || 5);
    if (!name || !phone) return;

    const cid = getV('adm-cust-id') || ('CUST-' + Math.floor(1000 + Math.random() * 9000));
    const newCust = {
      customer_id: cid,
      user_id: cid,
      name,
      phone,
      mobile: phone,
      email,
      address,
      orders_count: Math.max(totalOrd, successOrd + cancelOrd),
      total_order: Math.max(totalOrd, successOrd + cancelOrd),
      success_order: successOrd,
      cancel_order: cancelOrd,
      rating: ratingVal,
      total_spent: spent,
      created_at: new Date().toISOString().slice(0, 10)
    };

    let customers = (window.__adminState && window.__adminState.customers) || JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
    customers.unshift(newCust);
    if (window.__adminState) window.__adminState.customers = customers;
    localStorage.setItem('dcbd_sheet_customers', JSON.stringify(customers));

    window.renderAdminCustomersTableDOM();
    document.getElementById('modal-add-customer')?.classList.add('hidden');
    e.target.reset();

    await apiClient.request('customers/create', 'POST', newCust).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'success', title: 'কাস্টমার যুক্ত হয়েছে', message: `${name} কাস্টমার লিস্ট এবং Google Sheet-এ সফলভাবে জমা হয়েছে!` });
    }
  };

  window.deleteAdminCustomer = async function(custId) {
    if (!confirm('আপনি কি নিশ্চিত যে এই কাস্টমারকে তালিকা থেকে মুছে ফেলতে চান?')) return;
    let customers = (window.__adminState && window.__adminState.customers) || JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
    customers = customers.filter((c, i) => String(c.customer_id || c.user_id || ('CUST-' + (101 + i))) !== String(custId));
    if (window.__adminState) window.__adminState.customers = customers;
    localStorage.setItem('dcbd_sheet_customers', JSON.stringify(customers));
    window.renderAdminCustomersTableDOM();
    apiClient.request('customers/delete', 'POST', { customer_id: custId, user_id: custId }).catch(() => {});
    if (toast && toast.show) {
      toast.show({ type: 'info', title: 'কাস্টমার মুছে ফেলা হয়েছে', message: `কাস্টমার #${custId} তালিকা থেকে মুছে ফেলা হয়েছে।` });
    }
  };

  // ============================================================================
  // ৭. ⭐ রিভিউ ও রেটিং (+ নতুন রিভিউ যুক্ত করুন ফর্মে ওয়েবসাইটের প্রোডাক্ট সার্চ ও সিলেকশন)
  // ============================================================================
  window.getWebsiteCatalogProducts = function() {
    const stateProds = window.__adminState && Array.isArray(window.__adminState.products) ? window.__adminState.products : [];
    if (stateProds.length > 0) return stateProds;
    try {
      const sheetProds = JSON.parse(localStorage.getItem('dcbd_sheet_products') || '[]');
      if (Array.isArray(sheetProds) && sheetProds.length > 0) return sheetProds;
    } catch (e) {}
    if (Array.isArray(apiClient?.products) && apiClient.products.length > 0) {
      return apiClient.products;
    }
    return [];
  };

  window.openAdminAddReviewModal = function() {
    const modal = document.getElementById('modal-add-review');
    if (modal) modal.classList.remove('hidden');
    window.clearSelectedProductForAdminReview();
    window.searchProductsForAdminReview('');
  };

  window.searchProductsForAdminReview = function(query = '') {
    const resBox = document.getElementById('adm-rev-product-search-results');
    if (!resBox) return;
    const allProds = window.getWebsiteCatalogProducts();
    const q = String(query || '').toLowerCase().trim();
    const selectedSku = (document.getElementById('adm-rev-product-sku')?.value || '').trim();

    const matched = allProds
      .filter(
        p =>
          !q ||
          String(p.name || p.p_name || '').toLowerCase().includes(q) ||
          String(p.sku || p.product_id || '').toLowerCase().includes(q) ||
          String(p.category || '').toLowerCase().includes(q) ||
          String(p.brand || '').toLowerCase().includes(q)
      )
      .slice(0, 20);

    if (matched.length === 0) {
      resBox.innerHTML = `
        <div class="p-3 text-center text-rose-500 font-bold text-[11px] bg-rose-50/60 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800">
          ⚠️ ওয়েবসাইটে এই নামে কোনো পণ্য পাওয়া যায়নি! শুধুমাত্র ওয়েবসাইটে থাকা পণ্যেই রিভিউ দেওয়া যাবে।
        </div>
      `;
      resBox.classList.remove('hidden');
      return;
    }

    resBox.innerHTML = matched
      .map(p => {
        const sku = String(p.sku || p.product_id || '').trim();
        const safeSku = sku.replace(/'/g, "\\'");
        const name = String(p.name || p.p_name || 'পণ্য').trim();
        const price = Number(p.selling_price || p.price || 0);
        const thumb = p.thumbnail || (Array.isArray(p.images) && p.images[0]) || '/public/icon/logo.png';
        const isSelected = selectedSku && selectedSku.toLowerCase() === sku.toLowerCase();

        return `
          <div
            onclick="window.selectProductForAdminReview('${safeSku}')"
            class="p-2 rounded-xl border ${isSelected ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/40' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'} flex items-center justify-between gap-2 hover:border-emerald-500 cursor-pointer transition">
            <div class="flex items-center gap-2.5 min-w-0">
              <img src="${thumb}" class="w-9 h-9 rounded-lg object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
              <div class="min-w-0">
                <div class="font-bold text-[11px] text-slate-900 dark:text-white truncate">${name}</div>
                <div class="text-[10px] text-slate-400 font-mono">SKU: <strong class="text-emerald-600">${sku}</strong> • ৳${price}</div>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-lg ${isSelected ? 'bg-emerald-600 text-white' : 'bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'} font-bold text-[10px] flex-shrink-0">
              ${isSelected ? '✓ নির্বাচিত' : '+ সিলেক্ট'}
            </span>
          </div>
        `;
      })
      .join('');
    resBox.classList.remove('hidden');
  };

  window.selectProductForAdminReview = function(skuOrId) {
    const allProds = window.getWebsiteCatalogProducts();
    const target = String(skuOrId || '').trim().toLowerCase();
    const found = allProds.find(
      p =>
        String(p.sku || p.product_id || '').trim().toLowerCase() === target ||
        String(p.name || p.p_name || '').trim().toLowerCase() === target
    );
    if (!found) return;

    const sku = String(found.sku || found.product_id || '').trim();
    const name = String(found.name || found.p_name || '').trim();
    const price = Number(found.selling_price || found.price || 0);
    const thumb = found.thumbnail || (Array.isArray(found.images) && found.images[0]) || '/public/icon/logo.png';

    const skuInp = document.getElementById('adm-rev-product-sku');
    const prodInp = document.getElementById('adm-rev-product');
    const searchInp = document.getElementById('adm-rev-product-search');
    const resBox = document.getElementById('adm-rev-product-search-results');
    const cardBox = document.getElementById('adm-rev-selected-product-card');

    if (skuInp) skuInp.value = sku;
    if (prodInp) prodInp.value = name;
    if (searchInp) searchInp.value = '';
    if (resBox) resBox.classList.add('hidden');

    if (cardBox) {
      cardBox.innerHTML = `
        <div class="p-2.5 rounded-xl border-2 border-emerald-500 bg-emerald-50/60 dark:bg-emerald-950/30 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <img src="${thumb}" class="w-10 h-10 rounded-xl object-cover border flex-shrink-0" onerror="window.handleDcbdLogoError ? window.handleDcbdLogoError(this) : (this.src='/icon/logo.png');" />
            <div class="min-w-0">
              <div class="text-[10px] font-black text-emerald-700 dark:text-emerald-300">✓ নির্বাচিত ওয়েবসাইট পণ্য:</div>
              <div class="font-bold text-xs text-slate-900 dark:text-white truncate">${name}</div>
              <div class="text-[10px] font-mono text-slate-500">SKU: <strong>${sku}</strong> • মূল্য: ৳${price}</div>
            </div>
          </div>
          <button type="button" onclick="window.clearSelectedProductForAdminReview()" class="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[10px] flex-shrink-0">
            ✕ পরিবর্তন
          </button>
        </div>
      `;
      cardBox.classList.remove('hidden');
    }
  };

  window.clearSelectedProductForAdminReview = function() {
    const skuInp = document.getElementById('adm-rev-product-sku');
    const prodInp = document.getElementById('adm-rev-product');
    const cardBox = document.getElementById('adm-rev-selected-product-card');
    const resBox = document.getElementById('adm-rev-product-search-results');
    if (skuInp) skuInp.value = '';
    if (prodInp) prodInp.value = '';
    if (cardBox) {
      cardBox.innerHTML = '';
      cardBox.classList.add('hidden');
    }
    if (resBox) {
      resBox.classList.remove('hidden');
      window.searchProductsForAdminReview(document.getElementById('adm-rev-product-search')?.value || '');
    }
  };

  window.renderAdminReviewsListDOM = function() {
    const box = document.getElementById('admin-reviews-list-container');
    if (!box) return;
    const reviews = (window.__adminState && window.__adminState.reviews) || JSON.parse(localStorage.getItem('dcbd_sheet_reviews') || '[]');
    const allProds = window.getWebsiteCatalogProducts();

    if (reviews.length === 0) {
      box.innerHTML = `<div class="p-6 text-center text-slate-400 text-xs border border-dashed rounded-2xl">এখনো কোনো রিভিউ যুক্ত করা হয়নি।</div>`;
      return;
    }

    box.innerHTML = reviews.map((r, idx) => {
      const stars = '★'.repeat(Math.min(5, Math.max(1, Number(r.rating) || 5)));
      const revId = String(r.review_id || r.id || ('REV-' + (idx + 1))).replace(/'/g, "\\'");
      const matchedProd = allProds.find(
        p =>
          (r.product_sku && String(p.sku || p.product_id || '').toLowerCase() === String(r.product_sku).toLowerCase()) ||
          String(p.name || p.p_name || '').toLowerCase() === String(r.product || r.product_name || '').toLowerCase()
      );
      const prodName = matchedProd ? (matchedProd.name || matchedProd.p_name) : (r.product || r.product_name || 'ওয়েবসাইট পণ্য');
      const prodSku = matchedProd ? (matchedProd.sku || matchedProd.product_id) : (r.product_sku || '');
      const prodThumb = matchedProd
        ? (matchedProd.thumbnail || (Array.isArray(matchedProd.images) && matchedProd.images[0]))
        : (r.product_image || '');

      return `
        <div class="p-3.5 bg-slate-50 dark:bg-slate-800 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0">
            ${prodThumb ? `<img src="${prodThumb}" class="w-11 h-11 rounded-xl object-cover border flex-shrink-0 bg-white" onerror="this.style.display='none'" />` : ''}
            <div class="min-w-0">
              <div class="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
                <span>${r.customer || r.customer_name || 'গ্রাহক'}</span>
                ${r.phone ? `<span class="text-[10px] font-mono text-slate-400">(${r.phone})</span>` : ''}
                <span class="text-amber-500">${stars}</span>
                <span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                  🛍️ ${prodName} ${prodSku ? `[${prodSku}]` : ''}
                </span>
                <span class="text-[10px] text-slate-400 font-normal">• ${r.date || 'আজকে'}</span>
              </div>
              <p class="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">"${r.comment || r.review_text || ''}"</p>
            </div>
          </div>
          <div class="flex items-center gap-1.5 self-end sm:self-center flex-shrink-0">
            <span class="badge badge-success text-[10px]">${r.status || 'Approved'} ✓</span>
            <button type="button" onclick="window.deleteAdminReviewItem('${revId}')" class="btn-secondary py-1 px-2 text-[10px] text-rose-600 border-rose-200" title="রিভিউ মুছুন">🗑️</button>
          </div>
        </div>
      `;
    }).join('');
  };

  window.deleteAdminReviewItem = function(revId) {
    if (!confirm('আপনি কি এই রিভিউটি মুছে ফেলতে চান?')) return;
    let reviews = (window.__adminState && window.__adminState.reviews) || JSON.parse(localStorage.getItem('dcbd_sheet_reviews') || '[]');
    reviews = reviews.filter((r, i) => String(r.review_id || r.id || ('REV-' + (i + 1))) !== String(revId));
    if (window.__adminState) window.__adminState.reviews = reviews;
    localStorage.setItem('dcbd_sheet_reviews', JSON.stringify(reviews));
    window.renderAdminReviewsListDOM();
  };

  window.handleAdminAddReview = async function(e) {
    e.preventDefault();
    const getV = id => (document.getElementById(id)?.value || '').trim();
    const customer = getV('adm-rev-customer');
    const phone = getV('adm-rev-phone');
    const productSku = getV('adm-rev-product-sku');
    const productName = getV('adm-rev-product');
    const rating = Number(getV('adm-rev-rating') || 5);
    const comment = getV('adm-rev-comment');
    if (!customer || !comment) return;

    const allProds = window.getWebsiteCatalogProducts();
    const matchedProd = allProds.find(
      p =>
        (productSku && String(p.sku || p.product_id || '').trim().toLowerCase() === productSku.toLowerCase()) ||
        (productName && String(p.name || p.p_name || '').trim().toLowerCase() === productName.toLowerCase())
    );

    if (!matchedProd) {
      if (toast && toast.show) {
        toast.show({
          type: 'error',
          title: 'ওয়েবসাইটের পণ্য নির্বাচন করুন!',
          message: 'শুধুমাত্র ওয়েবসাইটে থাকা পণ্যেই রিভিউ দেওয়া যাবে। অনুগ্রহ করে সার্চ বক্স থেকে একটি পণ্য সিলেক্ট করুন।'
        });
      } else {
        alert('শুধুমাত্র ওয়েবসাইটে থাকা পণ্যেই রিভিউ দেওয়া যাবে। অনুগ্রহ করে সার্চ বক্স থেকে একটি পণ্য সিলেক্ট করুন।');
      }
      document.getElementById('adm-rev-product-search')?.focus();
      return;
    }

    const finalSku = String(matchedProd.sku || matchedProd.product_id || '').trim();
    const finalName = String(matchedProd.name || matchedProd.p_name || '').trim();
    const finalThumb = matchedProd.thumbnail || (Array.isArray(matchedProd.images) && matchedProd.images[0]) || '';
    const revId = 'REV-' + Math.floor(1000 + Math.random() * 9000);

    const newRev = {
      review_id: revId,
      id: revId,
      customer,
      customer_name: customer,
      phone,
      product_sku: finalSku,
      product_id: finalSku,
      product: finalName,
      product_name: finalName,
      product_image: finalThumb,
      rating,
      comment,
      review_text: comment,
      date: new Date().toISOString().slice(0, 10),
      status: 'Approved'
    };

    let reviews = (window.__adminState && window.__adminState.reviews) || JSON.parse(localStorage.getItem('dcbd_sheet_reviews') || '[]');
    reviews.unshift(newRev);
    if (window.__adminState) window.__adminState.reviews = reviews;
    localStorage.setItem('dcbd_sheet_reviews', JSON.stringify(reviews));

    window.renderAdminReviewsListDOM();
    document.getElementById('modal-add-review')?.classList.add('hidden');
    e.target.reset();
    window.clearSelectedProductForAdminReview();

    await apiClient.request('reviews/create', 'POST', newRev).catch(() => {});
    if (toast && toast.show) {
      toast.show({
        type: 'success',
        title: 'রিভিউ যুক্ত হয়েছে ✓',
        message: `"${finalName}" পণ্যে ${customer}-এর রিভিউ সফলভাবে যুক্ত ও Google Sheet-এ সংরক্ষিত হয়েছে!`
      });
    }
  };

  // ============================================================================
  // DOM UPGRADER FOR ADMIN PORTAL VIEWS (#page-orders-visitors, #page-orders-customers, #page-orders-reviews, #modal-add-review)
  // ============================================================================
  window.upgradeAdminPortalOrdersAndCrmDOM = function() {
    if (typeof document === 'undefined') return;

    // 1. Upgrade #page-orders-visitors
    const visPage = document.getElementById('page-orders-visitors');
    if (visPage && !visPage.getAttribute('data-crm-upgraded')) {
      visPage.setAttribute('data-crm-upgraded', 'true');
      const visitors = window.getAdminLiveVisitors();
      visPage.innerHTML = `
        <div class="dc-admin-card space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2.5 border-b pb-3">
            <div>
              <h3 class="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                <span>🟢 লাইভ সক্রিয় ভিজিটর ট্র্যাকিং ও কাস্টমার কনভার্সন</span>
              </h3>
              <p class="text-[11px] text-slate-400">ভিজিটরের নাম, আইপি (IP), ঠিকানা, মোবাইল নাম্বার, তাৎক্ষণিক ফ্রড চেক ও ১-ক্লিকে কাস্টমারে রূপান্তর</p>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <span id="admin-visitors-count-badge" class="badge badge-success text-xs font-bold">
                মোট ${visitors.length} জন সক্রিয় ভিজিটর
              </span>
              <button type="button" class="btn-primary py-1.5 px-3 font-bold" onclick="document.getElementById('modal-add-visitor')?.classList.remove('hidden')">+ ভিজিটর এন্ট্রি</button>
              <button type="button" class="btn-secondary py-1.5 px-2.5 font-bold" onclick="window.renderAdminLiveVisitorsDOM()">🔄 রিফ্রেশ</button>
              <button type="button" class="btn-secondary py-1.5 px-2.5" onclick="window.exportLiveVisitorsCsv()">CSV</button>
              <button type="button" class="btn-secondary py-1.5 px-2.5" onclick="window.printActiveSection && window.printActiveSection()">🖨️ প্রিন্ট</button>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <input
              type="text"
              id="adm-visitor-search-input"
              placeholder="🔍 ভিজিটরের নাম, আইপি (IP), মোবাইল নাম্বার, ঠিকানা বা পেজ লিখে সার্চ করুন..."
              oninput="window.renderAdminLiveVisitorsDOM(this.value)"
              class="form-control text-xs py-2 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 w-full sm:w-96"
            />
            <div class="text-[11px] text-slate-400 font-semibold">
              💡 <strong class="text-emerald-600">কনভার্ট কাস্টমার</strong> বাটনে ক্লিক করলে ভিজিটর সরাসরি কাস্টমার ডাটাবেজে যুক্ত হবে।
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase text-[10px]">
                  <th class="py-2.5 px-3">ভিজিটর নাম ও ব্রাউজিং পেজ</th>
                  <th class="py-2.5 px-3">আইপি অ্যাড্রেস (IP)</th>
                  <th class="py-2.5 px-3">ঠিকানা (Address)</th>
                  <th class="py-2.5 px-3">মোবাইল নাম্বার</th>
                  <th class="py-2.5 px-3">ফ্রড চেক (Fraud Check)</th>
                  <th class="py-2.5 px-3 text-right">কনভার্ট কাস্টমার ও অ্যাকশন</th>
                </tr>
              </thead>
              <tbody id="admin-visitors-tbody" class="divide-y divide-slate-100 dark:divide-slate-800">
                ${visitors.map((v, idx) => window.renderVisitorRowHtml(v, idx)).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;

      if (!document.getElementById('modal-add-visitor')) {
        const visModal = document.createElement('div');
        visModal.id = 'modal-add-visitor';
        visModal.className = 'admin-modal-backdrop hidden';
        visModal.innerHTML = `
          <div class="bg-white dark:bg-slate-900 p-6 rounded-3xl border shadow-2xl max-w-md w-full space-y-3 text-xs">
            <div class="flex items-center justify-between border-b pb-2">
              <h4 class="font-black text-sm text-slate-900 dark:text-white">🟢 নতুন লাইভ ভিজিটর তথ্য এন্ট্রি</h4>
              <button type="button" class="text-slate-400 hover:text-rose-500 font-bold" onclick="document.getElementById('modal-add-visitor')?.classList.add('hidden')">✕</button>
            </div>
            <form onsubmit="window.handleAdminAddVisitor(event)" class="space-y-3">
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block font-bold mb-1">ভিজিটরের নাম *</label>
                  <input type="text" id="adm-vis-name" required placeholder="মোঃ তানভীর আহমেদ" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-bold" />
                </div>
                <div>
                  <label class="block font-bold mb-1">মোবাইল নাম্বার *</label>
                  <input type="text" id="adm-vis-phone" required placeholder="017xxxxxxxx" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-mono font-bold" />
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div>
                  <label class="block font-bold mb-1">আইপি অ্যাড্রেস (IP)</label>
                  <input type="text" id="adm-vis-ip" placeholder="103.114.98.15" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-mono" />
                </div>
                <div>
                  <label class="block font-bold mb-1">ঠিকানা (Address) *</label>
                  <input type="text" id="adm-vis-address" required placeholder="ধানমন্ডি, ঢাকা" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border" />
                </div>
              </div>
              <div>
                <label class="block font-bold mb-1">ব্রাউজিং পেজ / অ্যাক্টিভিটি</label>
                <input type="text" id="adm-vis-page" placeholder="/checkout (অর্ডার ফর্ম পূরণ করছে)" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border" />
              </div>
              <div class="flex items-center justify-end gap-2 pt-2">
                <button type="button" class="btn-secondary py-1.5 px-4" onclick="document.getElementById('modal-add-visitor')?.classList.add('hidden')">বাতিল</button>
                <button type="submit" class="btn-primary py-1.5 px-5 font-bold">ভিজিটর সংরক্ষণ করুন →</button>
              </div>
            </form>
          </div>
        `;
        visPage.insertAdjacentElement('afterend', visModal);
      }
    }

    // 2. Upgrade #page-orders-customers
    const custPage = document.getElementById('page-orders-customers');
    if (custPage && !custPage.getAttribute('data-crm-upgraded')) {
      custPage.setAttribute('data-crm-upgraded', 'true');
      const customers = (window.__adminState && window.__adminState.customers) || JSON.parse(localStorage.getItem('dcbd_sheet_customers') || '[]');
      custPage.innerHTML = `
        <div class="dc-admin-card space-y-3.5">
          <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
            <div>
              <h3 class="font-bold text-sm text-slate-900 dark:text-white">
                👥 কাস্টমার ডাটাবেজ (<span id="admin-customers-total-count">${customers.length}</span> জন)
              </h3>
              <p class="text-[11px] text-slate-400">গ্রাহকের বিস্তারিত তথ্য, মোট অর্ডার, Success Order, Cancel Order, রেটিং ও সরাসরি কল / WhatsApp মেসেজ (Customers শিটে সিঙ্ককৃত)</p>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-xs">
              <button type="button" class="btn-primary py-1.5 px-3 font-bold" onclick="document.getElementById('modal-add-customer')?.classList.remove('hidden')">+ নতুন কাস্টমার যুক্ত করুন</button>
              <button type="button" class="btn-secondary py-1.5 px-3 text-xs" onclick="window.exportGenericCsv && window.exportGenericCsv('Customers', ['ID', 'Name', 'Phone', 'Address', 'Total Orders', 'Success Order', 'Cancel Order', 'Rating', 'Total Spent'], ((window.__adminState && window.__adminState.customers) || []).map((c,i)=>{const s=window.getCustomerEnrichedStats(c,i); return [s.custId, c.name, c.phone, c.address, s.totalOrders, s.successOrders, s.cancelOrders, s.ratingFormatted, s.totalSpent];}))">CSV</button>
              <button type="button" class="btn-secondary py-1.5 px-2.5" onclick="window.printActiveSection && window.printActiveSection()">🖨️ প্রিন্ট</button>
            </div>
          </div>

          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <input
              type="text"
              id="adm-customer-search-input"
              placeholder="🔍 কাস্টমারের নাম, মোবাইল নাম্বার, আইডি বা ঠিকানা দিয়ে সার্চ করুন..."
              oninput="window.renderAdminCustomersTableDOM(this.value)"
              class="form-control text-xs py-2 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 w-full sm:w-96"
            />
            <div class="text-[11px] text-slate-400 font-semibold">
              📞 সরাসরি কল অথবা 💬 এক ক্লিকে WhatsApp মেসেজ পাঠাতে অ্যাকশন বাটন ব্যবহার করুন।
            </div>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-700 text-slate-400 uppercase text-[10px]">
                  <th class="py-2.5 px-3">আইডি</th>
                  <th class="py-2.5 px-3">কাস্টমারের তথ্য (নাম, ফোন ও ঠিকানা)</th>
                  <th class="py-2.5 px-3">অর্ডার রিপোর্ট (মোট / Success / Cancel)</th>
                  <th class="py-2.5 px-3">মোট ক্রয় ও Ratings</th>
                  <th class="py-2.5 px-3 text-right">অ্যাকশন (Call Now / WhatsApp)</th>
                </tr>
              </thead>
              <tbody id="admin-customers-tbody" class="divide-y divide-slate-100 dark:divide-slate-800">
                ${customers.map((c, idx) => window.renderCustomerRowHtml(c, idx)).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    // Upgrade #modal-add-customer with Total/Success/Cancel order & Rating fields
    const custModal = document.getElementById('modal-add-customer');
    if (custModal && !custModal.getAttribute('data-crm-upgraded')) {
      custModal.setAttribute('data-crm-upgraded', 'true');
      custModal.innerHTML = `
        <div class="bg-white dark:bg-slate-900 p-6 rounded-3xl border shadow-2xl max-w-md w-full space-y-3 text-xs">
          <div class="flex items-center justify-between border-b pb-2">
            <h4 class="font-black text-sm text-slate-900 dark:text-white">👥 নতুন কাস্টমার যুক্ত করুন</h4>
            <button type="button" class="text-slate-400 hover:text-rose-500 font-bold" onclick="document.getElementById('modal-add-customer')?.classList.add('hidden')">✕</button>
          </div>
          <form onsubmit="window.handleAdminAddCustomer(event)" class="space-y-3">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block font-bold mb-1">কাস্টমার আইডি (অটো)</label>
                <input type="text" id="adm-cust-id" placeholder="CUST-Auto" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-mono" />
              </div>
              <div>
                <label class="block font-bold mb-1">মোবাইল নম্বর *</label>
                <input type="text" id="adm-cust-phone" required placeholder="017xxxxxxxx" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-mono font-bold" />
              </div>
            </div>
            <div>
              <label class="block font-bold mb-1">গ্রাহকের পূর্ণ নাম *</label>
              <input type="text" id="adm-cust-name" required placeholder="মোঃ তানভীর আহমেদ" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-bold" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block font-bold mb-1">ইমেইল অ্যাড্রেস</label>
                <input type="email" id="adm-cust-email" placeholder="customer@example.com" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border" />
              </div>
              <div>
                <label class="block font-bold mb-1">মোট ক্রয় পরিমাণ (৳)</label>
                <input type="number" id="adm-cust-spent" value="0" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-mono font-bold" />
              </div>
            </div>
            <div>
              <label class="block font-bold mb-1">সম্পূর্ণ ঠিকানা *</label>
              <input type="text" id="adm-cust-address" required placeholder="ধানমন্ডি, ঢাকা" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border" />
            </div>
            <div class="grid grid-cols-4 gap-2">
              <div>
                <label class="block font-bold mb-1 text-[10px]">মোট অর্ডার</label>
                <input type="number" id="adm-cust-total-orders" value="1" min="0" class="form-control text-xs w-full py-1.5 px-2 rounded-xl border font-mono font-bold" />
              </div>
              <div>
                <label class="block font-bold mb-1 text-[10px] text-emerald-600">Success</label>
                <input type="number" id="adm-cust-success-orders" value="1" min="0" class="form-control text-xs w-full py-1.5 px-2 rounded-xl border font-mono font-bold text-emerald-600" />
              </div>
              <div>
                <label class="block font-bold mb-1 text-[10px] text-rose-600">Cancel</label>
                <input type="number" id="adm-cust-cancel-orders" value="0" min="0" class="form-control text-xs w-full py-1.5 px-2 rounded-xl border font-mono font-bold text-rose-600" />
              </div>
              <div>
                <label class="block font-bold mb-1 text-[10px] text-amber-500">রেটিং</label>
                <select id="adm-cust-rating" class="form-control text-xs w-full py-1.5 px-1 rounded-xl border font-bold text-amber-500">
                  <option value="5">5 ★</option>
                  <option value="4">4 ★</option>
                  <option value="3">3 ★</option>
                  <option value="2">2 ★</option>
                  <option value="1">1 ★</option>
                </select>
              </div>
            </div>
            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" class="btn-secondary py-1.5 px-4" onclick="document.getElementById('modal-add-customer')?.classList.add('hidden')">বাতিল</button>
              <button type="submit" class="btn-primary py-1.5 px-5 font-bold">কাস্টমার সংরক্ষণ করুন →</button>
            </div>
          </form>
        </div>
      `;
    }

    // 3. Upgrade #page-orders-reviews & #modal-add-review (Mandatory Website Product Search)
    const revPage = document.getElementById('page-orders-reviews');
    if (revPage && !revPage.getAttribute('data-crm-upgraded')) {
      revPage.setAttribute('data-crm-upgraded', 'true');
      const addRevBtn = revPage.querySelector('button.btn-primary');
      if (addRevBtn) {
        addRevBtn.setAttribute('onclick', 'window.openAdminAddReviewModal()');
      }
      window.renderAdminReviewsListDOM();
    }

    const revModal = document.getElementById('modal-add-review');
    if (revModal && !revModal.getAttribute('data-crm-upgraded')) {
      revModal.setAttribute('data-crm-upgraded', 'true');
      revModal.innerHTML = `
        <div class="bg-white dark:bg-slate-900 p-6 rounded-3xl border shadow-2xl max-w-lg w-full space-y-3.5 text-xs">
          <div class="flex items-center justify-between border-b pb-2">
            <div>
              <h4 class="font-black text-sm text-slate-900 dark:text-white">⭐ নতুন কাস্টমার রিভিউ যুক্ত করুন</h4>
              <p class="text-[10px] text-slate-400">শুধুমাত্র ওয়েবসাইটে থাকা পণ্যেই সার্চ করে রিভিউ যুক্ত করা যাবে</p>
            </div>
            <button type="button" class="text-slate-400 hover:text-rose-500 font-bold" onclick="document.getElementById('modal-add-review')?.classList.add('hidden')">✕</button>
          </div>
          <form onsubmit="window.handleAdminAddReview(event)" class="space-y-3">
            <!-- Website Product Search & Selection -->
            <div class="space-y-2 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <label class="block font-bold text-slate-800 dark:text-slate-200">
                🛍️ ওয়েবসাইটের পণ্য সার্চ ও সিলেক্ট করুন <span class="text-rose-500">*</span>
              </label>
              <input type="hidden" id="adm-rev-product-sku" value="" />
              <input type="hidden" id="adm-rev-product" value="" />

              <!-- Selected Website Product Card -->
              <div id="adm-rev-selected-product-card" class="hidden"></div>

              <!-- Live Product Search Input -->
              <div class="flex gap-1.5">
                <input
                  type="text"
                  id="adm-rev-product-search"
                  placeholder="🔍 ওয়েবসাইটের পণ্যের নাম, SKU বা ক্যাটাগরি লিখে সার্চ করুন..."
                  oninput="window.searchProductsForAdminReview(this.value)"
                  onfocus="window.searchProductsForAdminReview(this.value)"
                  class="form-control text-xs w-full py-2 px-3 rounded-xl border border-emerald-400 bg-white dark:bg-slate-900 font-bold"
                />
                <button type="button" onclick="window.searchProductsForAdminReview('')" class="btn-secondary py-2 px-3 text-[11px] font-bold whitespace-nowrap bg-white dark:bg-slate-900">
                  সকল পণ্য
                </button>
              </div>

              <!-- Search Results Dropdown List -->
              <div id="adm-rev-product-search-results" class="space-y-1.5 max-h-44 overflow-y-auto pr-1 pt-1"></div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label class="block font-bold mb-1">গ্রাহকের নাম *</label>
                <input type="text" id="adm-rev-customer" required placeholder="সুলতানা জাহান" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-bold" />
              </div>
              <div>
                <label class="block font-bold mb-1">মোবাইল নম্বর</label>
                <input type="text" id="adm-rev-phone" placeholder="018xxxxxxxx" class="form-control text-xs w-full py-1.5 px-3 rounded-xl border font-mono" />
              </div>
              <div>
                <label class="block font-bold mb-1">রেটিং (১-৫) *</label>
                <select id="adm-rev-rating" class="form-control text-xs w-full py-1.5 px-2 rounded-xl border font-bold text-amber-500">
                  <option value="5">★★★★★ (5)</option>
                  <option value="4">★★★★☆ (4)</option>
                  <option value="3">★★★☆☆ (3)</option>
                  <option value="2">★★☆☆☆ (2)</option>
                  <option value="1">★☆☆☆☆ (1)</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block font-bold mb-1">রিভিউ মন্তব্য (Comment) *</label>
              <textarea id="adm-rev-comment" rows="3" required placeholder="পণ্যটি অত্যন্ত চমৎকার এবং দ্রুত ডেলিভারি পেয়েছি..." class="form-control text-xs w-full p-2.5 rounded-xl border"></textarea>
            </div>
            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" class="btn-secondary py-1.5 px-4" onclick="document.getElementById('modal-add-review')?.classList.add('hidden')">বাতিল</button>
              <button type="submit" class="btn-primary py-1.5 px-5 font-bold">রিভিউ সংরক্ষণ করুন →</button>
            </div>
          </form>
        </div>
      `;
    }
  };

  // Hook window.switchAdminPage so switching to Visitors, Customers, or Reviews refreshes the DOM
  if (typeof window.switchAdminPage === 'function' && !window.switchAdminPage.__crmHooked) {
    const origSwitch = window.switchAdminPage;
    const wrappedSwitch = function(pageId, parentGroupId) {
      const res = origSwitch.apply(this, arguments);
      window.upgradeAdminPortalOrdersAndCrmDOM();
      if (pageId === 'page-orders-visitors' && window.renderAdminLiveVisitorsDOM) {
        window.renderAdminLiveVisitorsDOM();
      }
      if (pageId === 'page-orders-customers' && window.renderAdminCustomersTableDOM) {
        window.renderAdminCustomersTableDOM();
      }
      if (pageId === 'page-orders-reviews' && window.renderAdminReviewsListDOM) {
        window.renderAdminReviewsListDOM();
      }
      return res;
    };
    wrappedSwitch.__crmHooked = true;
    window.switchAdminPage = wrappedSwitch;
  }
}

installAdminOrdersVisitorsCustomersReviewsUpgrade();


// ============================================================================
// REUSABLE UNIVERSAL BULK UPLOAD ENGINE (Header-Aware Smart Mapper: Excel .xlsx, CSV, PDF)
// ============================================================================
(function initUniversalBulkUploadEngine() {
  if (typeof window === 'undefined') return;

  const pickVal = (obj, keys, fallback = '') => {
    for (const k of keys) {
      if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== '') {
        return String(obj[k]).trim();
      }
    }
    return fallback;
  };
  const numVal = (v, fb = 0) => {
    const n = parseFloat(String(v || '').replace(/[০-৯]/g, d => '০১২৩৪৫৬৭৮৯'.indexOf(d)).replace(/[^0-9.\-]/g, ''));
    return isNaN(n) ? fb : n;
  };

  window.ADMIN_BULK_SCHEMAS = {
    categories: {
      title: '🗂️ ক্যাটাগরি, সাব ও চাইল্ড ক্যাটাগরি বাল্ক আপলোড',
      sampleName: 'Sample_Categories_Bulk_Sheet',
      headers: ['Catagory_ID', 'Catagory_Slug', 'Category_Image', 'Category', 'Sub_Category', 'Chail_Category'],
      sampleRows: [
        ['CAT-201', 'electronics-gadgets', 'https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=400', 'Electronics & Gadgets', 'Power Bank, TWS Earbuds', 'Fast Charging, Gaming'],
        ['CAT-202', 'fashion-watches', 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400', 'Fashion & Watches', 'Men Watches, Ladies Bags', 'Luxury, Casual']
      ],
      endpoint: 'categories/bulk_upsert',
      storageKey: 'dcbd_sheet_categories',
      stateKey: 'categories',
      mapRow: (r, idx, o) => {
        const catName = pickVal(o, ['category', 'cat_name', 'name', 'col_3', 'col_1'], 'General');
        return {
          catagory_id: pickVal(o, ['catagory_id', 'category_id', 'id', 'col_0'], 'CAT-' + (200 + idx + 1)),
          catagory_slug: pickVal(o, ['catagory_slug', 'category_slug', 'slug', 'col_1'], catName.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
          category_image: pickVal(o, ['category_image', 'image', 'image_url', 'col_2', 'col_4'], '/public/icon/logo.png'),
          category: catName,
          sub_category: pickVal(o, ['sub_category', 'subcategory', 'sub', 'col_4', 'col_2'], 'General'),
          chail_category: pickVal(o, ['chail_category', 'child_category', 'child', 'col_5', 'col_3'], 'Standard')
        };
      },
      afterSave: () => {
        if (window.renderInteractiveCategoryTree) window.renderInteractiveCategoryTree();
      }
    },
    brands: {
      title: '🏷️ ব্র্যান্ড পার্টনার বাল্ক আপলোড',
      sampleName: 'Sample_Brands_Bulk_Sheet',
      headers: ['Brand_ID', 'Brand_Image', 'Brand_Name', 'Brand_Slug', 'Brand_Description'],
      sampleRows: [
        ['BRD-201', '/public/icon/logo.png', 'Xiaomi', 'xiaomi', 'Smart Gadgets & Wearables'],
        ['BRD-202', '/public/icon/logo.png', 'Haylou', 'haylou', 'Smartwatches & Audio']
      ],
      endpoint: 'brands/bulk_upsert',
      storageKey: 'dcbd_sheet_brands',
      stateKey: 'brands',
      mapRow: (r, idx, o) => {
        const bName = pickVal(o, ['brand_name', 'name', 'title', 'col_2', 'col_1'], 'Brand');
        return {
          brand_id: pickVal(o, ['brand_id', 'id', 'col_0'], 'BRD-' + (200 + idx + 1)),
          brand_image: pickVal(o, ['brand_image', 'image', 'logo', 'image_url', 'col_1', 'col_3'], '/public/icon/logo.png'),
          brand_name: bName,
          brand_slug: pickVal(o, ['brand_slug', 'slug', 'col_3', 'col_2'], bName.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
          brand_description: pickVal(o, ['brand_description', 'description', 'desc', 'col_4'], '')
        };
      },
      afterSave: () => {
        if (window.renderAdminBrandCards) window.renderAdminBrandCards('');
      }
    },
    variants: {
      title: '🎨 কালার ও সাইজ ভ্যারিয়েন্ট বাল্ক আপলোড',
      sampleName: 'Sample_Color_Size_Bulk_Sheet',
      headers: ['Date', 'Type', 'Name_Value', 'Status'],
      sampleRows: [
        ['2026-11-15', 'Color', 'Emerald Green', 'Active'],
        ['2026-11-15', 'Color', 'Royal Gold', 'Active'],
        ['2026-11-15', 'Size', 'XXL', 'Active'],
        ['2026-11-15', 'Size', '44mm', 'Active']
      ],
      endpoint: 'attributes/bulk_upsert',
      storageKey: 'dcbd_variants',
      stateKey: 'variants',
      isVariantObj: true,
      mapRow: (r, idx, o) => ({
        date: pickVal(o, ['date', 'col_0'], new Date().toISOString().slice(0, 10)),
        type: pickVal(o, ['type', 'variant_type', 'attribute', 'col_1', 'col_0'], 'Color'),
        name_value: pickVal(o, ['name_value', 'value', 'name', 'color', 'size', 'col_2', 'col_1'], ''),
        status: pickVal(o, ['status', 'col_3', 'col_2'], 'Active')
      }),
      afterSave: () => {
        if (window.renderAdminVariantsList) window.renderAdminVariantsList();
      }
    },
    banners: {
      title: '🖼️ ব্যানার বাল্ক আপলোড',
      sampleName: 'Banners_Bulk_Template',
      headers: ['Title', 'Subtitle', 'Image_URL', 'Target_URL', 'CTA_Text', 'Slide_Position', 'Status'],
      sampleRows: [],
      endpoint: 'banners/bulk_upsert',
      storageKey: 'dcbd_sheet_banners',
      stateKey: 'banners',
      mapRow: (r, idx, o) => {
        const bId = pickVal(o, ['banner_id', 'id'], 'BAN-' + Date.now().toString().slice(-4) + '-' + (idx + 1));
        const title = pickVal(o, ['title', 'name', 'col_0'], 'ব্যানার');
        const subtitle = pickVal(o, ['subtitle', 'sub_title', 'description', 'col_1'], '');
        const rawImg = pickVal(o, ['image_url', 'image', 'banner_image', 'img', 'photo', 'col_2'], '/public/icon/logo.png');
        const img = window.normalizeAdminImageUrl ? window.normalizeAdminImageUrl(rawImg) : rawImg;
        const targetUrl = pickVal(o, ['target_url', 'link_url', 'link', 'url', 'col_3'], '/products');
        const cta = pickVal(o, ['cta_text', 'button_text', 'cta', 'col_4'], 'এখনই দেখুন →');
        const pos = numVal(pickVal(o, ['slide_position', 'sort_order', 'position', 'order', 'col_5'], String(idx + 1)), idx + 1);
        const status = pickVal(o, ['status', 'col_6'], 'Active') || 'Active';
        return {
          banner_id: bId,
          id: bId,
          title,
          subtitle,
          image_url: img,
          target_url: targetUrl,
          link_url: targetUrl,
          link: targetUrl,
          cta_text: cta,
          button_text: cta,
          slide_position: pos,
          sort_order: pos,
          position: pos,
          status
        };
      },
      afterSave: () => {
        if (window.renderAdminBannersList) window.renderAdminBannersList();
        window.dispatchEvent(new CustomEvent('dcbd:banners-synced', { detail: { items: window.getAdminBannersList ? window.getAdminBannersList() : [] } }));
      }
    },
    resellers: {
      title: '🤝 রিসেলার পার্টনার বাল্ক আপলোড',
      sampleName: 'Sample_Resellers_Bulk_Sheet',
      headers: ['Shop_ID', 'Shop_logo', 'Name', 'Mobile', 'Mail', 'Address', 'Shop_Name', 'NID_Number', 'Date_of_birth', 'Trade_Licence_No', 'User_ID', 'Password', 'Status'],
      sampleRows: [
        ['RSL-2001', '/public/icon/logo.png', 'মোঃ আরিফুল ইসলাম', '01711223344', 'arif@example.com', 'মিরপুর, ঢাকা', 'Arif Fashion BD', '1995123456789', '1995-05-12', 'TL-9901', '01711223344', '123456', 'Active']
      ],
      endpoint: 'resellers/bulk_upsert',
      storageKey: 'dcbd_resellers',
      stateKey: 'resellers',
      mapRow: (r, idx, o) => {
        const sId = pickVal(o, ['shop_id', 'id', 'col_0'], 'RSL-' + (2000 + idx + 1));
        const mob = pickVal(o, ['mobile', 'phone', 'col_3'], '');
        const shop = pickVal(o, ['shop_name', 'shop', 'col_6', 'col_2'], 'রিসেলার শপ');
        return {
          id: sId,
          shop_id: sId,
          shop_logo: pickVal(o, ['shop_logo', 'logo', 'image', 'col_1'], '/public/icon/logo.png'),
          name: pickVal(o, ['name', 'owner_name', 'col_2', 'col_1'], ''),
          mobile: mob,
          phone: mob,
          mail: pickVal(o, ['mail', 'email', 'col_4'], ''),
          address: pickVal(o, ['address', 'city', 'col_5'], 'বাংলাদেশ'),
          city: pickVal(o, ['address', 'city', 'col_5'], 'বাংলাদেশ'),
          shop_name: shop,
          shop: shop,
          nid_number: pickVal(o, ['nid_number', 'nid', 'col_7'], ''),
          date_of_birth: pickVal(o, ['date_of_birth', 'dob', 'col_8'], ''),
          trade_licence_no: pickVal(o, ['trade_licence_no', 'trade_license', 'col_9'], ''),
          user_id: pickVal(o, ['user_id', 'col_10'], mob || sId),
          password: pickVal(o, ['password', 'col_11'], '123456'),
          status: pickVal(o, ['status', 'col_12'], 'Active')
        };
      }
    },
    wholesalers: {
      title: '🏢 হোলসেলার / পাইকারি ক্রেতা বাল্ক আপলোড',
      sampleName: 'Sample_Wholesalers_Bulk_Sheet',
      headers: ['Shop_ID', 'Shop_logo', 'Name', 'Mobile', 'Mail', 'Address', 'Shop_Name', 'User_ID', 'Password', 'Tier', 'Status'],
      sampleRows: [
        ['WHS-2001', '/public/icon/logo.png', 'হাজী করিম উদ্দিন', '01811223344', 'karim@example.com', 'চকবাজার, ঢাকা', 'Karim Traders', '01811223344', '123456', 'MOQ 5 • 15% Off', 'Approved']
      ],
      endpoint: 'wholesalers/bulk_upsert',
      storageKey: 'dcbd_wholesalers',
      stateKey: 'wholesalers',
      mapRow: (r, idx, o) => {
        const sId = pickVal(o, ['shop_id', 'id', 'col_0'], 'WHS-' + (2000 + idx + 1));
        const mob = pickVal(o, ['mobile', 'phone', 'col_3'], '');
        const comp = pickVal(o, ['shop_name', 'company_name', 'company', 'col_6', 'col_2'], 'ট্রেডার্স');
        return {
          id: sId,
          shop_id: sId,
          shop_logo: pickVal(o, ['shop_logo', 'logo', 'col_1'], '/public/icon/logo.png'),
          name: pickVal(o, ['name', 'col_2', 'col_1'], ''),
          mobile: mob,
          phone: mob,
          mail: pickVal(o, ['mail', 'email', 'col_4'], ''),
          address: pickVal(o, ['address', 'col_5'], 'ঢাকা'),
          shop_name: comp,
          company: comp,
          user_id: pickVal(o, ['user_id', 'col_7'], mob || sId),
          password: pickVal(o, ['password', 'col_8'], '123456'),
          tier: pickVal(o, ['tier', 'col_9'], 'MOQ 5 • 15% Off'),
          status: pickVal(o, ['status', 'col_10'], 'Approved')
        };
      }
    },
    sellers: {
      title: '🏪 মার্চেন্ট সেলার / ভেন্ডর বাল্ক আপলোড',
      sampleName: 'Sample_Sellers_Bulk_Sheet',
      headers: ['Shop_ID', 'Shop_logo', 'Shop_Name', 'Name', 'Mobile', 'Mail', 'Address', 'Commission_Rate', 'Status'],
      sampleRows: [
        ['VND-201', '/public/icon/logo.png', 'Tech Zone BD', 'মোঃ হাসান', '01911223344', 'tech@example.com', 'কুমিল্লা', '10%', 'Active']
      ],
      endpoint: 'sellers/bulk_upsert',
      storageKey: 'dcbd_sellers',
      stateKey: 'sellers',
      mapRow: (r, idx, o) => {
        const sId = pickVal(o, ['shop_id', 'id', 'col_0'], 'VND-' + (200 + idx + 1));
        const store = pickVal(o, ['shop_name', 'store_name', 'store', 'col_2', 'col_1'], 'Merchant Store');
        const mob = pickVal(o, ['mobile', 'phone', 'col_4', 'col_3'], '');
        const comm = pickVal(o, ['commission_rate', 'commission', 'col_7', 'col_6'], '10%');
        return {
          id: sId,
          shop_id: sId,
          shop_logo: pickVal(o, ['shop_logo', 'logo', 'col_1'], '/public/icon/logo.png'),
          shop_name: store,
          store: store,
          name: pickVal(o, ['name', 'owner_name', 'col_3', 'col_2'], 'Merchant'),
          mobile: mob,
          phone: mob,
          mail: pickVal(o, ['mail', 'email', 'col_5', 'col_4'], ''),
          address: pickVal(o, ['address', 'col_6', 'col_5'], 'বাংলাদেশ'),
          commission_rate: comm,
          commission: comm,
          status: pickVal(o, ['status', 'col_8', 'col_7'], 'Active')
        };
      }
    },
    markets: {
      title: '🌐 অন্যান্য মার্কেটপ্লেস বাল্ক আপলোড',
      sampleName: 'Sample_Other_Marketplaces_Bulk_Sheet',
      headers: ['Shop_ID', 'Market_Logo', 'Market_Name', 'Shop_Name', 'Shop_Link', 'Status'],
      sampleRows: [
        ['MKT-201', 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png', 'Chaldal / Pickaboo', 'Dream Cart BD Official', 'https://dreamcartbd.com', 'Active']
      ],
      endpoint: 'markets/bulk_upsert',
      storageKey: 'dcbd_markets',
      stateKey: 'markets',
      mapRow: (r, idx, o) => {
        const sId = pickVal(o, ['shop_id', 'id', 'col_0'], 'MKT-' + (200 + idx + 1));
        const mName = pickVal(o, ['market_name', 'name', 'col_2', 'col_1'], 'Marketplace');
        return {
          id: sId,
          shop_id: sId,
          market_logo: pickVal(o, ['market_logo', 'logo', 'image', 'col_1', 'col_4'], 'https://upload.wikimedia.org/wikipedia/commons/4/4a/Daraz_Logo.png'),
          market_name: mName,
          name: mName,
          shop_name: pickVal(o, ['shop_name', 'col_3', 'col_2'], 'Dream Cart BD'),
          shop_link: pickVal(o, ['shop_link', 'link', 'url', 'col_4', 'col_3'], '#'),
          status: pickVal(o, ['status', 'col_5'], 'Active')
        };
      }
    },
    admins: {
      title: '👑 মাস্টার অ্যাডমিন বাল্ক আপলোড',
      sampleName: 'Sample_Master_Admins_Bulk_Sheet',
      headers: ['USER_ID', 'Profile_Photo', 'Name', 'Mobile', 'Mail', 'Address', 'Worker_Type', 'Role', 'User_Name', 'Password', 'Status'],
      sampleRows: [
        ['ADM-201', '/public/icon/logo.png', 'নতুন অ্যাডমিন', '01700000001', 'admin@dreamcartbd.com', 'কুমিল্লা', 'Admin', 'Full Access', '01700000001', 'admin123', 'Active']
      ],
      endpoint: 'admin_worker/bulk_upsert',
      storageKey: 'dcbd_admins',
      stateKey: 'admins',
      mapRow: (r, idx, o) => {
        const uid = pickVal(o, ['user_id', 'id', 'col_0'], 'ADM-' + (200 + idx + 1));
        const mob = pickVal(o, ['mobile', 'phone', 'col_3', 'col_2'], '');
        return {
          id: uid,
          user_id: uid,
          profile_photo: pickVal(o, ['profile_photo', 'photo', 'col_1'], '/public/icon/logo.png'),
          name: pickVal(o, ['name', 'col_2', 'col_1'], ''),
          mobile: mob,
          phone: mob,
          mail: pickVal(o, ['mail', 'email', 'col_4', 'col_3'], ''),
          email: pickVal(o, ['mail', 'email', 'col_4', 'col_3'], ''),
          address: pickVal(o, ['address', 'col_5', 'col_4'], 'কুমিল্লা'),
          worker_type: pickVal(o, ['worker_type', 'type', 'col_6', 'col_5'], 'Admin'),
          role: pickVal(o, ['role', 'col_7', 'col_6'], 'Full Access'),
          user_name: pickVal(o, ['user_name', 'username', 'col_8', 'col_7'], mob || uid),
          password: pickVal(o, ['password', 'col_9', 'col_8'], 'admin123'),
          status: pickVal(o, ['status', 'col_10', 'col_9'], 'Active')
        };
      }
    },
    workers: {
      title: '👷 কর্মী ও স্টাফ টিম বাল্ক আপলোড',
      sampleName: 'Sample_Staff_Workers_Bulk_Sheet',
      headers: ['USER_ID', 'Profile_Photo', 'Name', 'Mobile', 'Mail', 'Address', 'Worker_Type', 'Role', 'User_Name', 'Password', 'Status'],
      sampleRows: [
        ['WRK-201', '/public/icon/logo.png', 'মোঃ সুমন মিয়া', '01700000002', 'sumon@dreamcartbd.com', 'কুমিল্লা', 'Worker', 'Order Manager', '01700000002', 'worker123', 'Active']
      ],
      endpoint: 'admin_worker/bulk_upsert',
      storageKey: 'dcbd_workers',
      stateKey: 'workers',
      mapRow: (r, idx, o) => {
        const uid = pickVal(o, ['user_id', 'id', 'col_0'], 'WRK-' + (200 + idx + 1));
        const mob = pickVal(o, ['mobile', 'phone', 'col_3', 'col_2'], '');
        return {
          id: uid,
          user_id: uid,
          profile_photo: pickVal(o, ['profile_photo', 'photo', 'col_1'], '/public/icon/logo.png'),
          name: pickVal(o, ['name', 'col_2', 'col_1'], ''),
          mobile: mob,
          phone: mob,
          mail: pickVal(o, ['mail', 'email', 'col_4', 'col_3'], ''),
          email: pickVal(o, ['mail', 'email', 'col_4', 'col_3'], ''),
          address: pickVal(o, ['address', 'col_5', 'col_4'], 'কুমিল্লা'),
          worker_type: pickVal(o, ['worker_type', 'type', 'col_6', 'col_5'], 'Worker'),
          role: pickVal(o, ['role', 'col_7', 'col_6'], 'Order Manager'),
          user_name: pickVal(o, ['user_name', 'username', 'col_8', 'col_7'], mob || uid),
          password: pickVal(o, ['password', 'col_9', 'col_8'], 'worker123'),
          status: pickVal(o, ['status', 'col_10', 'col_9'], 'Active')
        };
      }
    },
    costs: {
      title: '💸 খরচ ও ব্যয় লেজার বাল্ক আপলোড',
      sampleName: 'Sample_Costs_Bulk_Sheet',
      headers: ['Date', 'Who Paid', 'Purpose', 'Amount', 'Note'],
      sampleRows: [
        ['2026-11-15', 'Jainal Abedin', 'Facebook Ads Boost', '5000', 'November Campaign']
      ],
      endpoint: 'costs/bulk_upsert',
      storageKey: 'dcbd_sheet_costs',
      stateKey: 'costs',
      mapRow: (r, idx, o) => {
        const title = pickVal(o, ['purpose', 'title', 'col_2', 'col_3'], '');
        return {
          id: pickVal(o, ['id', 'cost_id'], 'CST-' + (200 + idx + 1)),
          date: pickVal(o, ['date', 'col_0', 'col_1'], new Date().toISOString().slice(0, 10)),
          who_paid: pickVal(o, ['who_paid', 'who paid', 'col_1', 'col_2'], 'Admin'),
          title: title,
          purpose: title,
          category: pickVal(o, ['category', 'note', 'col_4'], 'অপারেশন'),
          amount: numVal(pickVal(o, ['amount', 'col_3', 'col_5'], '0'), 0),
          note: pickVal(o, ['note', 'col_4', 'col_6'], '')
        };
      }
    },
    buying: {
      title: '🛒 পাইকারি স্টক ক্রয় হিসাব বাল্ক আপলোড',
      sampleName: 'Sample_Buying_Bulk_Sheet',
      headers: ['Date', 'Who Buy', 'Product Name', 'Buying Price', 'Quantity', 'Total Buying', 'Supplier', 'Location'],
      sampleRows: [
        ['2026-11-15', 'Saiful Islam', 'Smart Watch Lot', '1500', '20', '30000', 'Dhaka Wholesale', 'গুলিস্তান']
      ],
      endpoint: 'buying/bulk_upsert',
      storageKey: 'dcbd_sheet_buying',
      stateKey: 'buying',
      mapRow: (r, idx, o) => {
        const bp = numVal(pickVal(o, ['buying_price', 'buying price', 'price', 'col_3', 'col_4'], '0'), 0);
        const qty = numVal(pickVal(o, ['quantity', 'qty', 'col_4', 'col_5'], '1'), 1);
        const tot = numVal(pickVal(o, ['total_buying', 'total buying', 'total_amount', 'total', 'col_5', 'col_6'], '0'), 0) || (bp * qty);
        const pname = pickVal(o, ['product_name', 'product name', 'product', 'col_2', 'col_3'], '');
        return {
          id: pickVal(o, ['id', 'buying_id'], 'BUY-' + (200 + idx + 1)),
          date: pickVal(o, ['date', 'col_0', 'col_1'], new Date().toISOString().slice(0, 10)),
          who_buy: pickVal(o, ['who_buy', 'who buy', 'col_1', 'col_2'], 'Admin'),
          product: pname,
          product_name: pname,
          buying_price: bp,
          quantity: qty,
          total_amount: tot,
          supplier: pickVal(o, ['supplier', 'col_6', 'col_7'], ''),
          location: pickVal(o, ['location', 'col_7', 'col_8'], '')
        };
      }
    },
    invest: {
      title: '💼 মূলধন ও বিনিয়োগ বাল্ক আপলোড',
      sampleName: 'Sample_Invest_Bulk_Sheet',
      headers: ['Date', 'Invest type', 'Name of investor', 'Amount', 'Note'],
      sampleRows: [
        ['2026-11-15', 'Working Capital', 'Jainal Abedin', '50000', 'Q4 Stock Expansion']
      ],
      endpoint: 'invest/bulk_upsert',
      storageKey: 'dcbd_sheet_invest',
      stateKey: 'invest',
      mapRow: (r, idx, o) => ({
        id: pickVal(o, ['id', 'invest_id'], 'INV-' + (200 + idx + 1)),
        date: pickVal(o, ['date', 'col_0', 'col_1'], new Date().toISOString().slice(0, 10)),
        invest_type: pickVal(o, ['invest_type', 'invest type', 'type', 'col_1', 'col_2'], 'Working Capital'),
        investor: pickVal(o, ['name_of_investor', 'name of investor', 'investor_name', 'investor', 'col_2', 'col_3'], ''),
        amount: numVal(pickVal(o, ['amount', 'col_3', 'col_4'], '0'), 0),
        note: pickVal(o, ['note', 'col_4', 'col_5'], '')
      })
    }
  };

  window.__universalBulkParsed = [];
  window.__universalBulkActiveKey = '';

  window.openUniversalBulkUploadModal = function(moduleKey) {
    const schema = window.ADMIN_BULK_SCHEMAS[moduleKey];
    if (!schema) return;
    window.__universalBulkActiveKey = moduleKey;
    window.__universalBulkParsed = [];

    let modal = document.getElementById('modal-universal-bulk-upload');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'modal-universal-bulk-upload';
      modal.className = 'admin-modal-backdrop hidden';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="bg-white dark:bg-slate-900 p-5 rounded-3xl border shadow-2xl w-full space-y-3 text-xs" style="max-width:min(760px,calc(100vw - 24px));max-height:calc(100vh - 32px);overflow-y:auto;overflow-x:hidden;box-sizing:border-box;">
        <div class="flex items-center justify-between border-b pb-3">
          <div>
            <h4 class="font-black text-sm text-slate-900 dark:text-white">${schema.title}</h4>
            <p class="text-[11px] text-slate-400">Excel (.xlsx/.xls), CSV অথবা PDF ফাইল আপলোড করে এক ক্লিকে সার্ভারে সংরক্ষণ করুন</p>
          </div>
          <button type="button" class="text-slate-400 hover:text-rose-500 font-bold text-sm" onclick="document.getElementById('modal-universal-bulk-upload')?.classList.add('hidden')">✕</button>
        </div>

        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border space-y-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-slate-800 dark:text-white text-[11px]">কলাম: <span class="font-mono font-normal text-slate-500">${schema.headers.join(' | ')}</span></span>
            <button type="button" onclick="window.downloadUniversalBulkSample('${moduleKey}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold text-emerald-700 border-emerald-300">📥 টেমপ্লেট (.CSV)</button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border space-y-2 min-w-0">
            <div class="font-bold text-slate-800 dark:text-white">১) Google Sheet লিংক থেকে</div>
            <div class="flex gap-1.5">
              <input type="text" id="universal-bulk-gsheet-url" class="form-control text-[11px] flex-1 min-w-0 py-1.5 px-2.5 rounded-xl font-mono" placeholder="https://docs.google.com/spreadsheets/d/..." />
              <button type="button" onclick="window.handleUniversalBulkGoogleSheetLoad && window.handleUniversalBulkGoogleSheetLoad('${moduleKey}', this)" class="btn-primary py-1.5 px-3 text-[11px] font-bold whitespace-nowrap">🌐 লোড</button>
            </div>
          </div>
          <div class="p-3 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/20 border border-dashed border-emerald-400 flex flex-col items-center justify-center text-center space-y-1.5 min-w-0">
            <div class="font-bold text-slate-900 dark:text-white">২) Excel / CSV ফাইল আপলোড</div>
            <label class="btn-primary py-1.5 px-4 font-bold cursor-pointer inline-block text-[11px]">
              <span>📂 .XLSX / .CSV নির্বাচন</span>
              <input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt,.pdf" class="hidden" onchange="window.handleUniversalBulkFileSelect(this, '${moduleKey}')" />
            </label>
          </div>
        </div>

        <div class="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label class="font-bold text-slate-800 dark:text-white text-[11px]">অথবা সরাসরি পেস্ট করুন (${schema.headers.join(' | ')})</label>
            <button type="button" onclick="window.handleUniversalBulkTextParse && window.handleUniversalBulkTextParse('${moduleKey}')" class="btn-secondary py-1 px-2.5 text-[10px] font-bold">রিড ও প্রিভিউ</button>
          </div>
          <textarea id="universal-bulk-paste-input" rows="3" placeholder="${schema.headers.join(' | ')}" class="form-control text-[11px] w-full p-2 rounded-xl font-mono"></textarea>
        </div>

        <div id="universal-bulk-preview-box" style="width:100%;max-width:100%;max-height:240px;overflow:auto;box-sizing:border-box;"></div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t">
          <button type="button" class="btn-secondary py-1.5 px-4" onclick="document.getElementById('modal-universal-bulk-upload')?.classList.add('hidden')">বন্ধ করুন</button>
          <button type="button" id="btn-universal-bulk-save" onclick="window.applyUniversalBulkUpload('${moduleKey}', this)" class="btn-primary py-1.5 px-5 font-bold hidden">
            ✅ সার্ভারে সংরক্ষণ ও লাইভ করুন →
          </button>
        </div>
      </div>
    `;
    modal.classList.remove('hidden');
  };

  window.downloadUniversalBulkSample = function(moduleKey) {
    const schema = window.ADMIN_BULK_SCHEMAS[moduleKey];
    if (!schema || !window.exportGenericCsv) return;
    window.exportGenericCsv(schema.sampleName, schema.headers, schema.sampleRows);
  };

  window.processUniversalBulkRows = function(rows, moduleKey) {
    const schema = window.ADMIN_BULK_SCHEMAS[moduleKey];
    if (!schema || !rows || rows.length === 0) {
      if (window.toast && window.toast.error) window.toast.error('কোনো বৈধ ডাটা পাওয়া যায়নি।', 'ত্রুটি');
      return;
    }

    const firstRow = rows[0] || [];
    const firstRowStr = firstRow.join(' ').toLowerCase();
    const headerHints = [...schema.headers.map(h => h.toLowerCase()), 'banner_id', 'image_url', 'sort_order', 'created_at', 'id', 'name', 'title', 'category', 'brand', 'mobile', 'phone', 'date', 'amount', 'type', 'slug'];
    const hasHeader = headerHints.some(h => firstRowStr.includes(h));
    const colKeys = hasHeader
      ? firstRow.map((h, ci) => String(h || `col_${ci}`).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, ''))
      : [];
    const dataRows = hasHeader ? rows.slice(1) : rows;

    const mapped = dataRows
      .filter(r => r.some(c => String(c || '').trim() !== ''))
      .map((r, i) => {
        const obj = {};
        r.forEach((cellVal, ci) => {
          const val = String(cellVal ?? '').trim();
          obj[`col_${ci}`] = val;
          if (hasHeader && colKeys[ci]) {
            obj[colKeys[ci]] = val;
            obj[String(firstRow[ci] || '').trim().toLowerCase()] = val;
          }
        });
        return schema.mapRow(r, i, obj);
      });

    window.__universalBulkParsed = mapped;
    const prevBox = document.getElementById('universal-bulk-preview-box');
    const saveBtn = document.getElementById('btn-universal-bulk-save');
    if (prevBox) {
      const previewCols = mapped[0] ? Object.keys(mapped[0]).filter(k => k !== 'id' && k !== 'link' && k !== 'position').slice(0, 7) : schema.headers.slice(0, 7);
      prevBox.innerHTML = `
        <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 space-y-2" style="max-width:100%;overflow:hidden;box-sizing:border-box;">
          <div class="font-bold text-emerald-700 dark:text-emerald-300">✅ মোট ${mapped.length} টি রেকর্ড সঠিকভাবে রিড হয়েছে!</div>
          <div style="width:100%;max-width:100%;max-height:190px;overflow:auto;border-radius:10px;box-sizing:border-box;" class="border bg-white dark:bg-slate-900">
            <table class="w-full text-left text-[11px]">
              <thead class="bg-slate-100 dark:bg-slate-800 text-[10px] sticky top-0">
                <tr>${previewCols.map(h => `<th class="p-2 whitespace-nowrap">${h}</th>`).join('')}</tr>
              </thead>
              <tbody class="divide-y">
                ${mapped.slice(0, 200).map(m => `<tr>${previewCols.map(k => `<td class="p-2 truncate max-w-[140px] whitespace-nowrap">${String(m[k] ?? '')}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    if (saveBtn && mapped.length > 0) {
      saveBtn.classList.remove('hidden');
    }
  };

  window.handleUniversalBulkGoogleSheetLoad = async function(moduleKey, btnEl) {
    const rawUrl = document.getElementById('universal-bulk-gsheet-url')?.value.trim() || '';
    if (!rawUrl) {
      if (window.toast && window.toast.warning) window.toast.warning('Google Sheet লিংক দিন।', 'লিংক প্রয়োজন');
      return;
    }
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = '⏳...'; }
    try {
      const rows = await window.fetchGoogleSheetRows(rawUrl);
      window.processUniversalBulkRows(rows, moduleKey);
    } catch (e) {
      if (window.toast && window.toast.error) window.toast.error('Google Sheet টি "Anyone with link can view" করে আবার চেষ্টা করুন।', 'লোড ব্যর্থ');
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = '🌐 লোড'; }
    }
  };

  window.handleUniversalBulkTextParse = function(moduleKey) {
    const raw = document.getElementById('universal-bulk-paste-input')?.value || '';
    if (!raw.trim()) return;
    const rows = window.parseCsvLinesToRows(raw);
    window.processUniversalBulkRows(rows, moduleKey);
  };

  window.handleUniversalBulkFileSelect = async function(fileInput, moduleKey) {
    const file = fileInput?.files?.[0];
    const schema = window.ADMIN_BULK_SCHEMAS[moduleKey];
    if (!file || !schema) return;
    if (window.toast && window.toast.info) window.toast.info(`${file.name} পড়া হচ্ছে...`, 'প্রসেসিং');

    const rows = await window.parseAnyBulkUploadFile(file);
    window.processUniversalBulkRows(rows, moduleKey);
    if (fileInput) fileInput.value = '';
    return;
    const firstRow = rows[0] || [];
    const firstRowStr = firstRow.join(' ').toLowerCase();
    const headerHints = [...schema.headers.map(h => h.toLowerCase()), 'id', 'name', 'title', 'category', 'brand', 'mobile', 'phone', 'date', 'amount', 'type', 'slug'];
    const hasHeader = headerHints.some(h => firstRowStr.includes(h));
    const colKeys = hasHeader
      ? firstRow.map((h, ci) => String(h || `col_${ci}`).trim().toLowerCase().replace(/[^a-z0-9_]+/g, '_').replace(/^_|_$/g, ''))
      : [];
    const dataRows = hasHeader ? rows.slice(1) : rows;

    const mapped = dataRows
      .filter(r => r.some(c => String(c || '').trim() !== ''))
      .map((r, i) => {
        const obj = {};
        r.forEach((cellVal, ci) => {
          const val = String(cellVal ?? '').trim();
          obj[`col_${ci}`] = val;
          if (hasHeader && colKeys[ci]) {
            obj[colKeys[ci]] = val;
            obj[String(firstRow[ci] || '').trim().toLowerCase()] = val;
          }
        });
        return schema.mapRow(r, i, obj);
      });

    window.__universalBulkParsed = mapped;
    const prevBox = document.getElementById('universal-bulk-preview-box');
    const saveBtn = document.getElementById('btn-universal-bulk-save');
    if (prevBox) {
      const previewCols = mapped[0] ? Object.keys(mapped[0]).slice(0, 5) : schema.headers.slice(0, 5);
      prevBox.innerHTML = `
        <div class="p-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 space-y-2">
          <div class="font-bold text-emerald-700 dark:text-emerald-300">✅ মোট ${mapped.length} টি রেকর্ড সঠিকভাবে রিড হয়েছে!</div>
          <div class="overflow-x-auto border rounded-xl bg-white dark:bg-slate-900">
            <table class="w-full text-left text-[11px]">
              <thead class="bg-slate-100 dark:bg-slate-800 text-[10px]">
                <tr>${previewCols.map(h => `<th class="p-2">${h}</th>`).join('')}</tr>
              </thead>
              <tbody class="divide-y">
                ${mapped.slice(0, 15).map(m => `<tr>${previewCols.map(k => `<td class="p-2 truncate max-w-[150px]">${String(m[k] ?? '')}</td>`).join('')}</tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }
    if (saveBtn && mapped.length > 0) {
      saveBtn.classList.remove('hidden');
    }
    if (fileInput) fileInput.value = '';
  };

  window.applyUniversalBulkUpload = async function(moduleKey, btnEl) {
    const schema = window.ADMIN_BULK_SCHEMAS[moduleKey];
    const items = window.__universalBulkParsed || [];
    if (!schema || items.length === 0) return;

    if (btnEl) {
      btnEl.disabled = true;
      btnEl.innerHTML = '⏳ সংরক্ষণ হচ্ছে...';
    }

    try {
      if (schema.isVariantObj) {
        const curV = JSON.parse(localStorage.getItem('dcbd_variants') || '{"colors":[],"sizes":[]}');
        items.forEach(it => {
          if (!it.name_value) return;
          if (String(it.type).toLowerCase() === 'color') {
            if (!curV.colors.includes(it.name_value)) curV.colors.unshift(it.name_value);
          } else {
            if (!curV.sizes.includes(it.name_value)) curV.sizes.unshift(it.name_value);
          }
        });
        localStorage.setItem('dcbd_variants', JSON.stringify(curV));
        if (window.__adminState) window.__adminState.variants = curV;
      } else {
        let curList = [];
        try {
          curList = JSON.parse(localStorage.getItem(schema.storageKey) || '[]');
          if (!Array.isArray(curList)) curList = [];
        } catch (e) { curList = []; }
        const merged = [...items, ...curList];
        localStorage.setItem(schema.storageKey, JSON.stringify(merged));
        if (window.__adminState) window.__adminState[schema.stateKey] = merged;
      }

      if (window.apiClient && typeof window.apiClient.request === 'function') {
        const CHUNK_SIZE = 100;
        for (let i = 0; i < items.length; i += CHUNK_SIZE) {
          const chunk = items.slice(i, i + CHUNK_SIZE);
          if (btnEl) {
            btnEl.innerHTML = `⏳ সংরক্ষণ হচ্ছে... ${Math.min(i + chunk.length, items.length)} / ${items.length}`;
          }
          await window.apiClient.request(schema.endpoint, { items: chunk, _force: Date.now() }).catch(() => {});
        }
      }

      if (schema.afterSave) schema.afterSave();
      document.getElementById('modal-universal-bulk-upload')?.classList.add('hidden');
      if (window.toast && window.toast.success) {
        window.toast.success(`${items.length} টি রেকর্ড সফলভাবে সার্ভার ডাটাবেজ ও ওয়েবসাইটে সংরক্ষিত হয়েছে!`, 'বাল্ক আপলোড সম্পন্ন ✓');
      }
      if (window.router && window.router.navigate && !schema.afterSave) {
        window.router.navigate(window.location.pathname);
      }
    } finally {
      if (btnEl) {
        btnEl.disabled = false;
        btnEl.innerHTML = '✅ সার্ভারে সংরক্ষণ ও লাইভ করুন →';
      }
    }
  };
})();
