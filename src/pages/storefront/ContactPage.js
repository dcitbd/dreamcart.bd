/**
 * DREAM CART BD — CONTACT & OUTLET PAGE (ContactPage.js)
 * Implements user requirements:
 * - Authentic shop location, office hours, email, hotlines synced dynamically with Admin System Settings
 * - Modern card-based layout with generous padding/margins, smooth animations, and animated CTA buttons
 * - Embedded Google Map + direct Directions link
 * - Direct WhatsApp & Call action buttons
 * - Contact feedback form with toast/inline confirmation
 * - Balanced responsive design for Mobile, Tablet, and Desktop with Light & Dark mode support
 */

import { getGlobalSiteSettings } from '../../api/client.js';
import { escapeHtml } from '../../utils/security.js';

export function renderContactPage() {
  const siteInfo = getGlobalSiteSettings();
  const shopName = siteInfo.shop_name || 'Dream Cart BD';
  const address = siteInfo.address || 'চৌধুরী প্লাজা, নিচতলা, রুম #০৩, পদুয়ার বাজার বিশ্বরোড, সদর দক্ষিণ, কুমিল্লা-৩৫০০।';
  const hotline1 = siteInfo.hotline1 || '01581703822';
  const hotline2 = siteInfo.hotline2 || '01818273838';
  const email = siteInfo.email || 'jainal.dcitbd@gmail.com';
  const officeHours = siteInfo.office_hours || 'প্রতিদিন সকাল ৮:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত।';
  const wa1 = (siteInfo.whatsapp || hotline1).replace(/[^0-9]/g, '');
  const wa1Full = wa1.startsWith('88') ? wa1 : '88' + wa1;
  const wa2 = hotline2.replace(/[^0-9]/g, '');
  const wa2Full = wa2.startsWith('88') ? wa2 : '88' + wa2;

  const mapQuery = encodeURIComponent(
    siteInfo.map_query || 'Chowdhury Plaza, Paduar Bazar Bishwa Road, Cumilla 3500, Bangladesh'
  );
  const mapEmbedUrl = `https://maps.google.com/maps?q=${mapQuery}&t=&z=15&ie=UTF8&iwloc=&output=embed`;
  const mapDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  return `
    <style id="dc-contact-page-styles">
      .ct-wrapper,
      .ct-wrapper * {
        box-sizing: border-box;
      }
      .ct-wrapper {
        max-width: 1140px;
        width: 100%;
        margin: 0 auto;
        padding: 12px 14px 76px;
        overflow-x: hidden;
        font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      }
      @media (min-width: 640px) {
        .ct-wrapper {
          padding: 20px 20px 84px;
        }
      }

      @keyframes ctFadeUp {
        from {
          opacity: 0;
          transform: translateY(16px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      @keyframes ctPulseDot {
        0%, 100% {
          transform: scale(1);
          opacity: 1;
        }
        50% {
          transform: scale(1.45);
          opacity: 0.55;
        }
      }
      @keyframes ctShine {
        0% {
          left: -80%;
        }
        100% {
          left: 130%;
        }
      }

      .ct-animate-in {
        animation: ctFadeUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
      }
      .ct-delay-1 { animation-delay: 0.06s; }
      .ct-delay-2 { animation-delay: 0.12s; }
      .ct-delay-3 { animation-delay: 0.18s; }

      /* Hero Card */
      .ct-hero {
        position: relative;
        overflow: hidden;
        border-radius: 26px;
        padding: 28px 22px;
        margin-bottom: 26px;
        background: linear-gradient(135deg, #ecfdf5 0%, #f0fdfa 55%, #ffffff 100%);
        border: 1px solid #a7f3d0;
        box-shadow: 0 10px 30px -10px rgba(16, 185, 129, 0.18);
      }
      .dark .ct-hero {
        background: linear-gradient(135deg, rgba(6, 78, 59, 0.45) 0%, rgba(15, 23, 42, 0.96) 65%, #0f172a 100%);
        border-color: rgba(16, 185, 129, 0.28);
        box-shadow: 0 12px 32px -10px rgba(0, 0, 0, 0.45);
      }
      @media (min-width: 640px) {
        .ct-hero {
          padding: 36px 34px;
          margin-bottom: 30px;
        }
      }
      .ct-live-pill {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 5px 13px;
        border-radius: 9999px;
        background: rgba(16, 185, 129, 0.12);
        border: 1px solid rgba(16, 185, 129, 0.28);
        color: #047857;
        font-size: 11.5px;
        font-weight: 800;
        margin-bottom: 12px;
      }
      .dark .ct-live-pill {
        background: rgba(16, 185, 129, 0.18);
        color: #6ee7b7;
      }
      .ct-live-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
        animation: ctPulseDot 1.8s ease-in-out infinite;
      }

      /* Quick Info Cards Grid */
      .ct-quick-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 14px;
        margin-bottom: 28px;
      }
      @media (min-width: 560px) {
        .ct-quick-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
        }
      }
      @media (min-width: 1024px) {
        .ct-quick-grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }
      }
      .ct-stat-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 20px;
        padding: 18px;
        display: flex;
        align-items: flex-start;
        gap: 14px;
        box-shadow: 0 4px 18px -6px rgba(15, 23, 42, 0.06);
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease, border-color 0.25s ease;
        min-width: 0;
      }
      .ct-stat-card:hover {
        transform: translateY(-4px);
        border-color: #10b981;
        box-shadow: 0 14px 28px -10px rgba(16, 185, 129, 0.22);
      }
      .dark .ct-stat-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 6px 24px -8px rgba(0, 0, 0, 0.45);
      }
      .dark .ct-stat-card:hover {
        border-color: #34d399;
      }
      .ct-stat-icon {
        width: 44px;
        height: 44px;
        border-radius: 14px;
        background: #ecfdf5;
        border: 1px solid #a7f3d0;
        color: #059669;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 20px;
        flex-shrink: 0;
        transition: transform 0.25s ease;
      }
      .ct-stat-card:hover .ct-stat-icon {
        transform: scale(1.08) rotate(-4deg);
      }
      .dark .ct-stat-icon {
        background: rgba(16, 185, 129, 0.16);
        border-color: rgba(16, 185, 129, 0.35);
        color: #34d399;
      }

      /* Main 2-Column Content Grid */
      .ct-main-grid {
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 24px;
        margin-bottom: 28px;
        align-items: stretch;
      }
      @media (min-width: 900px) {
        .ct-main-grid {
          grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
          gap: 28px;
        }
      }

      .ct-card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 24px;
        padding: 22px;
        box-shadow: 0 6px 24px -6px rgba(15, 23, 42, 0.06);
        min-width: 0;
      }
      @media (min-width: 640px) {
        .ct-card {
          padding: 28px;
        }
      }
      .dark .ct-card {
        background: #0f172a;
        border-color: rgba(255, 255, 255, 0.08);
        box-shadow: 0 8px 28px -8px rgba(0, 0, 0, 0.45);
      }

      .ct-card-title {
        font-size: 17px;
        font-weight: 800;
        color: #0f172a;
        margin: 0 0 18px 0;
        padding-bottom: 14px;
        border-bottom: 1px solid #f1f5f9;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .dark .ct-card-title {
        color: #f8fafc;
        border-bottom-color: rgba(255, 255, 255, 0.08);
      }

      .ct-info-row {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 12px 14px;
        border-radius: 16px;
        background: #f8fafc;
        border: 1px solid #f1f5f9;
        transition: border-color 0.2s ease, background-color 0.2s ease;
      }
      .ct-info-row:hover {
        border-color: #a7f3d0;
        background: #f0fdf4;
      }
      .dark .ct-info-row {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.06);
      }
      .dark .ct-info-row:hover {
        border-color: rgba(16, 185, 129, 0.35);
        background: rgba(16, 185, 129, 0.08);
      }

      /* Animated Buttons */
      .ct-anim-btn {
        position: relative;
        overflow: hidden;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        padding: 12px 18px;
        border-radius: 14px;
        font-size: 13px;
        font-weight: 800;
        text-decoration: none;
        border: none;
        cursor: pointer;
        transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.22s ease;
      }
      .ct-anim-btn::after {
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
      .ct-anim-btn:hover::after {
        animation: ctShine 0.75s ease forwards;
      }
      .ct-anim-btn:hover {
        transform: translateY(-2px);
      }
      .ct-anim-btn:active {
        transform: scale(0.98);
      }

      .ct-btn-wa {
        background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 20px -6px rgba(16, 185, 129, 0.55);
      }
      .ct-btn-wa:hover {
        box-shadow: 0 12px 26px -6px rgba(16, 185, 129, 0.7);
      }

      .ct-btn-call {
        background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
        color: #ffffff !important;
        box-shadow: 0 8px 20px -6px rgba(15, 23, 42, 0.4);
      }
      .dark .ct-btn-call {
        background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
        border: 1px solid rgba(255, 255, 255, 0.12);
      }

      .ct-btn-map {
        background: #ecfdf5;
        color: #047857 !important;
        border: 1px solid #a7f3d0;
      }
      .ct-btn-map:hover {
        background: #10b981;
        color: #ffffff !important;
        border-color: #10b981;
      }
      .dark .ct-btn-map {
        background: rgba(16, 185, 129, 0.16);
        color: #6ee7b7 !important;
        border-color: rgba(16, 185, 129, 0.35);
      }

      .ct-btn-arrow {
        display: inline-block;
        transition: transform 0.2s ease;
      }
      .ct-anim-btn:hover .ct-btn-arrow {
        transform: translateX(4px);
      }

      /* Form Inputs */
      .ct-input {
        width: 100%;
        padding: 11px 14px;
        border-radius: 13px;
        border: 1.5px solid #e2e8f0;
        background: #f8fafc;
        color: #0f172a;
        font-size: 13px;
        outline: none;
        transition: border-color 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease;
      }
      .ct-input:focus {
        border-color: #10b981;
        background: #ffffff;
        box-shadow: 0 0 0 3px rgba(16, 185, 129, 0.15);
      }
      .dark .ct-input {
        background: #1e293b;
        border-color: rgba(255, 255, 255, 0.1);
        color: #f8fafc;
      }
      .dark .ct-input:focus {
        border-color: #34d399;
        background: #0f172a;
      }

      /* Map Box */
      .ct-map-frame-wrap {
        position: relative;
        width: 100%;
        height: 300px;
        border-radius: 18px;
        overflow: hidden;
        border: 1px solid #e2e8f0;
        background: #f1f5f9;
      }
      @media (min-width: 640px) {
        .ct-map-frame-wrap {
          height: 360px;
        }
      }
      .dark .ct-map-frame-wrap {
        border-color: rgba(255, 255, 255, 0.1);
        background: #1e293b;
      }
      .ct-map-iframe {
        width: 100%;
        height: 100%;
        border: 0;
        display: block;
      }
    </style>

    <div class="ct-wrapper">
      
      <!-- Hero Header -->
      <div class="ct-hero ct-animate-in">
        <div class="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 mb-3 flex-wrap">
          <a href="/" class="hover:text-emerald-600 transition font-medium">হোম</a>
          <span>/</span>
          <span class="text-slate-800 dark:text-slate-200 font-bold">যোগাযোগ</span>
        </div>

        <div class="ct-live-pill">
          <span class="ct-live-dot"></span>
          <span>সরাসরি কাস্টমার সাপোর্ট ও শোরুম ভিজিট</span>
        </div>

        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight m-0">
          আমাদের সাথে যোগাযোগ করুন
        </h1>
        <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-2 max-w-2xl leading-relaxed">
          পণ্য সংক্রান্ত যেকোনো তথ্য, অর্ডার সহায়তা, হোলসেল কিংবা শোরুম ভিজিটের জন্য আমাদের সাথে সরাসরি যোগাযোগ করুন। আমাদের টিম প্রতিদিন আপনার সেবায় প্রস্তুত।
        </p>
      </div>

      <!-- 4 Quick Contact Cards -->
      <div class="ct-quick-grid ct-animate-in ct-delay-1">
        <div class="ct-stat-card">
          <div class="ct-stat-icon">📍</div>
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-slate-900 dark:text-white mb-1">শোরুম লোকেশন</div>
            <div class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed break-words">পদুয়ার বাজার বিশ্বরোড, কুমিল্লা-৩৫০০</div>
          </div>
        </div>

        <a href="tel:${escapeHtml(hotline1)}" class="ct-stat-card no-underline">
          <div class="ct-stat-icon">📞</div>
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-slate-900 dark:text-white mb-1">হটলাইন সাপোর্ট</div>
            <div class="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">${escapeHtml(hotline1)}</div>
            <div class="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">${escapeHtml(hotline2)}</div>
          </div>
        </a>

        <a href="mailto:${escapeHtml(email)}" class="ct-stat-card no-underline">
          <div class="ct-stat-icon">✉️</div>
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-slate-900 dark:text-white mb-1">অফিশিয়াল ইমেইল</div>
            <div class="text-xs text-emerald-600 dark:text-emerald-400 font-semibold break-all">${escapeHtml(email)}</div>
          </div>
        </a>

        <div class="ct-stat-card">
          <div class="ct-stat-icon">⏰</div>
          <div class="min-w-0">
            <div class="text-xs font-extrabold text-slate-900 dark:text-white mb-1">সাপোর্ট সময়সূচি</div>
            <div class="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">${escapeHtml(officeHours)}</div>
          </div>
        </div>
      </div>

      <!-- Main Layout: Contact Details Card + Message Form Card -->
      <div class="ct-main-grid ct-animate-in ct-delay-2">
        
        <!-- Left: Office & Hotlines -->
        <div class="ct-card flex flex-col justify-between gap-6">
          <div>
            <h2 class="ct-card-title">
              <span>🏢</span>
              <span>${escapeHtml(shopName)} হেড অফিস ও আউটলেট</span>
            </h2>

            <div class="space-y-3 text-xs">
              <div class="ct-info-row">
                <span class="text-lg flex-shrink-0">📍</span>
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white mb-0.5">অফিস ও শোরুমের ঠিকানা</div>
                  <div class="text-slate-600 dark:text-slate-300 leading-relaxed break-words">${escapeHtml(address)}</div>
                </div>
              </div>

              <div class="ct-info-row">
                <span class="text-lg flex-shrink-0">📞</span>
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white mb-1">মোবাইল হটলাইন</div>
                  <div class="space-y-1">
                    <div>হটলাইন ১: <a href="tel:${escapeHtml(hotline1)}" class="font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline">${escapeHtml(hotline1)}</a> (WhatsApp)</div>
                    <div>হটলাইন ২: <a href="tel:${escapeHtml(hotline2)}" class="font-mono font-bold text-emerald-600 dark:text-emerald-400 hover:underline">${escapeHtml(hotline2)}</a></div>
                  </div>
                </div>
              </div>

              <div class="ct-info-row">
                <span class="text-lg flex-shrink-0">✉️</span>
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white mb-0.5">অফিশিয়াল ইমেইল</div>
                  <a href="mailto:${escapeHtml(email)}" class="text-emerald-600 dark:text-emerald-400 font-semibold hover:underline break-all">${escapeHtml(email)}</a>
                </div>
              </div>

              <div class="ct-info-row">
                <span class="text-lg flex-shrink-0">⏰</span>
                <div class="min-w-0">
                  <div class="font-bold text-slate-900 dark:text-white mb-0.5">অফিস ও সাপোর্ট সময়সূচি</div>
                  <div class="text-slate-600 dark:text-slate-300 font-medium">${escapeHtml(officeHours)}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Animated Direct Action Buttons -->
          <div class="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
            <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              তাৎক্ষণিক যোগাযোগ বাটন
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="https://wa.me/${escapeHtml(wa1Full)}"
                target="_blank"
                rel="noopener noreferrer"
                class="ct-anim-btn ct-btn-wa"
              >
                <span>💬</span>
                <span>WhatsApp ১</span>
                <span class="ct-btn-arrow">→</span>
              </a>
              <a
                href="https://wa.me/${escapeHtml(wa2Full)}"
                target="_blank"
                rel="noopener noreferrer"
                class="ct-anim-btn ct-btn-wa"
              >
                <span>💬</span>
                <span>WhatsApp ২</span>
                <span class="ct-btn-arrow">→</span>
              </a>
              <a
                href="tel:${escapeHtml(hotline1)}"
                class="ct-anim-btn ct-btn-call sm:col-span-2"
              >
                <span>📞</span>
                <span>সরাসরি কল করুন (${escapeHtml(hotline1)})</span>
              </a>
            </div>
          </div>
        </div>

        <!-- Right: Message Form -->
        <div class="ct-card">
          <h2 class="ct-card-title">
            <span>✉️</span>
            <span>মেসেজ পাঠান (Send a Message)</span>
          </h2>

          <div id="ct-form-success" class="hidden mb-4 p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
            ✓ আপনার বার্তাটি সফলভাবে পাঠানো হয়েছে! আমাদের টিম শীঘ্রই আপনার সাথে যোগাযোগ করবে।
          </div>

          <form
            id="contact-form"
            class="space-y-4 text-xs"
            onsubmit="event.preventDefault(); const msg = document.getElementById('ct-form-success'); if(msg){ msg.classList.remove('hidden'); } if(window.toast && window.toast.success){ window.toast.success('আপনার বার্তাটি সফলভাবে পাঠানো হয়েছে!', 'ধন্যবাদ ✓'); } this.reset();"
          >
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">আপনার নাম *</label>
                <input type="text" required placeholder="আপনার পূর্ণ নাম লিখুন" class="ct-input" />
              </div>

              <div>
                <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">মোবাইল নম্বর *</label>
                <input type="tel" required placeholder="01XXXXXXXXX" class="ct-input font-mono" />
              </div>
            </div>

            <div>
              <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">বিষয় (Subject)</label>
              <input type="text" placeholder="যেমন: পণ্য সংক্রান্ত অনুসন্ধান / হোলসেল তথ্য" class="ct-input" />
            </div>

            <div>
              <label class="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">বার্তা (Message) *</label>
              <textarea required rows="4" placeholder="আপনার বার্তাটি বিস্তারিত লিখুন..." class="ct-input leading-relaxed resize-y"></textarea>
            </div>

            <button type="submit" class="ct-anim-btn ct-btn-wa w-full py-3.5 text-sm">
              <span>মেসেজ পাঠান</span>
              <span class="ct-btn-arrow">→</span>
            </button>
          </form>
        </div>

      </div>

      <!-- Google Map Section -->
      <div class="ct-card ct-animate-in ct-delay-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 class="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white m-0 flex items-center gap-2">
              <span>🗺️</span> গুগল ম্যাপে আমাদের শোরুমের অবস্থান
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-0">
              ${escapeHtml(address)}
            </p>
          </div>
          <a
            href="${escapeHtml(mapDirectionsUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="ct-anim-btn ct-btn-map self-start sm:self-auto"
          >
            <span>🧭</span>
            <span>ম্যাপে ডিরেকশন দেখুন</span>
            <span class="ct-btn-arrow">↗</span>
          </a>
        </div>

        <div class="ct-map-frame-wrap">
          <iframe
            src="${escapeHtml(mapEmbedUrl)}"
            class="ct-map-iframe"
            loading="lazy"
            referrerpolicy="no-referrer-when-downgrade"
            title="Dream Cart BD Location Map"
            allowfullscreen
          ></iframe>
        </div>
      </div>

    </div>
  `;
}
