"""
DREAM CART BD — CLOUDFLARE PYTHON WORKERS ENTRYPOINT (worker.py)
Handles:
- /api & /api/index.php -> Live Cloudflare KV API Gateway
- /feed.xml & /feed.php -> Live XML Product Catalog Feed
- /sitemap.xml & /sitemap.php -> Dynamic XML Sitemap
- /media/kv/<id> -> Uploaded images stored in Cloudflare KV
- Static assets (/src/*, /public/*, /favicon.ico, etc.) -> Workers Static Assets (ASSETS) with edge Cache-Control
- All clean SPA/SSR HTML routes -> index.html + live KV SSR hydration & dynamic SEO
"""

import base64
import urllib.parse
from workers import WorkerEntrypoint, Response

from cf_worker.api_router import handle_api_request
from cf_worker.feeds import generate_catalog_feed_xml, generate_sitemap_xml
from cf_worker.kv_store import kv_get_bytes
from cf_worker.seo_renderer import inject_ssr_into_html
from cf_worker.config import get_env_var

STATIC_PREFIXES = ('/src/', '/public/')
STATIC_EXACT = ('/favicon.ico', '/robots.txt', '/sw.js', '/cname', '/_redirects')


def _rewrite_static_path(path: str, path_lower: str) -> str | None:
    if path_lower.startswith('/icon/'):
        return '/public/icon/' + path[len('/icon/'):]
    if path_lower.startswith('/icons/'):
        return '/public/icon/' + path[len('/icons/'):]
    if path_lower.startswith('/public/icons/'):
        return '/public/icon/' + path[len('/public/icons/'):]
    if path_lower == '/catalog-feed.xml':
        return '/public/catalog-feed.xml'
    if '/src/' in path_lower and not path_lower.startswith('/src/'):
        idx = path_lower.find('/src/')
        return path[idx:]
    return None


class Default(WorkerEntrypoint):
    async def fetch(self, request):
        parsed = urllib.parse.urlparse(request.url)
        path = parsed.path or '/'
        path_lower = path.lower()
        origin = f"{parsed.scheme}://{parsed.netloc}" if parsed.netloc else get_env_var(self.env, 'SITE_ORIGIN', 'https://dreamcartbd.com')

        # 1. API Gateway
        if path_lower in ('/api', '/api/', '/api/index.php'):
            return await handle_api_request(request, self.env, parsed)

        # 2. Live XML Catalog Feed & Sitemap
        if path_lower in ('/feed.xml', '/feed.php', '/feed'):
            xml_body = await generate_catalog_feed_xml(self.env, origin)
            return Response(xml_body, status=200, headers={'Content-Type': 'application/xml; charset=UTF-8', 'Cache-Control': 'public, max-age=300'})

        if path_lower in ('/sitemap.xml', '/sitemap.php'):
            xml_body = await generate_sitemap_xml(self.env, origin)
            return Response(xml_body, status=200, headers={'Content-Type': 'application/xml; charset=UTF-8', 'Cache-Control': 'public, max-age=600'})

        # 3. Serve KV-stored uploaded media
        if path_lower.startswith('/media/kv/'):
            img_id = path[len('/media/kv/'):].strip('/')
            media = await kv_get_bytes(self.env, f"media:{img_id}")
            if media and media.get('b64'):
                raw_bytes = base64.b64decode(media['b64'])
                return Response(
                    raw_bytes,
                    status=200,
                    headers={
                        'Content-Type': media.get('mime', 'image/png'),
                        'Cache-Control': 'public, max-age=31536000, immutable',
                        'Access-Control-Allow-Origin': '*',
                    },
                )
            return Response('Not Found', status=404)

        # 4. Serve static assets directly from Cloudflare Assets binding with fast edge caching
        rewritten_path = _rewrite_static_path(path, path_lower)
        if rewritten_path is not None:
            asset_target = f"{origin}{rewritten_path}"
            asset_resp = await self.env.ASSETS.fetch(asset_target)
            effective_lower = rewritten_path.lower()
        elif any(path_lower.startswith(p) for p in STATIC_PREFIXES) or path_lower in STATIC_EXACT:
            asset_resp = await self.env.ASSETS.fetch(request)
            effective_lower = path_lower
        else:
            asset_resp = None
            effective_lower = path_lower

        if asset_resp is not None:
            try:
                status = getattr(asset_resp, 'status', 200)
                if status == 200:
                    raw_headers = dict(asset_resp.headers) if hasattr(asset_resp, 'headers') else {}
                    if effective_lower.endswith(('.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico', '.woff2')):
                        raw_headers['Cache-Control'] = 'public, max-age=2592000, stale-while-revalidate=604800'
                    elif effective_lower.endswith(('.js', '.css')):
                        raw_headers['Cache-Control'] = 'public, max-age=86400, stale-while-revalidate=604800'
                    body = asset_resp.body if getattr(asset_resp, 'body', None) is not None else await asset_resp.text()
                    return Response(body, status=status, headers=raw_headers)
            except Exception:
                pass
            return asset_resp

        # 5. Clean URL HTML routes -> Fetch index.html from ASSETS and inject live KV SSR + SEO
        try:
            asset_resp = await self.env.ASSETS.fetch(f"{origin}/")
            if getattr(asset_resp, 'status', 404) != 200:
                asset_resp = await self.env.ASSETS.fetch(f"{origin}/index.html")
            if getattr(asset_resp, 'status', 404) == 200:
                base_html = await asset_resp.text()
                query_params = dict(urllib.parse.parse_qsl(parsed.query))
                hydrated_html = await inject_ssr_into_html(self.env, base_html, path, query_params, origin)
                return Response(
                    hydrated_html,
                    status=200,
                    headers={
                        'Content-Type': 'text/html; charset=UTF-8',
                        'Cache-Control': 'no-cache, no-store, must-revalidate',
                        'X-Content-Type-Options': 'nosniff',
                        'Referrer-Policy': 'strict-origin-when-cross-origin',
                    },
                )
        except Exception:
            pass

        return await self.env.ASSETS.fetch(request)
