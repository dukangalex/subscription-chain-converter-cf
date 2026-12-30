**English** | [简体中文](README.zh-CN.md)

<p align="center"><img src="logo.svg" width="96" alt="Subscription Converter logo"></p>

# Subscription Converter with Chain Proxy — Cloudflare Workers（歧舌）

A fully self-hosted subscription converter for Mihomo (Clash) and
sing-box, running entirely on **your own** Cloudflare account. Paste
nodes or subscription URLs, get chained-proxy configurations
(entry hop → exit hop) through opaque short links. Rule files come
only from the official sources (MetaCubeX, SagerNet), are mirrored
into your KV on a daily schedule, and your original subscription
URLs never leave your account.

Generated Mihomo configurations are aligned with **Mihomo
v1.19.35**: every emitted field exists in that kernel's config
schema, `dns.fake-ip-disable-mapping` is pinned to `false`
(preserving the IP-to-host mapping cache), and the v1.19.35 node
fields — snell `userkey`, gost-relay `ws`/`ws-opts`, vless xhttp
`max-receive-buffer-per-stream` — survive conversion.


[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dukangalex/subscription-chain-converter-cf)

**Fork-friendly:** the button clones this repo into your account
automatically. If you prefer a fork you can push changes back to,
fork the repo first and deploy from your fork instead — every
path below works identically from a fork: change the clone URL,
or select your fork in the Pages Git integration. Nothing in the
repo is tied to the original account (no account-specific ids
are baked into `wrangler.toml`; the deploy flows provision the
storage and fill the ids in).

## Quick start

### Option A — one-click deploy (recommended)

1. Click the **Deploy to Cloudflare** button above and follow the
   flow: it clones this repo into your GitHub, creates the KV
   namespace, the R2 bucket and the D1 database, and deploys the
   Worker.
2. Open your Worker URL. The converter page is live immediately;
   only the rule mirror still needs its first fill.
3. Nothing else: the page fills the rule mirror by itself. While
   the mirror is empty, opening the page starts the fill in the
   background and the page shows a notice with a **Fill now**
   button if you want it done immediately (no token needed on
   first run; the fill downloads the bundled manifest's files —
   113 in total: 82 official rule files plus 31 group icons).
   Prefer the command line? The same
   fill can be triggered with
   `curl -X POST https://<your-worker-domain>/admin/refresh`,
   which returns a JSON status like `{"ok":113,"failed":[]}`.
   From then on a daily Cron Trigger (04:35 CST) keeps the mirror
   current, and this endpoint requires a token (see below).
4. Optional — set a refresh token for later manual refreshes:
   Cloudflare dashboard → Workers & Pages → your Worker →
   Settings → Variables and Secrets → add secret `REFRESH_TOKEN`
   with a random value. Manual refresh then works with
   `-H "Authorization: Bearer <REFRESH_TOKEN>"`.
5. Optional — bind a custom domain under the Worker's
   Settings → Domains & Routes.

### Option B — one command from a clone

Prerequisites: a Cloudflare account, Node.js 18+, and a wrangler
login (`npx wrangler login`).

```bash
git clone https://github.com/dukangalex/subscription-chain-converter-cf
cd subscription-chain-converter-cf
bash deploy.sh                # or: bash deploy.sh sub.example.com
```

The script installs dependencies, creates the KV namespace, the
R2 bucket and the D1 database and writes their ids into
`wrangler.toml`, generates a `REFRESH_TOKEN` and stores it as a
Worker secret, deploys, fills the rule mirror, and smoke-tests
the deployment. It prints the token at the end — save it;
rerunning generates a new one.

### Option C — manual wrangler

```bash
npm install
npx wrangler kv namespace create KV            # note the id
npx wrangler kv namespace create KV --preview  # note the preview id
# put both ids into wrangler.toml (uncomment the id lines and fill them in)
npx wrangler secret put REFRESH_TOKEN          # paste a random token
npx wrangler deploy
curl -X POST https://<your-worker-domain>/admin/refresh \
  -H "Authorization: Bearer <REFRESH_TOKEN>"
```

## Deploy to Pages

The same code also deploys to **Cloudflare Pages** (Pages
Functions, advanced mode): `npm run build:pages` bundles the
Worker into a single `dist-pages/_worker.js`, which the smoke
suite verifies with the same 37 assertions as the source module.
Two ways in:

**A. Pages Git integration (best from your fork).**

1. Fork this repo, then in the Cloudflare dashboard:
   Pages → Create → Connect to Git → select your fork.
2. Build settings: build command `npm run build:pages`, build
   output directory `dist-pages`. Deploy.
3. Add the bindings under the Pages project's Settings →
   Functions: KV namespace as `KV`, R2 bucket as `RULES`, D1
   database as `DB` (create them inline if they don't exist),
   and a secret `REFRESH_TOKEN` under Settings → Environment
   variables. Redeploy once so the bindings take effect.
4. Fill the rule mirror with the tokenless first-run call from
   Quick start step 3.

**B. Wrangler CLI.**

```bash
npm install
npm run deploy:pages   # builds, then: wrangler pages deploy dist-pages
```

The first run asks you to create/select the Pages project; the
bindings declared in `wrangler.toml` are applied to it.

**One real difference: Pages has no Cron Triggers**, so the
daily rule refresh needs an external trigger. Easiest is a
GitHub Actions workflow in your fork — copy this to
`.github/workflows/refresh-rules.yml`, and set two repository
secrets (`PAGES_URL` = your deployment URL, `REFRESH_TOKEN`):

```yaml
name: refresh-rules
on:
  schedule:
    - cron: "35 20 * * *"
  workflow_dispatch:
jobs:
  refresh:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST "$PAGES_URL/admin/refresh" \
            -H "Authorization: Bearer $REFRESH_TOKEN"
        env:
          PAGES_URL: ${{ secrets.PAGES_URL }}
          REFRESH_TOKEN: ${{ secrets.REFRESH_TOKEN }}
```

Any external cron service hitting the same endpoint works too,
as do manual refreshes. Workers deployments are unaffected —
they keep the native Cron Trigger.

## Using the page

Open the Worker root in a browser — no setup beyond deploying:

- **Paste and go.** Two tabs (plain conversion / chain proxy) take
  node URIs and subscription URLs mixed line by line; the result
  area shows the short link in all three letter forms (`/c/`,
  `/m/`, `/s/`) with per-link copy buttons. The letter selects the
  output format, so one code serves both clients.
- **One-click client import.** For Clash and sing-box targets the
  matching link row carries an import button (`clash://` /
  `sing-box://` deep link) that hands the subscription straight to
  the client app.
- **Restore a previous generation.** Every short link's inputs are
  kept in KV; paste a code (or a full link) into the restore box
  and the form refills exactly as it was, ready to tweak and
  regenerate.
- If the short-link service is unavailable, the page falls back to
  a long `/conv`, `/sub` or `/chain` URL instead of failing.

## Supported protocols

Input forms: share links, subscription URLs, base64 blocks, whole
Clash YAML, whole sing-box JSON (including WireGuard `endpoints`),
whole WireGuard `.conf` files (wg-quick / wgcf WARP profiles), and a
single pasted Clash YAML node without the `proxies:` wrapper (e.g. one
WireGuard node copied out of a Mihomo config), mixed freely.

| Protocol | Mihomo | sing-box | Surge | Loon | Quantumult X | V2Ray links |
|---|---|---|---|---|---|---|
| Shadowsocks | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| SSR | ✓ | — | — | — | — | — |
| SOCKS5 | ✓ | — | — | — | — | — |
| Hysteria | ✓ | — | — | — | — | — |
| NaiveProxy | ✓ | — | — | — | — | — |
| VMess | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| VLESS | ✓ | ✓ | — | ✓ | ✓ | ✓ |
| Trojan | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Hysteria2 | ✓ | ✓ | ✓ | ✓ | — | ✓ |
| TUIC | ✓ | ✓ | — | ✓ | — | ✓ |
| AnyTLS | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Snell | ✓ | — | ✓ | ✓ | — | — |
| GOST Relay | ✓ | — | — | — | — | — |
| HTTP(S) endpoint | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| WireGuard / WARP | ✓ | ✓ (endpoint) | ✓ | ✓ | — | ✓ (`wireguard://`) |
| MASQUE | ✓ | — | — | — | — | — |

Notes:

- WireGuard input: a whole `.conf` block, or a `wireguard://` /
  `wg://` link (private key in userinfo;
  `publickey`/`address`/`reserved`/`mtu`/`dns`/`presharedkey`/
  `keepalive` in the query). WARP is converted from the profile
  you provide (e.g. a wgcf-generated `.conf`); this tool does not
  register WARP accounts. wgcf profiles carry no `reserved`
  (client_id) — add a `Reserved = a,b,c` line to the `[Peer]`
  section or `reserved=a,b,c` to the link if your endpoint needs
  it; without it some WARP endpoints refuse the handshake.
  Multi-`Address` `.conf` files (e.g. a ULA plus a public /64,
  repeated lines or comma-separated) are supported: the public
  address is the exit source in single-value fields (Mihomo
  `ip`/`ipv6`, Surge `self-ip`, Loon `interface-ip`) regardless of
  order, sing-box/V2Ray keep every address public-first, and
  `AllowedIPs = ::/0` is preserved verbatim. A ULA-only interface
  stays ULA; nothing is invented.
- MASQUE input is a Mihomo YAML node (`type: masque`, e.g.
  generated by usque for WARP CONNECT-IP) or a whole WARP MASQUE
  account JSON block (`private_key` + `endpoint_pub_key` +
  `endpoint_v4`/`endpoint_v6`, as exported by registration
  tools), and converts to Mihomo only: sing-box stable has no
  MASQUE endpoint yet (1.15.0 alpha/beta), and
  Surge/Loon/Quantumult X have no MASQUE syntax. A MASQUE-only
  input targeting an unsupported format fails with an explicit
  message instead of silently dropping the node. For account
  JSON the main endpoint is used on port 443 (`endpoint_h2_*`
  is the HTTP/2 fallback, used with `network: h2` only when no
  main endpoint is present); account fields
  (`license`/`id`/`access_token`) never enter the output.
- MASQUE as a chain exit defaults to `network: h2`
  (CONNECT-IP over HTTP/2, TCP through the entry hop). An
  explicit `network:` in a YAML node is respected; plain
  (non-chain) conversion keeps the QUIC default.
- WireGuard nodes can sit in either chain tier: Mihomo chains via
  `dialer-proxy`, sing-box via endpoint `detour`, Surge via
  `underlying-proxy`, Loon via its Chain policy.
- Chain groups mirror AngelaMihomo: 默认代理 first, then the
  visible 链式落地 and 链式入口 select groups (each defaults
  to its hidden auto subgroup, with the tier's nodes manually
  selectable), policy groups after, region groups last. Exit
  nodes dial through the 链式入口 group (`dialer-proxy` /
  `detour`; Surge `underlying-proxy`, Loon Chain, Quantumult X
  `via-server`).
- **True chain; no public NAT64.** Chain traffic travels
  entry -> exit the whole way; IPv4 destinations never
  bypass the entry hop. The output injects no public
  DNS64/NAT64 segment: a pure-IPv6 exit reaches IPv4-only
  destinations only through its own NAT64, and the node's
  own NAT64 fields (`dns`, `remote-dns-resolve`, a
  `64:ff9b::/96` entry in `allowed-ips` / `allowed_ips`,
  ...) are preserved exactly as provided. Without an
  exit-side NAT64 of its own, IPv4 through a pure-IPv6
  exit simply does not connect -- fail-closed, never a
  fallback to the entry hop. Literal IPv4 address
  destinations are likewise unreachable through a
  pure-IPv6 exit.
- **Loon / V2Ray chain boundaries.** Loon is a true chain only
  while the `⛓ 链式代理` Chain policy is selected; selecting
  链式落地 or an exit node on its own bypasses the entry hop
  and connects straight to the exit. V2Ray share links have
  no chaining concept at all: a chain request for V2Ray
  degrades to the exit tier's plain link set, with the entry
  hop dropped.
- Quantumult X has no WireGuard/MASQUE syntax; such nodes are
  skipped there (with a comment in the output) rather than
  emitted as broken lines.

## How it works

Everything runs in a single Worker. KV is the baseline store;
R2 and D1 form an optional advanced tier that the Worker uses
automatically when the bindings exist (see the next section):

| Concern | Implementation |
|---|---|
| Short-link records | D1 `links` table when bound, else KV keys `link:<code>` |
| Content dedupe | D1 hash lookup (same inputs → same code), else KV keys `idx:<sha256>` |
| Rule mirror | R2 objects when bound, else KV keys `rule:<dst>`; served at `GET /rules/<path>` |
| Refresh state | KV key `meta:rules_status`, plus a D1 `refresh_log` row when bound |
| Rule refresh | Cron Trigger `35 20 * * *` UTC + `POST /admin/refresh` |
| Config skeletons | Bundled in `src/`; `__PUBLIC_ORIGIN__` is replaced per request with the request's own origin |

## Advanced storage: R2 + D1

Fresh one-click and `deploy.sh` deployments start on this tier
automatically; nothing to configure. What each service holds:

- **R2 — the rule mirror.** Object storage is the natural home
  for the 113 mirrored files (82 rule files including a
  ~16.5 MB `geoip.dat`, plus 31 group icons): no KV
  25 MB value ceiling to grow into, and reads/writes stop
  counting against the KV quotas. R2's free tier (10 GB storage,
  egress free) covers the mirror many times over.
- **D1 — the link store.** Short-link records are structured
  data: a `links` table (code, kind, target, inputs, content
  hash, creation time) makes dedupe a single indexed lookup,
  counts every served fetch in a `hits` column (visible in the
  `GET /api/link/<code>` JSON), and a `refresh_log` table keeps
  an audit history of rule refreshes. The schema is created
  lazily by the Worker on first use — no migration step.
  D1's free tier (5M row reads / 100k row writes per day) is far
  beyond a personal converter's traffic.

Compatibility is deliberate: the bindings are optional. A
KV-only deployment (an older install, or the bindings removed)
keeps working exactly as before, reads fall back D1 → KV and
R2 → KV, rule files mirrored into KV before the R2 tier was
enabled keep serving, and a D1 failure on any single call falls
back to KV for that call. Enabling the tier on an existing
deployment only takes binding the bucket/database — links
created afterwards live in D1, and the next rule refresh lands
the mirror in R2.

Endpoints: `GET /` (page), `GET /chain`, `GET /conv`, `GET /sub`,
`GET /version`, `POST /shorten`, `GET /c|m|s/<code>`,
`GET /rules/<path>`, `GET /api/link/<code>` (returns the stored
record as JSON for the page's restore box; the code is the bearer
credential for its record), `POST /admin/refresh`.

Generated chain configs were verified deep-equal (parsed
JSON/YAML) against the reference Python implementation's outputs
for the same inputs. The full implementation spec lives in the
sibling VPS repository:
<https://github.com/dukangalex/subscription-chain-converter>

## Free-tier feasibility

KV free tier: 1 GB storage, 100k reads/day, 1k writes/day. On a
KV-only deployment one full rule refresh writes ~113 keys (113
files + status), well under a tenth of the daily write budget;
the largest single value, `clash/geoip.dat` at about 16.5 MB,
fits under the 25 MB KV value limit, and the whole mirror is
well under 1 GB. On the advanced tier the mirror lives in R2
instead (10 GB free storage, no egress fees), so refreshes cost
a single KV write for the status key, and D1 absorbs the link
traffic (5M row reads / 100k row writes per day free).

One caveat: the Workers **free plan allows 50 subrequests per
invocation**, while a full refresh fetches 113 files. On the free
plan a single refresh run therefore fills the mirror
incrementally — entries that fail keep their previous copy and
later runs (cron or manual) top them up. For a guaranteed
one-shot refresh, the Workers Paid plan raises the subrequest
limit. Everything else (generation, short links, rule serving)
fits comfortably in the free tier.

## Differences and limits

- **All six formats are built natively** (clash, sing-box,
  v2ray, surge, loon, quanx) — no external converter is involved.
  A `/sub` target outside those six can optionally be proxied to
  your own external subconverter by setting the
  `EXTERNAL_SUBCONVERTER_URL` variable; unset, those requests
  return 501. The variable is deliberately not predeclared, so
  the one-click deploy never asks for it.
- **No script fallback.** If the built-in builder cannot build a
  config, the request fails with 502 instead of degrading to a
  secondary path.
- **YAML formatting** comes from js-yaml; line folding/quoting can
  differ cosmetically from other generators. Parsed content is
  what was verified equal.
- **KV is eventually consistent**: a freshly created short link
  is normally readable immediately, but propagation can lag
  briefly in some regions.
- **DNS is dual-stack (IPv4+IPv6)**: clash domestic resolvers
  (AliDNS / DNSPod, v4+v6 DoH endpoints) are tagged `#DIRECT`,
  overseas resolvers (Cloudflare / Google, v4+v6) ride the main
  selector, with no fallback; sing-box runs `prefer_ipv4` with a
  fake-ip `inet6_range` and a dedicated `dns-cn6` server for
  CN AAAA queries. IPv6 destinations are routed normally, not
  rejected. The ECH-dedicated `ech-dns` bootstrap stays IPv4.
- **ECH**: for ECH-carrying entries, the ECHConfigList is fetched
  from AliDNS DoH at generation time and inlined (PEM label
  `ECH CONFIGS`), with a dedicated `ech-dns` route as fallback.
- **First-run bootstrap**: `POST /admin/refresh` accepts a
  tokenless call only while the mirror has never been refreshed.
  The refresh downloads only the bundled manifest's official
  URLs; after the first success the token is always required.
- **Update prompt**: the page fetches this repository's
  `VERSION` file and compares it with the version built into
  the page, showing a notice only when a newer release exists.
  The check result is cached in the browser for 24 hours (no
  repeat fetch inside that window), and the notice can be
  dismissed — a dismissed version stays hidden.
- **No embedded external UI**: generated clash configs carry
  no `external-ui` / `external-ui-url` (the former zashboard
  download was removed), and group icons are served from your
  own deployment's mirror (`/rules/icons/…`), so a generated
  config never points clients at a third-party download.

## Data flow

Short-link records — including the original subscription URLs
with their tokens — are stored only in **your own** Cloudflare KV
namespace. Generation runs on Cloudflare's edge; subscription
sources, official rule files and ECH lookups are fetched from
Cloudflare egress IPs. Clients pull configs and rule files from
your Worker domain. Nothing is sent to any third-party converter,
and request URLs are not written to any log by the Worker.

## Files

```
package.json          name, js-yaml + wrangler + esbuild pins, scripts (incl. Pages build/deploy)
wrangler.toml         worker config (KV + R2 + D1 bindings, cron, vars)
deploy.sh             one-command deploy + smoke test
src/worker.js         the Worker (page, ingestion, builders, KV, HTTP)
src/skeleton_clash.json    config skeleton (groups, rules, DNS)
src/skeleton_singbox.json  config skeleton
src/rules_manifest.json    the 113 mirrored sources (82 rule files + 31 icons)
test/smoke.mjs        stubbed-KV/fetch test harness: node test/smoke.mjs
```

## Acknowledgments

This project stands on the following third-party work:

- **Rule data** — the rule files mirrored daily come from the
  official sources only:
  [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat)
  for mihomo, and SagerNet's
  [sing-geosite](https://github.com/SagerNet/sing-geosite) and
  [sing-geoip](https://github.com/SagerNet/sing-geoip) for
  sing-box. The mirror exists so a deployment serves these files
  from its own storage, unchanged.
- **MaxMind GeoLite2** — the mirrored `GeoLite2-ASN.mmdb`
  ASN database is MaxMind's GeoLite2 data (via the MetaCubeX
  mirror above); GeoLite2 is a trademark of MaxMind, Inc.
- **HiClash icons** — 29 of the group icons mirrored under
  `icons/` come from the
  [HiClash](https://github.com/dukangalex/HiClash) icon set
  (`assets-v1`); they are re-served from your own deployment
  unchanged.
- **Simple Icons** — the Claude and GitHub group icons
  (`assets/icons/Claude.svg`, `assets/icons/GitHub.svg`) are
  built from the Claude and GitHub glyphs in
  [Simple Icons](https://simpleicons.org/) (CC0 1.0). Claude
  is a trademark of Anthropic and GitHub is a trademark of
  GitHub, Inc.; the marks belong to their respective owners
  and are used only to label the corresponding proxy groups.
- **js-yaml** ([nodeca/js-yaml](https://github.com/nodeca/js-yaml))
  — the only runtime dependency, used for YAML parsing and
  generation.
- **Format references** — the native Surge, Loon and Quantumult X
  renderers were written against the generators of
  [subconverter](https://github.com/tindy2013/subconverter) and
  the clients' own documentation and sample configs (the Surge
  manual, the Loon sample configs, Quantumult X `sample.conf`).
  The output formats themselves belong to the mihomo and sing-box
  projects and their client ecosystems.
- **Deployment form** — the presentation of this edition (the
  Worker project at the repo root, the one-click deploy button,
  the quick-start layout) follows the shape popularized by
  [sublink-worker](https://github.com/7Sageer/sublink-worker).
- **AliDNS DoH** — queried at generation time to resolve ECH
  configurations.
- **Build tooling** — wrangler and esbuild are used to bundle
  and deploy; they are development tools and ship no code inside
  the Worker.

Everything else — the builders, the chain assembly, the short
links, the page — is original to this project.

