"""
DREAM CART BD — DYNAMIC SEO, OPENGRAPH, JSON-LD & SSR HYDRATION INJECTOR (cf_worker/seo_renderer.py)
"""

import html
import json
import re

from .kv_store import find_product, get_preloaded_ssr_state


def _esc(val) -> str:
    return html.escape(str(val or ''), quote=True)


def render_pixel_head_scripts(settings: dict) -> str:
    parts = []
    fb_id = str(settings.get('fbPixelId') or '').strip()
    if fb_id:
        safe_fb = _esc(fb_id)
        parts.append(
            f"<script>!function(f,b,e,v,n,t,s){{if(f.fbq)return;n=f.fbq=function(){{n.callMethod?"
            f"n.callMethod.apply(n,arguments):n.queue.push(arguments)}};if(!f._fbq)f._fbq=n;"
            f"n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;"
            f"t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}}(window,document,'script',"
            f"'https://connect.facebook.net/en_US/fbevents.js');fbq('init','{safe_fb}');fbq('track','PageView');</script>"
        )
    ga4 = str(settings.get('gtagId') or '').strip()
    if ga4:
        safe_ga = _esc(ga4)
        parts.append(
            f"<script async src=\"https://www.googletagmanager.com/gtag/js?id={safe_ga}\"></script>"
            f"<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}"
            f"gtag('js',new Date());gtag('config','{safe_ga}');</script>"
        )
    return '\n  '.join(parts)


async def inject_ssr_into_html(env, base_html: str, path: str, query_params: dict, origin: str) -> str:
    clean_path = '/' + (path or '').strip('/')
    is_admin_or_partner = (
        clean_path.startswith('/admin')
        or clean_path.startswith('/reseller')
        or clean_path.startswith('/wholesaler')
    )
    ssr_state = await get_preloaded_ssr_state(env, include_admin=is_admin_or_partner)
    settings = ssr_state.get('settings') or {}
    ssr_json = json.dumps(ssr_state, ensure_ascii=False).replace('</', '<\\/')

    # Dynamic SEO overrides for /product/<slug> using already-loaded products (0 extra KV reads)
    m = re.match(r'^/product/([^/]+)$', clean_path)
    prods = ssr_state.get('products') or []
    prod = await find_product(env, m.group(1), products_list=prods) if m else None
    if not prod and query_params.get('sku'):
        prod = await find_product(env, query_params['sku'], products_list=prods)

    out = base_html
    if prod:
        pname = str(prod.get('name') or prod.get('p_name') or 'Product')
        pprice = float(prod.get('selling_price') or 0)
        pdesc = str(prod.get('description') or f"{pname} — Dream Cart BD")[:160]
        pimg = str(prod.get('thumbnail') or (prod.get('images') or ['/public/icon/og-banner.jpg'])[0])
        if not pimg.startswith('http'):
            pimg = origin.rstrip('/') + '/' + pimg.lstrip('/')
        title_str = f"{_esc(pname)} (৳{int(pprice)}) — Dream Cart BD"
        out = re.sub(r'<title>.*?</title>', f'<title>{title_str}</title>', out, count=1, flags=re.DOTALL)
        out = re.sub(r'<meta property="og:title" content="[^"]*"', f'<meta property="og:title" content="{title_str}"', out, count=1)
        out = re.sub(r'<meta property="og:description" content="[^"]*"', f'<meta property="og:description" content="{_esc(pdesc)}"', out, count=1)
        out = re.sub(r'<meta property="og:image" content="[^"]*"', f'<meta property="og:image" content="{_esc(pimg)}"', out, count=1)

    pixel_scripts = render_pixel_head_scripts(settings)
    hydration_script = f"""
  <!-- Live Cloudflare KV SSR State Hydration (Zero localStorage DB Dependency) -->
  <script>
    window.__DCBD_SSR_CACHE__ = {ssr_json};
    window.__DCBD_API_URL__ = (window.__APP_BASE__ || '') + '/api';
  </script>
  {pixel_scripts}
</head>"""

    if '</head>' in out:
        out = out.replace('</head>', hydration_script, 1)
    return out
