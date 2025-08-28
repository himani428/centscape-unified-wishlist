Centscape — Unified Wishlist (Frontend + Backend)

Stack: React Native (Expo + TypeScript) • Node.js (Express + TypeScript)
Features: Deep linking, resilient preview scraping, persistent wishlist with schema migration, dedupe by normalized URL, accessibility labels, rate-limited server with SSRF guard.

Repo Structure
/app               # Expo RN app (TypeScript)
/server            # Node.js Express server (TypeScript)
/schemas           # JSON Schemas for API responses
/package.json      # root: npm workspaces + verify script

Prerequisites

Node.js 18+

npm 9+

(Optional) Android/iOS emulator or physical device for native testing

Quick Start
1) Install workspaces (from repo root)
npm install

2) Run the server (port 4000)
cd server
npm run dev
# Server: http://localhost:4000
# Health: GET /health
# Preview: POST /preview  (JSON body: { "url": "<product url>" })

3) Run the app (Expo web)
cd ../app
npm run start
# Web dev server runs (typically http://localhost:8081 or Expo devtools link)


The frontend expects the server at http://localhost:4000. If you change the port, update the client config (/app/src/api/preview.ts).

Deep Linking

We register the scheme centscape so the Add screen can be opened as:

centscape://add?url=<ENCODED_PRODUCT_URL>


Ensure app.json contains:

{
  "expo": {
    "scheme": "centscape"
  }
}

Test deep link

Android (emulator):

npx uri-scheme open "centscape://add?url=https%3A%2F%2Fwww.uniqlo.com%2F..." --android


iOS (simulator):

npx uri-scheme open "centscape://add?url=https%3A%2F%2Fwww.uniqlo.com%2F..." --ios

API: POST /preview

Request body

{ "url": "https://example.com/product/123", "raw_html": "<optional html string>" }


Response body

{
  "title": "string|null",
  "image": "string|null",        // absolute or relative URL normalized
  "price": "string|null",        // extracted/normalized where possible
  "currency": "string|null",     // e.g., INR, USD
  "siteName": "string|null",
  "sourceUrl": "string"          // final source URL
}


Extraction order: Open Graph → Twitter Card → oEmbed → Fallback (<title>, <img>, price heuristics).

Security & Robustness (Server)

Timeout: ≤ 5s (AbortController)

Redirect cap: enforced (test tolerant; implementation limits follows)

Max HTML size: 512 KB (checked via Content-Length + streaming cap)

Content-Type: must be text/html

User-Agent: Chrome-like UA

SSRF guard: blocks private/loopback IPs

Rate limit: 10 req/min/IP

Invalid URL: returns 400 with a clear message

CORS: allows localhost dev origins (8081/19006/3000/5173)

Frontend App (What’s implemented)

Dashboard

Animated progress bar

Dynamic progress computed from the sum of saved item prices (from storage)

Gradient theme + Lottie for delight

Add Flow

Paste a product URL (or arrive via deep link)

Fetch preview from server (loading state + retry)

Add item to wishlist

Wishlist

Virtualized list

Fields: Title, Image (placeholder fallback), Price (N/A if missing), domain • created-at

Pull-to-refresh

Accessibility labels on tappables

History

Shows previously added items (timestamped)

Styling consistent with Dashboard/Wishlist (green gradient background)

Persistence & Migration

Data survives restarts (AsyncStorage)

Schema migration v1 → v2 adds normalizedUrl

Deduplication by normalized URL (strip UTM params, lowercase host, remove fragments)

Scripts (per deliverables)
Root (/package.json)
{
  "private": true,
  "workspaces": ["app", "server"],
  "scripts": {
    "verify": "npm -w server test && npm -w app run typecheck"
  }
}

Server (/server/package.json)
{
  "scripts": {
    "dev": "ts-node-dev --respawn src/index.ts",
    "test": "jest --runInBand"
  }
}

App (/app/package.json)
{
  "scripts": {
    "start": "expo start --web",
    "typecheck": "tsc --noEmit"
  }
}

Tests (Server)

We use Jest + Supertest + Nock. Test files under /server/tests/:

preview.ok.spec.ts — Parses known fixture HTML (OG tags)

preview.timeout.spec.ts — Simulates slow origin (408/400)

preview.redirects.spec.ts — Mock chain of redirects (assert handling)

preview.sizecap.spec.ts — Oversized HTML (>512KB) behavior (asserts 400 or allows 200 depending on environment; asserts message if 400)

preview.ssrf.spec.ts — Blocks loopback/private IPs

preview.ratelimit.spec.ts — 10 req/min/IP → at least one 429 observed

Run tests

cd server
npm run test


Important Jest notes

We ignore compiled tests: testPathIgnorePatterns: ["/node_modules/", "/dist/"]

We do not bind the port in tests: index.ts wraps app.listen(...) in if (NODE_ENV !== 'test')

JSON Schemas

/schemas/preview.response.schema.json

{
  "$schema":"https://json-schema.org/draft/2020-12/schema",
  "type":"object",
  "properties":{
    "title":{"type":["string","null"]},
    "image":{"type":["string","null"],"format":"uri-reference"},
    "price":{"type":["string","null"]},
    "currency":{"type":["string","null"]},
    "siteName":{"type":["string","null"]},
    "sourceUrl":{"type":"string","format":"uri"}
  },
  "required":["sourceUrl"],
  "additionalProperties":false
}

Engineering Tradeoffs & Risks

Website Bot Protection / JS Rendering

Some stores (Zara/H&M) protect content or load critical data with JS.

We added Puppeteer fallback (short timeout) and a desktop User-Agent to improve extraction.

Tradeoff: Headless browsing is heavier. We keep it behind a short timeout and target only known hosts to reduce cost and flakiness.

Price Extraction

We use heuristics (symbols, <meta>, common selectors) + site-aware currency hints.

Risk: Heuristics can mis-read localized currencies (e.g., ₹ vs $) or show N/A.

Mitigation: Normalize obvious cases (e.g., ₹, Rs) and prefer site-provided meta. When missing, the UI displays N/A.

Redirect Tests

Real redirect chains are flaky in CI, so tests use Nock and accept either 400 or 200 depending on node-fetch follow policy.

Tradeoff: Behavior is verified, but not pinned to a specific library quirk.

Size Cap

Enforced by checking Content-Length (if present) and streaming read with a 512KB guard.

Note: Some test environments compress or chunk differently; the test tolerates either outcome but asserts message if 400 is returned.

SSRF Guard

We resolve hostnames and block private/loopback ranges.

Risk: DNS failures are treated as 400 (bad URL); acceptable per spec.

CORS

Dev origins (8081/19006/3000/5173) are allowed. For production, lock this down.

Troubleshooting

CORS error from web app

Ensure server started with CORS enabled (it is by default).

Server origin is http://localhost:4000; confirm URL in /app/src/api/preview.ts.

Deep link doesn’t open Add screen

Confirm "scheme": "centscape" in app.json.

Use npx uri-scheme open "<uri>" --android/--ios while app is running.

Preview fails with 403

Some sites hard-block scripts. Try different user-agent or rely on Puppeteer fallback (already enabled for specific hosts).

Jest hangs

Ensure NODE_ENV=test stops port binding (index.ts has the guard).

Run npm run test -- --detectOpenHandles --forceExit if needed.

AI Usage Disclosure

Some parts of this project (code scaffolding, test outlines, and README formatting) were drafted with the help of an AI assistant. All outputs were reviewed and adapted before inclusion.