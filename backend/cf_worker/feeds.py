"""
DREAM CART BD — DYNAMIC XML CATALOG FEED & SITEMAP GENERATOR (cf_worker/feeds.py)
"""

import html
import re
import urllib.parse
from datetime import datetime, timezone, timedelta

from .kv_store import get_products, get_categories

BD_TZ = timezone(timedelta(hours=6))


def _xml(val) -> str:
    return html.escape(str(val or ''), quote=True)


async def generate_catalog_feed_xml(env, site_origin: str) -> str:
    products = await get_products(env)
    now_rfc = datetime.now(BD_TZ).strftime('%a, %d %b %Y %H:%M:%S +0600')
    origin = site_origin.rstrip('/')
    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '  <channel>',
        '    <title>Dream Cart BD (ড্রিম কার্ট বিডি) — Official Product Catalog Feed</title>',
        f'    <link>{_xml(origin)}/</link>',
        '    <description>Official Live Product Feed for Facebook, Instagram, Google Merchant Center, YouTube Shopping &amp; TikTok Ads — Dream Cart BD.</description>',
        f'    <lastBuildDate>{_xml(now_rfc)}</lastBuildDate>',
        f'    <atom:link href="{_xml(origin)}/feed.xml" rel="self" type="application/rss+xml" />',
    ]
    for idx, p in enumerate(products):
        if not isinstance(p, dict):
            continue
        status = str(p.get('status') or 'সক্রিয়')
        if status == 'নিষ্ক্রিয়' or p.get('is_active') is False:
            continue
        sku = str(p.get('sku') or p.get('product_id') or f'DCBD-{idx + 1}')
        name = str(p.get('name') or p.get('p_name') or 'Product')
        slug = str(p.get('slug') or re.sub(r'[^a-zA-Z0-9\-]+', '-', sku).lower())
        desc = str(p.get('description') or f'{name} — Order online from Dream Cart BD with fast Cash on Delivery across Bangladesh.')
        brand = str(p.get('brand') or 'Dream Cart BD')
        cat = str(p.get('category') or 'General')
        sell = float(p.get('selling_price') or 0)
        orig = max(sell, float(p.get('original_price') or sell))
        stock = 'in stock' if int(p.get('stock') or 25) > 0 else 'preorder'
        imgs = p.get('images') if isinstance(p.get('images'), list) and p.get('images') else ['/public/icon/logo.png']
        thumb = str(p.get('thumbnail') or imgs[0])
        if not thumb.startswith('http'):
            thumb = origin + '/' + thumb.lstrip('/')
        link = f'{origin}/product/{urllib.parse.quote(slug)}'
        lines.extend([
            '    <item>',
            f'      <g:id>{_xml(sku)}</g:id>',
            f'      <g:title>{_xml(name)}</g:title>',
            f'      <g:description>{_xml(desc)}</g:description>',
            f'      <g:link>{_xml(link)}</g:link>',
            f'      <g:image_link>{_xml(thumb)}</g:image_link>',
            f'      <g:brand>{_xml(brand)}</g:brand>',
            '      <g:condition>new</g:condition>',
            f'      <g:availability>{_xml(stock)}</g:availability>',
            f'      <g:price>{orig:.2f} BDT</g:price>',
            f'      <g:sale_price>{sell:.2f} BDT</g:sale_price>',
            f'      <g:product_type>{_xml(cat)}</g:product_type>',
            '      <g:identifier_exists>no</g:identifier_exists>',
            '      <g:custom_label_0>Dream Cart BD Official</g:custom_label_0>',
            '    </item>',
        ])
    lines.extend(['  </channel>', '</rss>'])
    return '\n'.join(lines)


async def generate_sitemap_xml(env, site_origin: str) -> str:
    origin = site_origin.rstrip('/')
    today = datetime.now(BD_TZ).strftime('%Y-%m-%d')
    products = await get_products(env)
    categories = await get_categories(env)
    core_routes = [
        ('/', '1.0', 'hourly'),
        ('/products', '0.9', 'hourly'),
        ('/shop', '0.9', 'daily'),
        ('/categories', '0.8', 'daily'),
        ('/brands', '0.8', 'daily'),
        ('/offers', '0.9', 'daily'),
        ('/landing', '0.9', 'daily'),
        ('/track', '0.7', 'weekly'),
        ('/contact', '0.7', 'monthly'),
        ('/customer/login', '0.6', 'monthly'),
        ('/reseller/login', '0.6', 'monthly'),
        ('/wholesaler/login', '0.6', 'monthly'),
        ('/dcitbd', '0.7', 'weekly'),
        ('/education', '0.7', 'weekly'),
        ('/terms', '0.5', 'monthly'),
        ('/privacy', '0.5', 'monthly'),
    ]
    lines = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, prio, freq in core_routes:
        lines.append(f'  <url><loc>{_xml(origin + loc)}</loc><lastmod>{today}</lastmod><changefreq>{freq}</changefreq><priority>{prio}</priority></url>')
    for c in categories:
        cname = str(c.get('category') or c.get('Category') or '').strip()
        if cname:
            lines.append(f'  <url><loc>{_xml(origin + "/products?cat=" + urllib.parse.quote(cname))}</loc><lastmod>{today}</lastmod><changefreq>daily</changefreq><priority>0.8</priority></url>')
    for p in products:
        slug = str(p.get('slug') or p.get('sku') or '').strip()
        if slug:
            lines.append(f'  <url><loc>{_xml(origin + "/product/" + urllib.parse.quote(slug))}</loc><lastmod>{today}</lastmod><changefreq>daily</changefreq><priority>0.85</priority></url>')
    lines.append('</urlset>')
    return '\n'.join(lines)
