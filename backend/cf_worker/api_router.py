"""
DREAM CART BD — CLOUDFLARE PYTHON WORKERS API ROUTER (cf_worker/api_router.py)
100% Async Cloudflare KV API Gateway replacing cPanel api/index.php.
"""

import base64
import copy
import csv
import hashlib
import hmac
import io
import json
import re
import time
import urllib.parse
from datetime import datetime, timezone, timedelta

from .config import (
    APP_VERSION,
    COLLECTIONS,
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
from .kv_store import (
    read_cache,
    write_cache,
    get_sync_meta,
    get_site_settings,
    get_products,
    get_categories,
    find_product,
    get_orders,
    deduplicate_and_sort_orders,
    normalize_order_row,
    persist_data_url_images,
    upsert_collection_item,
    delete_collection_item,
    get_preloaded_ssr_state,
    kv_put_bytes,
)
from . import fraud_engine

BD_TZ = timezone(timedelta(hours=6))

CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
}


def json_response(data: dict, status: int = 200, callback: str = ''):
    from workers import Response
    body = json.dumps(data, ensure_ascii=False)
    if callback:
        safe_cb = re.sub(r'[^a-zA-Z0-9_.$]', '', callback)
        if safe_cb:
            return Response(
                f"{safe_cb}({body});",
                status=status,
                headers={**CORS_HEADERS, 'Content-Type': 'application/javascript; charset=UTF-8', 'Cache-Control': 'no-store'},
            )
    return Response(
        body,
        status=status,
        headers={**CORS_HEADERS, 'Content-Type': 'application/json; charset=UTF-8', 'Cache-Control': 'no-store'},
    )


def _hash_with_salt(plain: str, salt_prefix: str) -> str:
    return 'sha256$' + hashlib.sha256((salt_prefix + plain).encode('utf-8')).hexdigest()


def _verify_password(input_plain: str, stored_val: str, salt_prefix: str) -> bool:
    inp = str(input_plain or '').strip()
    stored = str(stored_val or '').strip()
    if not inp or not stored:
        return False
    if stored.startswith('sha256$'):
        return hmac.compare_digest(_hash_with_salt(inp, salt_prefix), stored)
    return hmac.compare_digest(inp, stored)


async def dispatch_capi_event(env, payload: dict, client_ip: str = '127.0.0.1', user_agent: str = '', site_origin: str = 'https://dreamcartbd.com') -> dict:
    settings = await get_site_settings(env)
    event_name = str(payload.get('event_name') or payload.get('eventName') or 'PageView').strip()
    event_id = str(payload.get('event_id') or payload.get('eventId') or f"EVT_{int(time.time() * 1000)}").strip()
    event_data = payload.get('custom_data') or payload.get('data') or payload
    user_data = payload.get('user_data') or {}

    # Log recent ad events in KV (keep last 100)
    try:
        logs = await read_cache(env, 'ad_events_log', [])
        if not isinstance(logs, list):
            logs = []
        logs.insert(0, {
            'event_id': event_id,
            'event_name': event_name,
            'platform': 'cloudflare_python_capi',
            'ip': client_ip,
            'created_at': datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S'),
        })
        await write_cache(env, 'ad_events_log', logs[:100], False)
    except Exception:
        pass

    fb_pixel = str(settings.get('fbPixelId') or '').strip()
    fb_token = str(settings.get('fbCapiToken') or '').strip()
    fb_test_code = str(settings.get('fbTestEventCode') or payload.get('test_event_code') or '').strip()
    if fb_pixel and fb_token:
        try:
            from workers import fetch
            capi_url = f"https://graph.facebook.com/v19.0/{urllib.parse.quote(fb_pixel)}/events?access_token={urllib.parse.quote(fb_token)}"
            u_meta = {
                'client_ip_address': client_ip,
                'client_user_agent': user_agent,
                'country': [hashlib.sha256(b'bd').hexdigest()],
            }
            raw_ph = re.sub(r'[^0-9]', '', str(user_data.get('phone') or event_data.get('phone') or ''))
            if raw_ph:
                if len(raw_ph) == 11 and raw_ph.startswith('01'):
                    raw_ph = '88' + raw_ph
                u_meta['ph'] = [hashlib.sha256(raw_ph.encode('utf-8')).hexdigest()]
            raw_fn = str(user_data.get('name') or event_data.get('customer_name') or '').strip().lower()
            if raw_fn:
                u_meta['fn'] = [hashlib.sha256(raw_fn.encode('utf-8')).hexdigest()]

            req_body = {
                'data': [{
                    'event_name': event_name,
                    'event_time': int(time.time()),
                    'event_id': event_id,
                    'action_source': 'website',
                    'event_source_url': str(payload.get('event_source_url') or site_origin),
                    'user_data': u_meta,
                    'custom_data': {
                        'currency': 'BDT',
                        'value': float(event_data.get('value') or event_data.get('total_amount') or 0),
                        'content_type': 'product',
                    },
                }]
            }
            if fb_test_code:
                req_body['test_event_code'] = fb_test_code
            await fetch(capi_url, method='POST', headers={'Content-Type': 'application/json'}, body=json.dumps(req_body))
        except Exception:
            pass

    return {'success': True, 'status': 'success', 'event_id': event_id, 'event_name': event_name, 'engine': 'cloudflare_python_capi'}


def _norm_phone(val):
    digits = re.sub(r'\D', '', str(val or ''))
    if len(digits) == 13 and digits.startswith('880'):
        digits = digits[2:]
    elif len(digits) > 11 and digits.startswith('88'):
        digits = digits[2:]
    if len(digits) >= 11:
        return digits[-11:]
    return digits

def _norm_email(val):
    e = str(val or '').strip().lower()
    return e if '@' in e else ''

def _record_phone_email_match(rec, norm_p, norm_e):
    if not isinstance(rec, dict):
        return False, None
    rec_phones = {_norm_phone(rec.get(k)) for k in ('phone', 'mobile', 'Mobile', 'Phone') if rec.get(k)}
    rec_phones.discard('')
    if norm_p and norm_p in rec_phones:
        return True, 'phone'
    rec_emails = {_norm_email(rec.get(k)) for k in ('email', 'mail', 'Mail', 'Email') if rec.get(k)}
    rec_emails.discard('')
    if norm_e and norm_e in rec_emails:
        return True, 'email'
    return False, None

def _record_ident_match(rec, raw_ident, norm_p, norm_e):
    if not isinstance(rec, dict):
        return False
    low = str(raw_ident or '').strip().lower()
    matched, _ = _record_phone_email_match(rec, norm_p, norm_e)
    if matched:
        return True
    for k in ('user_id', 'User_ID', 'shop_id', 'Shop_ID', 'customer_id', 'Customer_ID', 'user_name', 'id'):
        v = str(rec.get(k) or '').strip().lower()
        if low and v and v == low:
            return True
    return False

_ROLE_COLLECTIONS = [
    ('customers', 'CUSTOMER', 'কাস্টমার'),
    ('resellers', 'RESELLER', 'রিসেলার'),
    ('wholesalers', 'WHOLESALER', 'হোলসেলার'),
    ('admin_worker', 'ADMIN', 'অ্যাডমিন/কর্মী'),
]

async def _find_account_across_roles(env, norm_p, norm_e):
    for r_col, r_code, r_bn in _ROLE_COLLECTIONS:
        seed = DEFAULT_ADMIN_WORKER if r_col == 'admin_worker' else DEFAULT_SEEDS.get(r_col, [])
        rows = await read_cache(env, r_col, seed)
        if not isinstance(rows, list):
            continue
        for rec in rows:
            ok, match_field = _record_phone_email_match(rec, norm_p, norm_e)
            if ok:
                return r_col, r_code, r_bn, match_field, rec
    return None, None, None, None, None

def _sanitize_user_out(rec, expected_role):
    clean = {k: v for k, v in rec.items() if k not in ('password', 'Password', 'password_hash')}
    clean['account_type'] = expected_role
    return clean

async def _handle_strict_portal_login(env, col, expected_role, role_bn, payload, salt_prefix):
    raw_ident = str(payload.get('identifier') or payload.get('phone') or payload.get('mobile') or payload.get('email') or payload.get('mail') or payload.get('username') or payload.get('user_id') or '').strip()
    pw = str(payload.get('password') or '').strip()
    if not raw_ident:
        return {'status': 'error', 'success': False, 'message': 'অনুগ্রহ করে মোবাইল নম্বর বা ইমেইল প্রদান করুন।'}
    if not pw:
        return {'status': 'error', 'success': False, 'message': 'অনুগ্রহ করে পাসওয়ার্ড প্রদান করুন।'}

    norm_p = _norm_phone(raw_ident) if not '@' in raw_ident else ''
    norm_e = _norm_email(raw_ident)
    rows = await read_cache(env, col, DEFAULT_SEEDS.get(col, []))
    if not isinstance(rows, list):
        rows = []

    found = None
    for rec in rows:
        if _record_ident_match(rec, raw_ident, norm_p, norm_e):
            found = rec
            break

    if not found:
        other_col, other_code, other_bn, _, _ = await _find_account_across_roles(env, norm_p, norm_e)
        if other_col and other_col != col:
            return {
                'status': 'error',
                'success': False,
                'message': f'এই মোবাইল নম্বর বা ইমেইল দিয়ে ইতিমধ্যে {other_bn} ({other_code}) অ্যাকাউন্ট খোলা আছে। আপনি শুধুমাত্র {other_bn} প্যানেলেই লগইন করতে পারবেন!'
            }
        return {
            'status': 'error',
            'success': False,
            'message': f'এই মোবাইল নম্বর বা ইমেইল দিয়ে কোনো {role_bn} অ্যাকাউন্ট পাওয়া যায়নি। অনুগ্রহ করে সঠিক তথ্য দিন অথবা রেজিস্ট্রেশন করুন।'
        }

    stored_pw = found.get('password_hash') or found.get('password') or found.get('Password') or ''
    if stored_pw:
        if not _verify_password(pw, stored_pw, salt_prefix):
            return {'status': 'error', 'success': False, 'message': 'পাসওয়ার্ড সঠিক নয়! অনুগ্রহ করে সঠিক পাসওয়ার্ড দিন।'}
    else:
        return {'status': 'error', 'success': False, 'message': 'এই অ্যাকাউন্টের পাসওয়ার্ড সেট করা নেই। অ্যাডমিনের সাথে যোগাযোগ করুন।'}

    user_out = _sanitize_user_out(found, expected_role)
    return {'status': 'success', 'success': True, 'user': user_out, 'data': user_out}


async def handle_api_request(request, env, parsed_url):
    from workers import Response, fetch

    if request.method == 'OPTIONS':
        return json_response({'status': 'ok', 'success': True})

    query_params = dict(urllib.parse.parse_qsl(parsed_url.query))
    action = query_params.get('action', '')
    callback = query_params.get('callback', '')
    payload = {}

    if request.method == 'POST':
        try:
            raw_body = await request.text()
            if raw_body and raw_body.strip():
                parsed_body = json.loads(raw_body)
                if isinstance(parsed_body, dict):
                    if not action and parsed_body.get('action'):
                        action = str(parsed_body['action'])
                    if isinstance(parsed_body.get('payload'), dict):
                        payload = parsed_body['payload']
                    elif isinstance(parsed_body.get('data'), dict):
                        payload = parsed_body['data']
                    else:
                        payload = parsed_body
        except Exception:
            pass

    if not payload and query_params.get('data'):
        try:
            d = json.loads(query_params['data'])
            if isinstance(d, dict):
                payload = d
        except Exception:
            pass
    if not payload:
        payload = dict(query_params)

    action = (action or 'system/health').strip(' \t\n\r-_/' ).lower()
    action = action.replace('landing-pages', 'landing_pages').replace('others_market/', 'markets/')
    if action == 'settings/save':
        action = 'settings/update'
    if action == 'landing_pages/save':
        action = 'landing_pages/add'

    site_origin = f"{parsed_url.scheme}://{parsed_url.netloc}" if parsed_url.netloc else get_env_var(env, 'SITE_ORIGIN', 'https://dreamcartbd.com')
    client_ip = request.headers.get('CF-Connecting-IP') or request.headers.get('X-Forwarded-For') or '127.0.0.1'
    user_agent = request.headers.get('User-Agent') or ''

    # 1. Media CORS Proxy
    if action == 'media/proxy':
        img_url = str(payload.get('url') or query_params.get('url') or '').strip()
        is_dl = bool(payload.get('download') or query_params.get('download'))
        if not re.match(r'^https?://', img_url, re.I):
            return json_response({'status': 'error', 'message': 'Invalid image URL'}, 400)
        try:
            r = await fetch(img_url)
            if getattr(r, 'status', 200) >= 400:
                return Response('Not Found', status=404)
            body = r.body if getattr(r, 'body', None) is not None else await r.text()
            ct = r.headers.get('Content-Type') or 'image/jpeg'
            hdrs = {**CORS_HEADERS, 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400'}
            if is_dl:
                fname = re.sub(r'[^a-zA-Z0-9._-]', '_', str(payload.get('filename') or query_params.get('filename') or 'dreamcartbd_image.jpg'))
                hdrs['Content-Disposition'] = f'attachment; filename="{fname}"'
            return Response(body, status=200, headers=hdrs)
        except Exception:
            return Response('Not Found', status=404)

    # 2. System Backup & Reports CSV Download
    if action == 'system/backup':
        backup = {
            'app': 'Dream Cart BD',
            'version': APP_VERSION,
            'exported_at': datetime.now(BD_TZ).isoformat(),
            'state': await get_preloaded_ssr_state(env),
        }
        fname = f"DreamCartBD_Database_Backup_{datetime.now(BD_TZ).strftime('%Y-%m-%d_%H%M%S')}.txt"
        return Response(
            json.dumps(backup, indent=2, ensure_ascii=False),
            status=200,
            headers={
                **CORS_HEADERS,
                'Content-Type': 'application/octet-stream; charset=UTF-8',
                'Content-Disposition': f'attachment; filename="{fname}"',
                'Cache-Control': 'no-store',
            },
        )

    if action == 'reports/download':
        rep_type = str(payload.get('type') or 'orders').strip().lower()
        headers_row = []
        rows = []
        prefix = 'DreamCartBD_Report'
        if rep_type in ('products', 'inventory'):
            prefix = 'Products_23Col_Export'
            headers_row = ['SKU', 'P_Name', 'Category', 'Sub_Category', 'Child_Category', 'Brand', 'Buying_price', 'Selling_Price', 'Stock', 'Original_Price', 'WholeSale_price', 'Min_order_Q', 'Images', 'Slug', 'Description', 'Specification', 'Others', 'Color', 'Size', 'WEIGHT_KG', 'WIDTH_CM', 'LENGTH_CM', 'HEIGHT_CM']
            for p in await get_products(env):
                imgs = ' | '.join(p['images']) if isinstance(p.get('images'), list) else str(p.get('thumbnail') or '')
                rows.append([p.get('sku', ''), p.get('p_name') or p.get('name', ''), p.get('category', ''), p.get('sub_category', ''), p.get('child_category', ''), p.get('brand', ''), p.get('buying_price', 0), p.get('selling_price', 0), p.get('stock', 0), p.get('original_price', 0), p.get('wholesale_price', 0), p.get('min_order_q') or p.get('min_order_qty', 5), imgs, p.get('slug', ''), p.get('description', ''), p.get('specification', ''), p.get('others', ''), p.get('color', 'Standard'), p.get('size', 'Free Size'), p.get('weight_kg', 0.25), p.get('width_cm', 10), p.get('length_cm', 10), p.get('height_cm', 5)])
        elif rep_type in ('orders', 'sales'):
            prefix = 'Sales_Analytics_Report' if rep_type == 'sales' else 'Orders_Export'
            headers_row = ['Date', 'Order_ID', 'Account_Type', 'Customer_Name', 'Phone', 'Address', 'Products', 'Color', 'Size', 'Quantity', 'Total_Amount', 'Payment_Method', 'Transaction_ID', 'Payment_Status', 'Order_Status', 'Courier_Name', 'Consignment_ID']
            for o in await get_orders(env):
                rows.append([o.get('date', ''), o.get('order_id', ''), o.get('account_type', 'Customer'), o.get('customer_name', ''), o.get('phone', ''), o.get('address', ''), o.get('products', ''), o.get('color', ''), o.get('size', ''), o.get('quantity', 1), o.get('total_amount', 0), o.get('payment_method', ''), o.get('transaction_id', ''), o.get('payment_status', ''), o.get('order_status', ''), o.get('courier_name', ''), o.get('consignment_id', '')])
        else:
            prefix = f'{rep_type.capitalize()}_Report'
            col_rows = await read_cache(env, rep_type, [])
            if isinstance(col_rows, list) and col_rows and isinstance(col_rows[0], dict):
                headers_row = list(col_rows[0].keys())
                for item in col_rows:
                    rows.append([item.get(h, '') for h in headers_row])

        buf = io.StringIO()
        buf.write('\ufeff')
        writer = csv.writer(buf)
        if headers_row:
            writer.writerow(headers_row)
        writer.writerows(rows)
        fname = f"{prefix}_{datetime.now(BD_TZ).strftime('%Y-%m-%d')}.csv"
        return Response(
            buf.getvalue(),
            status=200,
            headers={**CORS_HEADERS, 'Content-Type': 'text/csv; charset=UTF-8', 'Content-Disposition': f'attachment; filename="{fname}"', 'Cache-Control': 'no-store'},
        )

    # 3. Main API Action Router
    response = {'status': 'success', 'success': True}

    try:
        if action == 'system/health':
            meta = await get_sync_meta(env)
            response = {
                'status': 'success',
                'success': True,
                'engine': 'Cloudflare-Python-Workers-KV',
                'version': APP_VERSION,
                'server_updated_at': int(meta.get('updated_at') or 0),
                'time': datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S'),
            }

        elif action in ('system/state', 'system/sync'):
            since = int(payload.get('since') or query_params.get('since') or 0)
            meta = await get_sync_meta(env)
            server_ts = int(meta.get('updated_at') or 0)
            if since > 0 and server_ts > 0 and server_ts <= since:
                response = {'status': 'success', 'success': True, 'changed': False, 'server_updated_at': server_ts}
            else:
                response = {'status': 'success', 'success': True, 'changed': True, 'state': await get_preloaded_ssr_state(env)}

        elif action == 'system/restore':
            state_in = payload.get('state') if isinstance(payload.get('state'), dict) else payload
            restored = []
            for col in COLLECTIONS:
                if col in state_in and state_in[col] is not None:
                    await write_cache(env, col, state_in[col], True)
                    restored.append(col)
            response = {'status': 'success', 'success': True, 'restored': restored}

        elif action == 'auth/admin_login':
            username = str(payload.get('username') or payload.get('user_name') or '').strip()
            worker_type = str(payload.get('worker_type') or 'Admin').strip()
            password = str(payload.get('password') or '').strip()
            if not username or not password:
                return json_response({'status': 'error', 'valid': False, 'message': 'অনুগ্রহ করে ইউজার নেম এবং পাসওয়ার্ড প্রদান করুন।'}, 200, callback)

            salt_prefix = get_env_var(env, 'SALT_PREFIX', 'DCBD_SEC_2026_SALT::')
            workers = await read_cache(env, 'admin_worker', DEFAULT_ADMIN_WORKER)
            u_low = username.lower()
            q_mob = re.sub(r'\D', '', username)[-11:]
            matched = None
            for w in workers:
                if not isinstance(w, dict):
                    continue
                wn = str(w.get('name') or '').strip().lower()
                wl = str(w.get('user_name') or '').strip().lower()
                wm = re.sub(r'\D', '', str(w.get('mobile') or w.get('phone') or ''))[-11:]
                we = str(w.get('mail') or w.get('email') or '').strip().lower()
                wi = str(w.get('user_id') or w.get('id') or '').strip().lower()
                if u_low in (wn, wl, we, wi) or (wn and (u_low in wn or wn in u_low)) or (q_mob and len(q_mob) == 11 and wm == q_mob):
                    matched = w
                    break

            if matched and str(matched.get('status') or 'Active').lower() == 'inactive':
                return json_response({'status': 'error', 'valid': False, 'message': 'এই অ্যাডমিন/কর্মী অ্যাকাউন্টটি বর্তমানে নিষ্ক্রিয় (Inactive) করা আছে।'}, 200, callback)

            valid = False
            if matched and matched.get('password_hash') and _verify_password(password, matched['password_hash'], salt_prefix):
                valid = True
            elif matched and matched.get('password') and matched['password'] != '••••••••' and _verify_password(password, matched['password'], salt_prefix):
                valid = True

            # Verify against .env / Cloudflare Secrets passwords
            if not valid:
                jainal_pw = get_env_var(env, 'JAINAL_ADMIN_PASSWORD', 'Jainal@2000')
                saiful_pw = get_env_var(env, 'SAIFUL_ADMIN_PASSWORD', 'Saiful@1887')
                default_pw = get_env_var(env, 'ADMIN_DEFAULT_PASSWORD', 'Admin@2000')
                is_jainal = 'jainal' in u_low or '01581703822' in username or u_low == 'dcibd-em-000001'
                is_saiful = 'saiful' in u_low or '01818273838' in username or u_low == 'dcibd-em-000002'
                if is_jainal and jainal_pw and hmac.compare_digest(password, jainal_pw):
                    valid = True
                elif is_saiful and saiful_pw and hmac.compare_digest(password, saiful_pw):
                    valid = True
                elif default_pw and hmac.compare_digest(password, default_pw):
                    valid = True
                elif jainal_pw and hmac.compare_digest(password, jainal_pw):
                    valid = True

            if not valid:
                return json_response({'status': 'error', 'valid': False, 'message': 'পাসওয়ার্ড সঠিক নয়! অনুগ্রহ করে সঠিক পাসওয়ার্ড দিন।'}, 200, callback)

            base_user = {k: v for k, v in (matched or {}).items() if k not in ('password', 'password_hash')}
            user_out = {
                **base_user,
                'user_id': base_user.get('user_id') or base_user.get('id') or 'dcibd-em-000001',
                'name': base_user.get('name') or username or 'Jainal Abedin',
                'user_name': base_user.get('user_name') or username,
                'worker_type': base_user.get('worker_type') or worker_type,
                'role': base_user.get('role') or 'Full Access',
                'account_type': 'ADMIN',
            }
            response = {'status': 'success', 'success': True, 'valid': True, 'user': user_out}

        elif action in ('media/upload', 'products/upload_image'):
            raw_b64 = str(payload.get('base64') or payload.get('image') or payload.get('data_url') or '').strip()
            if raw_b64.startswith('data:image/'):
                url_path = await persist_data_url_images(env, raw_b64)
                response = {'status': 'success', 'success': True, 'url': url_path, 'data': {'url': url_path}}
            else:
                response = {'status': 'error', 'success': False, 'message': 'Valid base64 image data required'}

        elif action in ('pixels/track', 'pixel/track', 'capi/track'):
            capi_res = await dispatch_capi_event(env, payload, client_ip, user_agent, site_origin)
            response = capi_res

        elif action == 'products/parse_bulk_file':
            raw_b64 = str(payload.get('base64') or payload.get('file_base64') or '')
            if ',' in raw_b64:
                raw_b64 = raw_b64.split(',', 1)[1]
            decoded = base64.b64decode(raw_b64).decode('utf-8-sig', errors='replace') if raw_b64 else ''
            rows = []
            if decoded.strip():
                first = decoded.splitlines()[0]
                delim = '\t' if ('\t' in first and ',' not in first) else ','
                rows = [[c.strip() for c in r] for r in csv.reader(io.StringIO(decoded), delimiter=delim) if any(c.strip() for c in r)]
            response = {'status': 'success', 'success': True, 'rows': rows, 'count': len(rows)}

        elif action == 'products/list':
            prods = await get_products(env)
            response = {'status': 'success', 'success': True, 'data': {'items': prods, 'products': prods, 'total': len(prods)}}

        elif action == 'products/details':
            p = await find_product(env, str(payload.get('slug') or payload.get('sku') or query_params.get('slug') or query_params.get('sku') or ''))
            response = {'status': 'success', 'success': True, 'data': p, 'product': p}

        elif action in ('products/add', 'products/create', 'products/update'):
            item = await persist_data_url_images(env, dict(payload))
            sku = str(item.get('sku') or item.get('product_id') or '').strip()
            if not sku:
                sku = f"DCBD-{int(time.time()) % 100000}"
                item['sku'] = sku
                item['product_id'] = sku
            if not item.get('slug'):
                item['slug'] = re.sub(r'[^a-z0-9\-]+', '-', str(item.get('name') or sku).lower()).strip('-') or sku.lower()
            prods = await upsert_collection_item(env, 'products', item, ['sku', 'product_id', 'slug'], INITIAL_PRODUCTS)
            response = {'status': 'success', 'success': True, 'data': item, 'items': prods}

        elif action == 'products/bulk_upsert':
            incoming = await persist_data_url_images(env, payload.get('items') if isinstance(payload.get('items'), list) else [])
            prods = await get_products(env)
            for item in incoming:
                if not isinstance(item, dict):
                    continue
                sku = str(item.get('sku') or item.get('product_id') or '').strip().lower()
                idx = next((i for i, p in enumerate(prods) if str(p.get('sku') or p.get('product_id') or '').strip().lower() == sku), -1) if sku else -1
                if idx >= 0:
                    prods[idx] = {**prods[idx], **item}
                else:
                    prods.insert(0, item)
            await write_cache(env, 'products', prods, True)
            response = {'status': 'success', 'success': True, 'items': prods, 'total': len(prods)}

        elif action == 'products/bulk_price':
            updates = payload.get('items') if isinstance(payload.get('items'), list) else []
            prods = await get_products(env)
            by_sku = {str(u.get('sku') or u.get('product_id') or '').strip().lower(): u for u in updates if isinstance(u, dict)}
            for i, p in enumerate(prods):
                k = str(p.get('sku') or p.get('product_id') or '').strip().lower()
                if k in by_sku:
                    prods[i] = {**p, **by_sku[k]}
            await write_cache(env, 'products', prods, True)
            response = {'status': 'success', 'success': True, 'items': prods}

        elif action == 'products/bulk_image':
            updates = payload.get('items') if isinstance(payload.get('items'), list) else []
            updates = await persist_data_url_images(env, updates)
            prods = await get_products(env)
            by_sku = {str(u.get('sku') or u.get('product_id') or '').strip().lower(): u for u in updates if isinstance(u, dict)}
            for i, p in enumerate(prods):
                k = str(p.get('sku') or p.get('product_id') or '').strip().lower()
                if k in by_sku:
                    prods[i] = {**p, **by_sku[k]}
            await write_cache(env, 'products', prods, True)
            response = {'status': 'success', 'success': True, 'items': prods}

        elif action == 'products/bulk_delete':
            skus = {str(s).strip().lower() for s in (payload.get('skus') or payload.get('ids') or [])}
            prods = [p for p in await get_products(env) if str(p.get('sku') or p.get('product_id') or '').strip().lower() not in skus]
            await write_cache(env, 'products', prods, True)
            response = {'status': 'success', 'success': True, 'items': prods}

        elif action == 'products/delete':
            prods = await delete_collection_item(env, 'products', payload, ['sku', 'product_id', 'slug', 'id'])
            response = {'status': 'success', 'success': True, 'items': prods}

        elif action == 'categories/list':
            cats = await get_categories(env)
            response = {'status': 'success', 'success': True, 'data': {'items': cats, 'total': len(cats)}}
        elif action in ('categories/add', 'categories/create', 'categories/update'):
            cats = await upsert_collection_item(env, 'categories', payload, ['catagory_id', 'Catagory_ID', 'category', 'catagory_slug'], INITIAL_CATEGORIES)
            response = {'status': 'success', 'success': True, 'items': cats}
        elif action == 'categories/delete':
            cats = await delete_collection_item(env, 'categories', payload, ['catagory_id', 'Catagory_ID', 'category', 'catagory_slug'])
            response = {'status': 'success', 'success': True, 'items': cats}

        elif action == 'brands/list':
            rows = await read_cache(env, 'brands', INITIAL_BRANDS)
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
        elif action in ('brands/add', 'brands/create', 'brands/update'):
            rows = await upsert_collection_item(env, 'brands', payload, ['brand_id', 'Brand_ID', 'brand_name', 'brand_slug'], INITIAL_BRANDS)
            response = {'status': 'success', 'success': True, 'items': rows}
        elif action == 'brands/delete':
            rows = await delete_collection_item(env, 'brands', payload, ['brand_id', 'Brand_ID', 'brand_name', 'brand_slug'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action == 'banners/list':
            rows = await read_cache(env, 'banners', INITIAL_BANNERS)
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
        elif action in ('banners/add', 'banners/create', 'banners/update'):
            rows = await upsert_collection_item(env, 'banners', payload, ['banner_id', 'id'], INITIAL_BANNERS)
            response = {'status': 'success', 'success': True, 'items': rows}
        elif action == 'banners/delete':
            rows = await delete_collection_item(env, 'banners', payload, ['banner_id', 'id'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action in ('orders/create', 'orders/add'):
            now_bd = datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S')
            oid = str(payload.get('order_id') or payload.get('orderId') or f"DC-{datetime.now(BD_TZ).strftime('%y%m%d')}-{int(time.time()) % 10000}").strip()
            new_order = normalize_order_row({
                **payload,
                'order_id': oid,
                'orderId': oid,
                'OrderID': oid,
                'date': str(payload.get('date') or now_bd),
                '_sort_ts': int(time.time()),
            }, 0)
            orders = await get_orders(env)
            orders = deduplicate_and_sort_orders([new_order] + orders)
            await write_cache(env, 'orders', orders, True)

            # Deduct stock if items present
            prods = await get_products(env)
            stock_changed = False
            for it in (new_order.get('items') or []):
                isku = str(it.get('sku') or it.get('product_id') or '').strip().lower()
                iqty = max(1, int(it.get('quantity') or 1))
                for p in prods:
                    if str(p.get('sku') or p.get('product_id') or '').strip().lower() == isku:
                        p['stock'] = max(0, int(p.get('stock') or 0) - iqty)
                        stock_changed = True
            if stock_changed:
                await write_cache(env, 'products', prods, True)

            # Remove matching incomplete order if phone matches
            phone_digits = fraud_engine.normalize_phone(new_order.get('phone') or '')
            if phone_digits:
                inc = await read_cache(env, 'incomplete_orders', [])
                if isinstance(inc, list):
                    inc_new = [i for i in inc if fraud_engine.normalize_phone(i.get('phone') or '') != phone_digits]
                    if len(inc_new) != len(inc):
                        await write_cache(env, 'incomplete_orders', inc_new, True)

            await dispatch_capi_event(env, {
                'event_name': 'Purchase',
                'event_id': f"PUR_{oid}",
                'user_data': {'phone': new_order.get('phone'), 'name': new_order.get('customer_name')},
                'custom_data': {'value': new_order.get('total_amount', 0), 'order_id': oid},
            }, client_ip, user_agent, site_origin)

            response = {'status': 'success', 'success': True, 'order': new_order, 'order_id': oid, 'data': new_order}

        elif action == 'orders/list':
            orders = await get_orders(env)
            response = {'status': 'success', 'success': True, 'data': {'items': orders, 'orders': orders, 'total': len(orders)}}

        elif action in ('orders/get', 'orders/details'):
            oid = str(payload.get('order_id') or payload.get('orderId') or query_params.get('orderId') or '').strip().lower()
            phone_q = fraud_engine.normalize_phone(payload.get('phone') or query_params.get('phone') or '')
            orders = await get_orders(env)
            matched = [o for o in orders if (oid and o['order_id'].lower() == oid) or (phone_q and fraud_engine.normalize_phone(o.get('phone') or '') == phone_q)]
            response = {'status': 'success', 'success': True, 'order': matched[0] if matched else None, 'orders': matched, 'data': matched[0] if matched else None}

        elif action in ('orders/update', 'orders/update_status'):
            oid = str(payload.get('order_id') or payload.get('orderId') or '').strip().lower()
            orders = await get_orders(env)
            updated_order = None
            for i, o in enumerate(orders):
                if o['order_id'].lower() == oid:
                    orders[i] = {**o, **payload}
                    updated_order = orders[i]
                    break
            await write_cache(env, 'orders', orders, True)
            response = {'status': 'success', 'success': True, 'order': updated_order, 'items': orders}

        elif action == 'orders/delete':
            oid = str(payload.get('order_id') or payload.get('orderId') or '').strip().lower()
            orders = [o for o in await get_orders(env) if o['order_id'].lower() != oid]
            await write_cache(env, 'orders', orders, True)
            response = {'status': 'success', 'success': True, 'items': orders}

        elif action in ('incomplete_orders/create', 'incomplete_orders/add'):
            rows = await upsert_collection_item(env, 'incomplete_orders', {
                **payload,
                'order_id': str(payload.get('order_id') or f"INC-{int(time.time())}"),
                'date': str(payload.get('date') or datetime.now(BD_TZ).strftime('%Y-%m-%d %H:%M:%S')),
            }, ['order_id', 'phone'], [])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action == 'incomplete_orders/list':
            rows = await read_cache(env, 'incomplete_orders', [])
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}

        elif action == 'incomplete_orders/delete':
            rows = await delete_collection_item(env, 'incomplete_orders', payload, ['order_id', 'phone', 'id'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action in ('customers/login', 'resellers/login', 'wholesalers/login'):
            salt_prefix = get_env_var(env, 'SALT_PREFIX', 'DCBD_SEC_2026_SALT::')
            if action == 'customers/login':
                response = await _handle_strict_portal_login(env, 'customers', 'CUSTOMER', 'কাস্টমার', payload, salt_prefix)
            elif action == 'resellers/login':
                response = await _handle_strict_portal_login(env, 'resellers', 'RESELLER', 'রিসেলার', payload, salt_prefix)
            else:
                response = await _handle_strict_portal_login(env, 'wholesalers', 'WHOLESALER', 'হোলসেলার', payload, salt_prefix)

        elif action == 'settings/list':
            s = await get_site_settings(env)
            response = {'status': 'success', 'success': True, 'data': s, 'settings': s}

        elif action in ('settings/update', 'settings/add'):
            current = await get_site_settings(env)
            clean_in = await persist_data_url_images(env, {k: v for k, v in payload.items() if k not in ('action', '_sec_ts', '_sec_nonce', '_sec_origin', '_sec_sig')})
            current.update(clean_in)
            await write_cache(env, 'settings', current, True)
            response = {'status': 'success', 'success': True, 'data': current, 'settings': current}

        elif action == 'payment_method/list':
            rows = await read_cache(env, 'payment_method', DEFAULT_PAYMENT_METHODS)
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
        elif action in ('payment_method/add', 'payment_method/create', 'payment_method/update'):
            rows = await upsert_collection_item(env, 'payment_method', payload, ['id', 'payment_id', 'code'], DEFAULT_PAYMENT_METHODS)
            response = {'status': 'success', 'success': True, 'items': rows}
        elif action == 'payment_method/seed':
            await write_cache(env, 'payment_method', DEFAULT_PAYMENT_METHODS, True)
            response = {'status': 'success', 'success': True, 'items': DEFAULT_PAYMENT_METHODS}
        elif action == 'payment_method/delete':
            rows = await delete_collection_item(env, 'payment_method', payload, ['id', 'payment_id', 'code'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action == 'delivery_area/list':
            rows = await read_cache(env, 'delivery_area', DEFAULT_DELIVERY_METHODS)
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
        elif action in ('delivery_area/add', 'delivery_area/create', 'delivery_area/update'):
            rows = await upsert_collection_item(env, 'delivery_area', payload, ['id', 'delivery_id', 'code'], DEFAULT_DELIVERY_METHODS)
            response = {'status': 'success', 'success': True, 'items': rows}
        elif action == 'delivery_area/seed':
            await write_cache(env, 'delivery_area', DEFAULT_DELIVERY_METHODS, True)
            response = {'status': 'success', 'success': True, 'items': DEFAULT_DELIVERY_METHODS}
        elif action == 'delivery_area/delete':
            rows = await delete_collection_item(env, 'delivery_area', payload, ['id', 'delivery_id', 'code'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action == 'offer_or_coupon/list':
            rows = await read_cache(env, 'offer_or_coupon', DEFAULT_OFFERS)
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
        elif action in ('offer_or_coupon/add', 'offer_or_coupon/create', 'offer_or_coupon/update'):
            rows = await upsert_collection_item(env, 'offer_or_coupon', payload, ['id', 'offer_id', 'code', 'coupon_code'], DEFAULT_OFFERS)
            response = {'status': 'success', 'success': True, 'items': rows}
        elif action == 'offer_or_coupon/seed':
            await write_cache(env, 'offer_or_coupon', DEFAULT_OFFERS, True)
            response = {'status': 'success', 'success': True, 'items': DEFAULT_OFFERS}
        elif action == 'offer_or_coupon/delete':
            rows = await delete_collection_item(env, 'offer_or_coupon', payload, ['id', 'offer_id', 'code', 'coupon_code'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action == 'landing_pages/list':
            rows = await read_cache(env, 'landing_pages', [])
            response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
        elif action in ('landing_pages/add', 'landing_pages/create', 'landing_pages/update'):
            rows = await upsert_collection_item(env, 'landing_pages', payload, ['id', 'slug', 'page_slug'], [])
            response = {'status': 'success', 'success': True, 'items': rows}
        elif action == 'landing_pages/delete':
            rows = await delete_collection_item(env, 'landing_pages', payload, ['id', 'slug', 'page_slug'])
            response = {'status': 'success', 'success': True, 'items': rows}

        elif action == 'fraud/check':
            res = await fraud_engine.check_phone(env, payload.get('phone') or query_params.get('phone') or '', bool(payload.get('force_refresh')))
            response = {'status': 'success' if res.get('success') else 'error', **res}

        elif action == 'fraud/bulk_check':
            phones = payload.get('phones') if isinstance(payload.get('phones'), list) else re.split(r'[\s,;]+', str(payload.get('phones') or ''))
            res = await fraud_engine.bulk_check(env, phones)
            response = {'status': 'success', **res}

        elif action == 'fraud/config_get':
            cfg = await fraud_engine.get_config(env, mask_secrets=True)
            response = {'status': 'success', 'success': True, 'config': cfg, 'courier_directory': fraud_engine.COURIER_DIRECTORY}

        elif action == 'fraud/config_save':
            cfg = await fraud_engine.save_config(env, payload)
            response = {'status': 'success', 'success': True, 'config': cfg}

        elif action == 'fraud/complaints_list':
            rows = await fraud_engine.list_complaints(env, str(payload.get('phone') or query_params.get('phone') or ''))
            blocked = await read_cache(env, 'fraud_blocked', [])
            response = {'status': 'success', 'success': True, 'complaints': rows, 'blocked_list': blocked}

        elif action == 'fraud/add_complaint':
            res = await fraud_engine.add_complaint(env, payload)
            response = {'status': 'success' if res.get('success') else 'error', **res}

        elif action == 'fraud/block_toggle':
            res = await fraud_engine.toggle_block_phone(env, payload.get('phone') or '', payload.get('reason') or '')
            response = {'status': 'success' if res.get('success') else 'error', **res}

        else:
            parts = action.split('/')
            col = parts[0] if parts else 'general'
            op = parts[1] if len(parts) > 1 else 'list'
            if col in ('admins', 'workers'):
                col = 'admin_worker'
            if col == 'variants':
                col = 'attributes'
            seed = DEFAULT_SEEDS.get(col, [])
            id_keys = ['id', 'user_id', 'USER_ID', 'customer_id', 'Customer_ID', 'shop_id', 'Shop_ID', 'review_id', 'Review_ID', 'request_id', 'Request_ID', 'log_id', 'phone', 'mobile']

            if op == 'list':
                rows = await read_cache(env, col, seed)
                response = {'status': 'success', 'success': True, 'data': {'items': rows, 'total': len(rows)}}
            elif op == 'bulk_upsert':
                incoming = await persist_data_url_images(env, payload.get('items') if isinstance(payload.get('items'), list) else [])
                rows = await read_cache(env, col, seed)
                if not isinstance(rows, list):
                    rows = []
                for item in incoming:
                    if isinstance(item, dict):
                        rows = await upsert_collection_item(env, col, item, id_keys, seed)
                response = {'status': 'success', 'success': True, 'items': rows, 'total': len(rows)}
            elif op in ('add', 'create', 'register', 'update', 'save', 'log', 'withdraw', 'send_order', 'add_complaint'):
                if col in ('customers', 'resellers', 'wholesalers') and op in ('register', 'add', 'create'):
                    norm_p = _norm_phone(payload.get('phone') or payload.get('mobile') or payload.get('Mobile') or payload.get('Phone'))
                    norm_e = _norm_email(payload.get('email') or payload.get('mail') or payload.get('Mail') or payload.get('Email'))
                    dup_col, dup_code, dup_bn, dup_field, _ = await _find_account_across_roles(env, norm_p, norm_e)
                    if dup_col:
                        field_bn = 'মোবাইল নম্বর' if dup_field == 'phone' else 'ইমেইল'
                        response = {
                            'status': 'error',
                            'success': False,
                            'message': f'এই {field_bn} দিয়ে ইতিমধ্যে একটি {dup_bn} ({dup_code}) অ্যাকাউন্ট খোলা আছে! একই মোবাইল নম্বর বা ইমেইল দিয়ে একাধিক অ্যাকাউন্ট করা যাবে না।'
                        }
                    else:
                        role_map = {'customers': 'CUSTOMER', 'resellers': 'RESELLER', 'wholesalers': 'WHOLESALER'}
                        clean_payload = {**payload, 'account_type': role_map[col]}
                        if norm_p:
                            clean_payload['phone'] = norm_p
                            clean_payload['mobile'] = norm_p
                        if norm_e:
                            clean_payload['email'] = norm_e
                            clean_payload['mail'] = norm_e
                        rows = await upsert_collection_item(env, col, clean_payload, id_keys, seed)
                        safe_out = _sanitize_user_out(clean_payload, role_map[col])
                        response = {'status': 'success', 'success': True, 'data': safe_out, 'user': safe_out, 'items': rows}
                else:
                    rows = await upsert_collection_item(env, col, payload, id_keys, seed)
                    response = {'status': 'success', 'success': True, 'data': payload, 'items': rows}
            elif op == 'delete':
                rows = await delete_collection_item(env, col, payload, id_keys)
                response = {'status': 'success', 'success': True, 'items': rows}
            else:
                response = {'status': 'success', 'success': True, 'data': payload}

    except Exception as exc:
        response = {'status': 'error', 'success': False, 'message': str(exc)}

    return json_response(response, 200, callback)
