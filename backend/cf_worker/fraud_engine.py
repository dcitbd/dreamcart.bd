"""
DREAM CART BD — ASYNC MULTI-SOURCE FRAUD & COURIER RISK ENGINE (cf_worker/fraud_engine.py)
Cloudflare Workers + KV version of the Fraud & Courier Risk Engine.
"""

import json
import re
from datetime import datetime, timezone, timedelta

from .config import get_env_var
from .kv_store import read_cache, write_cache, get_orders

BD_TZ = timezone(timedelta(hours=6))

COURIER_DIRECTORY = [
    {'key': 'steadfast', 'name': 'Steadfast Courier', 'base_url': 'https://portal.packzy.com/api/v1'},
    {'key': 'pathao', 'name': 'Pathao Courier', 'base_url': 'https://api-hermes.pathao.com'},
    {'key': 'redx', 'name': 'RedX Delivery', 'base_url': 'https://openapi.redx.com.bd/v1.0.0-beta'},
    {'key': 'ecourier', 'name': 'eCourier', 'base_url': 'https://backoffice.ecourier.com.bd/api'},
    {'key': 'paperfly', 'name': 'Paperfly Courier', 'base_url': 'https://api.paperfly.com.bd'},
    {'key': 'carrybee', 'name': 'CarryBee', 'base_url': 'https://merchant.carrybee.com'},
    {'key': 'parceldex', 'name': 'ParcelDex', 'base_url': ''},
    {'key': 'sundarban', 'name': 'Sundarban Courier', 'base_url': 'https://www.sundarban.com.bd'},
    {'key': 'saparibahan', 'name': 'S.A. Paribahan', 'base_url': 'https://www.saparibahan.com'},
    {'key': 'karatoa', 'name': 'Karatoa Courier', 'base_url': 'https://karatoacourierservice.com'},
    {'key': 'ajr', 'name': 'AJR Courier', 'base_url': 'https://ajrcms.ajrgroupbd.org'},
    {'key': 'janani', 'name': 'Janani Express', 'base_url': 'https://jananiexpress.com'},
    {'key': 'tiger', 'name': 'Tiger Courier', 'base_url': 'https://www.tigercourierbd.com'},
    {'key': 'bdpost', 'name': 'Bangladesh Post Office', 'base_url': 'https://bdpost.gov.bd'},
    {'key': 'deliverytiger', 'name': 'Delivery Tiger', 'base_url': ''},
    {'key': 'continental', 'name': 'Continental Courier', 'base_url': ''},
    {'key': 'pandago', 'name': 'Pandago', 'base_url': 'https://pandagobox.com'},
]

SECRET_FIELDS = {
    'fraudbd_api_key', 'ecourier_api_key', 'ecourier_api_secret',
    'steadfast_api_key', 'steadfast_api_secret', 'pathao_access_token',
    'redx_api_token', 'paperfly_api_key', 'carrybee_client_id',
    'carrybee_client_secret', 'custom_fraud_api_key',
    'woocommerce_consumer_key', 'woocommerce_consumer_secret',
}


def normalize_phone(raw: str) -> str:
    digits = re.sub(r'\D+', '', str(raw or '').strip())
    if len(digits) >= 13 and digits.startswith('880'):
        digits = '0' + digits[3:]
    elif len(digits) == 10 and digits.startswith('1'):
        digits = '0' + digits
    if len(digits) > 11 and digits[-11:].startswith('01'):
        digits = digits[-11:]
    return digits


def is_valid_bd_phone(phone: str) -> bool:
    return bool(re.match(r'^01[3-9][0-9]{8}$', phone or ''))


def detect_courier_key(name: str) -> str:
    low = re.sub(r'[^a-z0-9]+', '', str(name or '').lower())
    mapping = [
        ('steadfast', ('steadfast', 'packzy')),
        ('pathao', ('pathao',)),
        ('redx', ('redx',)),
        ('ecourier', ('ecourier',)),
        ('paperfly', ('paperfly',)),
        ('carrybee', ('carrybee',)),
        ('parceldex', ('parceldex',)),
        ('sundarban', ('sundarban',)),
        ('saparibahan', ('saparibahan', 'paribahan')),
        ('karatoa', ('karatoa',)),
        ('ajr', ('ajr',)),
        ('janani', ('janani',)),
        ('deliverytiger', ('deliverytiger',)),
        ('tiger', ('tiger',)),
        ('bdpost', ('bdpost', 'postoffice')),
        ('continental', ('continental',)),
        ('pandago', ('pandago',)),
    ]
    for key, needles in mapping:
        if any(n in low for n in needles):
            return key
    return low or 'other'


def get_courier_display_name(key: str, fallback: str = '') -> str:
    for c in COURIER_DIRECTORY:
        if c['key'] == key:
            return c['name']
    return fallback or key.capitalize()


def mask_secret(val: str) -> str:
    val = str(val or '').strip()
    if not val:
        return ''
    if len(val) <= 4:
        return '••••'
    return '••••••' + val[-4:]


async def get_config(env, mask_secrets: bool = False) -> dict:
    defaults = {
        'enable_fraudbd': True,
        'fraudbd_api_key': get_env_var(env, 'FRAUDBD_API_KEY', ''),
        'fraudbd_base_url': 'https://fraudbd.com/api',
        'enable_steadfast_direct': True,
        'steadfast_api_key': get_env_var(env, 'STEADFAST_API_KEY', ''),
        'steadfast_api_secret': get_env_var(env, 'STEADFAST_SECRET_KEY', ''),
        'enable_pathao_direct': True,
        'pathao_access_token': get_env_var(env, 'PATHAO_ACCESS_TOKEN', ''),
        'enable_redx_direct': True,
        'redx_api_token': get_env_var(env, 'REDX_API_TOKEN', ''),
        'enable_ecourier_direct': True,
        'ecourier_api_key': get_env_var(env, 'ECOURIER_API_KEY', ''),
        'ecourier_api_secret': get_env_var(env, 'ECOURIER_API_SECRET', ''),
        'ecourier_user_id': '',
        'enable_paperfly_direct': False,
        'paperfly_api_key': '',
        'enable_carrybee_direct': False,
        'carrybee_client_id': '',
        'carrybee_client_secret': '',
        'enable_custom_fraud_api': False,
        'custom_fraud_api_url': '',
        'custom_fraud_api_key': '',
        'custom_fraud_auth_header': 'Authorization',
        'woocommerce_store_url': '',
        'woocommerce_consumer_key': '',
        'woocommerce_consumer_secret': '',
        'min_safe_success_rate': 75,
        'warning_success_rate': 50,
        'auto_block_below_rate': 0,
        'cache_ttl_seconds': 300,
    }
    saved = await read_cache(env, 'fraud_config', {})
    if isinstance(saved, dict):
        defaults.update({k: v for k, v in saved.items() if v is not None})
    if mask_secrets:
        out = dict(defaults)
        for sf in SECRET_FIELDS:
            out[sf + '_masked'] = mask_secret(out.get(sf, ''))
            out[sf + '_configured'] = bool(str(out.get(sf, '')).strip())
            out[sf] = ''
        return out
    return defaults


async def save_config(env, payload: dict) -> dict:
    current = await get_config(env, mask_secrets=False)
    for k, v in (payload or {}).items():
        if k in ('action', '_sec_ts', '_sec_nonce', '_sec_origin', '_sec_sig'):
            continue
        if k in SECRET_FIELDS:
            s = str(v or '').strip()
            if s and not s.startswith('••••'):
                current[k] = s
            elif s == '' and payload.get('clear_' + k):
                current[k] = ''
        elif isinstance(current.get(k), bool):
            current[k] = bool(v) and str(v).lower() not in ('false', '0', 'no')
        elif isinstance(current.get(k), int):
            try:
                current[k] = int(v)
            except Exception:
                pass
        else:
            current[k] = v
    await write_cache(env, 'fraud_config', current, True)
    return await get_config(env, mask_secrets=True)


async def _http_json(url: str, method: str = 'GET', headers: dict = None, body: dict = None):
    try:
        from workers import fetch
        opts = {'method': method, 'headers': headers or {}}
        if body is not None:
            opts['body'] = json.dumps(body)
        resp = await fetch(url, **opts)
        status = getattr(resp, 'status', 200)
        text = await resp.text()
        try:
            data = json.loads(text)
        except Exception:
            data = None
        return status, data
    except Exception:
        return 0, None


async def _query_fraudbd(phone: str, cfg: dict):
    api_key = str(cfg.get('fraudbd_api_key') or '').strip()
    if not cfg.get('enable_fraudbd') or not api_key:
        return None
    base = str(cfg.get('fraudbd_base_url') or 'https://fraudbd.com/api').rstrip('/')
    headers = {'Authorization': f'Bearer {api_key}', 'api_key': api_key, 'Accept': 'application/json', 'Content-Type': 'application/json'}
    for url, meth, b in [(f'{base}/check-courier?phone={phone}', 'GET', None), (f'{base}/courier-check', 'POST', {'phone': phone})]:
        code, data = await _http_json(url, meth, headers, b)
        if code in (200, 201) and isinstance(data, dict):
            return data
    return None


async def _query_steadfast(phone: str, cfg: dict):
    k = str(cfg.get('steadfast_api_key') or '').strip()
    s = str(cfg.get('steadfast_api_secret') or '').strip()
    if not cfg.get('enable_steadfast_direct') or not k or not s:
        return None
    headers = {'Api-Key': k, 'Secret-Key': s, 'Accept': 'application/json', 'Content-Type': 'application/json'}
    code, data = await _http_json(f'https://portal.packzy.com/api/v1/fraud_check/{phone}', 'GET', headers)
    if code == 200 and isinstance(data, dict):
        tot = int(data.get('total_parcels') or data.get('total') or 0)
        deliv = int(data.get('total_delivered') or data.get('delivered') or 0)
        canc = int(data.get('total_cancelled') or data.get('cancelled') or max(0, tot - deliv))
        return {
            'key': 'steadfast',
            'name': 'Steadfast Courier',
            'total': tot,
            'delivered': deliv,
            'cancelled': canc,
            'success_rate': round((deliv / tot) * 100, 1) if tot > 0 else None,
            'source': 'Steadfast Official API',
        }
    return None


async def check_phone(env, raw_phone: str, force_refresh: bool = False) -> dict:
    phone = normalize_phone(raw_phone)
    if not is_valid_bd_phone(phone):
        return {
            'success': False,
            'valid': False,
            'phone': phone or str(raw_phone or ''),
            'message': 'সঠিক ১১ ডিজিটের বাংলাদেশী মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।',
        }

    cfg = await get_config(env, mask_secrets=False)
    orders = await get_orders(env)
    incomplete = await read_cache(env, 'incomplete_orders', [])
    complaints = await read_cache(env, 'fraud_complaints', [])
    blocked = await read_cache(env, 'fraud_blocked', [])

    # Local store stats
    local_orders = [o for o in orders if isinstance(o, dict) and normalize_phone(o.get('phone') or '') == phone]
    local_inc = [i for i in incomplete if isinstance(i, dict) and normalize_phone(i.get('phone') or '') == phone]
    phone_complaints = [c for c in complaints if isinstance(c, dict) and normalize_phone(c.get('phone') or '') == phone]
    is_blocked = any(isinstance(b, dict) and normalize_phone(b.get('phone') or '') == phone for b in blocked)

    local_total = len(local_orders)
    local_deliv = 0
    local_canc = 0
    local_spent = 0.0
    courier_buckets = {}

    for o in local_orders:
        st = str(o.get('order_status') or '').lower()
        amt = float(o.get('total_amount') or 0)
        if any(w in st for w in ('deliver', 'complete', 'paid', 'success', 'ডেলিভার')):
            local_deliv += 1
            local_spent += amt
        elif any(w in st for w in ('cancel', 'return', 'fail', 'reject', 'বাতিল', 'রিটার্ন')):
            local_canc += 1

        cname = str(o.get('courier_name') or '').strip()
        if cname:
            ckey = detect_courier_key(cname)
            if ckey not in courier_buckets:
                courier_buckets[ckey] = {'key': ckey, 'name': get_courier_display_name(ckey, cname), 'total': 0, 'delivered': 0, 'cancelled': 0, 'source': 'Store Orders'}
            courier_buckets[ckey]['total'] += 1
            if any(w in st for w in ('deliver', 'complete', 'success', 'ডেলিভার')):
                courier_buckets[ckey]['delivered'] += 1
            elif any(w in st for w in ('cancel', 'return', 'fail', 'বাতিল', 'রিটার্ন')):
                courier_buckets[ckey]['cancelled'] += 1

    # Query external APIs if keys configured
    sources_used = ['Dream Cart BD Live KV']
    sf = await _query_steadfast(phone, cfg)
    if sf:
        courier_buckets['steadfast'] = sf
        sources_used.append('Steadfast API')

    fbd = await _query_fraudbd(phone, cfg)
    if fbd:
        sources_used.append('FraudBD API')

    couriers_list = []
    agg_total = 0
    agg_deliv = 0
    agg_canc = 0
    for c in COURIER_DIRECTORY:
        ckey = c['key']
        b = courier_buckets.get(ckey)
        if b:
            t = int(b.get('total') or 0)
            d = int(b.get('delivered') or 0)
            ca = int(b.get('cancelled') or 0)
            agg_total += t
            agg_deliv += d
            agg_canc += ca
            couriers_list.append({
                **b,
                'success_rate': round((d / t) * 100, 1) if t > 0 else None,
            })

    if agg_total == 0:
        agg_total = local_total
        agg_deliv = local_deliv
        agg_canc = local_canc

    decided = agg_deliv + agg_canc
    success_rate = round((agg_deliv / decided) * 100, 1) if decided > 0 else 100.0
    if is_blocked:
        risk_level = 'BLOCKED'
        risk_label = 'ব্লকড কাস্টমার (Blacklisted)'
        risk_score = 0
    elif len(phone_complaints) >= 2 or (decided > 0 and success_rate < 50):
        risk_level = 'HIGH_RISK'
        risk_label = 'হাই রিস্ক / ফ্রড সতর্কতা'
        risk_score = max(10, int(success_rate))
    elif len(phone_complaints) == 1 or (decided > 0 and success_rate < 75):
        risk_level = 'MEDIUM_RISK'
        risk_label = 'মাঝারি ঝুঁকি (যাচাই প্রয়োজন)'
        risk_score = int(success_rate)
    elif agg_total == 0:
        risk_level = 'NEW_CUSTOMER'
        risk_label = 'নতুন গ্রাহক (Clean History)'
        risk_score = 95
    else:
        risk_level = 'SAFE'
        risk_label = 'নিরাপদ গ্রাহক (Verified Safe)'
        risk_score = int(success_rate)

    return {
        'success': True,
        'valid': True,
        'phone': phone,
        'is_blocked': is_blocked,
        'risk_level': risk_level,
        'risk_label': risk_label,
        'risk_score': risk_score,
        'success_rate': success_rate,
        'total_parcels': agg_total,
        'delivered_parcels': agg_deliv,
        'cancelled_parcels': agg_canc,
        'local_orders': local_total,
        'local_delivered': local_deliv,
        'local_cancelled': local_canc,
        'local_incomplete': len(local_inc),
        'local_total_spent': local_spent,
        'complaints_count': len(phone_complaints),
        'complaints': phone_complaints,
        'couriers': couriers_list,
        'sources_used': sources_used,
        'checked_at': datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S'),
    }


async def bulk_check(env, phones: list) -> dict:
    results = []
    seen = set()
    for raw in (phones or [])[:50]:
        p = normalize_phone(raw)
        if not p or p in seen:
            continue
        seen.add(p)
        results.append(await check_phone(env, p))
    return {'success': True, 'count': len(results), 'results': results}


async def list_complaints(env, phone_filter: str = '') -> list:
    rows = await read_cache(env, 'fraud_complaints', [])
    if not isinstance(rows, list):
        return []
    p = normalize_phone(phone_filter)
    if p:
        return [r for r in rows if isinstance(r, dict) and normalize_phone(r.get('phone') or '') == p]
    return rows


async def add_complaint(env, payload: dict) -> dict:
    phone = normalize_phone(payload.get('phone') or '')
    if not is_valid_bd_phone(phone):
        return {'success': False, 'message': 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।'}
    rows = await read_cache(env, 'fraud_complaints', [])
    if not isinstance(rows, list):
        rows = []
    entry = {
        'id': f"CMP-{int(datetime.now(BD_TZ).timestamp())}",
        'phone': phone,
        'customer_name': str(payload.get('customer_name') or 'Unknown').strip(),
        'courier': str(payload.get('courier') or 'General').strip(),
        'reason': str(payload.get('reason') or 'Fake order / Return issue').strip(),
        'reported_by': str(payload.get('reported_by') or 'Admin').strip(),
        'created_at': datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S'),
    }
    rows.insert(0, entry)
    await write_cache(env, 'fraud_complaints', rows, True)
    return {'success': True, 'complaint': entry, 'complaints': rows}


async def toggle_block_phone(env, raw_phone: str, reason: str = '') -> dict:
    phone = normalize_phone(raw_phone)
    if not is_valid_bd_phone(phone):
        return {'success': False, 'message': 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।'}
    rows = await read_cache(env, 'fraud_blocked', [])
    if not isinstance(rows, list):
        rows = []
    exists = any(isinstance(r, dict) and normalize_phone(r.get('phone') or '') == phone for r in rows)
    if exists:
        rows = [r for r in rows if not (isinstance(r, dict) and normalize_phone(r.get('phone') or '') == phone)]
        blocked = False
    else:
        rows.insert(0, {
            'phone': phone,
            'reason': str(reason or 'Admin Manual Block').strip(),
            'blocked_at': datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S'),
        })
        blocked = True
    await write_cache(env, 'fraud_blocked', rows, True)
    return {'success': True, 'phone': phone, 'blocked': blocked, 'blocked_list': rows}
