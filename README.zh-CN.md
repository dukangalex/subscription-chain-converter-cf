[English](README.md) | **简体中文**

<p align="center"><img src="logo.svg" width="96" alt="Subscription Converter logo"></p>

# 订阅转换器（链式代理）— Cloudflare Workers（歧舌）

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/dukangalex/subscription-chain-converter-cf)


一个完全自托管的订阅转换器（Mihomo / Clash 与 sing-box），生成配置对齐
**Mihomo v1.19.35**（字段均在该内核配置模式内，
`dns.fake-ip-disable-mapping` 固定为 `false` 保留 IP→域名映射缓存，
snell `userkey`、gost-relay `ws`/`ws-opts`、vless xhttp
`max-receive-buffer-per-stream` 等新字段转换不丢失），整体
运行在**你自己的** Cloudflare 账号上。粘贴节点或订阅链接，即可
通过不透明的短链接得到链式代理配置（入口一跳 → 出口一跳）。
规则文件只取官方来源（MetaCubeX、SagerNet），每日镜像进你自己
的 KV，你的原始订阅链接不会离开你的账号。

**对 fork 友好：** 上方的 Deploy to Cloudflare 按钮会自动把
仓库克隆到你的账号。如果你更想用一个能往回推改动的 fork，
先 fork 再从 fork 部署也可以——下面每条路径从 fork 走完全一样：
改克隆地址，或在 Pages 的 Git 集成里选你的 fork。本仓库不与
原账号绑定（`wrangler.toml` 里没有写死任何账号专属的 ID，部署
流程会自己开通存储并填入 ID）。

## 快速上手

### 方式 A —— 一键部署（推荐）

1. 点上方的 **Deploy to Cloudflare** 按钮，按向导走完：它会把
   仓库克隆到你的 GitHub、创建 KV 命名空间、R2 存储桶与 D1
   数据库，并部署 Worker。
2. 打开你的 Worker 域名。转换页面即刻可用，只差规则镜像的
   首次填充。
3. 不用再做别的：页面会自己填充规则镜像。镜像为空时，打开
   页面就会在后台自动开始填充，页面顶部也会出现提示条，想
   立刻填完点一下「立即填充」按钮即可（第一次不需要令牌；
   填充内容是内置清单里的文件，共 113 个：82 个官方规则
   文件加 31 个分组图标）。习惯命令
   行的也可以用
   `curl -X POST https://<你的 Worker 域名>/admin/refresh`
   触发同一件事，返回形如 `{"ok":113,"failed":[]}` 的 JSON
   状态。填充完成后，每天由 Cron 触发器（北京时间 04:35）
   保持镜像更新，之后再调用这个接口就需要令牌（见下）。
4. 可选——给后续手动刷新设一个令牌：Cloudflare 控制台 →
   Workers & Pages → 你的 Worker → 设置 → 变量和机密 → 添加
   机密 `REFRESH_TOKEN`，值填一段随机字符串。之后手动刷新带
   `-H "Authorization: Bearer <REFRESH_TOKEN>"` 即可。
5. 可选——在 Worker 的设置 → 域名和路由里绑定自定义域名。

### 方式 B —— 克隆后一条命令

前置条件：一个 Cloudflare 账号、Node.js 18+、已登录 wrangler
（`npx wrangler login`）。

```bash
git clone https://github.com/dukangalex/subscription-chain-converter-cf
cd subscription-chain-converter-cf
bash deploy.sh                # 或：bash deploy.sh sub.example.com
```

脚本会安装依赖、创建 KV 命名空间、R2 存储桶与 D1 数据库并把
ID 写进 `wrangler.toml`，生成 `REFRESH_TOKEN` 并存为 Worker
机密，然后部署、填充规则镜像并做冒烟测试。令牌会打印在结尾
——请保存好；重跑脚本会生成新令牌。

### 方式 C —— 手动 wrangler

```bash
npm install
npx wrangler kv namespace create KV            # 记下 id
npx wrangler kv namespace create KV --preview  # 记下 preview id
# 把两个 id 填进 wrangler.toml（取消 id 行的注释再填入）
npx wrangler secret put REFRESH_TOKEN          # 粘贴一段随机令牌
npx wrangler deploy
curl -X POST https://<你的 Worker 域名>/admin/refresh \
  -H "Authorization: Bearer <REFRESH_TOKEN>"
```

## 部署到 Pages

同一份代码也能部署到 **Cloudflare Pages**（Pages Functions
高级模式）：`npm run build:pages` 把 Worker 打包成单个
`dist-pages/_worker.js`，冒烟测试对它跑与源码模块相同的 37 项
断言。两种进法：

**A. Pages Git 集成（从 fork 部署时最合适）。**

1. Fork 本仓库，然后在 Cloudflare 控制台：
   Pages → 创建 → 连接到 Git → 选你的 fork。
2. 构建设置：构建命令 `npm run build:pages`，构建输出目录
   `dist-pages`。部署。
3. 在 Pages 项目的设置 → 函数里加绑定：KV 命名空间绑为 `KV`、
   R2 桶绑为 `RULES`、D1 数据库绑为 `DB`（没有就当场新建），
   再在设置 → 环境变量里加机密 `REFRESH_TOKEN`。重新部署一次
   让绑定生效。
4. 用快速上手第 3 步那个免令牌的首次调用填充规则镜像。

**B. Wrangler 命令行。**

```bash
npm install
npm run deploy:pages   # 先构建，再 wrangler pages deploy dist-pages
```

第一次运行会让你创建或选择 Pages 项目；`wrangler.toml` 里
声明的绑定会应用到这个项目上。

**一个真实差别：Pages 没有定时触发器**，所以每日规则刷新需要
外部触发。最省事的是在你的 fork 里放一个 GitHub Actions
工作流——把下面的内容存为 `.github/workflows/refresh-rules.yml`，
并设两个仓库机密（`PAGES_URL` = 你的部署地址，`REFRESH_TOKEN`）：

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

任何能定时打这个接口的外部 cron 服务也可以，手动刷新同理。
Workers 部署不受影响——它们保留原生的定时触发器。

## 使用页面

在浏览器打开 Worker 根地址即可，不需要任何额外设置：

- **粘贴即用。** 两个页签（普通转换 / 链式代理）逐行接受节点
  URI 与订阅链接混合输入；结果区给出短链接的三种字母形态
  （`/c/`、`/m/`、`/s/`），每条带复制按钮。字母决定输出格式，
  所以同一个短码能同时服务两种客户端。
- **一键导入客户端。** Clash 与 sing-box 目标的链接行带导入
  按钮（`clash://` / `sing-box://` 深链），把订阅直接递给
  客户端 App。
- **恢复之前的生成。** 每条短链接的输入都存在 KV 里；把短码
  （或完整链接）粘进恢复框，表单会原样回填，可以微调后
  重新生成。
- 短链服务不可用时，页面会退回到长的 `/conv`、`/sub` 或
  `/chain` 链接，而不是直接失败。

## 支持的协议

输入形态：分享链接、订阅地址、base64 整块、整块 Clash YAML、整块
sing-box JSON（含 WireGuard `endpoints`）、整块 WireGuard `.conf`
（wg-quick / wgcf 的 WARP 配置），以及不带 `proxies:` 头的单个
Clash YAML 节点（如从 Mihomo 配置里复制出的一个 WireGuard 节点），
可任意混填。

| 协议 | Mihomo | sing-box | Surge | Loon | Quantumult X | V2Ray 链接 |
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
| HTTP(S) 端点 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| WireGuard / WARP | ✓ | ✓（endpoint） | ✓ | ✓ | — | ✓（`wireguard://`） |
| MASQUE | ✓ | — | — | — | — | — |

说明：

- WireGuard 输入：整块 `.conf`，或 `wireguard://` / `wg://` 链接
  （私钥在 userinfo，`publickey`/`address`/`reserved`/`mtu`/`dns`/
  `presharedkey`/`keepalive` 在 query）。WARP 按你提供的配置转换
  （如 wgcf 生成的 `.conf`），本工具不注册 WARP 账号。wgcf 配置不
  带 `reserved`（client_id）——端点需要时，在 `[Peer]` 段加一行
  `Reserved = a,b,c` 或在链接里加 `reserved=a,b,c`；缺失时部分
  WARP 端点会拒绝握手。多 `Address` 的 `.conf`（如 ULA 与公网
  /64 并存，多行或逗号分隔）同样支持：单值字段（Mihomo
  `ip`/`ipv6`、Surge `self-ip`、Loon `interface-ip`）不论顺序都
  以公网地址作出口源，sing-box/V2Ray 保留全部地址且公网在前，
  `AllowedIPs = ::/0` 原样保留；只有 ULA 时如实保留，不编造。
- MASQUE 输入是 Mihomo YAML 节点（`type: masque`，如 usque 为 WARP
  CONNECT-IP 生成的配置），或整块 WARP MASQUE 账号 JSON
  （`private_key` + `endpoint_pub_key` + `endpoint_v4`/`endpoint_v6`，
  注册工具导出的形态），只输出 Mihomo：sing-box 正式版尚无
  MASQUE endpoint（1.15.0 alpha/beta），Surge/Loon/Quantumult X
  也没有 MASQUE 语法。只给 MASQUE 节点却选不支持的格式时会明确
  报错，不静默丢弃。账号 JSON 取主端点、端口 443
  （`endpoint_h2_*` 是 HTTP/2 备选端点，仅在没有主端点时以
  `network: h2` 使用）；账号字段（`license`/`id`/`access_token`）
  不进产物。
- MASQUE 作链式出口时默认 `network: h2`（CONNECT-IP 走 HTTP/2，
  TCP 经入口）。YAML 节点里显式写的 `network:` 予以保留；
  普通转换保持 QUIC 默认。
- WireGuard 节点可放链式任一层：Mihomo 用 `dialer-proxy`、
  sing-box 用 endpoint `detour`、Surge 用 `underlying-proxy`、
  Loon 用 Chain 策略。
- 链式分组与 AngelaMihomo 一致：默认代理第一，其后是可见的
  链式落地与链式入口 select 组（各默认其隐藏自动子组，本层
  节点可手动选），策略组居中，地区组最后。出口节点经链式
  入口组拨号（`dialer-proxy` / `detour`；Surge
  `underlying-proxy`、Loon Chain、Quantumult X `via-server`）。
- **真链式，不带公共 NAT64。** 链式流量全程入口到出口，
  IPv4 目标绝不绕入口。产物不注入公共 DNS64/NAT64 段：
  纯 IPv6 出口接 IPv4 目标只靠出口自带的 NAT64，节点自身
  的 NAT64 字段（`dns`、`remote-dns-resolve`、
  `allowed-ips` / `allowed_ips` 里的 `64:ff9b::/96` 等）
  原样保留、不删除不改写。出口没有自有 NAT64 时，纯
  IPv6 出口的 IPv4 就不通——fail-closed，绝不回落入口。
  IP 字面量 IPv4 目标经纯 IPv6 出口同样不通。
- **Loon / V2Ray 链式边界。** Loon 只有选中 `⛓ 链式代理`
  Chain 策略时才是真链式；单独选链式落地或某个出口节点会
  绕过入口、直连出口。V2Ray 分享链接没有链式概念：链式请求
  降级为只发出口层的普通链接，入口被丢弃。
- Quantumult X 没有 WireGuard/MASQUE 语法，这类节点在那边跳过
  （产物里带注释说明），不输出坏行。

## 工作原理

一切都在单个 Worker 里运行。KV 是基线存储；R2 与 D1 组成
可选的进阶层，绑定存在时 Worker 自动使用（见下一节）：

| 事项 | 实现 |
|---|---|
| 短链记录 | 绑定了 D1 时存 D1 `links` 表，否则存 KV 键 `link:<code>` |
| 内容去重 | D1 哈希查询（同输入 → 同短码），否则 KV 键 `idx:<sha256>` |
| 规则镜像 | 绑定了 R2 时存 R2 对象，否则 KV 键 `rule:<dst>`；经 `GET /rules/<path>` 提供 |
| 刷新状态 | KV 键 `meta:rules_status`，绑定 D1 时另加一行 `refresh_log` |
| 规则刷新 | Cron 触发器 `35 20 * * *` UTC + `POST /admin/refresh` |
| 配置骨架 | 打包在 `src/` 里；`__PUBLIC_ORIGIN__` 在生成时按请求替换为请求自身的来源 |

## 进阶存储：R2 + D1

全新的一键部署与 `deploy.sh` 部署自动从这一层起步，无需
配置。每个服务存什么：

- **R2 —— 规则镜像。** 对象存储是 113 个镜像文件（82 个
  规则文件加 31 个分组图标）的天然归宿，
  其中包括约 16.5 MB 的 `geoip.dat`：不用再惦记 KV 单值
  25 MB 的上限，读写也不再占用 KV 的配额。R2 免费层
  （10 GB 存储、出站免费）覆盖这份镜像绰绰有余。
- **D1 —— 短链存储。** 短链记录是结构化数据：`links` 表
  （短码、种类、目标、输入、内容哈希、创建时间）让去重变成
  一次索引查询，在 `hits` 列里统计每次取用（`GET /api/link/<code>`
  的 JSON 里可见），`refresh_log` 表保存规则刷新的审计历史。
  表结构由 Worker 首次使用时懒创建——没有迁移步骤。D1 免费层
  （每天 500 万行读 / 10 万行写）远超个人转换器的流量。

兼容性是刻意设计：绑定是可选的。只有 KV 的部署（老安装，
或绑定被移除）照常工作，读取按 D1 → KV、R2 → KV 回退，
启用 R2 层之前镜像进 KV 的规则文件继续提供服务，某一次
调用里 D1 失败就为那一次回退 KV。给现有部署启用这一层
只需绑上桶和数据库——之后创建的链接进 D1，下一次规则
刷新把镜像落进 R2。

接口：`GET /`（页面）、`GET /chain`、`GET /conv`、`GET /sub`、
`GET /version`、`POST /shorten`、`GET /c|m|s/<code>`、
`GET /rules/<path>`、`GET /api/link/<code>`（把存下的记录以
JSON 返回给页面的恢复框；短码就是它那条记录的持有凭证）、
`POST /admin/refresh`。

生成的链式配置已与参考 Python 实现的输出做过深度相等校验
（解析后的 JSON/YAML）。完整的实现规格在姊妹 VPS 仓库：
<https://github.com/dukangalex/subscription-chain-converter>

## 免费额度可行性

KV 免费层：1 GB 存储、每天 10 万次读、1000 次写。只有 KV 的
部署里，一次完整的规则刷新写约 113 个键（113 个文件 + 状态），
不到每日写预算的十分之一；最大的单值 `clash/geoip.dat` 约
16.5 MB，在 KV 单值 25 MB 上限之内，整个镜像远小于 1 GB。
在进阶层，镜像住在 R2 里（10 GB 免费存储、出站不收费），
一次刷新只剩 KV 的一个状态键写入，D1 接住短链流量（每天
500 万行读 / 10 万行写，免费）。

一个注意事项：Workers **免费计划每次调用只允许 50 个
子请求**，而一次完整刷新要拉 113 个文件。所以在免费计划上，
单次刷新会增量式填镜像——失败的条目保留上次的副本，后续
运行（定时或手动）会把缺口补上。想要保证一次填满，Workers
付费计划会提高子请求上限。其余一切（生成、短链、规则提供）
都稳稳落在免费层之内。

## 差异与限制

- **六种格式全部原生生成**（clash、sing-box、v2ray、surge、
  loon、quanx）——不涉及任何外部转换器。六种之外的 `/sub`
  目标可以选用你自己的外部 subconverter 承接：设置变量
  `EXTERNAL_SUBCONVERTER_URL` 后转发过去；没设，这类请求
  返回 501。这个变量刻意没有预声明，所以一键部署永远不会
  向你索要它。
- **没有脚本兜底。** 内置构建器建不出来时，请求以 502 失败，
  不降级到第二条路径。
- **YAML 格式**来自 js-yaml；折行与引号风格可能与其他生成器
  有外观差异。校验过的是解析后的内容相等。
- **KV 是最终一致**：新建的短链通常立即可读，但个别地区
  传播可能短暂滞后。
- **DNS 双栈（IPv4+IPv6）**：Clash 国内解析（阿里 / DNSPod，
  v4+v6 DoH 端点）标 `#DIRECT`，海外解析（Cloudflare / Google，
  v4+v6）走主选择器，无 fallback；sing-box 为 `prefer_ipv4`，
  fake-ip 带 `inet6_range`，另有 `dns-cn6` 专用服务器承接
  国内 AAAA 查询。IPv6 目标正常路由，不拒绝。ECH 专用
  `ech-dns` 引导保持 IPv4。
- **ECH**：带 ECH 的条目在生成时从阿里 DNS 的 DoH 拉取
  ECHConfigList 并内联（PEM 标签 `ECH CONFIGS`），另有专用
  的 `ech-dns` 路由兜底。
- **首次启动**：`POST /admin/refresh` 只在镜像从未刷新过时
  接受免令牌调用。刷新只下载打包清单里的官方地址；第一次
  成功之后，令牌永远必填。
- **版本提示**：页面拉取本仓库的 `VERSION` 文件，与页面
  内置版本比对，仅在有新版本时显示提示。检查结果在浏览器
  缓存 24 小时（窗口内不重复拉取），提示可关闭——关闭后
  该版本不再弹出。
- **不内嵌外部 UI**：生成的 clash 配置不带 `external-ui` /
  `external-ui-url`（原 zashboard 下载已移除），分组图标
  由你自己部署的镜像提供（`/rules/icons/…`），生成配置
  不再把客户端指向任何第三方下载。

## 数据流向

短链记录——包括带令牌的原始订阅链接——只存在**你自己的**
Cloudflare KV 命名空间里。生成在 Cloudflare 边缘完成；订阅
源、官方规则文件与 ECH 查询都从 Cloudflare 的出口 IP 发出。
客户端从你的 Worker 域名拉配置和规则文件。没有任何东西会
发给第三方转换器，Worker 也不会把请求链接写进任何日志。

## 文件

```
package.json          名称、js-yaml + wrangler + esbuild 锁定版本、脚本（含 Pages 构建/部署）
wrangler.toml         Worker 配置（KV + R2 + D1 绑定、定时、变量）
deploy.sh             一条命令部署 + 冒烟测试
src/worker.js         Worker 本体（页面、摄入、构建器、KV、HTTP）
src/skeleton_clash.json    配置骨架（分组、规则、DNS）
src/skeleton_singbox.json  配置骨架
src/rules_manifest.json    每日镜像的 113 个来源（82 规则 + 31 图标）
test/smoke.mjs        打桩 KV/fetch 的测试台：node test/smoke.mjs
```

## 致谢

本项目建立在以下第三方成果之上：

- **规则数据** —— 每日镜像的规则文件只取官方来源：mihomo 用
  [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat)，
  sing-box 用 SagerNet 的
  [sing-geosite](https://github.com/SagerNet/sing-geosite) 与
  [sing-geoip](https://github.com/SagerNet/sing-geoip)。镜像的
  意义就是让每个部署从自己的存储里原样提供这些文件。
- **MaxMind GeoLite2** —— 镜像的 `GeoLite2-ASN.mmdb` ASN
  数据库是 MaxMind 的 GeoLite2 数据（经上述 MetaCubeX
  镜像）；GeoLite2 是 MaxMind, Inc. 的商标。
- **HiClash 图标** —— 镜像在 `icons/` 下的分组图标中，29 个
  来自 [HiClash](https://github.com/dukangalex/HiClash)
  图标集（`assets-v1`），由你自己的部署原样再提供。
- **Simple Icons** —— Claude 与 GitHub 分组图标
  （`assets/icons/Claude.svg`、`assets/icons/GitHub.svg`）由
  [Simple Icons](https://simpleicons.org/)（CC0 1.0）的
  Claude、GitHub glyph 制作。Claude 为 Anthropic 的商标，
  GitHub 为 GitHub, Inc. 的商标；商标归各自权利人所有，
  此处仅用于标识对应的策略组。
- **js-yaml**（[nodeca/js-yaml](https://github.com/nodeca/js-yaml)）
  ——唯一的运行时依赖，用于 YAML 的解析与生成。
- **格式参考** —— Surge、Loon、Quantumult X 的原生渲染器是
  对照 [subconverter](https://github.com/tindy2013/subconverter)
  的生成器与各客户端自己的文档、示例配置写成的（Surge 手册、
  Loon 示例配置、Quantumult X 的 `sample.conf`）。输出格式
  本身属于 mihomo 与 sing-box 项目及其客户端生态。
- **部署形态** —— 本版的呈现方式（仓库根即 Worker 工程、一键
  部署按钮、快速上手的编排）借鉴了
  [sublink-worker](https://github.com/7Sageer/sublink-worker)
  的形态。
- **阿里 DNS 的 DoH** —— 生成时查询它来解析 ECH 配置。
- **构建工具** —— wrangler 与 esbuild 用于打包与部署；它们
  是开发工具，没有代码进入 Worker 本体。

其余一切——构建器、链式组装、短链接、页面——均为本项目原创。
