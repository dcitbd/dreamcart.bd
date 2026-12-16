# Dream Cart BD — Cloudflare Workers (Python + HTML + CSS + JavaScript)

সম্পূর্ণ প্রজেক্টটি **Cloudflare Python Workers + Static Assets + Cloudflare KV** অনুযায়ী কনফিগার করা হয়েছে।

## প্রযুক্তি ও ফাইল স্ট্রাকচার
- **Frontend:** Pure HTML5, CSS3 (`src/styles/`), Vanilla ES Module JavaScript (`src/`)।
- **Backend (Edge Python):** `worker.py` এবং `cf_worker/` (`config.py`, `kv_store.py`, `api_router.py`, `fraud_engine.py`, `seo_renderer.py`, `feeds.py`)।
- **Python Workers Tooling:** `pyproject.toml`-এ `workers-py>=1.9.0` ও `workers-runtime-sdk` যুক্ত করা হয়েছে।
- **Cloudflare Storage & Binding:** `wrangler.toml`-এ `DCBD_KV` (`[[kv_namespaces]]`) এবং `ASSETS` (`[assets]`) যুক্ত আছে।

## ডিপ্লয় করার নিয়ম

### পদ্ধতি ১: Cloudflare Dashboard (Workers Builds — GitHub)
1. সব ফাইল আপনার GitHub রিপোজিটরিতে Push করুন।
2. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Import a repository** থেকে রিপোজিটরি সিলেক্ট করুন।
3. **Build settings**-এ নিচের কমান্ড দিন (Python Workers-এর জন্য `pywrangler` প্রয়োজন):
   - **Build command:** *(ফাঁকা রাখুন বা `uv sync` দিন)*
   - **Deploy command:** `uvx --from workers-py pywrangler deploy` *(অথবা `uv run pywrangler deploy`)*
4. **Variables and Secrets** (Settings → Variables and Secrets)-এ `.env` / `.dev.vars.example`-এর পাসওয়ার্ড ও কী-গুলো যোগ করুন (`JAINAL_ADMIN_PASSWORD`, `SAIFUL_ADMIN_PASSWORD`, `ADMIN_DEFAULT_PASSWORD`, `SESSION_SECRET`, `API_SIGN_SECRET` ইত্যাদি), কারণ `.env` ফাইল Cloudflare Worker বান্ডেলে আপলোড হয় না।
5. যদি আগে থেকেই অ্যাকাউন্টে `dreamcartbd-DCBD_KV` নামে KV Namespace তৈরি হয়ে থাকে এবং Error `10014` আসে, তবে `wrangler.toml`-এর `[[kv_namespaces]]` অংশে `id = "আপনার-KV-ID"` বসিয়ে দিন।

### পদ্ধতি ২: GitHub Actions (স্বয়ংক্রিয় ডিপ্লয়)
`.github/workflows/deploy.yml` যুক্ত করা হয়েছে। GitHub Repo Settings → Secrets and variables → Actions-এ `CLOUDFLARE_API_TOKEN` ও `CLOUDFLARE_ACCOUNT_ID` যোগ করলে `main` ব্রাঞ্চে পুশ করলেই অটো ডিপ্লয় হবে।

### পদ্ধতি ৩: লোকাল CLI থেকে ডিপ্লয়
```bash
uv sync
uv run pywrangler dev      # লোকাল টেস্টিং (.dev.vars ব্যবহার করে)
uv run pywrangler deploy   # Cloudflare-এ লাইভ ডিপ্লয়
```
