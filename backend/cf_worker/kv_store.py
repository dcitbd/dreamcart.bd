"""
DREAM CART BD — CLOUDFLARE KV LIVE STORAGE ENGINE (cf_worker/kv_store.py)
100% Cloud-Native Cloudflare Workers KV Storage (Zero local files / Zero localStorage DB).
Optimized with:
- Parallel asyncio.gather() KV reads (single round-trip for SSR & multi-collection loads)
- Warm-isolate L1 memory cache with instant write-through invalidation
- Split Storefront vs Admin SSR hydration payloads for ultra-fast page loads
"""

import asyncio
import base64
import copy
import json
import re
import time
from datetime import datetime, timezone, timedelta

from .config import (
    DEFAULT_SEEDS,
    DEFAULT_SETTINGS,
    DEFAULT_PAYMENT_METHODS,
    DEFAULT_DELIVERY_METHODS,
    DEFAULT_OFFERS,
    INITIAL_PRODUCTS,
    INITIAL_CATEGORIES,
    INITIAL_BRANDS,
    INITIAL_BANNERS,
    DEFAULT_MARKETS,
    DEFAULT_ADMIN_WORKER,
    DEFAULT_COURIERS,
    get_env_var,
)

BD_TZ = timezone(timedelta(hours=6))
_MEM_FALLBACK = {}

# In-isolate L1 cache (persists across requests in a warm Worker isolate)
_L1_TEXT_CACHE = {}
_L1_TEXT_TS = {}
_L1_TTL_SECONDS = 5.0
_L1_MISS = object()


def _clean_key(collection: str) -> str:
    return re.sub(r'[^a-z0-9_\-]', '_', str(collection or '').strip().lower())


def _kv_key(collection: str) -> str:
    return f"col:{_clean_key(collection)}"


def _l1_get(key: str):
    ts = _L1_TEXT_TS.get(key)
    if ts is not None and (time.monotonic() - ts) < _L1_TTL_SECONDS:
        return _L1_TEXT_CACHE.get(key, _L1_MISS)
    return _L1_MISS


def _l1_set(key: str, text: str):
    _L1_TEXT_CACHE[key] = text
    _L1_TEXT_TS[key] = time.monotonic()


def _l1_invalidate(key: str = None):
    if key is None:
        _L1_TEXT_CACHE.clear()
        _L1_TEXT_TS.clear()
    else:
        _L1_TEXT_CACHE.pop(key, None)
        _L1_TEXT_TS.pop(key, None)


async def kv_get_text(env, key: str):
    cached = _l1_get(key)
    if cached is not _L1_MISS:
        return cached
    kv = getattr(env, 'DCBD_KV', None) if env is not None else None
    if kv is not None:
        try:
            val = await kv.get(key)
            _l1_set(key, val)
            return val
        except Exception:
            pass
    val = _MEM_FALLBACK.get(key)
    _l1_set(key, val)
    return val


async def kv_put_text(env, key: str, text: str):
    _l1_set(key, text)
    kv = getattr(env, 'DCBD_KV', None) if env is not None else None
    if kv is not None:
        try:
            await kv.put(key, text)
            return True
        except Exception:
            pass
    _MEM_FALLBACK[key] = text
    return True


async def kv_get_bytes(env, key: str):
    raw = await kv_get_text(env, key)
    if raw:
        try:
            return json.loads(raw)
        except Exception:
            pass
    return None


async def kv_put_bytes(env, key: str, mime: str, b64_data: str):
    payload = json.dumps({'mime': mime, 'b64': b64_data})
    await kv_put_text(env, key, payload)


async def get_sync_meta(env) -> dict:
    raw = await kv_get_text(env, 'col:_meta')
    if raw:
        try:
            data = json.loads(raw)
            if isinstance(data, dict):
                return data
        except Exception:
            pass
    return {'updated_at': 0, 'collections': {}}


async def touch_sync_meta(env, collection: str) -> int:
    key = _clean_key(collection)
    now = int(time.time())
    _l1_invalidate('col:_meta')
    meta = await get_sync_meta(env)
    meta['updated_at'] = now
    if not isinstance(meta.get('collections'), dict):
        meta['collections'] = {}
    meta['collections'][key] = now
    await kv_put_text(env, 'col:_meta', json.dumps(meta, ensure_ascii=False))
    return now


async def read_cache(env, collection: str, fallback=None):
    key = _clean_key(collection)
    raw = await kv_get_text(env, _kv_key(key))
    if raw:
        try:
            data = json.loads(raw)
            if data is not None:
                return data
        except Exception:
            pass
    if fallback is not None:
        return copy.deepcopy(fallback)
    if key in DEFAULT_SEEDS:
        return copy.deepcopy(DEFAULT_SEEDS[key])
    return []


async def write_cache(env, collection: str, data, touch_meta: bool = True):
    key = _clean_key(collection)
    raw = json.dumps(data, ensure_ascii=False)
    await kv_put_text(env, _kv_key(key), raw)
    if touch_meta:
        await touch_sync_meta(env, key)


async def persist_data_url_images(env, value, depth: int = 0):
    if depth > 6:
        return value
    if isinstance(value, str):
        m = re.match(r'^data:image/([a-zA-Z0-9.+_-]+);base64,([A-Za-z0-9+/=\s]+)$', value.strip())
        if m:
            subtype = m.group(1).lower()
            ext_map = {'jpeg': 'jpg', 'svg+xml': 'svg', 'x-icon': 'ico'}
            ext = ext_map.get(subtype, subtype)
            if ext not in ('jpg', 'png', 'webp', 'gif', 'svg', 'ico'):
                ext = 'png'
            mime_map = {
                'jpg': 'image/jpeg', 'png': 'image/png', 'webp': 'image/webp',
                'gif': 'image/gif', 'svg': 'image/svg+xml', 'ico': 'image/x-icon',
            }
            b64_clean = re.sub(r'\s+', '', m.group(2))
            img_id = f"img_{int(time.time() * 1000)}_{abs(hash(b64_clean[:64])) % 100000}.{ext}"
            await kv_put_bytes(env, f"media:{img_id}", mime_map[ext], b64_clean)
            return f"/media/kv/{img_id}"
        return value
    if isinstance(value, list):
        if not value:
            return []
        return list(await asyncio.gather(*(persist_data_url_images(env, item, depth + 1) for item in value)))
    if isinstance(value, dict):
        if not value:
            return {}
        keys = list(value.keys())
        vals = await asyncio.gather(*(persist_data_url_images(env, value[k], depth + 1) for k in keys))
        return dict(zip(keys, vals))
    return value


def normalize_order_row(r: dict, idx: int = 0):
    if not isinstance(r, dict):
        return None
    order_id = str(r.get('order_id') or r.get('orderId') or r.get('orderid') or r.get('OrderID') or r.get('col_1') or '').strip()
    if not order_id or order_id.lower() in ('orderid', 'order_id'):
        return None

    now_bd = datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S')
    date_str = str(r.get('date') or r.get('Date') or r.get('col_0') or r.get('created_at') or now_bd).strip()
    prod_str = str(r.get('products') or r.get('Products') or r.get('product_name') or r.get('col_6') or 'পণ্য অর্ডার').strip()
    try:
        total_amt = float(r.get('total_amount') if r.get('total_amount') is not None else (r.get('Total_Amount') if r.get('Total_Amount') is not None else (r.get('col_10') or 0)))
    except Exception:
        total_amt = 0.0
    try:
        qty = max(1, int(float(r.get('quantity') or r.get('Quantity') or r.get('col_9') or 1)))
    except Exception:
        qty = 1
    try:
        unit_price = float(r.get('unit_price') or (round(total_amt / qty, 2) if total_amt > 0 else 0))
    except Exception:
        unit_price = 0.0

    sort_ts = int(r.get('_sort_ts') or 0)
    if sort_ts <= 0:
        for fmt in ('%Y-%m-%d %H:%M:%S', '%Y-%m-%dT%H:%M:%S', '%Y-%m-%d'):
            try:
                sort_ts = int(datetime.strptime(date_str[:19], fmt).timestamp())
                break
            except Exception:
                pass
        if sort_ts <= 0:
            sort_ts = max(1, int(time.time()) - idx)

    return {
        **r,
        'date': date_str,
        'Date': date_str,
        'order_id': order_id,
        'orderId': order_id,
        'OrderID': order_id,
        'account_type': str(r.get('account_type') or r.get('Account_type') or r.get('col_2') or 'Customer').strip(),
        'customer_name': str(r.get('customer_name') or r.get('Customer_Name') or r.get('col_3') or 'গ্রাহক').strip(),
        'phone': str(r.get('phone') or r.get('Phone') or r.get('col_4') or '').strip(),
        'address': str(r.get('address') or r.get('Address') or r.get('col_5') or '').strip(),
        'products': prod_str,
        'product_name': str(r.get('product_name') or prod_str).strip(),
        'color': str(r.get('color') or r.get('Color') or r.get('col_7') or 'Standard').strip(),
        'size': str(r.get('size') or r.get('Size') or r.get('col_8') or 'Free Size').strip(),
        'quantity': qty,
        'unit_price': unit_price,
        'subtotal': float(r.get('subtotal') or total_amt),
        'total_amount': total_amt,
        'payment_method': str(r.get('payment_method') or r.get('Payment_method') or r.get('col_11') or 'Cash On Delivery (COD)').strip(),
        'transaction_id': str(r.get('transaction_id') or r.get('Transaction_ID') or r.get('col_12') or 'COD').strip(),
        'payment_status': str(r.get('payment_status') or r.get('Payment_Status') or r.get('col_13') or 'Pending').strip(),
        'order_status': str(r.get('order_status') or r.get('Order_Status') or r.get('col_14') or 'Order Placed').strip(),
        'reseller_commission': float(r.get('reseller_commission') or r.get('col_15') or 0),
        'commission_status': str(r.get('commission_status') or r.get('Commission_Status') or r.get('col_16') or 'Pending').strip(),
        'fraud_status': str(r.get('fraud_status') or 'Safe (98%)').strip(),
        'customer_rating': str(r.get('customer_rating') or '5/5 ★').strip(),
        'courier_name': str(r.get('courier_name') or '').strip(),
        'consignment_id': str(r.get('consignment_id') or '').strip(),
        'items': r.get('items') if isinstance(r.get('items'), list) else [],
        '_sort_ts': sort_ts,
    }


def deduplicate_and_sort_orders(orders_list: list) -> list:
    by_id = {}
    for idx, item in enumerate(orders_list or []):
        norm = normalize_order_row(item, idx)
        if not norm:
            continue
        key = norm['order_id'].lower()
        if key not in by_id:
            by_id[key] = norm
        else:
            prev = by_id[key]
            by_id[key] = {
                **norm,
                **prev,
                '_sort_ts': max(int(prev.get('_sort_ts') or 0), int(norm.get('_sort_ts') or 0)),
            }
    arr = list(by_id.values())
    arr.sort(key=lambda o: int(o.get('_sort_ts') or 0), reverse=True)
    return arr


async def get_orders(env) -> list:
    local = await read_cache(env, 'orders', [])
    if not isinstance(local, list):
        local = []
    return deduplicate_and_sort_orders(local)


async def get_site_settings(env) -> dict:
    cached = await read_cache(env, 'settings', {})
    merged = copy.deepcopy(DEFAULT_SETTINGS)
    if isinstance(cached, dict):
        merged.update(cached)
    for env_key, setting_key in [
        ('FB_PIXEL_ID', 'fbPixelId'),
        ('FB_CAPI_TOKEN', 'fbCapiToken'),
        ('FB_TEST_EVENT_CODE', 'fbTestEventCode'),
        ('GA4_ID', 'gtagId'),
        ('GOOGLE_ADS_ID', 'googleAdsId'),
        ('TIKTOK_PIXEL_ID', 'tiktokPixelId'),
    ]:
        if not merged.get(setting_key):
            ev = get_env_var(env, env_key, '')
            if ev:
                merged[setting_key] = ev
    merged['shopName'] = merged.get('shopName') or merged.get('shop_name') or 'Dream Cart BD'
    merged['shop_name'] = merged['shopName']
    merged['tagline'] = merged.get('tagline') or merged.get('shopTagline') or 'Smart Digital Commerce'
    merged['shopTagline'] = merged['tagline']
    merged['shopLogo'] = merged.get('shopLogo') or merged.get('shop_logo') or '/public/icon/logo.png'
    merged['shop_logo'] = merged['shopLogo']
    merged['logo_url'] = merged['shopLogo']
    merged['site_logo'] = merged['shopLogo']
    merged['facebookUrl'] = merged.get('facebookUrl') or merged.get('facebook_url') or 'https://www.facebook.com/dreamcartbd'
    merged['facebook_url'] = merged['facebookUrl']
    merged['officeHours'] = merged.get('officeHours') or merged.get('office_hours') or 'প্রতিদিন সকাল ৮:০০ টা থেকে রাত ১০:০০ টা পর্যন্ত'
    merged['office_hours'] = merged['officeHours']
    merged['freeDeliveryThreshold'] = int(merged.get('freeDeliveryThreshold') or merged.get('freeShippingMin') or 2000)
    merged['freeShippingMin'] = merged['freeDeliveryThreshold']
    return merged


async def get_products(env) -> list:
    prods = await read_cache(env, 'products', INITIAL_PRODUCTS)
    return prods if isinstance(prods, list) and len(prods) > 0 else copy.deepcopy(INITIAL_PRODUCTS)


async def get_categories(env) -> list:
    cats = await read_cache(env, 'categories', INITIAL_CATEGORIES)
    return cats if isinstance(cats, list) and len(cats) > 0 else copy.deepcopy(INITIAL_CATEGORIES)


async def find_product(env, slug_or_sku: str, products_list: list = None):
    import urllib.parse
    target = urllib.parse.unquote(slug_or_sku or '').strip().lower()
    if not target:
        return None
    prods = products_list if products_list is not None else await get_products(env)
    for p in prods:
        if not isinstance(p, dict):
            continue
        sku = str(p.get('sku') or p.get('product_id') or '').strip().lower()
        slug = str(p.get('slug') or '').strip().lower()
        if sku == target or slug == target:
            return p
    return None


async def upsert_collection_item(env, col: str, item: dict, id_keys: list, seed=None) -> list:
    if seed is None:
        seed = []
    item = await persist_data_url_images(env, item)
    rows = await read_cache(env, col, seed)
    if not isinstance(rows, list):
        rows = []
    target_val = ''
    for k in id_keys:
        if item.get(k):
            target_val = str(item[k]).strip().lower()
            break
    updated = False
    if target_val:
        for i, ex in enumerate(rows):
            if not isinstance(ex, dict):
                continue
            for k in id_keys:
                ev = str(ex.get(k) or '').strip().lower()
                if ev and ev == target_val:
                    rows[i] = {**ex, **item}
                    updated = True
                    break
            if updated:
                break
    if not updated:
        rows.insert(0, item)
    await write_cache(env, col, rows, True)
    return rows


async def delete_collection_item(env, col: str, payload: dict, id_keys: list) -> list:
    rows = await read_cache(env, col, [])
    if not isinstance(rows, list):
        return []
    target_val = ''
    for k in id_keys:
        if payload.get(k):
            target_val = str(payload[k]).strip().lower()
            break
    if target_val:
        rows = [
            ex for ex in rows
            if not isinstance(ex, dict) or not any(str(ex.get(k) or '').strip().lower() == target_val for k in id_keys)
        ]
        await write_cache(env, col, rows, True)
    return rows


async def get_preloaded_ssr_state(env, include_admin: bool = True) -> dict:
    if not include_admin:
        (
            meta,
            products,
            categories,
            brands,
            banners,
            settings,
            payment_methods,
            delivery_methods,
            offers,
            landing_pages,
            reviews,
            markets,
        ) = await asyncio.gather(
            get_sync_meta(env),
            get_products(env),
            get_categories(env),
            read_cache(env, 'brands', INITIAL_BRANDS),
            read_cache(env, 'banners', INITIAL_BANNERS),
            get_site_settings(env),
            read_cache(env, 'payment_method', DEFAULT_PAYMENT_METHODS),
            read_cache(env, 'delivery_area', DEFAULT_DELIVERY_METHODS),
            read_cache(env, 'offer_or_coupon', DEFAULT_OFFERS),
            read_cache(env, 'landing_pages', []),
            read_cache(env, 'reviews', []),
            read_cache(env, 'markets', DEFAULT_MARKETS),
        )
        return {
            'generated_at': int(time.time()),
            'server_updated_at': int(meta.get('updated_at') or 0),
            'collections_meta': meta.get('collections') or {},
            'products': products,
            'categories': categories,
            'brands': brands,
            'banners': banners,
            'settings': settings,
            'payment_methods': payment_methods,
            'delivery_methods': delivery_methods,
            'offers': offers,
            'landing_pages': landing_pages,
            'reviews': reviews,
            'markets': markets,
        }

    (
        meta,
        products,
        categories,
        brands,
        banners,
        settings,
        payment_methods,
        delivery_methods,
        offers,
        landing_pages,
        orders,
        incomplete_orders,
        customers,
        reviews,
        resellers,
        wholesalers,
        sellers,
        markets,
        admin_worker,
        couriers,
        costs,
        buying,
        invest,
        attributes,
        payments,
    ) = await asyncio.gather(
        get_sync_meta(env),
        get_products(env),
        get_categories(env),
        read_cache(env, 'brands', INITIAL_BRANDS),
        read_cache(env, 'banners', INITIAL_BANNERS),
        get_site_settings(env),
        read_cache(env, 'payment_method', DEFAULT_PAYMENT_METHODS),
        read_cache(env, 'delivery_area', DEFAULT_DELIVERY_METHODS),
        read_cache(env, 'offer_or_coupon', DEFAULT_OFFERS),
        read_cache(env, 'landing_pages', []),
        get_orders(env),
        read_cache(env, 'incomplete_orders', []),
        read_cache(env, 'customers', []),
        read_cache(env, 'reviews', []),
        read_cache(env, 'resellers', []),
        read_cache(env, 'wholesalers', []),
        read_cache(env, 'sellers', []),
        read_cache(env, 'markets', DEFAULT_MARKETS),
        read_cache(env, 'admin_worker', DEFAULT_ADMIN_WORKER),
        read_cache(env, 'couriers', DEFAULT_COURIERS),
        read_cache(env, 'costs', []),
        read_cache(env, 'buying', []),
        read_cache(env, 'invest', []),
        read_cache(env, 'attributes', []),
        read_cache(env, 'payments', []),
    )

    return {
        'generated_at': int(time.time()),
        'server_updated_at': int(meta.get('updated_at') or 0),
        'collections_meta': meta.get('collections') or {},
        'products': products,
        'categories': categories,
        'brands': brands,
        'banners': banners,
        'settings': settings,
        'payment_methods': payment_methods,
        'delivery_methods': delivery_methods,
        'offers': offers,
        'landing_pages': landing_pages,
        'orders': orders,
        'incomplete_orders': incomplete_orders,
        'customers': customers,
        'reviews': reviews,
        'resellers': resellers,
        'wholesalers': wholesalers,
        'sellers': sellers,
        'markets': markets,
        'admin_worker': admin_worker,
        'couriers': couriers,
        'costs': costs,
        'buying': buying,
        'invest': invest,
        'attributes': attributes,
        'payments': payments,
    }
