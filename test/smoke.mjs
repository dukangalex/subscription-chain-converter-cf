// Smoke test for the Cloudflare Workers variant. No wrangler needed:
// a Map-based KV stub and a stubbed global fetch stand in for KV, the
// subscription endpoints and the AliDNS DoH ECH lookup.
//
//   npm install   (once, for js-yaml)
//   node test/smoke.mjs
// WORKER_PATH can point at the bundled Pages artifact
// (../dist-pages/_worker.js) to smoke-test exactly what Pages
// would run; it defaults to the source module.
const worker = (await import(
  process.env.WORKER_PATH || "../src/worker.js")).default;
import manifest from "../src/rules_manifest.json" with { type: "json" };
import skeletonClash from "../src/skeleton_clash.json" with { type: "json" };

// ------------------------------------------------------------- KV stub
class KVStub {
  constructor() {
    this.map = new Map();
  }
  _bytes(v) {
    if (typeof v === "string") return new TextEncoder().encode(v);
    if (v instanceof ArrayBuffer) return new Uint8Array(v);
    if (ArrayBuffer.isView(v)) {
      return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    }
    return v;
  }
  async get(key, opt) {
    if (!this.map.has(key)) return null;
    const raw = this.map.get(key);
    const type = typeof opt === "string" ? opt : (opt && opt.type) || "text";
    if (type === "json") {
      return JSON.parse(new TextDecoder().decode(this._bytes(raw)));
    }
    if (type === "arrayBuffer") {
      const b = this._bytes(raw);
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    }
    return typeof raw === "string"
      ? raw : new TextDecoder().decode(this._bytes(raw));
  }
  async put(key, value) {
    this.map.set(key, value);
  }
  async delete(key) {
    this.map.delete(key);
  }
}

// ------------------------------------------------------------- D1 stub
// In-memory emulation of exactly the statements src/worker.js issues.
class D1Stub {
  constructor() {
    this.links = new Map();
    this.refreshLog = [];
  }
  prepare(sql) {
    const db = this;
    let args = [];
    const stmt = {
      bind(...a) { args = a; return stmt; },
      async run() { db._run(sql, args); return { success: true }; },
      async first() { return db._first(sql, args); },
      async all() { return { results: [] }; },
    };
    return stmt;
  }
  _run(sql, a) {
    if (sql.startsWith("CREATE") || sql.startsWith("ALTER")) return;
    if (sql.includes("INSERT INTO links")) {
      const [code, kind, target, url, entry, exit, hash, created_at,
        name, traffic, used, expire, xpacket] = a;
      this.links.set(code, {
        code, kind, target, url, entry, exit, hash, created_at,
        name, traffic, used, expire, xpacket, hits: 0,
      });
      return;
    }
    if (sql.includes("UPDATE links SET kind")) {
      const [kind, target, url, entry, exit, hash,
        name, traffic, used, expire, xpacket, code] = a;
      const row = this.links.get(code);
      if (row) Object.assign(row, {
        kind, target, url, entry, exit, hash,
        name, traffic, used, expire, xpacket,
      });
      return;
    }
    const setOne = sql.match(
      /^UPDATE links SET (name|traffic|used|expire|xpacket) = \?/);
    if (setOne) {
      const row = this.links.get(a[1]);
      if (row) row[setOne[1]] = a[0];
      return;
    }
    if (sql.includes("UPDATE links SET hits")) {
      const row = this.links.get(a[0]);
      if (row) row.hits++;
      return;
    }
    if (sql.includes("INSERT INTO refresh_log")) {
      this.refreshLog.push({ time: a[0], ok: a[1], failed: a[2] });
      return;
    }
    throw new Error("D1Stub: unhandled SQL: " + sql.slice(0, 60));
  }
  _first(sql, a) {
    if (sql.includes("SELECT code FROM links WHERE hash")) {
      for (const row of this.links.values()) {
        if (row.hash === a[0]) return { code: row.code };
      }
      return null;
    }
    if (sql.includes("WHERE code = ?")) {
      const row = this.links.get(a[0]);
      return row ? { ...row } : null;
    }
    throw new Error("D1Stub: unhandled query: " + sql.slice(0, 60));
  }
}

// ------------------------------------------------------------- R2 stub
class R2Stub {
  constructor() {
    this.map = new Map();
  }
  async put(key, value) {
    const b = value instanceof Uint8Array
      ? value : new Uint8Array(value);
    this.map.set(key, b.slice());
  }
  async get(key) {
    if (!this.map.has(key)) return null;
    const b = this.map.get(key);
    return {
      arrayBuffer: async () =>
        b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
    };
  }
}

// ---------------------------------------------------------- fetch stub
const svgBytes = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">' +
  '<rect width="16" height="16" fill="#000"/></svg>');
const binBytes = new Uint8Array(256);
for (let i = 0; i < 256; i++) binBytes[i] = (i * 37) % 251;
// Near-empty .srs rule sets are tiny but carry the SRS magic.
const srsBytes = new Uint8Array(62);
srsBytes.set([0x53, 0x52, 0x53, 0x01]);
for (let i = 4; i < 62; i++) srsBytes[i] = (i * 37) % 251;
const srcSet = new Map(manifest.map((e) => [e.src, e.dst]));

globalThis.fetch = async (url) => {
  const u = String(url);
  if (u.startsWith("https://cf.test/admin/refresh")) {
    // Refresh-slice continuation self-call: dispatch back into the
    // worker, like a real deployment's public origin would. The
    // nonce identifies which test env's run is being continued
    // (production has exactly one env per worker).
    const cont = new URL(u).searchParams.get("cont");
    let target = env;
    if (cont && globalThis.__refreshEnvs) {
      for (const e of globalThis.__refreshEnvs) {
        try {
          const run = JSON.parse(
            (await e.KV.get("meta:refresh_run")) || "null");
          if (run && run.nonce === cont) { target = e; break; }
        } catch {}
      }
    }
    return worker.fetch(new Request(u, { method: "POST" }), target, ctx);
  }
  if (u.startsWith("https://sub.test/plan")) {
    // Source subscription carrying its own usage counters: the
    // converter must relay them on the converted subscription.
    const body = Buffer.from(
      "ss://YWVzLTI1Ni1nY206cHc@jp1.example.com:8388#JP01", "utf8"
    ).toString("base64");
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain",
        "subscription-userinfo":
          "upload=1000; download=2000; total=100000000000; " +
          "expire=1893456000",
      },
    });
  }
  if (u.startsWith("https://dns.alidns.com/resolve")) {
    // Canned DNS HTTPS answer in the shape _fetch_ech_config parses.
    return Response.json({
      Answer: [{
        name: "example.com", type: 65, TTL: 56,
        data: 'alpn="h2,h3" ech="QUJDREVGR0hJSktMTU5PUA=="',
      }],
    });
  }
  if (srcSet.has(u)) {
    const dst = srcSet.get(u);
    const bytes = dst.endsWith(".svg") ? svgBytes
      : dst.endsWith(".srs") ? srsBytes : binBytes;
    return new Response(bytes, {
      status: 200,
      headers: { "Content-Type": "application/octet-stream" },
    });
  }
  return new Response("not found (fetch stub)", { status: 404 });
};

// -------------------------------------------------------------- harness
const env = {
  KV: new KVStub(),
  REFRESH_TOKEN: "test-token",
  EXTERNAL_SUBCONVERTER_URL: "",
};
const ctx = { waitUntil() {} };
const BASE = "https://cf.test";
globalThis.__refreshEnvs = [env];

let failures = 0;
function check(name, cond, extra = "") {
  if (cond) {
    console.log(`PASS ${name}`);
  } else {
    failures++;
    console.log(`FAIL ${name}${extra ? " — " + extra : ""}`);
  }
}

async function call(path, opts = {}) {
  return worker.fetch(new Request(BASE + path, opts), env, ctx);
}

const ENTRY =
  "vless://00000000-0000-0000-0000-000000000000@entry.example.com:443?security=none#entry-node";
const EXIT =
  "vless://11111111-1111-1111-1111-111111111111@exit.example.com:443?security=none#exit-node";
const ENTRY2 =
  "vless://22222222-2222-2222-2222-222222222222@entry2.example.com:443?security=none#entry2-node";

function shorten(body) {
  return call("/shorten", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

// (e, part 1) a mirrored rule file is 404 before any refresh
{
  const r = await call("/rules/clash/private.mrs");
  check("rules 404 before refresh", r.status === 404, `got ${r.status}`);
}

// (a) shorten a chain, then fetch it as sing-box
let code = null;
{
  const r = await shorten({ target: "singbox", entry: ENTRY, exit: EXIT });
  const text = await r.text();
  check("shorten returns 200", r.status === 200, `got ${r.status}: ${text}`);
  code = text.split("/").pop();
  check("shorten returns /s/<10-char code>",
    text.startsWith(BASE + "/s/") && code.length === 10, text);
  const g = await call("/s/" + code);
  const body = await g.text();
  check("/s/<code> returns 200", g.status === 200, `got ${g.status}`);
  check("sing-box chain contains detour", body.includes('"detour"'));
  check("sing-box chain has entry group", body.includes("链式入口"));
  check("sing-box chain has exit group", body.includes("链式落地"));
  check("sing-box chain exit detours via entry group",
    body.includes('"detour": "链式入口"'));
  const sbTags = (JSON.parse(body).outbounds || []).map((o) => o.tag);
  check("sing-box chain group order default/landing/entry",
    JSON.stringify(sbTags.slice(0, 5)) === JSON.stringify(
      ["默认代理", "链式落地", "链式落地-自动选择",
       "链式入口", "链式入口-自动选择"]),
    sbTags.slice(0, 8).join(" | "));
  check("rule URLs use the request origin",
    body.includes(BASE + "/rules/"));
}

// (b) the same code as clash/mihomo
{
  const g = await call("/m/" + code);
  const body = await g.text();
  check("/m/<code> returns 200", g.status === 200, `got ${g.status}`);
  check("clash chain contains dialer-proxy",
    body.includes("dialer-proxy"));
  check("clash content type is yaml",
    (g.headers.get("Content-Type") || "").includes("text/yaml"));
}

// (b2) chain sources that are full configs: their built-in direct
// proxies are configuration artifacts, never pool members
{
  const cfgWithDirect = (host, name) => [
    "proxies:",
    `  - {name: ${name}, type: vless, server: ${host}, port: 443, uuid: 00000000-0000-0000-0000-000000000000}`,
    "  - {name: '直连双栈', type: direct, udp: true}",
  ].join("\n");
  const r = await shorten({
    target: "clash",
    entry: cfgWithDirect("entry2.example.com", "cfg-entry"),
    exit: cfgWithDirect("exit2.example.com", "cfg-exit"),
  });
  check("chain from configs shortens", r.status === 200, `got ${r.status}`);
  const c2 = (await r.text()).split("/").pop();
  const body = await (await call("/m/" + c2)).text();
  check("no direct proxy in chain pools (clash)",
    !body.includes("直连双栈") &&
    body.includes("cfg-entry") && body.includes("cfg-exit"));
  const sb = await (await call("/s/" + c2)).text();
  check("no direct proxy in sing-box chain pools",
    !sb.includes("直连双栈") &&
    sb.includes('"tag": "cfg-entry"') && sb.includes('"tag": "⛓/ cfg-exit"'));
}

// (b3) chain alignment with AngelaMihomo: original node names
// (cross-pool collision suffixed), entry-side region groups
// defaulting to their auto subgroup, every functional group
// offering chain / region / default landing points, entry-side
// pools, no load-balance in policy groups; exit node names
// carry the APP chain marker ⛓/ (2026-12-14).
{
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const node = (uuid, host, name) =>
    `vless://${uuid}@${host}:443?security=none#` +
    encodeURIComponent(name);
  const entry = [
    node("aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa", "jp1.example.com",
      "🇯🇵 日本 tokyo-1"),
    node("bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb", "jp2.example.com",
      "🇯🇵 日本 tokyo-2"),
  ].join("|");
  const exit = [
    node("cccccccc-cccc-cccc-cccc-cccccccccccc", "jp3.example.com",
      "🇯🇵 日本 tokyo-1"),
    node("dddddddd-dddd-dddd-dddd-dddddddddd", "us1.example.com",
      "🇺🇸 美国 us-1"),
  ].join("|");
  const r = await shorten({ target: "clash", entry, exit });
  const c3 = (await r.text()).split("/").pop();
  const body = await (await call("/m/" + c3)).text();
  const doc = yamlLoad(body);
  const groups = doc["proxy-groups"] || [];
  const byName = Object.fromEntries(groups.map((x) => [x.name, x]));
  const proxyNames = (doc.proxies || []).map((x) => String(x.name));
  check("chain clash entry names original, exits carry ⛓/ marker",
    proxyNames.includes("🇯🇵 日本 tokyo-1") &&
    proxyNames.includes("⛓/ 🇯🇵 日本 tokyo-1") &&
    proxyNames.includes("⛓/ 🇺🇸 美国 us-1"), proxyNames.join(" | "));
  check("chain clash node names have no entry/exit prefix",
    !proxyNames.some((n) => /(^|\s)(入口|出口)-/.test(n)),
    proxyNames.join(" | "));
  check("chain clash has JP region pair at the end",
    groups[groups.length - 3]?.name === "日本-自动选择" &&
    groups[groups.length - 2]?.name === "日本" &&
    groups[groups.length - 1]?.name === "日本-负载均衡" &&
    byName["日本-自动选择"]?.type === "url-test" &&
    byName["日本-自动选择"]?.hidden === true &&
    byName["日本-自动选择"]?.interval === 180 &&
    byName["日本-自动选择"]?.tolerance === 200 &&
    byName["日本-自动选择"]?.["empty-fallback"] === "REJECT");
  check("chain clash JP select = auto/nodes/balance, no chain",
    JSON.stringify(byName["日本"]?.proxies) === JSON.stringify(
      ["日本-自动选择", "🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2",
       "日本-负载均衡"]) &&
    !byName["日本"]?.proxies?.includes("链式落地"),
    JSON.stringify(byName["日本"]?.proxies));
  check("chain clash JP balance subgroup hidden, auto params",
    byName["日本-负载均衡"]?.type === "load-balance" &&
    byName["日本-负载均衡"]?.hidden === true &&
    byName["日本-负载均衡"]?.interval === 180 &&
    byName["日本-负载均衡"]?.tolerance === 200 &&
    JSON.stringify(byName["日本-负载均衡"]?.proxies) ===
      JSON.stringify(["🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2"]),
    JSON.stringify(byName["日本-负载均衡"]));
  check("chain clash default = chain/auto/region only",
    JSON.stringify(byName["默认代理"]?.proxies) === JSON.stringify(
      ["链式落地", "自动选择", "日本"]) &&
    !["故障转移", "负载均衡", "手动选择"].some((n) =>
      byName["默认代理"]?.proxies?.includes(n)),
    JSON.stringify(byName["默认代理"]?.proxies));
  check("chain clash policy = default/auto/region/chain-last",
    JSON.stringify(byName["GitHub"]?.proxies) === JSON.stringify(
      ["默认代理", "自动选择", "日本", "链式落地"]) &&
    byName["GitHub"]?.proxies?.at(-1) === "链式落地" &&
    ["Claude", "AI", "EHentai", "TikTok", "Crypto"].every((n) =>
      byName[n]?.["default-selected"] === "默认代理"),
    JSON.stringify(byName["GitHub"]?.proxies));
  check("chain clash every policy group defaults 默认代理, chain kept",
    groups.filter((g) => g.name !== "默认代理" &&
      (g.proxies || []).includes("默认代理") &&
      (g.proxies || []).includes("链式落地"))
      .every((g) => g.proxies[0] === "默认代理" &&
        g["default-selected"] === "默认代理") &&
    groups.filter((g) => (g.proxies || []).includes("链式落地") &&
      (g.proxies || []).includes("默认代理")).length >= 20,
    JSON.stringify(groups.filter((g) =>
      (g.proxies || []).includes("链式落地"))
      .map((g) => [g.name, g["default-selected"]])));
  check("chain clash has no manual/fallback/balance top groups",
    !byName["手动选择"] && !byName["故障转移"] &&
    !byName["负载均衡"] &&
    groups.every((g) => !(g.proxies || []).some((m) =>
      ["手动选择", "故障转移", "负载均衡"].includes(m))));
  check("chain clash auto pool is entry-side, skeleton params, hidden",
    JSON.stringify(byName["自动选择"]?.proxies) === JSON.stringify(
      ["🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2"]) &&
    byName["自动选择"]?.interval === 600 &&
    byName["自动选择"]?.tolerance === 200 &&
    byName["自动选择"]?.hidden === true);
  check("chain clash entry group visible, auto subgroup hidden, order",
    byName["链式入口"]?.type === "select" &&
    byName["链式入口"]?.hidden !== true &&
    byName["链式入口"]?.proxies?.[0] === "链式入口-自动选择" &&
    byName["链式入口-自动选择"]?.hidden === true &&
    JSON.stringify(groups.slice(0, 5).map((g) => g.name)) ===
      JSON.stringify(["默认代理", "链式落地", "链式落地-自动选择",
        "链式入口", "链式入口-自动选择"]),
    JSON.stringify(byName["链式入口"]));
  check("chain clash GLOBAL offers default/chain/region pair",
    byName["GLOBAL"]?.proxies?.includes("默认代理") &&
    byName["GLOBAL"]?.proxies?.includes("链式落地") &&
    byName["GLOBAL"]?.proxies?.includes("日本") &&
    byName["GLOBAL"]?.proxies?.includes("日本-自动选择"));
  check("chain clash catch-all = default/region/chain-last",
    JSON.stringify(byName["漏网之鱼"]?.proxies) === JSON.stringify(
      ["默认代理", "日本", "链式落地"]),
    JSON.stringify(byName["漏网之鱼"]?.proxies));
  check("chain clash remote = skeleton, DIRECT default, no inject",
    JSON.stringify(byName["远控工具"]?.proxies) === JSON.stringify(
      ["默认代理", "DIRECT", "REJECT-DROP"]) &&
    byName["远控工具"]?.["default-selected"] === "DIRECT" &&
    !byName["AdBlock"]?.proxies?.includes("日本") &&
    !byName["直连"]?.proxies?.includes("日本"),
    JSON.stringify(byName["远控工具"]));
  check("chain clash group names carry no chain glyph",
    !groups.some((g) => String(g.name).startsWith("⛓")) &&
    !!byName["链式落地-自动选择"] && !!byName["自动选择"]);
  const sbBody = await (await call("/s/" + c3)).text();
  const sbDoc = JSON.parse(sbBody);
  const tags = Object.fromEntries(
    (sbDoc.outbounds || []).map((o) => [o.tag, o]));
  check("chain sing-box JP selector = auto/nodes, no chain/balance",
    tags["日本"]?.default === "日本-自动选择" &&
    JSON.stringify(tags["日本"]?.outbounds) === JSON.stringify(
      ["日本-自动选择", "🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2"]) &&
    !tags["日本-负载均衡"] &&
    tags["日本-自动选择"]?.interval === "180s" &&
    tags["日本-自动选择"]?.tolerance === 200,
    JSON.stringify(tags["日本"]));
  check("chain sing-box default = chain/auto/region",
    JSON.stringify(tags["默认代理"]?.outbounds) === JSON.stringify(
      ["链式落地", "自动选择", "日本"]) &&
    tags["默认代理"]?.default === "链式落地",
    JSON.stringify(tags["默认代理"]));
  check("chain sing-box policy = default/auto/region/chain-last",
    JSON.stringify(tags["YouTube"]?.outbounds) === JSON.stringify(
      ["默认代理", "自动选择", "日本", "链式落地"]) &&
    tags["YouTube"]?.outbounds?.at(-1) === "链式落地",
    JSON.stringify(tags["YouTube"]?.outbounds));
  check("chain sing-box every policy selector defaults 默认代理",
    (sbDoc.outbounds || []).filter((o) => o.tag !== "默认代理" &&
      (o.outbounds || []).includes("默认代理") &&
      (o.outbounds || []).includes("链式落地"))
      .every((o) => o.outbounds[0] === "默认代理" &&
        o.default === "默认代理") &&
    tags["漏网之鱼"]?.default === "默认代理" &&
    tags["AdBlock"]?.default === "REJECT" &&
    tags["直连"]?.default === "direct");
  check("chain sing-box has no manual/fallback/balance top groups",
    !tags["手动选择"] && !tags["故障转移"] && !tags["负载均衡"] &&
    (sbDoc.outbounds || []).every((o) => !(o.outbounds || []).some(
      (m) => ["手动选择", "故障转移", "负载均衡"].includes(m))));
  check("chain sing-box catch-all = default/direct/region/chain",
    JSON.stringify(tags["漏网之鱼"]?.outbounds) === JSON.stringify(
      ["默认代理", "直连", "日本", "链式落地"]),
    JSON.stringify(tags["漏网之鱼"]?.outbounds));
  check("chain sing-box remote = skeleton, 直连 default",
    JSON.stringify(tags["远控工具"]?.outbounds) === JSON.stringify(
      ["直连", "direct", "默认代理", "REJECT"]) &&
    tags["远控工具"]?.default === "直连",
    JSON.stringify(tags["远控工具"]));
  check("chain sing-box auto pool is entry-side, skeleton params",
    JSON.stringify(tags["自动选择"]?.outbounds) === JSON.stringify(
      ["🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2"]) &&
    tags["自动选择"]?.interval === "10m" &&
    tags["自动选择"]?.tolerance === 200);
  check("chain sing-box entry tags original, exits carry ⛓/ marker",
    !!tags["🇯🇵 日本 tokyo-1"] && !!tags["⛓/ 🇯🇵 日本 tokyo-1"] &&
    !(sbDoc.outbounds || []).some((o) =>
      /(^|\s)(入口|出口)-/.test(String(o.tag || ""))));
}

// (c) identical content dedupes to the same code
{
  const r = await shorten({ target: "clash", entry: ENTRY, exit: EXIT });
  const text = await r.text();
  check("same content returns the same code",
    text.split("/").pop() === code, text);
}

// usage relay: a source subscription's own subscription-userinfo
// counters are re-served on the converted subscription; a manual
// traffic value overrides only the total
{
  const sub = encodeURIComponent("https://sub.test/plan");
  const r = await call(`/conv?target=clash&url=${sub}`);
  check("usage relay status 200", r.status === 200, `got ${r.status}`);
  check("usage relay header",
    r.headers.get("subscription-userinfo") ===
      "upload=1000; download=2000; total=100000000000; " +
      "expire=1893456000",
    String(r.headers.get("subscription-userinfo")));
  const r2 = await call(`/conv?target=clash&traffic=50G&url=${sub}`);
  check("usage relay manual total override",
    r2.headers.get("subscription-userinfo") ===
      "upload=1000; download=2000; total=50000000000; " +
      "expire=1893456000",
    String(r2.headers.get("subscription-userinfo")));
}

// manual used amount: hand-filled used is served as the download
// counter when the source reports no usage of its own, and a
// regenerate with a new used value updates the stored record
{
  const linkNodes =
    "ss://YWVzLTI1Ni1nY206cHc@jp1.example.com:8388#JP01";
  const r = await shorten({ target: "clash", url: linkNodes,
    traffic: "100G", used: "20G" });
  const code = (await r.text()).split("/").pop();
  const g = await call("/m/" + code);
  check("manual used header",
    g.headers.get("subscription-userinfo") ===
      "upload=0; download=20000000000; total=100000000000",
    String(g.headers.get("subscription-userinfo")));
  const r2 = await shorten({ target: "clash", url: linkNodes,
    traffic: "100G", used: "30G" });
  const code2 = (await r2.text()).split("/").pop();
  check("manual used update reuses code", code2 === code,
    `${code2} vs ${code}`);
  const g2 = await call("/m/" + code);
  check("manual used updated header",
    g2.headers.get("subscription-userinfo") ===
      "upload=0; download=30000000000; total=100000000000",
    String(g2.headers.get("subscription-userinfo")));
  const r3 = await shorten({ target: "clash", url: linkNodes,
    traffic: "100G", used: "30G", expire: "2027-01-01" });
  const code3 = (await r3.text()).split("/").pop();
  check("manual expire reuses code", code3 === code,
    `${code3} vs ${code}`);
  const g3 = await call("/m/" + code);
  check("manual expire header",
    g3.headers.get("subscription-userinfo") ===
      "upload=0; download=30000000000; total=100000000000; " +
      "expire=1798819199",
    String(g3.headers.get("subscription-userinfo")));
}

// (d) custom code: first come first served, conflict is a 409
{
  const r1 = await shorten({
    target: "singbox", entry: ENTRY, exit: EXIT, code: "my-chain-01",
  });
  check("custom code accepted", r1.status === 200, `got ${r1.status}`);
  const r2 = await shorten({
    target: "singbox", entry: ENTRY2, exit: EXIT, code: "my-chain-01",
  });
  check("custom code conflict returns 409",
    r2.status === 409, `got ${r2.status}`);
}

// (d2) with explicit consent (force), a taken custom code is
// overwritten in place: same code, new payload
{
  const r3 = await shorten({
    target: "singbox", entry: ENTRY2, exit: EXIT, code: "my-chain-01",
    force: true,
  });
  check("force overwrite returns 200", r3.status === 200,
    `got ${r3.status}`);
  const rec = await (await call("/api/link/my-chain-01")).json();
  check("force overwrite replaced the payload",
    rec.entry === ENTRY2, JSON.stringify(rec).slice(0, 200));
  const r4 = await shorten({
    target: "singbox", entry: ENTRY, exit: EXIT, code: "my-chain-02",
    force: true,
  });
  check("force on a free code just creates it", r4.status === 200,
    `got ${r4.status}`);
}

// (e, part 2) first-run bootstrap refresh needs no token; once the
// mirror exists, a wrong token is refused and the right one works
{
  const boot = await call("/admin/refresh", { method: "POST" });
  const status = await boot.json();
  check("bootstrap refresh without token returns 200",
    boot.status === 200, `got ${boot.status}`);
  const bad = await call("/admin/refresh", {
    method: "POST",
    headers: { Authorization: "Bearer wrong-token" },
  });
  check("refresh with wrong token returns 401 after bootstrap",
    bad.status === 401, `got ${bad.status}`);
  const r = await call("/admin/refresh", {
    method: "POST",
    headers: { Authorization: "Bearer test-token" },
  });
  check("refresh with token returns 200", r.status === 200,
    `got ${r.status}`);
  check("refresh ok count equals manifest size",
    status.ok === manifest.length, JSON.stringify(status).slice(0, 200));
  check("refresh failed list is empty",
    Array.isArray(status.failed) && status.failed.length === 0);
  const g = await call("/rules/clash/private.mrs");
  check("rules 200 after refresh", g.status === 200, `got ${g.status}`);
  check("binary content type",
    (g.headers.get("Content-Type") || "").includes("application/octet-stream"));
}

// (f) saved-config restore endpoint + page affordances
{
  const r = await call("/api/link/" + code);
  const j = await r.json();
  check("api/link returns the stored record",
    r.status === 200 && j.kind === "chain" && j.target === "singbox" &&
    j.entry === ENTRY && j.exit === EXIT,
    `got ${r.status}: ${JSON.stringify(j).slice(0, 200)}`);
  const miss = await call("/api/link/no-such-code");
  check("api/link unknown code returns 404",
    miss.status === 404, `got ${miss.status}`);
  const page = await (await call("/")).text();
  check("page wires restore + one-click import",
    page.includes("/api/link/") && page.includes("install-config") &&
    page.includes("import-remote-profile"));
}

// (g) advanced tier: D1 links + R2 rule mirror when bound
{
  const env2 = {
    KV: new KVStub(),
    DB: new D1Stub(),
    RULES: new R2Stub(),
    REFRESH_TOKEN: ["test", "token"].join("-"),
    EXTERNAL_SUBCONVERTER_URL: "",
  };
  globalThis.__refreshEnvs.push(env2);
  const pending = [];
  const ctx2 = { waitUntil(p) { pending.push(p); } };
  const call2 = (path, opts = {}) =>
    worker.fetch(new Request(BASE + path, opts), env2, ctx2);
  const shorten2 = (body) => call2("/shorten", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const r = await shorten2({ target: "singbox", entry: ENTRY, exit: EXIT });
  const text = await r.text();
  const code2 = text.split("/").pop();
  check("D1: shorten returns 200 + 10-char code",
    r.status === 200 && code2.length === 10, text);
  check("D1: record stored in D1, not KV",
    env2.DB.links.has(code2) && !(await env2.KV.get("link:" + code2)));
  const g = await call2("/s/" + code2);
  const gbody = await g.text();
  check("D1: /s/<code> serves the chain config",
    g.status === 200 && gbody.includes('"detour"'), `got ${g.status}`);
  await Promise.all(pending.splice(0));
  const api = await (await call2("/api/link/" + code2)).json();
  check("D1: api/link reports the counted hit",
    api.hits >= 1, JSON.stringify(api).slice(0, 200));
  const dup = await shorten2({ target: "clash", entry: ENTRY, exit: EXIT });
  check("D1: same content dedupes to the same code",
    (await dup.text()).split("/").pop() === code2);
  const c1 = await shorten2({
    target: "singbox", entry: ENTRY, exit: EXIT, code: "d1-chain-01",
  });
  check("D1: custom code accepted", c1.status === 200, `got ${c1.status}`);
  const c2 = await shorten2({
    target: "singbox", entry: ENTRY2, exit: EXIT, code: "d1-chain-01",
  });
  check("D1: custom code conflict returns 409",
    c2.status === 409, `got ${c2.status}`);
  const c3 = await shorten2({
    target: "singbox", entry: ENTRY2, exit: EXIT, code: "d1-chain-01",
    force: true,
  });
  check("D1: force overwrite returns 200", c3.status === 200,
    `got ${c3.status}`);
  const rec2 = await (await call2("/api/link/d1-chain-01")).json();
  check("D1: force overwrite replaced the payload",
    rec2.entry === ENTRY2, JSON.stringify(rec2).slice(0, 200));

  const before = await call2("/rules/clash/private.mrs");
  check("R2: rules 404 before refresh",
    before.status === 404, `got ${before.status}`);
  const boot = await call2("/admin/refresh", { method: "POST" });
  check("R2: bootstrap refresh returns 200",
    boot.status === 200, `got ${boot.status}`);
  check("R2: mirror object landed in R2",
    env2.RULES.map.has("clash/private.mrs"));
  check("D1: refresh was logged",
    env2.DB.refreshLog.length === 1 &&
    env2.DB.refreshLog[0].ok === manifest.length);
  const served = await call2("/rules/clash/private.mrs");
  check("R2: rules serve 200 after refresh",
    served.status === 200, `got ${served.status}`);
}

// (h) plain mode: full HiClash script design — no chain tier groups
// at all, info nodes filtered out, and region groups (select +
// "-自动选择" url-test pairs, regions lead 默认代理)
{
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const nodes = [
    "vless://33333333-3333-3333-3333-333333333333@jp1.example.com:443?security=none#" +
      encodeURIComponent("🇯🇵 日本 tokyo-1"),
    "vless://44444444-4444-4444-4444-444444444444@jp2.example.com:443?security=none#" +
      encodeURIComponent("🇯🇵 日本 tokyo-2"),
    "vless://55555555-5555-5555-5555-555555555555@sg1.example.com:443?security=none#" +
      encodeURIComponent("🇸🇬 新加坡 sg-1"),
    "vless://66666666-6666-6666-6666-666666666666@info.example.com:443?security=none#" +
      encodeURIComponent("剩余流量 120 GB"),
  ].join("|");
  const r = await shorten({ target: "clash", url: nodes });
  const text = await r.text();
  check("plain shorten returns 200", r.status === 200, `got ${r.status}: ${text}`);
  const pcode = text.split("/").pop();
  const g = await call("/m/" + pcode);
  const body = await g.text();
  check("plain clash has no chain-marked exit group", !body.includes("链式落地"));
  check("plain clash has no chain entry group", !body.includes("链式入口"));
  const doc = yamlLoad(body);
  const groups = doc["proxy-groups"] || [];
  const byName = Object.fromEntries(groups.map((x) => [x.name, x]));
  check("plain clash has no plain exit tier either", !byName["出口优选"]);
  check("plain clash has GitHub service group", !!byName["GitHub"]);
  check("plain clash info node filtered out",
    !(doc.proxies || []).some((p) => String(p.name).includes("剩余流量")));
  check("plain clash region auto uses script test params",
    byName["日本-自动选择"]?.url ===
      "https://www.apple.com/library/test/success.html" &&
    byName["日本-自动选择"]?.tolerance === 200);
  check("plain clash has JP region select", !!byName["日本"]);
  check("plain clash has JP auto group", !!byName["日本-自动选择"]);
  check("plain clash has SG region pair", !!byName["新加坡"] && !!byName["新加坡-自动选择"]);
  check("plain clash JP select = auto/nodes/balance subgroup",
    JSON.stringify(byName["日本"]?.proxies) === JSON.stringify(
      ["日本-自动选择", "🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2",
       "日本-负载均衡"]) &&
    byName["日本-负载均衡"]?.type === "load-balance" &&
    byName["日本-负载均衡"]?.hidden === true &&
    byName["日本-负载均衡"]?.interval === 600 &&
    byName["日本-负载均衡"]?.tolerance === 200 &&
    JSON.stringify(byName["日本-负载均衡"]?.proxies) ===
      JSON.stringify(["🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2"]),
    JSON.stringify(byName["日本"]?.proxies));
  check("plain clash region groups rank last in the list",
    groups[groups.length - 1]?.name === "新加坡-负载均衡" &&
    groups.findIndex((g) => g.name === "日本-自动选择") >
    groups.findIndex((g) => g.name === "直连"));
  check("plain clash global auto tolerance 200, 600/lazy kept",
    byName["自动选择"]?.tolerance === 200 &&
    byName["自动选择"]?.interval === 600 &&
    byName["自动选择"]?.lazy === true,
    JSON.stringify(byName["自动选择"]));
  check("plain clash default = auto/regions only",
    JSON.stringify(byName["默认代理"]?.proxies) === JSON.stringify(
      ["自动选择", "日本", "新加坡"]) &&
    !["故障转移", "负载均衡", "手动选择"].some((n) =>
      byName["默认代理"]?.proxies?.includes(n)),
    JSON.stringify(byName["默认代理"]?.proxies));
  check("plain clash info node proves no region", !byName["英国"]);
  check("plain clash has no manual/fallback/balance top groups",
    !byName["手动选择"] && !byName["故障转移"] &&
    !byName["负载均衡"] &&
    groups.every((g) => !(g.proxies || []).some((m) =>
      ["手动选择", "故障转移", "负载均衡"].includes(m))));
  check("plain clash policy = default/auto/regions",
    JSON.stringify(byName["GitHub"]?.proxies) === JSON.stringify(
      ["默认代理", "自动选择", "日本", "新加坡"]) &&
    // D3: no US region in this subscription, so the skeleton's
    // 美国 preselection is corrected to a real member.
    ["Claude", "AI", "EHentai"].every((n) =>
      byName[n]?.["default-selected"] === "默认代理") &&
    ["TikTok", "Crypto"].every((n) =>
      byName[n]?.["default-selected"] === "日本"),
    JSON.stringify(byName["GitHub"]?.proxies));
  check("plain clash catch-all = default/regions",
    JSON.stringify(byName["漏网之鱼"]?.proxies) === JSON.stringify(
      ["默认代理", "日本", "新加坡"]),
    JSON.stringify(byName["漏网之鱼"]?.proxies));
  check("plain clash remote = skeleton, DIRECT default, no inject",
    JSON.stringify(byName["远控工具"]?.proxies) === JSON.stringify(
      ["默认代理", "DIRECT", "REJECT-DROP"]) &&
    byName["远控工具"]?.["default-selected"] === "DIRECT",
    JSON.stringify(byName["远控工具"]));
  const r2 = await shorten({ target: "singbox", url: nodes });
  const scode = (await r2.text()).split("/").pop();
  const g2 = await call("/s/" + scode);
  const body2 = await g2.text();
  check("plain sing-box has no chain-marked exit group", !body2.includes("链式落地"));
  const doc2 = JSON.parse(body2);
  const tags = Object.fromEntries((doc2.outbounds || []).map((o) => [o.tag, o]));
  check("plain sing-box has no plain exit tier either", !tags["出口优选"]);
  check("plain sing-box info node filtered out", !body2.includes("剩余流量"));
  check("plain sing-box has JP region pair", !!tags["日本"] && !!tags["日本-自动选择"]);
  check("plain sing-box JP select = auto/nodes, no balance subgroup",
    JSON.stringify(tags["日本"]?.outbounds) === JSON.stringify(
      ["日本-自动选择", "🇯🇵 日本 tokyo-1", "🇯🇵 日本 tokyo-2"]) &&
    !tags["日本-负载均衡"],
    JSON.stringify(tags["日本"]?.outbounds));
  check("plain sing-box region groups rank last among outbounds",
    (doc2.outbounds || []).findIndex((o) => o.tag === "日本-自动选择") >
    (doc2.outbounds || []).findIndex((o) => o.tag === "漏网之鱼") &&
    (doc2.outbounds || []).at(-1)?.tag === "新加坡");
  check("plain sing-box global auto tolerance 200, 10m kept",
    tags["自动选择"]?.tolerance === 200 &&
    tags["自动选择"]?.interval === "10m",
    JSON.stringify(tags["自动选择"]));
  check("plain sing-box default = auto/regions, default auto",
    JSON.stringify(tags["默认代理"]?.outbounds) === JSON.stringify(
      ["自动选择", "日本", "新加坡"]) &&
    tags["默认代理"]?.default === "自动选择",
    JSON.stringify(tags["默认代理"]));
  check("plain sing-box has no manual/fallback/balance top groups",
    !tags["手动选择"] && !tags["故障转移"] && !tags["负载均衡"] &&
    (doc2.outbounds || []).every((o) => !(o.outbounds || []).some(
      (m) => ["手动选择", "故障转移", "负载均衡"].includes(m))));
  check("plain sing-box policy = default/auto/regions",
    JSON.stringify(tags["YouTube"]?.outbounds) === JSON.stringify(
      ["默认代理", "自动选择", "日本", "新加坡"]),
    JSON.stringify(tags["YouTube"]?.outbounds));
  check("plain sing-box catch-all = default/direct/regions",
    JSON.stringify(tags["漏网之鱼"]?.outbounds) === JSON.stringify(
      ["默认代理", "直连", "日本", "新加坡"]),
    JSON.stringify(tags["漏网之鱼"]?.outbounds));
  check("plain sing-box remote = skeleton, 直连 default",
    JSON.stringify(tags["远控工具"]?.outbounds) === JSON.stringify(
      ["直连", "direct", "默认代理", "REJECT"]) &&
    tags["远控工具"]?.default === "直连",
    JSON.stringify(tags["远控工具"]));
}

// ------------------------------------------ mrs behavior mapping
// Every clash rule-provider's declared behavior must match the class
// (geosite=domain / geoip=ipcidr) of the manifest source feeding the
// file its URL points at; a crossed mapping makes the core reject
// the provider with "invalid behavior" (T206).
{
  const srcOf = new Map(manifest.map((e) => [e.dst, e.src]));
  let crossed = 0;
  for (const p of Object.values(skeletonClash["rule-providers"] || {})) {
    if (!p || (p.behavior !== "domain" && p.behavior !== "ipcidr")) {
      continue;
    }
    const m = String(p.url || "").match(/\/rules\/(clash\/[^/?#]+)$/);
    if (!m) continue;
    const src = srcOf.get(m[1]) || "";
    const cls = src.includes("/geosite/") ? "domain"
      : src.includes("/geoip/") ? "ipcidr" : "?";
    if (cls !== p.behavior) crossed++;
  }
  check("no crossed mrs behavior mappings", crossed === 0,
    `${crossed} crossed`);
}

// ------------------------------------------ skeleton empty-fallback
// EVERY group in the bundled clash skeleton must carry an explicit
// empty-fallback. A group without one makes the core fall back to
// COMPATIBLE (= a direct connection) when its member list empties at
// runtime; for the chain tier groups (\u26d3 \u51fa\u53e3\u4f18\u9009 /
// \u26d3 \u5165\u53e3\u4f18\u9009) that silently turns chained traffic
// into a direct leak (T569).
{
  const missing = (skeletonClash["proxy-groups"] || [])
    .filter((g) => !g || !g["empty-fallback"])
    .map((g) => g && g.name);
  check("every skeleton group carries empty-fallback",
    missing.length === 0, missing.join(","));
}

// ------------------------------------------ skeleton group icons
// Every skeleton group must carry a non-empty icon that exists in
// the mirror manifest; Claude/GitHub must use their own brand
// icons, not the generic Proxy placeholder.
{
  const dsts = new Set(manifest.map((e) => e.dst));
  const bad = [];
  for (const g of skeletonClash["proxy-groups"] || []) {
    const icon = String((g && g.icon) || "");
    const rel = icon.replace("__PUBLIC_ORIGIN__/rules/", "");
    if (!icon || !dsts.has(rel)) bad.push(`${g && g.name}:${icon || "(none)"}`);
  }
  check("every skeleton group icon non-empty and in manifest",
    bad.length === 0, bad.join(","));
  const byName = new Map((skeletonClash["proxy-groups"] || [])
    .map((g) => [g.name, String(g.icon || "")]));
  check("Claude/GitHub icons are brand icons, not Proxy",
    byName.get("Claude") === "__PUBLIC_ORIGIN__/rules/icons/Claude.svg" &&
    byName.get("GitHub") === "__PUBLIC_ORIGIN__/rules/icons/GitHub.svg",
    `${byName.get("Claude")} ${byName.get("GitHub")}`);
  check("manifest carries 113 entries / 31 icons",
    manifest.length === 113 &&
    manifest.filter((e) => e.dst.startsWith("icons/")).length === 31,
    `${manifest.length}`);
}

// ------------------------------------------ DNS dual-stack (IPv4+IPv6)
// Generated clash + sing-box configs must carry IPv6 DNS endpoints
// with the direct/proxy posture intact: domestic resolvers tagged
// #DIRECT, overseas resolvers tagged #默认代理, no fallback, and
// sing-box prefer_ipv4 with a fake-ip inet6 range plus a dedicated
// dns-cn6 server (the unreferenced dns-remote6 is gone).
{
  const DOMESTIC = [
    "https://223.5.5.5/dns-query#DIRECT",
    "https://1.12.12.12/dns-query#DIRECT",
    "https://[2400:3200::1]/dns-query#DIRECT",
    "https://[2402:4e00::]/dns-query#DIRECT",
  ];
  const PROXY_SRV = [
    "https://223.5.5.5/dns-query#DIRECT",
    "https://doh.pub/dns-query#DIRECT",
    "https://[2400:3200::1]/dns-query#DIRECT",
    "https://[2402:4e00::]/dns-query#DIRECT",
  ];
  const FOREIGN = [
    "https://cloudflare-dns.com/dns-query#默认代理",
    "https://dns.google/dns-query#默认代理",
    "https://[2606:4700:4700::1111]/dns-query#默认代理",
    "https://[2001:4860:4860::8888]/dns-query#默认代理",
  ];
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const nodes =
    "vless://33333333-3333-3333-3333-333333333333@jp1.example.com:443?security=none#" +
    encodeURIComponent("🇯🇵 日本 tokyo-1");

  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const rc = await shorten({ target: "clash", url: nodes });
  const ccode = (await rc.text()).split("/").pop();
  const cdoc = yamlLoad(await (await call("/m/" + ccode)).text());
  const cdns = cdoc.dns || {};
  check("dual-stack clash ipv6 on + fake-ip-range6",
    cdns.ipv6 === true && cdns["fake-ip-range6"] === "2001:2::1/48");
  check("dual-stack clash default-nameserver v4+v6 #DIRECT",
    eq(cdns["default-nameserver"], DOMESTIC),
    JSON.stringify(cdns["default-nameserver"]));
  check("dual-stack clash proxy-server-nameserver v4+v6 #DIRECT",
    eq(cdns["proxy-server-nameserver"], PROXY_SRV),
    JSON.stringify(cdns["proxy-server-nameserver"]));
  check("dual-stack clash nameserver v4+v6 #默认代理",
    eq(cdns.nameserver, FOREIGN), JSON.stringify(cdns.nameserver));
  check("dual-stack clash nameserver-policy cn = domestic",
    eq(cdns["nameserver-policy"]?.["rule-set:cn"], DOMESTIC));
  check("dual-stack clash direct-nameserver = domestic",
    eq(cdns["direct-nameserver"], DOMESTIC));
  check("dual-stack clash no fallback, respect-rules false",
    !("fallback" in cdns) && cdns["respect-rules"] === false);
  // chain output carries the same DNS section
  const kdoc = yamlLoad(await (await call("/m/" + code)).text());
  check("dual-stack clash chain dns identical to plain",
    eq(kdoc.dns, cdns));

  const rs = await shorten({ target: "singbox", url: nodes });
  const scode = (await rs.text()).split("/").pop();
  const sdoc = JSON.parse(await (await call("/s/" + scode)).text());
  const sdns = sdoc.dns || {};
  const servers = Object.fromEntries(
    (sdns.servers || []).map((s) => [s.tag, s]));
  check("dual-stack sing-box strategy prefer_ipv4",
    sdns.strategy === "prefer_ipv4", String(sdns.strategy));
  check("dual-stack sing-box fakeip inet6_range",
    servers["dns-fakeip"]?.inet6_range === "fc00::/18" &&
    servers["dns-fakeip"]?.inet4_range === "198.18.0.0/15");
  check("dual-stack sing-box dns-cn6 udp direct",
    servers["dns-cn6"]?.type === "udp" &&
    servers["dns-cn6"]?.server === "2400:3200::1" &&
    servers["dns-cn6"]?.detour === "direct");
  check("dual-stack sing-box no dead dns-remote6 server",
    !servers["dns-remote6"]);
  const rules = sdns.rules || [];
  const idxCn6 = rules.findIndex((r) => r.server === "dns-cn6" &&
    eq(r.query_type, ["AAAA"]) &&
    eq(r.rule_set, ["geosite-cn", "geosite-geolocation-cn"]));
  const idxCn = rules.findIndex((r) => r.server === "dns-cn" &&
    eq(r.rule_set, ["geosite-cn", "geosite-geolocation-cn"]));
  check("dual-stack sing-box CN AAAA rule before CN rule",
    idxCn6 >= 0 && idxCn > idxCn6, `cn6=${idxCn6} cn=${idxCn}`);
  check("dual-stack sing-box final + fakeip + HTTPS/SVCB reject kept",
    sdns.final === "dns-remote" &&
    rules.some((r) => r.server === "dns-fakeip" &&
      eq(r.query_type, ["A", "AAAA"])) &&
    rules.some((r) => r.action === "reject" &&
      eq(r.query_type, ["HTTPS", "SVCB"])));
}


// ------------------------------------------ Mihomo v1.19.35 alignment
// Every emitted top-level / dns / tun / sniffer / profile / ntp /
// experimental / geox-url / cors field must exist in the v1.19.35
// RawConfig/RawDNS/... structs (allowlists derived from
// config/config.go yaml tags); generated dns must equal the
// skeleton's (the native edition ships a byte-identical skeleton,
// so this is also the cross-repo differential);
// fake-ip-disable-mapping is pinned false. Snell userkey,
// gost-relay ws+ws-opts and vless xhttp
// max-receive-buffer-per-stream must survive URI/YAML/JSON input
// into clash output; sing-box (no equivalent) drops those nodes
// cleanly instead of failing the conversion.
{
  const K11935 = {
    "": ["port", "socks-port", "redir-port", "tproxy-port",
      "mixed-port", "ss-config", "vmess-config", "inbound-tfo",
      "inbound-mptcp", "authentication", "skip-auth-prefixes",
      "lan-allowed-ips", "lan-disallowed-ips", "allow-lan",
      "bind-address", "mode", "unified-delay", "log-level", "ipv6",
      "external-controller", "external-controller-routing-mark",
      "external-controller-pipe", "external-controller-unix",
      "external-controller-tls", "external-controller-cors",
      "external-ui", "external-ui-url", "external-ui-name",
      "external-doh-server", "secret", "interface-name",
      "routing-mark", "tunnels", "geo-auto-update",
      "geo-update-interval", "geodata-mode", "geodata-loader",
      "geosite-matcher", "tcp-concurrent", "find-process-mode",
      "global-client-fingerprint", "global-ua", "etag-support",
      "keep-alive-idle", "keep-alive-interval", "disable-keep-alive",
      "proxy-providers", "rule-providers", "proxies", "proxy-groups",
      "rules", "sub-rules", "listeners", "hosts", "dns", "ntp",
      "tun", "tuic-server", "iptables", "experimental", "profile",
      "geox-url", "sniffer", "tls", "clash-for-android"],
    dns: ["enable", "prefer-h3", "ipv6", "ipv6-timeout", "use-hosts",
      "use-system-hosts", "respect-rules", "nameserver", "fallback",
      "fallback-filter", "fallback-lazy-query", "listen",
      "listen-routing-mark", "enhanced-mode", "fake-ip-range",
      "fake-ip-range6", "fake-ip-filter", "fake-ip-filter-mode",
      "fake-ip-disable-mapping", "fake-ip-ttl", "default-nameserver",
      "cache-algorithm", "cache-max-size", "nameserver-policy",
      "proxy-server-nameserver", "proxy-server-nameserver-policy",
      "direct-nameserver", "direct-nameserver-follow-policy"],
    tun: ["enable", "device", "stack", "dns-mode", "dns-hijack",
      "auto-route", "auto-detect-interface", "mtu", "gso",
      "gso-max-size", "inet6-address", "iproute2-table-index",
      "iproute2-rule-index", "auto-redirect",
      "auto-redirect-input-mark", "auto-redirect-output-mark",
      "auto-redirect-iproute2-fallback-rule-index", "loopback-address",
      "strict-route", "route-address", "route-address-set",
      "route-exclude-address", "route-exclude-address-set",
      "include-interface", "exclude-interface", "include-uid",
      "include-uid-range", "exclude-uid", "exclude-uid-range",
      "exclude-src-port", "exclude-src-port-range",
      "exclude-dst-port", "exclude-dst-port-range",
      "include-android-user", "include-package", "exclude-package",
      "include-mac-address", "exclude-mac-address",
      "endpoint-independent-nat", "udp-timeout", "icmp-timeout",
      "disable-icmp-forwarding", "congestion-controller",
      "file-descriptor", "inet4-route-address",
      "inet6-route-address", "inet4-route-exclude-address",
      "inet6-route-exclude-address", "recvmsgx", "sendmsgx",
      "processors-per-channel"],
    sniffer: ["enable", "override-destination", "sniffing",
      "force-domain", "skip-src-address", "skip-dst-address",
      "skip-domain", "port-whitelist", "force-dns-mapping",
      "parse-pure-ip", "sniff"],
    profile: ["store-selected", "store-fake-ip"],
    ntp: ["enable", "server", "port", "interval", "dialer-proxy",
      "write-to-system"],
    experimental: ["fingerprints", "quic-go-disable-gso",
      "quic-go-disable-ecn", "dialer-ip4p-convert"],
    "geox-url": ["geoip", "mmdb", "asn", "geosite"],
    "external-controller-cors": ["allow-origins",
      "allow-private-network"],
  };
  const subset = (obj, allowed) =>
    Object.keys(obj || {}).every((k) => allowed.includes(k));
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fetchClash = async (items) => {
    const r = await shorten({ target: "clash", url: items });
    const c = (await r.text()).split("/").pop();
    return yamlLoad(await (await call("/m/" + c)).text());
  };

  check("k11935 skeleton fields subset of v1.19.35 structs",
    Object.entries(K11935).every(([sec, allowed]) =>
      subset(sec ? skeletonClash[sec] : skeletonClash, allowed)));
  check("k11935 skeleton fake-ip-disable-mapping pinned false",
    skeletonClash.dns["fake-ip-disable-mapping"] === false);
  check("k11935 skeleton msftncsi spelling corrected",
    JSON.stringify(skeletonClash).includes("+.msftncsi.com") &&
    !JSON.stringify(skeletonClash).includes("msftnsci"));

  const yamlIn = [
    "proxies:",
    "  - {name: sn-yaml, type: snell, server: sn.example.com, port: 443, psk: p, version: 6, userkey: client-1}",
    "  - {name: gost-yaml, type: gost-relay, server: relay.example.com, port: 443, udp: true, tls: true, mux: true, ws: true, ws-opts: {path: /ws, headers: {Host: relay.example.com}}}",
    "  - {name: ss-yaml, type: ss, server: ss.example.com, port: 8388, cipher: aes-256-gcm, password: p}",
  ].join("\n");
  const jsonIn = JSON.stringify({ proxies: [
    { name: "sn-json", type: "snell", server: "sn.example.com",
      port: 443, psk: "p", version: 6, userkey: "client-1" },
    { name: "gost-json", type: "gost-relay",
      server: "relay.example.com", port: 443, ws: true,
      "ws-opts": { path: "/ws",
        headers: { Host: "relay.example.com" } } },
  ] });
  const uriIn = [
    "snell://p@sn.example.com:443?version=6&userkey=client-1#sn-uri",
    "relay+mwss://u:p@relay.example.com:443?path=/ws&host=relay.example.com#gost-uri",
  ].join("|");
  for (const [label, items] of [["yaml", yamlIn], ["json", jsonIn],
                                ["uri", uriIn]]) {
    const doc = await fetchClash(items);
    const byType = Object.fromEntries(
      (doc.proxies || []).map((p) => [p.type, p]));
    check(`k11935/${label} snell userkey survives`,
      byType.snell?.userkey === "client-1",
      JSON.stringify(byType.snell));
    check(`k11935/${label} gost-relay ws/ws-opts survives`,
      byType["gost-relay"]?.ws === true &&
      byType["gost-relay"]?.["ws-opts"]?.path === "/ws" &&
      byType["gost-relay"]?.["ws-opts"]?.headers?.Host ===
        "relay.example.com",
      JSON.stringify(byType["gost-relay"]));
    if (label === "yaml") {
      check("k11935/yaml gost-relay mux survives",
        byType["gost-relay"]?.mux === true);
      check("k11935 generated fields subset of v1.19.35 structs",
        Object.entries(K11935).every(([sec, allowed]) =>
          subset(sec ? doc[sec] : doc, allowed)));
      check("k11935 generated dns identical to skeleton dns",
        eq(doc.dns, skeletonClash.dns));
      check("k11935 generated top-level keys identical to skeleton",
        eq(Object.keys(doc).sort(),
           Object.keys(skeletonClash).sort()));
    }
  }

  // xhttp window via URI extra and YAML, native-xhttp opt-in path.
  env.XHTTP_NATIVE = "1";
  try {
    const extra = encodeURIComponent(JSON.stringify({
      maxReceiveBufferPerStream: 8388608,
      downloadSettings: { maxReceiveBufferPerStream: 0 } }));
    const xhUri = "vless://00000000-0000-0000-0000-000000000000" +
      "@x.example.com:443?security=tls&type=xhttp&path=/xh" +
      "&host=x.example.com&extra=" + extra + "#xh-uri";
    const xhYaml = [
      "proxies:",
      "  - name: xh-yaml",
      "    type: vless",
      "    server: x.example.com",
      "    port: 443",
      "    uuid: 00000000-0000-0000-0000-000000000000",
      "    tls: true",
      "    network: xhttp",
      "    xhttp-opts: {path: /xh, host: x.example.com, max-receive-buffer-per-stream: 8388608, download-settings: {max-receive-buffer-per-stream: 0}}",
    ].join("\n");
    for (const [label, items] of [["uri", xhUri], ["yaml", xhYaml]]) {
      const doc = await fetchClash(items);
      const node = (doc.proxies || []).find((p) => p.type === "vless");
      check(`k11935/xhttp-${label} window survives`,
        node?.network === "xhttp" &&
        node?.["xhttp-opts"]?.["max-receive-buffer-per-stream"] ===
          8388608 &&
        node?.["xhttp-opts"]?.["download-settings"]
          ?.["max-receive-buffer-per-stream"] === 0,
        JSON.stringify(node));
    }
  } finally {
    delete env.XHTTP_NATIVE;
  }

  // sing-box: no snell/gost-relay equivalent — drop, don't crash.
  {
    const r = await shorten({ target: "singbox", url: yamlIn });
    const c = (await r.text()).split("/").pop();
    const g = await call("/s/" + c);
    const doc = JSON.parse(await g.text());
    const types = new Set((doc.outbounds || []).map((o) => o.type));
    check("k11935/singbox unsupported nodes dropped cleanly",
      g.status === 200 && !types.has("snell") &&
      !types.has("gost-relay") && types.has("shadowsocks"),
      [...types].join(","));
  }
}

// ------------------------------------------ XHTTP companion support
// vless type=xhttp (and the splithttp alias) must reach clash
// output natively by default with mode/host/path/sni/alpn intact;
// sing-box has no xhttp transport, so there the node degrades to
// ws and says so in its name; v2ray links keep the stated mode.
{
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const fetchClash = async (items) => {
    const r = await shorten({ target: "clash", url: items });
    const c = (await r.text()).split("/").pop();
    return yamlLoad(await (await call("/m/" + c)).text());
  };
  const xh = "vless://11111111-2222-3333-4444-555555555555" +
    "@xhttp.example.com:443?encryption=none&security=tls" +
    "&sni=cdn.example.com&alpn=h2,http/1.1&type=xhttp" +
    "&host=cdn.example.com&path=%2Fxh&mode=stream-up#XH01";
  const doc = await fetchClash(xh);
  const node = (doc.proxies || []).find((p) =>
    String(p.name || "").startsWith("XH01"));
  check("xhttp clash native by default, fields preserved",
    node?.name === "XH01（stream模式，CF后需packet-up）" &&
    node?.network === "xhttp" &&
    node?.["xhttp-opts"]?.mode === "stream-up" &&
    node?.["xhttp-opts"]?.host === "cdn.example.com" &&
    node?.["xhttp-opts"]?.path === "/xh" &&
    node?.servername === "cdn.example.com" &&
    JSON.stringify(node?.alpn) === JSON.stringify(["h2", "http/1.1"]),
    JSON.stringify(node));
  const split = xh.replace("type=xhttp", "type=splithttp")
    .replace("mode=stream-up", "mode=packet-up");
  const doc2 = await fetchClash(split);
  const node2 = (doc2.proxies || []).find((p) => p.name === "XH01");
  check("xhttp splithttp alias parses as xhttp, packet-up unmarked",
    node2?.name === "XH01" &&
    node2?.network === "xhttp" &&
    node2?.["xhttp-opts"]?.mode === "packet-up",
    JSON.stringify(node2));
  const r = await shorten({ target: "singbox", url: xh });
  const c = (await r.text()).split("/").pop();
  const g = await call("/s/" + c);
  const sb = JSON.parse(await g.text());
  const leaf = (sb.outbounds || []).find((o) =>
    String(o.tag || "").startsWith("XH01"));
  check("xhttp singbox downgrade is marked, not silent",
    leaf?.tag === "XH01（xhttp降级WS）" &&
    leaf?.transport?.type === "ws" &&
    leaf?.transport?.path === "/xh",
    JSON.stringify(leaf));
  const rv = await shorten({ target: "v2ray", url: xh });
  const cv = (await rv.text()).split("/").pop();
  const gv = await call("/v/" + cv);
  const rawLink = await gv.text();
  const link = rawLink.startsWith("vless://") ? rawLink
    : Buffer.from(rawLink, "base64").toString();
  check("xhttp v2ray link keeps stated mode, stream warning marked",
    link.includes("type=xhttp") && link.includes("mode=stream-up") &&
    decodeURIComponent(link).includes("（stream模式，CF后需packet-up）"),
    link);
  const rp = await shorten({ target: "clash", url: xh,
    xhttp_packet: 1 });
  const cp = (await rp.text()).split("/").pop();
  const docP = yamlLoad(await (await call("/m/" + cp)).text());
  const nodeP = (docP.proxies || []).find((p) =>
    String(p.name || "").startsWith("XH01"));
  check("xhttp consent rewrites stream to packet-up with mark",
    nodeP?.name === "XH01（已自动改packet-up）" &&
    nodeP?.["xhttp-opts"]?.mode === "packet-up",
    JSON.stringify(nodeP));
  const xhProxy = xh.replace("path=%2Fxh",
    "path=" + encodeURIComponent("/proxyip=1.2.3.4?ed=2560"));
  const rpp = await shorten({ target: "clash", url: xhProxy,
    xhttp_packet: 1 });
  const cpp = (await rpp.text()).split("/").pop();
  const docPP = yamlLoad(await (await call("/m/" + cpp)).text());
  const nodePP = (docPP.proxies || []).find((p) =>
    String(p.name || "").startsWith("XH01"));
  check("xhttp consent normalizes packet-up path",
    nodePP?.["xhttp-opts"]?.mode === "packet-up" &&
    nodePP?.["xhttp-opts"]?.path === "/",
    JSON.stringify(nodePP));
  env.XHTTP_NATIVE = "0";
  try {
    const doc3 = await fetchClash(xh);
    const node3 = (doc3.proxies || []).find((p) =>
      String(p.name || "").startsWith("XH01"));
    check("xhttp XHTTP_NATIVE=0 opts out with marker",
      node3?.network === "ws" &&
      node3?.name === "XH01（xhttp降级WS）",
      JSON.stringify(node3));
  } finally {
    delete env.XHTTP_NATIVE;
  }
}


// WireGuard / WARP / MASQUE inputs convert to client formats
{
  const conf = [
    "[Interface]",
    "PrivateKey = YJ3kQ2mF0aGVyLWtleS1mb3ItdGVzdGluZy1vbmx5MDA=",
    "Address = 172.16.0.2/32",
    "Address = 2606:4700:110::2/128",
    "DNS = 1.1.1.1",
    "MTU = 1280",
    "[Peer]",
    "PublicKey = bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo=",
    "AllowedIPs = 0.0.0.0/0, ::/0",
    "Endpoint = engage.cloudflareclient.com:2408",
    "Reserved = 209,98,59",
  ].join("\n");
  const enc = encodeURIComponent;
  const clash = await (await call(
    `/conv?target=clash&url=${enc(conf)}`)).text();
  check("warp conf to clash wireguard node",
    clash.includes("name: WARP") && clash.includes("type: wireguard") &&
    clash.includes("reserved:") && clash.includes("ip: 172.16.0.2"));
  const sb = JSON.parse(await (await call(
    `/conv?target=singbox&url=${enc(conf)}`)).text());
  check("warp conf to sing-box endpoint",
    sb.endpoints?.[0]?.type === "wireguard" &&
    sb.endpoints[0].peers[0].reserved.join(",") === "209,98,59" &&
    sb.endpoints[0].address.includes("172.16.0.2/32"));
  const surge = await (await call(
    `/sub?target=surge&url=${enc(conf)}`)).text();
  check("warp conf to surge section form",
    surge.includes("WARP = wireguard, section-name=") &&
    surge.includes("[WireGuard ") &&
    surge.includes("client-id = 209/98/59"));
  const loon = await (await call(
    `/sub?target=loon&url=${enc(conf)}`)).text();
  check("warp conf to loon single line",
    loon.includes("WARP = WireGuard,interface-ip=172.16.0.2") &&
    loon.includes("reserved=[209,98,59]"));
  const quanxRes = await call(`/sub?target=quanx&url=${enc(conf)}`);
  check("warp conf quanx explicitly unsupported",
    quanxRes.status === 502);
  const v2 = Buffer.from(await (await call(
    `/sub?target=v2ray&url=${enc(conf)}`)).text(), "base64")
    .toString();
  check("warp conf to wireguard share link",
    v2.startsWith("wireguard://") && v2.includes("reserved=209%2C98%2C59"));
  const link = "wireguard://" +
    enc("YJ3kQ2mF0aGVyLWtleS1mb3ItdGVzdGluZy1vbmx5MDA=") +
    "@engage.cloudflareclient.com:2408?publickey=" +
    enc("bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo=") +
    "&address=" + enc("172.16.0.2/32") + "&reserved=1,2,3#LinkWARP";
  const linkClash = await (await call(
    `/conv?target=clash&url=${enc(link)}`)).text();
  check("wireguard link to clash node",
    linkClash.includes("name: LinkWARP") &&
    linkClash.includes("type: wireguard"));
  const chainSb = JSON.parse(await (await call(
    `/chain?target=singbox&entry=${enc(ENTRY)}&exit=${enc(conf)}`))
    .text());
  check("warp exit detours via entry group",
    chainSb.endpoints?.[0]?.detour === "链式入口");
  const masque = [
    "proxies:",
    "  - name: MASQUE-WARP",
    "    type: masque",
    "    server: engage.cloudflareclient.com",
    "    port: 443",
    "    private-key: MFECAQEwBQYDK2VwBCIEIExamplePrivateKeyForTestOnly000=",
    "    public-key: MCowBQYDK2VwAyEAExamplePublicKeyForTestOnly000000000=",
    "    ip: 172.16.0.2/32",
    "    ipv6: fd00::2/128",
    "    udp: true",
  ].join("\n");
  const masqueClash = await (await call(
    `/conv?target=clash&url=${enc(masque)}`)).text();
  check("masque yaml to clash node",
    masqueClash.includes("type: masque") &&
    masqueClash.includes("MASQUE-WARP"));
  const masqueSb = await call(
    `/conv?target=singbox&url=${enc(masque)}`);
  check("masque singbox explicitly unsupported",
    masqueSb.status === 502 &&
    (await masqueSb.text()).includes("MASQUE"));
}

// Multi-Address .conf (ULA + public /64): the public address is
// the exit source in single-value fields regardless of order;
// sing-box keeps every address, public first; AllowedIPs ::/0
// is preserved verbatim; ULA-only stays ULA (never invented).
{
  const enc = encodeURIComponent;
  const mk = (addrs) => [
    "[Interface]",
    "PrivateKey = YJ3kQ2mF0aGVyLWtleS1mb3ItdGVzdGluZy1vbmx5MDA=",
    ...addrs,
    "DNS = 1.1.1.1, 2606:4700:4700::1111",
    "MTU = 1420",
    "[Peer]",
    "PublicKey = bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo=",
    "AllowedIPs = ::/0",
    "Endpoint = wg.example.com:51820",
    "PersistentKeepalive = 25",
  ].join("\n");
  for (const [label, conf] of [
    ["ula-first", mk(["Address = fd00:db8::2/64",
      "Address = 2001:db8:1::2/64"])],
    ["public-first", mk(["Address = 2001:db8:1::2/64",
      "Address = fd00:db8::2/64"])],
    ["comma", mk(["Address = fd00:db8::2/64, 2001:db8:1::2/64"])],
  ]) {
    const clash = await (await call(
      `/conv?target=clash&url=${enc(conf)}`)).text();
    check(`wg multi-address ${label} clash picks public ipv6`,
      clash.includes("ipv6: 2001:db8:1::2") &&
      !clash.includes("ipv6: fd00") && clash.includes("- ::/0"));
    const sb = JSON.parse(await (await call(
      `/conv?target=singbox&url=${enc(conf)}`)).text());
    check(`wg multi-address ${label} sing-box keeps all, public first`,
      JSON.stringify(sb.endpoints[0].address) ===
        JSON.stringify(["2001:db8:1::2/64", "fd00:db8::2/64"]) &&
      JSON.stringify(sb.endpoints[0].peers[0].allowed_ips) ===
        JSON.stringify(["::/0"]));
    const surge = await (await call(
      `/sub?target=surge&url=${enc(conf)}`)).text();
    const loon = await (await call(
      `/sub?target=loon&url=${enc(conf)}`)).text();
    check(`wg multi-address ${label} surge/loon pick public`,
      surge.includes("self-ip-v6 = 2001:db8:1::2") &&
      loon.includes("interface-ipv6=2001:db8:1::2"));
  }
  const ulaOnly = mk(["Address = fd7a::2/64"]);
  const clashUla = await (await call(
    `/conv?target=clash&url=${enc(ulaOnly)}`)).text();
  check("wg ula-only kept as-is",
    clashUla.includes("ipv6: fd7a::2"));
}

// Single pasted Clash YAML node (no proxies: wrapper) converts too,
// fields preserved; Surge/Loon render WG without a false skip note.
{
  const enc = encodeURIComponent;
  const single = [
    'dns: ["1.1.1.1", "1.0.0.1"]',
    'ip: "172.16.0.2"',
    'ipv6: "2606:4700:110::2"',
    "mtu: 1280",
    "name: WARP-single",
    "port: 2408",
    'private-key: "YJ3kQ2mF0aGVyLWtleS1mb3ItdGVzdGluZy1vbmx5MDA="',
    'public-key: "bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo="',
    "remote-dns-resolve: true",
    "reserved: [11, 22, 33]",
    'server: "162.159.192.4"',
    "type: wireguard",
    "udp: true",
  ].join("\n");
  const clash = await (await call(
    `/conv?target=clash&url=${enc(single)}`)).text();
  check("single yaml wg node to clash, fields preserved",
    clash.includes("name: WARP-single") &&
    clash.includes("remote-dns-resolve: true") &&
    clash.includes("1.1.1.1") && clash.includes("mtu: 1280"));
  const sb = JSON.parse(await (await call(
    `/conv?target=singbox&url=${enc(single)}`)).text());
  check("single yaml wg node to sing-box endpoint",
    sb.endpoints?.[0]?.address?.includes("172.16.0.2/32") &&
    sb.endpoints[0].peers[0].reserved.join(",") === "11,22,33");
  const surge = await (await call(
    `/sub?target=surge&url=${enc(single)}`)).text();
  check("single yaml wg surge renders, no false skip note",
    surge.includes("[WireGuard ") && !surge.includes("已跳过"));
  const chain = await (await call(
    `/chain?target=clash&entry=${enc(ENTRY)}&exit=${enc(single)}`))
    .text();
  check("single yaml wg node as chain exit",
    chain.includes("⛓/ WARP-single") &&
    chain.includes("dialer-proxy: 链式入口"));
}

// WARP MASQUE account JSON -> Mihomo masque node (synthetic keys)
{
  const enc = encodeURIComponent;
  const account = JSON.stringify({
    private_key:
      "MIGHAgEAMBMGByqGSM49AgEGCCqGSM49AwEHBG0wawIBAQQg" +
      "30C9HmUwiFP0QnEKzGv3GUNu5CCECw0TgVkrghEoyZyhRANCAARAHkPp3sRG+" +
      "MyZQkEfen48JwMRFyfdV6GpWpRvpLV4zsLAYNwKkLZnESlK8xnTpAW4GAs8F" +
      "bFksZ0+XqtQarmB",
    endpoint_v4: "162.159.198.2",
    endpoint_v6: "2606:4700:103::2",
    endpoint_h2_v4: "162.159.198.2",
    endpoint_h2_v6: "",
    endpoint_pub_key:
      "-----BEGIN PUBLIC KEY-----\n" +
      "MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEQB5D6d7ERvjMmUJBH3p+PCcDERcn\n" +
      "3VehqVqUb6S1eM7CwGDcCpC2ZxEpSvMZ06QFuBgLPBWxZLGdPl6rUGq5gQ==\n" +
      "-----END PUBLIC KEY-----\n",
    license: "SYNTHETIC-LICENSE",
    id: "00000000-0000-4000-8000-000000000000",
    access_token: "SYNTHETIC-TOKEN",
    ipv4: "172.16.0.2",
    ipv6: "2606:4700:110::2",
  });
  const clash = await (await call(
    `/conv?target=clash&url=${enc(account)}`)).text();
  check("warp masque account json to clash node",
    clash.includes("name: WARP MASQUE") &&
    clash.includes("type: masque") &&
    clash.includes("server: 162.159.198.2") &&
    clash.includes("port: 443") &&
    clash.includes("ip: 172.16.0.2/32") &&
    clash.includes("ipv6: 2606:4700:110::2/128") &&
    // PKCS#8 unwrapped to SEC1, PEM markers stripped
    clash.includes("private-key: MHcCAQEE") &&
    clash.includes("public-key: MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE") &&
    !clash.includes("BEGIN PUBLIC KEY") &&
    !clash.includes("SYNTHETIC-LICENSE") &&
    !clash.includes("SYNTHETIC-TOKEN"));
  const sb = await call(`/conv?target=singbox&url=${enc(account)}`);
  check("warp masque account singbox explicitly unsupported",
    sb.status === 502 && (await sb.text()).includes("MASQUE"));
  const surge = await call(`/sub?target=surge&url=${enc(account)}`);
  check("warp masque account surge explicitly unsupported",
    surge.status === 502);
  const chain = await (await call(
    `/chain?target=clash&entry=${enc(ENTRY)}&exit=${enc(account)}`))
    .text();
  check("warp masque account as chain exit",
    chain.includes("type: masque") &&
    chain.includes("dialer-proxy: 链式入口") &&
    // Chain-exit MASQUE defaults to h2 (TCP through the entry);
    // QUIC would need the entry to forward UDP/443.
    chain.includes("network: h2"));
  check("warp masque plain conversion keeps quic default",
    !clash.includes("network: h2"));
}

// ------------------------------------------ true-chain alignment
// Chain policy groups preselect 默认代理 (region preselection
// would bypass the landing), remote tools default to direct
// with no 链式落地 injected, entry nodes lose source
// dialer-proxy, exit nodes lose source ip-version, sing-box
// carries no ip_version reject, and no public DNS64/NAT64
// segment is injected for a pure-IPv6 exit -- the exit node's
// own NAT64 fields are preserved exactly as provided.
{
  const enc = encodeURIComponent;
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const DNS64 = ["2001:4860:4860::6464", "2606:4700:4700::64",
    "2001:4860:4860::64", "2606:4700:4700::6400"];
  const entryYaml = [
    "proxies:",
    "  - {name: entry-a, type: vless, server: entry.example.com, " +
      "port: 443, uuid: aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa, " +
      "dialer-proxy: some-group, ip-version: ipv4}",
  ].join("\n");
  const wgNode = (name, extra) => [
    `  - name: ${name}`,
    "    type: wireguard",
    `    server: ${name}.example.com`,
    "    port: 51820",
    "    private-key: YJ3kQ2mF0aGVyLWtleS1mb3ItdGVzdGluZy1vbmx5MDA=",
    "    public-key: bmXOC+F1FxEMF9dyiK2H5/1SUtzH0JuVo51h2wPfgyo=",
    ...extra,
  ];
  const exitYaml = [
    "proxies:",
    // pure via allowed-ips only (dual address, v6-only routes)
    ...wgNode("wg-allowed6", [
      "    ip: 10.0.0.9", "    ipv6: 2001:db8::9",
      "    ip-version: ipv6",
      "    remote-dns-resolve: true",
      "    dns: ['2001:db8::6464']",
      "    allowed-ips: ['::/0', '64:ff9b::/96']",
    ]),
    // pure via address only (no allowed-ips given)
    ...wgNode("wg-addr6", ["    ipv6: 2001:db8::2"]),
    // dual-stack: never triggers
    ...wgNode("wg-dual", [
      "    ip: 10.0.0.2", "    ipv6: 2001:db8::3",
      "    allowed-ips: ['0.0.0.0/0', '::/0']",
    ]),
    "  - {name: plain-exit, type: vless, server: exit.example.com, " +
      "port: 443, uuid: bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb, " +
      "ip-version: ipv4}",
  ].join("\n");
  const chainQ = `entry=${enc(entryYaml)}&exit=${enc(exitYaml)}`;
  const cdoc = yamlLoad(await (await call(
    `/chain?target=clash&${chainQ}`)).text());
  const cprox = Object.fromEntries(
    (cdoc.proxies || []).map((x) => [x.name, x]));
  const cgroups = Object.fromEntries(
    (cdoc["proxy-groups"] || []).map((x) => [x.name, x]));
  check("nat64 clash entry strips source dialer-proxy",
    cprox["entry-a"] && !("dialer-proxy" in cprox["entry-a"]),
    JSON.stringify(cprox["entry-a"]));
  check("nat64 clash exits covered, ip-version stripped",
    ["⛓/ wg-allowed6", "⛓/ wg-addr6", "⛓/ wg-dual",
     "⛓/ plain-exit"].every((n) =>
      cprox[n]?.["dialer-proxy"] === "链式入口" &&
      !("ip-version" in cprox[n])),
    JSON.stringify(Object.keys(cprox)));
  check("nat64 clash direct specials keep ip-version variants",
    cprox["🇨🇳 直连 | 仅IPv6"]?.["ip-version"] === "ipv6");
  check("nat64 clash own NAT64 fields preserved, none injected",
    cprox["⛓/ wg-allowed6"]?.["remote-dns-resolve"] === true &&
    JSON.stringify(cprox["⛓/ wg-allowed6"]?.dns) ===
      JSON.stringify(["2001:db8::6464"]) &&
    JSON.stringify(cprox["⛓/ wg-allowed6"]?.["allowed-ips"]) ===
      JSON.stringify(["::/0", "64:ff9b::/96"]) &&
    !cprox["⛓/ wg-addr6"]?.dns &&
    !cprox["⛓/ wg-addr6"]?.["remote-dns-resolve"] &&
    !(cprox["⛓/ wg-addr6"]?.["allowed-ips"] || [])
      .includes("64:ff9b::/96"),
    JSON.stringify([cprox["⛓/ wg-allowed6"], cprox["⛓/ wg-addr6"]]));
  check("nat64 clash dual-stack WG + plain exit get no segment",
    !cprox["⛓/ wg-dual"]?.dns &&
    !cprox["⛓/ wg-dual"]?.["allowed-ips"]?.includes("64:ff9b::/96") &&
    !cprox["⛓/ plain-exit"]?.dns &&
    !cprox["⛓/ plain-exit"]?.["remote-dns-resolve"],
    JSON.stringify(cprox["⛓/ wg-dual"]));
  const natRule = "IP-CIDR6,64:ff9b::/96,链式落地,no-resolve";
  check("nat64 clash no public NAT64 rule injected",
    !cdoc.rules?.includes(natRule) &&
    !(cdoc.rules || []).some((r) => String(r).includes("64:ff9b")),
    (cdoc.rules || []).slice(0, 4).join(" | "));
  check("nat64 clash DNS64 never in global nameservers",
    !DNS64.some((a) => JSON.stringify(cdoc.dns || {}).includes(a)),
    JSON.stringify(cdoc.dns));
  check("align clash chain five policy groups preselect 默认代理",
    ["Claude", "AI", "EHentai", "TikTok", "Crypto"].every((n) =>
      cgroups[n]?.["default-selected"] === "默认代理"));
  check("align clash chain remote direct default, no chain inject",
    cgroups["远控工具"]?.["default-selected"] === "DIRECT" &&
    JSON.stringify(cgroups["远控工具"]?.proxies) === JSON.stringify(
      ["默认代理", "DIRECT", "REJECT-DROP"]) &&
    !cgroups["远控工具"]?.proxies?.includes("链式落地"),
    JSON.stringify(cgroups["远控工具"]));

  const sdoc = JSON.parse(await (await call(
    `/chain?target=singbox&${chainQ}`)).text());
  const eps = Object.fromEntries(
    (sdoc.endpoints || []).map((x) => [x.tag, x]));
  const stags = Object.fromEntries(
    (sdoc.outbounds || []).map((x) => [x.tag, x]));
  const sservers = Object.fromEntries(
    (sdoc.dns?.servers || []).map((x) => [x.tag, x]));
  check("nat64 sing-box own prefix kept, none injected",
    eps["⛓/ wg-allowed6"]?.peers?.[0]?.allowed_ips
      ?.includes("64:ff9b::/96") &&
    eps["⛓/ wg-allowed6"]?.detour === "链式入口" &&
    !eps["⛓/ wg-addr6"]?.peers?.[0]?.allowed_ips
      ?.includes("64:ff9b::/96") &&
    eps["⛓/ wg-addr6"]?.detour === "链式入口" &&
    !eps["⛓/ wg-dual"]?.peers?.[0]?.allowed_ips
      ?.includes("64:ff9b::/96"),
    JSON.stringify(sdoc.endpoints));
  check("nat64 sing-box ipv6-only endpoint invents no v4 address",
    JSON.stringify(eps["⛓/ wg-addr6"]?.address) ===
      JSON.stringify(["2001:db8::2/128"]),
    JSON.stringify(eps["⛓/ wg-addr6"]?.address));
  check("nat64 sing-box no dns-nat64 server injected",
    !sservers["dns-nat64"] &&
    !DNS64.some((a) => JSON.stringify(sdoc.dns || {}).includes(a)) &&
    sdoc.dns?.final === "dns-remote" &&
    !sservers["dns-remote6"],
    JSON.stringify(sdoc.dns));
  const sdnsRules = sdoc.dns?.rules || [];
  check("nat64 sing-box no AAAA dns-nat64 rule injected",
    !sdnsRules.some((r) => r.server === "dns-nat64"),
    JSON.stringify(sdnsRules));
  const srules = sdoc.route?.rules || [];
  check("nat64 sing-box no public NAT64 route rule injected",
    !srules.some((r) => (r.ip_cidr || []).includes("64:ff9b::/96")),
    JSON.stringify(srules.slice(0, 8)));
  check("align sing-box no ip_version reject rule",
    !srules.some((r) => r.ip_version === 6 &&
      r.action === "reject"));
  check("align sing-box chain remote 直连 default, no inject",
    stags["远控工具"]?.default === "直连" &&
    !stags["远控工具"]?.outbounds?.includes("链式落地"),
    JSON.stringify(stags["远控工具"]));
  check("align sing-box entry carries no detour",
    stags["entry-a"] && !("detour" in stags["entry-a"]));

  // dual-stack-only exit: no public NAT64 in either format
  const dualYaml = ["proxies:", ...wgNode("wg-dual", [
    "    ip: 10.0.0.2", "    ipv6: 2001:db8::3",
    "    allowed-ips: ['0.0.0.0/0', '::/0']",
  ])].join("\n");
  const dualQ = `entry=${enc(entryYaml)}&exit=${enc(dualYaml)}`;
  const dcdoc = yamlLoad(await (await call(
    `/chain?target=clash&${dualQ}`)).text());
  check("nat64 clash dual-stack only: no rule, no DNS64",
    !dcdoc.rules?.includes(natRule) &&
    !(dcdoc.proxies || []).some((x) =>
      JSON.stringify(x.dns || []).includes("::6464")));
  const dsdoc = JSON.parse(await (await call(
    `/chain?target=singbox&${dualQ}`)).text());
  check("nat64 sing-box dual-stack only: no segment",
    !(dsdoc.dns?.servers || []).some((x) => x.tag === "dns-nat64") &&
    !(dsdoc.dns?.rules || []).some((r) => r.server === "dns-nat64") &&
    dsdoc.dns?.final === "dns-remote" &&
    !(dsdoc.route?.rules || []).some((r) =>
      (r.ip_cidr || []).includes("64:ff9b::/96")) &&
    !(dsdoc.route?.rules || []).some((r) => r.ip_version === 6));

  // plain conversion of a pure-IPv6 WG node: no public NAT64
  const pureYaml = ["proxies:", ...wgNode("wg-addr6", [
    "    ipv6: 2001:db8::2", "    allowed-ips: ['::/0']",
  ])].join("\n");
  const pcdoc = yamlLoad(await (await call(
    `/conv?target=clash&url=${enc(pureYaml)}`)).text());
  check("nat64 clash plain pure-v6 WG: no segment",
    !pcdoc.rules?.includes(natRule) &&
    !(pcdoc.proxies || []).some((x) =>
      JSON.stringify(x.dns || []).includes("::6464")));
  const psdoc = JSON.parse(await (await call(
    `/conv?target=singbox&url=${enc(pureYaml)}`)).text());
  check("nat64 sing-box plain pure-v6 WG: no segment, no reject",
    !(psdoc.dns?.servers || []).some((x) => x.tag === "dns-nat64") &&
    !(psdoc.dns?.rules || []).some((r) => r.server === "dns-nat64") &&
    psdoc.dns?.final === "dns-remote" &&
    !(psdoc.route?.rules || []).some((r) => r.ip_version === 6));

  // non-WG pure-IPv6 exit (MASQUE): no public NAT64
  const masqueYaml = [
    "proxies:",
    "  - name: masque-v6",
    "    type: masque",
    "    server: engage.cloudflareclient.com",
    "    port: 443",
    "    private-key: MFECAQEwBQYDK2VwBCIEIExamplePrivateKeyForTestOnly000=",
    "    public-key: MCowBQYDK2VwAyEAExamplePublicKeyForTestOnly000000000=",
    "    ipv6: fd00::2/128",
    "    udp: true",
  ].join("\n");
  const mcdoc = yamlLoad(await (await call(
    `/chain?target=clash&entry=${enc(entryYaml)}` +
    `&exit=${enc(masqueYaml)}`)).text());
  check("nat64 clash masque pure-v6 exit: no segment",
    !mcdoc.rules?.includes(natRule) &&
    !(mcdoc.proxies || []).some((x) =>
      JSON.stringify(x.dns || []).includes("::6464")));
}

// ------------------------------------------ dual-repo audit batch 1
// D2 GLOBAL carries no region load-balance member; D3 every
// default-selected names a member; D4 chain sing-box TikTok /
// Crypto default to 默认代理; D6 one region-group field template
// (tolerance 200, own-origin icons) in plain and chain builds;
// D9 KV short-link records carry created; group icons mirror
// from the deployer's own origin; no external-ui / zashboard;
// SS / CF name tokens never fabricate 南苏丹 / 中非共和国.
{
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const node = (uuid, host, name) =>
    `vless://${uuid}@${host}:443?security=none#` +
    encodeURIComponent(name);
  const plainNodes = [
    node("a1111111-1111-1111-1111-111111111111", "hk1.example.com",
      "SS 香港 01"),
    node("a2222222-2222-2222-2222-222222222222", "us1.example.com",
      "CF 美国 01"),
    node("a3333333-3333-3333-3333-333333333333", "n1.example.com",
      "SS node-02"),
    node("a4444444-4444-4444-4444-444444444444", "n2.example.com",
      "CF node-03"),
    node("a5555555-5555-5555-5555-555555555555", "hk2.example.com",
      "🇭🇰 香港 HK 04"),
    node("a6666666-6666-6666-6666-666666666666", "us2.example.com",
      "🇺🇸 美国 US 05"),
  ].join("|");
  const pr = await shorten({ target: "clash", url: plainNodes });
  const pcode2 = (await pr.text()).split("/").pop();
  const pbody = await (await call("/m/" + pcode2)).text();
  const pdoc = yamlLoad(pbody);
  const pg = Object.fromEntries(
    (pdoc["proxy-groups"] || []).map((x) => [x.name, x]));
  check("audit regions: 香港/美国 groups normal, SS/CF no false region",
    !!pg["香港"] && !!pg["美国"] &&
    !pg["南苏丹"] && !pg["中非共和国"] &&
    pg["香港"].proxies.some((m) => m.includes("SS 香港")) &&
    pg["美国"].proxies.some((m) => m.includes("CF 美国")),
    Object.keys(pg).join(" | "));
  check("audit D2 plain GLOBAL has region pair, no load-balance member",
    pg["GLOBAL"].proxies.includes("香港") &&
    pg["GLOBAL"].proxies.includes("香港-自动选择") &&
    !pg["GLOBAL"].proxies.some((m) => m.endsWith("-负载均衡")),
    JSON.stringify(pg["GLOBAL"].proxies));
  check("audit D3 every default-selected is a group member (plain)",
    (pdoc["proxy-groups"] || []).every((g) =>
      !g["default-selected"] ||
      (g.proxies || []).includes(g["default-selected"])) &&
    pg["Claude"]["default-selected"] === "美国",
    JSON.stringify(pg["Claude"]));
  const jpOnly = node("a7777777-7777-7777-7777-777777777777",
    "jp9.example.com", "🇯🇵 日本 tokyo-9");
  const jr = await shorten({ target: "clash", url: jpOnly });
  const jcode = (await jr.text()).split("/").pop();
  const jdoc = yamlLoad(await (await call("/m/" + jcode)).text());
  const jg = Object.fromEntries(
    (jdoc["proxy-groups"] || []).map((x) => [x.name, x]));
  check("audit D3 missing preselected region corrected to 默认代理",
    jg["Claude"]["default-selected"] === "默认代理" &&
    jg["TikTok"]["default-selected"] === "日本" &&
    (jdoc["proxy-groups"] || []).every((g) =>
      !g["default-selected"] ||
      (g.proxies || []).includes(g["default-selected"])),
    JSON.stringify(jg["Claude"]));
  check("audit D9 KV short-link record carries created timestamp",
    (() => {
      const rec = JSON.parse(env.KV.map.get("link:" + pcode2));
      return typeof rec.created === "string" &&
        !Number.isNaN(Date.parse(rec.created));
    })());
  check("audit icons: product icons on own origin, no third-party CDN",
    !pbody.includes("fastly.jsdelivr.net") &&
    pbody.includes(BASE + "/rules/icons/") &&
    pg["香港"].icon === BASE + "/rules/icons/WorldMap.svg" &&
    pg["香港-自动选择"].icon === BASE + "/rules/icons/Auto.svg" &&
    pg["GLOBAL"].icon === BASE + "/rules/icons/Global.svg",
    JSON.stringify(pg["香港"]));
  check("audit external-ui removed from skeleton and product",
    !("external-ui" in skeletonClash) &&
    !("external-ui-url" in skeletonClash) &&
    !pbody.includes("external-ui") && !pbody.includes("zashboard"));
  const iconEntries = manifest.filter((e) => e.dst.startsWith("icons/"));
  const skeletonIcons = [...new Set(
    JSON.stringify(skeletonClash)
      .match(/\/rules\/icons\/[A-Za-z]+\.svg/g) || [])];
  check("audit manifest mirrors 31 icons, 113 entries total",
    manifest.length === 113 && iconEntries.length === 31 &&
    iconEntries.every((e) => e.dst.endsWith(".svg")) &&
    skeletonIcons.every((u) =>
      manifest.some((e) => e.dst === u.slice("/rules/".length))),
    `${manifest.length} entries, ${iconEntries.length} icons`);
  const keysOf = (g) => Object.keys(g || {}).sort().join(",");
  check("audit D6 plain region template: tolerance 200, unified fields",
    pg["香港-自动选择"].tolerance === 200 &&
    pg["香港-负载均衡"].tolerance === 200 &&
    keysOf(pg["香港-自动选择"]) ===
      keysOf(pg["香港-负载均衡"]).replace(",strategy", "") &&
    ["url", "interval", "timeout", "lazy", "max-failed-times",
     "empty-fallback", "icon", "proxies"].every((k) =>
      k in pg["香港"] && k in pg["香港-自动选择"]));

  const entry = node("b1111111-1111-1111-1111-111111111111",
    "hk3.example.com", "🇭🇰 香港 hk-1");
  const exit = node("b2222222-2222-2222-2222-222222222222",
    "us3.example.com", "🇺🇸 美国 us-1");
  const cr = await shorten({ target: "clash", entry, exit });
  const ccode2 = (await cr.text()).split("/").pop();
  const cdoc2 = yamlLoad(await (await call("/m/" + ccode2)).text());
  const cg = Object.fromEntries(
    (cdoc2["proxy-groups"] || []).map((x) => [x.name, x]));
  check("audit D2 chain GLOBAL has region pair, no load-balance member",
    cg["GLOBAL"].proxies.includes("香港") &&
    cg["GLOBAL"].proxies.includes("香港-自动选择") &&
    !cg["GLOBAL"].proxies.some((m) => m.endsWith("-负载均衡")),
    JSON.stringify(cg["GLOBAL"].proxies));
  check("audit D3 every default-selected is a group member (chain)",
    (cdoc2["proxy-groups"] || []).every((g) =>
      !g["default-selected"] ||
      (g.proxies || []).includes(g["default-selected"])));
  check("audit D6 chain region fields match plain template",
    keysOf(cg["香港-自动选择"]) === keysOf(pg["香港-自动选择"]) &&
    keysOf(cg["香港"]) === keysOf(pg["香港"]) &&
    keysOf(cg["香港-负载均衡"]) === keysOf(pg["香港-负载均衡"]) &&
    cg["香港-自动选择"].tolerance === 200 &&
    cg["香港"].icon === BASE + "/rules/icons/WorldMap.svg");
  const sbDoc2 = JSON.parse(await (await call("/s/" + ccode2)).text());
  const sbTags2 = Object.fromEntries(
    (sbDoc2.outbounds || []).map((o) => [o.tag, o]));
  check("audit D4 chain sing-box TikTok/Crypto default 默认代理",
    sbTags2["TikTok"]?.default === "默认代理" &&
    sbTags2["Crypto"]?.default === "默认代理" &&
    sbTags2["TikTok"].outbounds.includes("默认代理"),
    JSON.stringify(sbTags2["TikTok"]));
  check("audit D6 chain sing-box region tolerance 200, selector default",
    sbTags2["香港-自动选择"]?.tolerance === 200 &&
    sbTags2["香港"]?.default === "香港-自动选择");
  const psb = await shorten({ target: "singbox", url: plainNodes });
  const psbCode = (await psb.text()).split("/").pop();
  const psbDoc = JSON.parse(await (await call("/s/" + psbCode)).text());
  const psbTags = Object.fromEntries(
    (psbDoc.outbounds || []).map((o) => [o.tag, o]));
  check("audit D6 plain sing-box region tolerance 200, selector default",
    psbTags["香港-自动选择"]?.tolerance === 200 &&
    psbTags["香港"]?.default === "香港-自动选择" &&
    !psbTags["南苏丹"] && !psbTags["中非共和国"] &&
    psbTags["TikTok"]?.default === "默认代理");
  const iconResp = await call("/rules/icons/Global.svg");
  check("audit icon mirror serves svg from own origin after refresh",
    iconResp.status === 200 &&
    (iconResp.headers.get("Content-Type") || "")
      .includes("image/svg+xml"),
    `got ${iconResp.status}`);
}

// ------------------------------------------ obfs=none normalization
// Providers hand out hysteria2 obfs=none for "no obfuscation";
// Mihomo reads any obfs value as enabled and rejects the whole
// config for the missing obfs password. none/empty (any case)
// strips obfs fields in every entrance (link / Clash YAML /
// sing-box JSON) and every output; salamander without a password
// drops the node; salamander with a password and snell http/tls
// survive verbatim.
{
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const enc = encodeURIComponent;
  const linkPool = [
    "vless://99999999-9999-9999-9999-999999999999@vl.example.com:443?security=none#VL-Plain",
    "hysteria2://pw@hy2none.example.com:443?sni=hy2none.example.com&obfs=none#HY2None",
    "hy2://pw@hy2caps.example.com:443?obfs=NONE&obfs-password=orphan#HY2Caps",
    "hysteria2://pw@hy2empty.example.com:443?obfs=&obfs-password=orphan#HY2Empty",
    "hysteria2://pw@hy2sala.example.com:443?obfs=salamander&obfs-password=obfspw#HY2Sala",
    "hysteria2://pw@hy2nopw.example.com:443?obfs=salamander#HY2SalaNoPw",
    "hysteria2://pw@hy2plain.example.com:443#HY2Plain",
    "snell://psk@snnone.example.com:443?version=4&obfs=none&obfs-host=x.example.com#SnellNone",
    "snell://psk@snhttp.example.com:443?version=4&obfs=http&obfs-host=bing.com#SnellHttp",
    "snell://psk@sntls.example.com:443?version=4&obfs=tls&obfs-host=bing.com#SnellTls",
  ].join("|");
  const noObfsKeys = (p) => p && !("obfs" in p) &&
    !("obfs-password" in p) && !("obfs-opts" in p);

  const clashDoc = yamlLoad(await (await call(
    `/conv?target=clash&url=${enc(linkPool)}`)).text());
  const cp = Object.fromEntries(
    (clashDoc.proxies || []).map((p) => [p.name, p]));
  check("obfs/link clash hy2 obfs=none stripped",
    noObfsKeys(cp["HY2None"]), JSON.stringify(cp["HY2None"]));
  check("obfs/link clash hy2 obfs=NONE+orphan password stripped",
    noObfsKeys(cp["HY2Caps"]), JSON.stringify(cp["HY2Caps"]));
  check("obfs/link clash hy2 obfs empty+orphan password stripped",
    noObfsKeys(cp["HY2Empty"]), JSON.stringify(cp["HY2Empty"]));
  check("obfs/link clash hy2 salamander+password kept",
    cp["HY2Sala"]?.obfs === "salamander" &&
    cp["HY2Sala"]?.["obfs-password"] === "obfspw",
    JSON.stringify(cp["HY2Sala"]));
  check("obfs/link clash hy2 salamander without password dropped",
    !cp["HY2SalaNoPw"]);
  check("obfs/link clash hy2 no obfs params stays clean",
    noObfsKeys(cp["HY2Plain"]), JSON.stringify(cp["HY2Plain"]));
  check("obfs/link clash snell obfs=none stripped",
    noObfsKeys(cp["SnellNone"]), JSON.stringify(cp["SnellNone"]));
  check("obfs/link clash snell obfs=http kept",
    cp["SnellHttp"]?.["obfs-opts"]?.mode === "http" &&
    cp["SnellHttp"]?.["obfs-opts"]?.host === "bing.com",
    JSON.stringify(cp["SnellHttp"]));
  check("obfs/link clash snell obfs=tls kept",
    cp["SnellTls"]?.["obfs-opts"]?.mode === "tls",
    JSON.stringify(cp["SnellTls"]));

  const sbDoc = JSON.parse(await (await call(
    `/conv?target=singbox&url=${enc(linkPool)}`)).text());
  const so = Object.fromEntries(
    (sbDoc.outbounds || []).map((o) => [o.tag, o]));
  check("obfs/link singbox hy2 obfs=none has no obfs object",
    so["HY2None"] && !("obfs" in so["HY2None"]),
    JSON.stringify(so["HY2None"]));
  check("obfs/link singbox hy2 salamander+password kept",
    so["HY2Sala"]?.obfs?.type === "salamander" &&
    so["HY2Sala"]?.obfs?.password === "obfspw",
    JSON.stringify(so["HY2Sala"]));
  check("obfs/link singbox salamander-no-password dropped, snell skipped",
    !so["HY2SalaNoPw"] && !so["SnellNone"] && !so["SnellHttp"]);

  const v2 = Buffer.from(await (await call(
    `/sub?target=v2ray&url=${enc(linkPool)}`)).text(),
    "base64").toString("utf8");
  const v2line = (frag) => v2.split("\n")
    .find((l) => l.includes("#" + frag)) || "";
  check("obfs/link v2ray hy2 obfs=none link has no obfs params",
    v2line("HY2None").startsWith("hysteria2://") &&
    !v2line("HY2None").includes("obfs"),
    v2line("HY2None"));
  check("obfs/link v2ray hy2 salamander params kept",
    v2line("HY2Sala").includes("obfs=salamander") &&
    v2line("HY2Sala").includes("obfs-" + "password=obfspw") &&
    v2line("HY2Sala"));
  check("obfs/link v2ray salamander-no-password and snell absent",
    !v2.includes("HY2SalaNoPw") && !v2.includes("SnellNone"));

  for (const target of ["surge", "loon"]) {
    const body = await (await call(
      `/sub?target=${target}&url=${enc(linkPool)}`)).text();
    const line = (name) => body.split("\n")
      .find((l) => l.startsWith(name + " =") ||
        l.startsWith(name + "=")) || "";
    check(`obfs/link ${target} hy2 obfs=none line has no obfs`,
      line("HY2None").includes("hysteria2") &&
      !line("HY2None").includes("obfs"), line("HY2None"));
    check(`obfs/link ${target} hy2 salamander kept`,
      line("HY2Sala").includes("obfs=salamander") &&
      line("HY2Sala").includes("obfs-" + "password=obfspw") &&
      line("HY2Sala"));
    check(`obfs/link ${target} snell none stripped, http kept`,
      line("SnellNone").includes("snell") &&
      !line("SnellNone").includes("obfs") &&
      line("SnellHttp").includes("obfs=http"),
      line("SnellNone") + " || " + line("SnellHttp"));
    check(`obfs/link ${target} salamander-no-password absent`,
      !body.includes("HY2SalaNoPw"));
  }
  const quanxBody = await (await call(
    `/sub?target=quanx&url=${enc(linkPool)}`)).text();
  check("obfs/link quanx hy2/snell skipped, vless present",
    quanxBody.includes("VL-Plain") &&
    !quanxBody.includes("HY2None") && !quanxBody.includes("SnellNone"));

  // Clash YAML entrance.
  const yamlPool = [
    "proxies:",
    "  - {name: YNone, type: hysteria2, server: y1.example.com, port: 443, password: pw, obfs: none}",
    "  - {name: YEmpty, type: hysteria2, server: y2.example.com, port: 443, password: pw, obfs: '', obfs-password: orphan}",
    "  - {name: YSala, type: hysteria2, server: y3.example.com, port: 443, password: pw, obfs: salamander, obfs-password: obfspw}",
    "  - {name: YNoPw, type: hysteria2, server: y4.example.com, port: 443, password: pw, obfs: salamander}",
    "  - {name: YSnellNone, type: snell, server: y5.example.com, port: 443, psk: p, version: 4, obfs-opts: {mode: none, host: x.example.com}}",
    "  - {name: YSnellHttp, type: snell, server: y6.example.com, port: 443, psk: p, version: 4, obfs-opts: {mode: http, host: bing.com}}",
    "  - {name: YSnellFlat, type: snell, server: y7.example.com, port: 443, psk: p, version: 4, obfs: tls}",
  ].join("\n");
  const yDoc = yamlLoad(await (await call(
    `/conv?target=clash&url=${enc(yamlPool)}`)).text());
  const yp = Object.fromEntries(
    (yDoc.proxies || []).map((p) => [p.name, p]));
  check("obfs/yaml clash hy2 obfs none/empty stripped",
    noObfsKeys(yp["YNone"]) && noObfsKeys(yp["YEmpty"]),
    JSON.stringify([yp["YNone"], yp["YEmpty"]]));
  check("obfs/yaml clash salamander kept, no-password dropped",
    yp["YSala"]?.obfs === "salamander" &&
    yp["YSala"]?.["obfs-password"] === "obfspw" && !yp["YNoPw"]);
  check("obfs/yaml clash snell mode none stripped, http kept",
    noObfsKeys(yp["YSnellNone"]) &&
    yp["YSnellHttp"]?.["obfs-opts"]?.mode === "http",
    JSON.stringify([yp["YSnellNone"], yp["YSnellHttp"]]));
  check("obfs/yaml clash snell flat obfs tls normalized to obfs-opts",
    yp["YSnellFlat"]?.["obfs-opts"]?.mode === "tls" &&
    !("obfs" in (yp["YSnellFlat"] || {})),
    JSON.stringify(yp["YSnellFlat"]));

  // sing-box JSON entrance.
  const sbIn = JSON.stringify({ outbounds: [
    { type: "hysteria2", tag: "JNone", server: "j1.example.com",
      server_port: 443, password: "pw", obfs: { type: "none" } },
    { type: "hysteria2", tag: "JSala", server: "j2.example.com",
      server_port: 443, password: "pw",
      obfs: { type: "salamander", password: "obfspw" } },
    { type: "hysteria2", tag: "JNoPw", server: "j3.example.com",
      server_port: 443, password: "pw", obfs: { type: "salamander" } },
    { type: "hysteria2", tag: "JPwOnly", server: "j4.example.com",
      server_port: 443, password: "pw", obfs: { password: "obfspw" } },
    { type: "hysteria2", tag: "JEmpty", server: "j5.example.com",
      server_port: 443, password: "pw", obfs: {} },
  ] });
  const jDoc = yamlLoad(await (await call(
    `/conv?target=clash&url=${enc(sbIn)}`)).text());
  const jp = Object.fromEntries(
    (jDoc.proxies || []).map((p) => [p.name, p]));
  check("obfs/json clash obfs type none stripped",
    noObfsKeys(jp["JNone"]), JSON.stringify(jp["JNone"]));
  check("obfs/json clash salamander kept, no-password dropped",
    jp["JSala"]?.obfs === "salamander" &&
    jp["JSala"]?.["obfs-password"] === "obfspw" && !jp["JNoPw"]);
  check("obfs/json clash password-only defaults salamander, empty clean",
    jp["JPwOnly"]?.obfs === "salamander" &&
    jp["JPwOnly"]?.["obfs-password"] === "obfspw" &&
    noObfsKeys(jp["JEmpty"]),
    JSON.stringify([jp["JPwOnly"], jp["JEmpty"]]));

  // Chain: exit hy2 obfs=none + salamander, entry plain vless.
  const exitPool = [
    "hysteria2://pw@chainnone.example.com:443?obfs=none#ChainNone",
    "hysteria2://pw@chainsala.example.com:443?obfs=salamander&obfs-password=obfspw#ChainSala",
    "hysteria2://pw@chainnopw.example.com:443?obfs=salamander#ChainNoPw",
  ].join("|");
  const chainDoc = yamlLoad(await (await call(
    `/chain?target=clash&entry=${enc(ENTRY)}&exit=${enc(exitPool)}`))
    .text());
  const chainExit = (chainDoc.proxies || [])
    .filter((p) => p["dialer-proxy"]);
  const cNone = chainExit.find((p) => p.name.includes("ChainNone"));
  const cSala = chainExit.find((p) => p.name.includes("ChainSala"));
  check("obfs/chain clash exit obfs=none stripped, dialer kept",
    !!cNone && noObfsKeys(cNone), JSON.stringify(cNone));
  check("obfs/chain clash exit salamander kept, no-password dropped",
    cSala?.obfs === "salamander" &&
    cSala?.["obfs-password"] === "obfspw" &&
    !chainExit.some((p) => p.name.includes("ChainNoPw")),
    JSON.stringify(cSala));
  const chainSb = JSON.parse(await (await call(
    `/chain?target=singbox&entry=${enc(ENTRY)}&exit=${enc(exitPool)}`))
    .text());
  const csNone = (chainSb.outbounds || [])
    .find((o) => String(o.tag).includes("ChainNone"));
  const csSala = (chainSb.outbounds || [])
    .find((o) => String(o.tag).includes("ChainSala"));
  check("obfs/chain singbox exit obfs=none clean with detour",
    !!csNone && !("obfs" in csNone) && !!csNone.detour,
    JSON.stringify(csNone));
  check("obfs/chain singbox exit salamander kept",
    csSala?.obfs?.type === "salamander" &&
    csSala?.obfs?.password === "obfspw", JSON.stringify(csSala));

  // Sole salamander-without-password node: explicit error, never a
  // broken config.
  const sole = await call(`/conv?target=clash&url=${enc(
    "hysteria2://pw@sole.example.com:443?obfs=salamander#SoleNoPw")}`);
  const soleBody = await sole.text();
  check("obfs/sole salamander-no-password errors explicitly",
    sole.status !== 200 || soleBody.includes("没有可用节点"),
    `status ${sole.status}: ${soleBody.slice(0, 120)}`);
}


// Single-node shape defects (2026-12-19 audit): TUIC link password,
// bare sing-box outbound (JSON / array / YAML), indented YAML paste,
// reserved group name as node name, socks5 sing-box emit, lowercase
// ws-opts host header.
{
  const yamlMod = await import("js-yaml");
  const yamlLoad = yamlMod.load || (yamlMod.default && yamlMod.default.load);
  const enc = encodeURIComponent;
  const clashOf = async (items) => {
    const doc = yamlLoad(await (await call(
      `/conv?target=clash&url=${enc(items)}`)).text());
    return Object.fromEntries(
      (doc.proxies || []).filter((x) => x && x.name)
        .map((x) => [x.name, x]));
  };
  const sbOf = async (items) => {
    const doc = JSON.parse(await (await call(
      `/conv?target=singbox&url=${enc(items)}`)).text());
    return Object.fromEntries(
      (doc.outbounds || []).filter((x) => x && x.tag)
        .map((x) => [x.tag, x]));
  };
  const UUID = "11111111-1111-1111-1111-111111111111";

  // 1. TUIC share link: password is the URL password part.
  const tuicLink =
    `tuic://${UUID}:tuicpw@tuic.example.com:443` +
    `?sni=tuic.example.com#TuicNode`;
  const tuicClash = await clashOf(tuicLink);
  check("single/tuic link clash password kept",
    tuicClash["TuicNode"]?.uuid === UUID &&
    tuicClash["TuicNode"]?.password === "tuicpw",
    JSON.stringify(tuicClash["TuicNode"]));
  const tuicSb = await sbOf(tuicLink);
  check("single/tuic link singbox password kept",
    tuicSb["TuicNode"]?.password === "tuicpw",
    JSON.stringify(tuicSb["TuicNode"]));
  const tuicV2 = Buffer.from(await (await call(
    `/sub?target=v2ray&url=${enc(tuicLink)}`)).text(),
    "base64").toString("utf8");
  check("single/tuic link v2ray round-trip password kept",
    tuicV2.includes(`tuic://${UUID}:tuicpw@`), tuicV2.trim());

  // 2. Bare sing-box outbound: JSON object, JSON array, YAML.
  const sbSingle = JSON.stringify({
    type: "vless", tag: "SbSingle", server: "sb.example.com",
    server_port: 443, uuid: UUID,
    tls: { enabled: true, server_name: "sb.example.com" },
    transport: { type: "ws", path: "/ws",
      headers: { host: "ws.example.com" } },
  });
  const sbClash = await clashOf(sbSingle);
  check("single/sb json outbound becomes clash node",
    sbClash["SbSingle"]?.port === 443 &&
    sbClash["SbSingle"]?.network === "ws" &&
    sbClash["SbSingle"]?.tls === true &&
    !("tag" in (sbClash["SbSingle"] || {})) &&
    !("server_port" in (sbClash["SbSingle"] || {})) &&
    !("transport" in (sbClash["SbSingle"] || {})),
    JSON.stringify(sbClash["SbSingle"]));
  check("single/sb json ws host header folded to Host",
    sbClash["SbSingle"]?.["ws-opts"]?.headers?.Host ===
      "ws.example.com" &&
    !("host" in (sbClash["SbSingle"]?.["ws-opts"]?.headers || {})),
    JSON.stringify(sbClash["SbSingle"]?.["ws-opts"]));
  const sbArr = JSON.stringify([{
    type: "shadowsocks", tag: "SbArr", server: "arr.example.com",
    server_port: 8388, method: "aes-256-gcm", password: "pw",
  }]);
  const arrClash = await clashOf(sbArr);
  check("single/sb json array outbound becomes clash ss node",
    arrClash["SbArr"]?.type === "ss" &&
    arrClash["SbArr"]?.port === 8388 &&
    arrClash["SbArr"]?.cipher === "aes-256-gcm" &&
    arrClash["SbArr"]?.password === "pw",
    JSON.stringify(arrClash["SbArr"]));
  const sbYaml = [
    "type: vless", "tag: SbYaml", "server: sby.example.com",
    "server_port: 443", `uuid: ${UUID}`,
    "tls:", "  enabled: true", "  server_name: sby.example.com",
    "transport:", "  type: ws", "  path: /ws",
    "  headers:", "    host: wsy.example.com",
  ].join("\n");
  const sbYamlClash = await clashOf(sbYaml);
  check("single/sb yaml outbound becomes clash node",
    sbYamlClash["SbYaml"]?.port === 443 &&
    sbYamlClash["SbYaml"]?.network === "ws" &&
    sbYamlClash["SbYaml"]?.["ws-opts"]?.headers?.Host ===
      "wsy.example.com" &&
    !("server_port" in (sbYamlClash["SbYaml"] || {})),
    JSON.stringify(sbYamlClash["SbYaml"]));

  // 3. Indented YAML paste (copied from under proxies:).
  const indentedList = [
    "  - name: IndentA", "    type: vless",
    "    server: a.example.com", "    port: 443",
    `    uuid: ${UUID}`,
    "  - name: IndentB", "    type: ss",
    "    server: b.example.com", "    port: 8388",
    "    cipher: aes-256-gcm", "    password: pw",
  ].join("\n");
  const indClash = await clashOf(indentedList);
  check("single/indented yaml list both nodes kept",
    indClash["IndentA"]?.type === "vless" &&
    indClash["IndentB"]?.type === "ss" &&
    indClash["IndentB"]?.port === 8388,
    JSON.stringify(Object.keys(indClash)));
  const indentedSingle = [
    "  - name: IndentSingle", "    type: vless",
    "    server: c.example.com", "    port: 443",
    `    uuid: ${UUID}`,
  ].join("\n");
  const indSingle = await clashOf(indentedSingle);
  check("single/indented yaml single list item kept",
    indSingle["IndentSingle"]?.server === "c.example.com",
    JSON.stringify(Object.keys(indSingle)));
  const indentedMap = [
    "  name: IndentMap", "  type: vless",
    "  server: d.example.com", "  port: 443",
    `  uuid: ${UUID}`,
  ].join("\n");
  const indMap = await clashOf(indentedMap);
  check("single/indented yaml single mapping kept",
    indMap["IndentMap"]?.server === "d.example.com",
    JSON.stringify(Object.keys(indMap)));

  // 4. Node named exactly a reserved group name survives, renamed.
  const reservedYaml = [
    "proxies:",
    `  - {name: 自动选择, type: vless, server: r1.example.com, port: 443, uuid: ${UUID}}`,
    `  - {name: 默认代理, type: vless, server: r2.example.com, port: 443, uuid: ${UUID}}`,
    `  - {name: GLOBAL, type: vless, server: r3.example.com, port: 443, uuid: ${UUID}}`,
  ].join("\n");
  const resClash = await clashOf(reservedYaml);
  check("single/reserved names renamed not dropped (clash)",
    !!resClash["节点-自动选择"] && !!resClash["节点-默认代理"] &&
    !!resClash["节点-GLOBAL"],
    JSON.stringify(Object.keys(resClash)));
  const resSb = await sbOf(reservedYaml);
  check("single/reserved names renamed not dropped (singbox)",
    !!resSb["节点-自动选择"] && !!resSb["节点-默认代理"] &&
    !!resSb["节点-GLOBAL"],
    JSON.stringify(Object.keys(resSb)));

  // 5. socks5 node emits a sing-box socks outbound; ssr stays an
  // explicit error.
  const socksYaml = [
    "name: SocksNode", "type: socks5",
    "server: socks.example.com", "port: 1080",
    "username: su", "password: sp",
  ].join("\n");
  const socksSb = await sbOf(socksYaml);
  check("single/socks5 singbox socks outbound",
    socksSb["SocksNode"]?.type === "socks" &&
    socksSb["SocksNode"]?.version === "5" &&
    socksSb["SocksNode"]?.server_port === 1080 &&
    socksSb["SocksNode"]?.username === "su" &&
    socksSb["SocksNode"]?.password === "sp",
    JSON.stringify(socksSb["SocksNode"]));
  const ssrYaml = [
    "name: SsrNode", "type: ssr", "server: ssr.example.com",
    "port: 8388", "cipher: aes-256-gcm", "password: pw",
    "protocol: origin", "obfs: plain",
  ].join("\n");
  const ssrResp = await call(
    `/conv?target=singbox&url=${enc(ssrYaml)}`);
  const ssrBody = await ssrResp.text();
  check("single/ssr singbox explicit error",
    ssrResp.status !== 200 || ssrBody.includes("没有可用节点"),
    `status ${ssrResp.status}: ${ssrBody.slice(0, 120)}`);

  // 6. Lowercase ws-opts host from YAML and JSON entrances.
  const wsYaml = [
    "name: WsYaml", "type: vless", "server: w.example.com",
    "port: 443", `uuid: ${UUID}`, "network: ws",
    "ws-opts:", "  path: /ws", "  headers:",
    "    host: wshost.example.com",
  ].join("\n");
  const wsYamlClash = await clashOf(wsYaml);
  check("single/ws yaml lowercase host folded to Host",
    wsYamlClash["WsYaml"]?.["ws-opts"]?.headers?.Host ===
      "wshost.example.com" &&
    !("host" in (wsYamlClash["WsYaml"]?.["ws-opts"]?.headers || {})),
    JSON.stringify(wsYamlClash["WsYaml"]?.["ws-opts"]));
  const wsYamlSb = await sbOf(wsYaml);
  check("single/ws yaml singbox transport Host kept",
    wsYamlSb["WsYaml"]?.transport?.headers?.Host ===
      "wshost.example.com",
    JSON.stringify(wsYamlSb["WsYaml"]?.transport));
  const wsJson = JSON.stringify({
    name: "WsJson", type: "vless", server: "wj.example.com",
    port: 443, uuid: UUID, network: "ws",
    "ws-opts": { path: "/ws",
      headers: { host: "wjhost.example.com" } },
  });
  const wsJsonClash = await clashOf(wsJson);
  check("single/ws json lowercase host folded to Host",
    wsJsonClash["WsJson"]?.["ws-opts"]?.headers?.Host ===
      "wjhost.example.com" &&
    !("host" in (wsJsonClash["WsJson"]?.["ws-opts"]?.headers || {})),
    JSON.stringify(wsJsonClash["WsJson"]?.["ws-opts"]));
}


// ss2022 (SIP022): plain method:password userinfo, password kept.
{
  const K16 = "AAECAwQFBgcICQoLDA0ODw==";
  const K32 = "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=";
  const cases = [
    [`ss://2022-blake3-aes-128-gcm:${encodeURIComponent(K16)}@a.example.com:8388#SS2022A`,
     "2022-blake3-aes-128-gcm", K16, "SS2022A"],
    [`ss://2022-blake3-aes-256-gcm:${encodeURIComponent(K32)}@a.example.com:8388#SS2022B`,
     "2022-blake3-aes-256-gcm", K32, "SS2022B"],
    [`ss://2022-blake3-chacha20-poly1305:${encodeURIComponent(K32)}@a.example.com:8388#SS2022C`,
     "2022-blake3-chacha20-poly1305", K32, "SS2022C"],
    ["ss://aes-256-gcm:plainpw@a.example.com:8388#SSPlain",
     "aes-256-gcm", "plainpw", "SSPlain"],
  ];
  for (const [link, cipher, pwd, name] of cases) {
    const r = await call(`/conv?target=clash&url=${encodeURIComponent(link)}`);
    const body = await r.text();
    check(`ss2022/clash ${name} cipher+password kept`,
      body.includes(`cipher: ${cipher}`) &&
      body.includes(`password: ${pwd}`), body.slice(0, 200));
    const r2 = await call(
      `/conv?target=singbox&url=${encodeURIComponent(link)}`);
    const ob = (JSON.parse(await r2.text()).outbounds || [])
      .find((o) => o.tag === name);
    check(`ss2022/singbox ${name} method+password kept`,
      ob?.method === cipher && ob?.password === pwd,
      JSON.stringify(ob));
    const r3 = await call(
      `/conv?target=v2ray&url=${encodeURIComponent(link)}`);
    const out = Buffer.from((await r3.text()).trim(), "base64")
      .toString("utf8");
    check(`ss2022/v2ray ${name} link form`,
      cipher.startsWith("2022-")
        ? out.startsWith(`ss://${cipher}:`) &&
          out.includes(encodeURIComponent(pwd))
        : out.startsWith("ss://"), out);
  }
}


// sing-box selector defaults explicit (2026-12-26): every
// selector names a default member; 直连 defaults to direct
// (REJECT only as an explicit choice), 远控工具 to 直连,
// AdBlock to REJECT, policy groups and 漏网之鱼 to 默认代理.
{
  const hk = "vless://11111111-1111-1111-1111-111111111111" +
    "@example.com:443?encryption=none&security=tls" +
    "&sni=example.com&type=ws&host=example.com&path=%2Fws" +
    "#%F0%9F%87%AD%F0%9F%87%B0%20HongKong-01";
  const us = "vless://22222222-2222-2222-2222-222222222222" +
    "@example.org:443?encryption=none&security=tls" +
    "&sni=example.org&type=ws&host=example.org&path=%2Fws" +
    "#%F0%9F%87%BA%F0%9F%87%B8%20US-01";
  const want = { "直连": "direct", "远控工具": "直连",
    "AdBlock": "REJECT", "漏网之鱼": "默认代理",
    "YouTube": "默认代理", "TikTok": "默认代理",
    "香港": "香港-自动选择" };
  for (const [label, path, mainDefault] of [
    ["plain", `/conv?target=singbox&url=` +
      encodeURIComponent(hk + "\n" + us), "自动选择"],
    ["chain", `/chain?target=singbox&entry=` +
      encodeURIComponent(hk) + "&exit=" +
      encodeURIComponent(us), "链式落地"],
  ]) {
    const cfg = JSON.parse(await (await call(path)).text());
    const sels = (cfg.outbounds || [])
      .filter((o) => o.type === "selector");
    check(`sb-default/${label} every selector explicit default`,
      sels.length > 0 && sels.every((o) => o.default &&
        (o.outbounds || []).includes(o.default)),
      JSON.stringify(sels.filter((o) => !o.default)
        .map((o) => o.tag)));
    for (const [tag, def] of Object.entries(want)) {
      const g = sels.find((o) => o.tag === tag);
      check(`sb-default/${label} ${tag} defaults ${def}`,
        g?.default === def, JSON.stringify(g));
    }
    const main = sels.find((o) => o.tag === "默认代理");
    check(`sb-default/${label} 默认代理 defaults ${mainDefault}`,
      main?.default === mainDefault, JSON.stringify(main));
    const direct = sels.find((o) => o.tag === "直连");
    check(`sb-default/${label} 直连 members direct first, ` +
      "REJECT last choice",
      direct?.outbounds?.[0] === "direct" &&
      direct.outbounds.includes("REJECT"),
      JSON.stringify(direct?.outbounds));
  }
}


console.log(failures === 0
  ? "SMOKE OK — all assertions passed"
  : `SMOKE FAILED — ${failures} assertion(s) failed`);
process.exit(failures === 0 ? 0 : 1);
