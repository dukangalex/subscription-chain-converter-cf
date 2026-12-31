// subscription-converter — Cloudflare Workers variant.
//
// A port of the VPS Python service (landing_server.py) to a single
// Worker. Behavioural parity target: the Python service's PRIMARY
// (own-skeleton) builders. The node-script fallback path and the
// templates/ fallback of the Python service are not portable to
// Workers and are intentionally absent (see README.md).
//
// Storage (KV binding "KV", always used):
//   link:<code>        JSON short-link record
//   idx:<sha256hex>    content identity index -> code
//   rule:<dst>         mirrored rule file bytes (manifest dst paths)
//   meta:rules_status  JSON of the last rules refresh
//
// Optional advanced bindings (used when present, KV stays the
// fallback so existing deployments keep working unchanged):
//   DB    (D1)   links table (records + content hash + hit counts)
//                and a refresh_log table
//   RULES (R2)   the rule mirror as objects under their dst paths;
//                reads try R2 first, then the KV copy
//
// The bundled skeletons (skeleton_clash.json / skeleton_singbox.json)
// carry the literal placeholder __PUBLIC_ORIGIN__ in their rule URLs;
// it is replaced at generation time with the origin of the incoming
// request, so generated configs always point back at this deployment.
import { load as yamlLoad, dump as yamlDump } from "js-yaml";
import skeletonClash from "./skeleton_clash.json" with { type: "json" };
import skeletonSingbox from "./skeleton_singbox.json" with { type: "json" };
import rulesManifest from "./rules_manifest.json" with { type: "json" };

const BROWSER_UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) " +
  "AppleWebKit/537.36 (KHTML, like Gecko) " +
  "Chrome/126.0 Safari/537.36");
const REFRESH_UA = ("Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0 Safari/537.36");
const GROUP_TYPES = new Set(["selector", "urltest"]);
const BUILTIN_TYPES = new Set(["direct", "block", "dns"]);
const ENTRY_AUTO = "链式入口";
const EXIT_AUTO = "链式落地";
const ENTRY_AUTO_SUB = "链式入口-自动选择";
const EXIT_AUTO_SUB = "链式落地-自动选择";
const CHAIN_GROUPS = [ENTRY_AUTO, EXIT_AUTO, ENTRY_AUTO_SUB, EXIT_AUTO_SUB];
const PLAIN_EXIT = "出口优选";

// Region definitions ported from the user's HiClash mihomoScript.js
// (regionDefinitions, 211 regions): [name, flag, regex source]. The
// grouping design follows the same script's createRegionGroup:
// each region that actually has nodes gets a "<名>-自动选择"
// url-test group plus a "<名>" select group holding the nodes and
// the auto group; unmatched nodes collect into "其他节点".
const REGION_DEFS = [
["香港","🇭🇰","🇭🇰|香港|\\bHKG?\\b|hong[\\s_-]*kong"],
["台湾","🇹🇼","🇹🇼|台湾|台北|高雄|新北|桃园|新竹|\\bTWN?\\b|taiwan|taipei|hinet"],
["日本","🇯🇵","🇯🇵|日本|\\bJPN?\\b|japan|tokyo|osaka|东京|大阪"],
["韩国","🇰🇷","🇰🇷|韩国|(?:^|[^A-Za-z])KR(?:$|[^A-Za-z])|korea|seoul|首尔"],
["新加坡","🇸🇬","🇸🇬|新加坡|狮城|\\bSGP?\\b|singapore"],
["美国","🇺🇸","🇺🇸|美国|(?:^|[^A-Za-z])US(?:$|[^A-Za-z])|(?:^|[^A-Za-z])USA(?:$|[^A-Za-z])|america|united[\\s_-]*states|los[\\s_-]*angeles|洛杉矶|san[\\s_-]*jose|圣何塞|纽约|new[\\s_-]*york|芝加哥|chicago|达拉斯|dallas|西雅图|seattle|硅谷|矽谷|silicon|迈阿密|miami|凤凰城|phoenix"],
["英国","🇬🇧","🇬🇧|英国|(?:^|[^A-Za-z0-9])GB(?:$|[^A-Za-z])|united[\\s_-]*kingdom|london|伦敦"],
["德国","🇩🇪","🇩🇪|德国|(?:^|[^A-Za-z])DE(?:$|[^A-Za-z])|germany|frankfurt|法兰克福"],
["荷兰","🇳🇱","🇳🇱|荷兰|(?:^|[^A-Za-z])NL(?:$|[^A-Za-z])|nether?lands|amsterdam|阿姆斯特丹"],
["马来西亚","🇲🇾","🇲🇾|马来西亚|(?:^|[^A-Za-z])MY(?:$|[^A-Za-z])|malaysia|kuala[\\s_-]*lumpur|吉隆坡"],
["泰国","🇹🇭","🇹🇭|泰国|(?:^|[^A-Za-z])TH(?:$|[^A-Za-z])|thailand|bangkok|曼谷"],
["越南","🇻🇳","🇻🇳|越南|(?:^|[^A-Za-z])VN(?:$|[^A-Za-z])|vietnam|hanoi|河内|ho[\\s_-]*chi[\\s_-]*minh|胡志明"],
["菲律宾","🇵🇭","🇵🇭|菲律宾|(?:^|[^A-Za-z])PH(?:$|[^A-Za-z])|philippines|manila|马尼拉"],
["印尼","🇮🇩","🇮🇩|印尼|印度尼西亚|(?:^|[^A-Za-z])ID(?:$|[^A-Za-z])|indonesia|jakarta|雅加达"],
["印度","🇮🇳","🇮🇳|印度|(?:^|[^A-Za-z])IN(?:$|[^A-Za-z])|india|mumbai|孟买|delhi|德里"],
["澳大利亚","🇦🇺","🇦🇺|澳大利亚|澳洲|(?:^|[^A-Za-z])AU(?:$|[^A-Za-z])|australia|sydney|悉尼|melbourne|墨尔本"],
["法国","🇫🇷","🇫🇷|法国|(?:^|[^A-Za-z])FR(?:$|[^A-Za-z])|france|paris|巴黎"],
["俄罗斯","🇷🇺","🇷🇺|俄罗斯|(?:^|[^A-Za-z])RU(?:$|[^A-Za-z])|russia|moscow|莫斯科"],
["意大利","🇮🇹","🇮🇹|意大利|(?:^|[^A-Za-z])IT(?:$|[^A-Za-z])|\\bitaly\\b|rome|罗马"],
["加拿大","🇨🇦","🇨🇦|加拿大|(?:^|[^A-Za-z])CA(?:$|[^A-Za-z])|canada|toronto|多伦多"],
["阿根廷","🇦🇷","🇦🇷|阿根廷|(?:^|[^A-Za-z])AR(?:$|[^A-Za-z])|argentina|buenos[\\s_-]*aires|布宜诺斯艾利斯"],
["巴西","🇧🇷","🇧🇷|巴西|(?:^|[^A-Za-z])BR(?:$|[^A-Za-z])|brazil|sao[\\s_-]*paulo|圣保罗"],
["墨西哥","🇲🇽","🇲🇽|墨西哥|(?:^|[^A-Za-z])MX(?:$|[^A-Za-z])|mexico"],
["沙特阿拉伯","🇸🇦","🇸🇦|沙特阿拉伯|沙特|(?:^|[^A-Za-z])SA(?:$|[^A-Za-z])|saudi[\\s_-]*arabia"],
["南非","🇿🇦","🇿🇦|南非|(?:^|[^A-Za-z])ZA(?:$|[^A-Za-z])|south[\\s_-]*africa|johannesburg|约翰内斯堡"],
["土耳其","🇹🇷","🇹🇷|土耳其|(?:^|[^A-Za-z])TR(?:$|[^A-Za-z])|turkey|istanbul|伊斯坦布尔"],
["文莱","🇧🇳","🇧🇳|文莱|(?:^|[^A-Za-z])BN(?:$|[^A-Za-z])|brunei"],
["柬埔寨","🇰🇭","🇰🇭|柬埔寨|(?:^|[^A-Za-z])KH(?:$|[^A-Za-z])|cambodia|phnom[\\s_-]*penh|金边"],
["老挝","🇱🇦","🇱🇦|老挝|(?:^|[^A-Za-z])LA(?:$|[^A-Za-z])|\\blaos\\b|vientiane|万象"],
["缅甸","🇲🇲","🇲🇲|缅甸|(?:^|[^A-Za-z])MM(?:$|[^A-Za-z])|myanmar|yangon|仰光"],
["奥地利","🇦🇹","🇦🇹|奥地利|(?:^|[^A-Za-z])AT(?:$|[^A-Za-z])|austria|vienna|维也纳"],
["比利时","🇧🇪","🇧🇪|比利时|(?:^|[^A-Za-z])BE(?:$|[^A-Za-z])|belgium|brussels|布鲁塞尔"],
["保加利亚","🇧🇬","🇧🇬|保加利亚|(?:^|[^A-Za-z])BG(?:$|[^A-Za-z])|bulgaria|sofia|索非亚"],
["克罗地亚","🇭🇷","🇭🇷|克罗地亚|(?:^|[^A-Za-z])HR(?:$|[^A-Za-z])|croatia"],
["塞浦路斯","🇨🇾","🇨🇾|塞浦路斯|(?:^|[^A-Za-z])CY(?:$|[^A-Za-z])|cyprus"],
["捷克","🇨🇿","🇨🇿|捷克|捷克共和国|(?:^|[^A-Za-z])CZ(?:$|[^A-Za-z])|czech|prague|布拉格"],
["丹麦","🇩🇰","🇩🇰|丹麦|(?:^|[^A-Za-z])DK(?:$|[^A-Za-z])|denmark|copenhagen|哥本哈根"],
["爱沙尼亚","🇪🇪","🇪🇪|爱沙尼亚|(?:^|[^A-Za-z])EE(?:$|[^A-Za-z])|estonia"],
["芬兰","🇫🇮","🇫🇮|芬兰|(?:^|[^A-Za-z])FI(?:$|[^A-Za-z])|finland|helsinki|赫尔辛基"],
["希腊","🇬🇷","🇬🇷|希腊|(?:^|[^A-Za-z])GR(?:$|[^A-Za-z])|greece|athens|雅典"],
["匈牙利","🇭🇺","🇭🇺|匈牙利|(?:^|[^A-Za-z])HU(?:$|[^A-Za-z])|hungary|budapest|布达佩斯"],
["爱尔兰","🇮🇪","🇮🇪|爱尔兰|(?:^|[^A-Za-z])IE(?:$|[^A-Za-z])|ireland|dublin|都柏林"],
["拉脱维亚","🇱🇻","🇱🇻|拉脱维亚|(?:^|[^A-Za-z])LV(?:$|[^A-Za-z])|latvia"],
["立陶宛","🇱🇹","🇱🇹|立陶宛|(?:^|[^A-Za-z])LT(?:$|[^A-Za-z])|lithuania"],
["卢森堡","🇱🇺","🇱🇺|卢森堡|(?:^|[^A-Za-z])LU(?:$|[^A-Za-z])|luxembourg"],
["马耳他","🇲🇹","🇲🇹|马耳他|(?:^|[^A-Za-z])MT(?:$|[^A-Za-z])|malta"],
["波兰","🇵🇱","🇵🇱|波兰|(?:^|[^A-Za-z])PL(?:$|[^A-Za-z])|poland|warsaw|华沙"],
["葡萄牙","🇵🇹","🇵🇹|葡萄牙|(?:^|[^A-Za-z])PT(?:$|[^A-Za-z])|portugal|lisbon|里斯本"],
["罗马尼亚","🇷🇴","🇷🇴|罗马尼亚|(?:^|[^A-Za-z])RO(?:$|[^A-Za-z])|romania|bucharest|布加勒斯特"],
["斯洛伐克","🇸🇰","🇸🇰|斯洛伐克|(?:^|[^A-Za-z])SK(?:$|[^A-Za-z])|slovakia"],
["斯洛文尼亚","🇸🇮","🇸🇮|斯洛文尼亚|(?:^|[^A-Za-z])SI(?:$|[^A-Za-z])|slovenia"],
["西班牙","🇪🇸","🇪🇸|西班牙|(?:^|[^A-Za-z])ES(?:$|[^A-Za-z])|\\bspain\\b|madrid|马德里"],
["瑞典","🇸🇪","🇸🇪|瑞典|(?:^|[^A-Za-z])SE(?:$|[^A-Za-z])|sweden|stockholm|斯德哥尔摩"],
["阿尔及利亚","🇩🇿","🇩🇿|阿尔及利亚|(?:^|[^A-Za-z])DZ(?:$|[^A-Za-z])|algeria"],
["安哥拉","🇦🇴","🇦🇴|安哥拉|(?:^|[^A-Za-z])AO(?:$|[^A-Za-z])|angola"],
["贝宁","🇧🇯","🇧🇯|贝宁|(?:^|[^A-Za-z])BJ(?:$|[^A-Za-z])|benin"],
["博茨瓦纳","🇧🇼","🇧🇼|博茨瓦纳|(?:^|[^A-Za-z])BW(?:$|[^A-Za-z])|botswana"],
["布基纳法索","🇧🇫","🇧🇫|布基纳法索|(?:^|[^A-Za-z])BF(?:$|[^A-Za-z])|burkina[\\s_-]*faso"],
["布隆迪","🇧🇮","🇧🇮|布隆迪|(?:^|[^A-Za-z])BI(?:$|[^A-Za-z])|burundi"],
["佛得角","🇨🇻","🇨🇻|佛得角|(?:^|[^A-Za-z])CV(?:$|[^A-Za-z])|cabo[\\s_-]*verde|cape[\\s_-]*verde"],
["喀麦隆","🇨🇲","🇨🇲|喀麦隆|(?:^|[^A-Za-z])CM(?:$|[^A-Za-z])|cameroon"],
["中非共和国","🇨🇫","🇨🇫|中非共和国|中非|central[\\s_-]*african"],
["乍得","🇹🇩","🇹🇩|乍得|(?:^|[^A-Za-z])TD(?:$|[^A-Za-z])|\\bchad\\b"],
["科摩罗","🇰🇲","🇰🇲|科摩罗|(?:^|[^A-Za-z])KM(?:$|[^A-Za-z])|comoros"],
["刚果共和国","🇨🇬","🇨🇬|刚果共和国|刚果（布）|(?:^|[^A-Za-z])CG(?:$|[^A-Za-z])|\\bcongo\\b"],
["刚果民主共和国","🇨🇩","🇨🇩|刚果民主共和国|刚果（金）|民主刚果|(?:^|[^A-Za-z])CD(?:$|[^A-Za-z])|dr[\\s_-]*congo|democratic[\\s_-]*republic[\\s_-]*of[\\s_-]*the[\\s_-]*congo"],
["科特迪瓦","🇨🇮","🇨🇮|科特迪瓦|象牙海岸|(?:^|[^A-Za-z])CI(?:$|[^A-Za-z])|cote[\\s_-]*d.ivoire|ivory[\\s_-]*coast"],
["吉布提","🇩🇯","🇩🇯|吉布提|(?:^|[^A-Za-z])DJ(?:$|[^A-Za-z])|djibouti"],
["埃及","🇪🇬","🇪🇬|埃及|(?:^|[^A-Za-z])EG(?:$|[^A-Za-z])|egypt|cairo|开罗"],
["赤道几内亚","🇬🇶","🇬🇶|赤道几内亚|(?:^|[^A-Za-z])GQ(?:$|[^A-Za-z])|equatorial[\\s_-]*guinea"],
["厄立特里亚","🇪🇷","🇪🇷|厄立特里亚|(?:^|[^A-Za-z])ER(?:$|[^A-Za-z])|eritrea"],
["斯威士兰","🇸🇿","🇸🇿|斯威士兰|埃斯瓦蒂尼|(?:^|[^A-Za-z])SZ(?:$|[^A-Za-z])|eswatini|swaziland"],
["埃塞俄比亚","🇪🇹","🇪🇹|埃塞俄比亚|(?:^|[^A-Za-z])ET(?:$|[^A-Za-z])|ethiopia"],
["加蓬","🇬🇦","🇬🇦|加蓬|(?:^|[^A-Za-z])GA(?:$|[^A-Za-z])|\\bgabon\\b"],
["冈比亚","🇬🇲","🇬🇲|冈比亚|(?:^|[^A-Za-z])GM(?:$|[^A-Za-z])|gambia"],
["加纳","🇬🇭","🇬🇭|加纳|(?:^|[^A-Za-z])GH(?:$|[^A-Za-z])|\\bghana\\b"],
["几内亚","🇬🇳","🇬🇳|几内亚|(?:^|[^A-Za-z])GN(?:$|[^A-Za-z])|\\bguinea\\b"],
["几内亚比绍","🇬🇼","🇬🇼|几内亚比绍|(?:^|[^A-Za-z])GW(?:$|[^A-Za-z])|guinea-bissau|guinea[\\s_-]*bissau"],
["肯尼亚","🇰🇪","🇰🇪|肯尼亚|(?:^|[^A-Za-z])KE(?:$|[^A-Za-z])|kenya|nairobi|内罗毕"],
["莱索托","🇱🇸","🇱🇸|莱索托|(?:^|[^A-Za-z])LS(?:$|[^A-Za-z])|lesotho"],
["利比里亚","🇱🇷","🇱🇷|利比里亚|(?:^|[^A-Za-z])LR(?:$|[^A-Za-z])|liberia"],
["利比亚","🇱🇾","🇱🇾|利比亚|(?:^|[^A-Za-z])LY(?:$|[^A-Za-z])|\\blibya\\b"],
["马达加斯加","🇲🇬","🇲🇬|马达加斯加|(?:^|[^A-Za-z])MG(?:$|[^A-Za-z])|madagascar"],
["马拉维","🇲🇼","🇲🇼|马拉维|(?:^|[^A-Za-z])MW(?:$|[^A-Za-z])|malawi"],
["马里","🇲🇱","🇲🇱|马里|(?:^|[^A-Za-z])ML(?:$|[^A-Za-z])|\\bmali\\b"],
["毛里塔尼亚","🇲🇷","🇲🇷|毛里塔尼亚|(?:^|[^A-Za-z])MR(?:$|[^A-Za-z])|mauritania"],
["毛里求斯","🇲🇺","🇲🇺|毛里求斯|(?:^|[^A-Za-z])MU(?:$|[^A-Za-z])|mauritius"],
["摩洛哥","🇲🇦","🇲🇦|摩洛哥|(?:^|[^A-Za-z])MA(?:$|[^A-Za-z])|morocco|casablanca|卡萨布兰卡"],
["莫桑比克","🇲🇿","🇲🇿|莫桑比克|(?:^|[^A-Za-z])MZ(?:$|[^A-Za-z])|mozambique"],
["纳米比亚","🇳🇦","🇳🇦|纳米比亚|(?:^|[^A-Za-z])NA(?:$|[^A-Za-z])|\\bnamibia\\b"],
["尼日尔","🇳🇪","🇳🇪|尼日尔|(?:^|[^A-Za-z])NE(?:$|[^A-Za-z])|\\bniger\\b"],
["尼日利亚","🇳🇬","🇳🇬|尼日利亚|(?:^|[^A-Za-z])NG(?:$|[^A-Za-z])|nigeria|lagos|拉各斯"],
["卢旺达","🇷🇼","🇷🇼|卢旺达|(?:^|[^A-Za-z])RW(?:$|[^A-Za-z])|rwanda"],
["圣多美和普林西比","🇸🇹","🇸🇹|圣多美和普林西比|(?:^|[^A-Za-z])ST(?:$|[^A-Za-z])|sao[\\s_-]*tome"],
["塞内加尔","🇸🇳","🇸🇳|塞内加尔|(?:^|[^A-Za-z])SN(?:$|[^A-Za-z])|senegal"],
["塞舌尔","🇸🇨","🇸🇨|塞舌尔|(?:^|[^A-Za-z])SC(?:$|[^A-Za-z])|seychelles"],
["塞拉利昂","🇸🇱","🇸🇱|塞拉利昂|(?:^|[^A-Za-z])SL(?:$|[^A-Za-z])|sierra[\\s_-]*leone"],
["索马里","🇸🇴","🇸🇴|索马里|(?:^|[^A-Za-z])SO(?:$|[^A-Za-z])|somalia"],
["南苏丹","🇸🇸","🇸🇸|南苏丹|south[\\s_-]*sudan"],
["苏丹","🇸🇩","🇸🇩|苏丹|(?:^|[^A-Za-z])SD(?:$|[^A-Za-z])|\\bsudan\\b"],
["坦桑尼亚","🇹🇿","🇹🇿|坦桑尼亚|(?:^|[^A-Za-z])TZ(?:$|[^A-Za-z])|tanzania"],
["多哥","🇹🇬","🇹🇬|多哥|(?:^|[^A-Za-z])TG(?:$|[^A-Za-z])|\\btogo\\b"],
["突尼斯","🇹🇳","🇹🇳|突尼斯|(?:^|[^A-Za-z])TN(?:$|[^A-Za-z])|tunisia"],
["乌干达","🇺🇬","🇺🇬|乌干达|(?:^|[^A-Za-z])UG(?:$|[^A-Za-z])|uganda"],
["赞比亚","🇿🇲","🇿🇲|赞比亚|(?:^|[^A-Za-z])ZM(?:$|[^A-Za-z])|zambia"],
["津巴布韦","🇿🇼","🇿🇼|津巴布韦|(?:^|[^A-Za-z])ZW(?:$|[^A-Za-z])|zimbabwe"],
["阿富汗","🇦🇫","🇦🇫|阿富汗|afghanistan"],
["亚美尼亚","🇦🇲","🇦🇲|亚美尼亚|armenia"],
["阿塞拜疆","🇦🇿","🇦🇿|阿塞拜疆|azerbaijan"],
["巴林","🇧🇭","🇧🇭|巴林|bahrain"],
["孟加拉国","🇧🇩","🇧🇩|孟加拉国|bangladesh"],
["不丹","🇧🇹","🇧🇹|不丹|bhutan"],
["格鲁吉亚","🇬🇪","🇬🇪|格鲁吉亚|georgia"],
["伊朗","🇮🇷","🇮🇷|伊朗|iran"],
["伊拉克","🇮🇶","🇮🇶|伊拉克|iraq"],
["以色列","🇮🇱","🇮🇱|以色列|israel"],
["约旦","🇯🇴","🇯🇴|约旦|jordan"],
["哈萨克斯坦","🇰🇿","🇰🇿|哈萨克斯坦|kazakhstan"],
["科威特","🇰🇼","🇰🇼|科威特|kuwait"],
["吉尔吉斯斯坦","🇰🇬","🇰🇬|吉尔吉斯斯坦|kyrgyzstan"],
["黎巴嫩","🇱🇧","🇱🇧|黎巴嫩|lebanon"],
["马尔代夫","🇲🇻","🇲🇻|马尔代夫|maldives"],
["蒙古","🇲🇳","🇲🇳|蒙古|mongolia"],
["尼泊尔","🇳🇵","🇳🇵|尼泊尔|nepal"],
["朝鲜","🇰🇵","🇰🇵|朝鲜|north[\\s_-]*korea|dprk"],
["阿曼","🇴🇲","🇴🇲|阿曼|oman"],
["巴基斯坦","🇵🇰","🇵🇰|巴基斯坦|pakistan"],
["巴勒斯坦","🇵🇸","🇵🇸|巴勒斯坦|palestine|west[\\s_-]*bank|gaza"],
["卡塔尔","🇶🇦","🇶🇦|卡塔尔|qatar"],
["斯里兰卡","🇱🇰","🇱🇰|斯里兰卡|sri[\\s_-]*lanka"],
["叙利亚","🇸🇾","🇸🇾|叙利亚|syria"],
["塔吉克斯坦","🇹🇯","🇹🇯|塔吉克斯坦|tajikistan"],
["东帝汶","🇹🇱","🇹🇱|东帝汶|timor[\\s_-]*leste|east[\\s_-]*timor"],
["土库曼斯坦","🇹🇲","🇹🇲|土库曼斯坦|turkmenistan"],
["阿联酋","🇦🇪","🇦🇪|阿联酋|迪拜|阿布扎比|dubai|abu[s_-]*dhabi|uae|united[\\s_-]*arab[\\s_-]*emirates"],
["乌兹别克斯坦","🇺🇿","🇺🇿|乌兹别克斯坦|uzbekistan"],
["也门","🇾🇪","🇾🇪|也门|yemen"],
["澳门","🇲🇴","🇲🇴|澳门|macau|macao"],
["阿尔巴尼亚","🇦🇱","🇦🇱|阿尔巴尼亚|albania"],
["安道尔","🇦🇩","🇦🇩|安道尔|andorra"],
["白俄罗斯","🇧🇾","🇧🇾|白俄罗斯|belarus"],
["波斯尼亚和黑塞哥维那","🇧🇦","🇧🇦|波斯尼亚和黑塞哥维那|bosnia|bosnia[\\s_-]*and[\\s_-]*herzegovina"],
["冰岛","🇮🇸","🇮🇸|冰岛|iceland"],
["列支敦士登","🇱🇮","🇱🇮|列支敦士登|liechtenstein"],
["摩尔多瓦","🇲🇩","🇲🇩|摩尔多瓦|moldova"],
["摩纳哥","🇲🇨","🇲🇨|摩纳哥|monaco"],
["黑山","🇲🇪","🇲🇪|黑山|montenegro"],
["北马其顿","🇲🇰","🇲🇰|北马其顿|north[\\s_-]*macedonia|macedonia"],
["挪威","🇳🇴","🇳🇴|挪威|norway"],
["圣马力诺","🇸🇲","🇸🇲|圣马力诺|san[\\s_-]*marino"],
["塞尔维亚","🇷🇸","🇷🇸|塞尔维亚|serbia"],
["瑞士","🇨🇭","🇨🇭|瑞士|switzerland"],
["乌克兰","🇺🇦","🇺🇦|乌克兰|ukraine"],
["梵蒂冈","🇻🇦","🇻🇦|梵蒂冈|vatican"],
["科索沃","🇽🇰","🇽🇰|科索沃|kosovo"],
["巴哈马","🇧🇸","🇧🇸|巴哈马|bahamas"],
["巴巴多斯","🇧🇧","🇧🇧|巴巴多斯|barbados"],
["伯利兹","🇧🇿","🇧🇿|伯利兹|belize"],
["哥斯达黎加","🇨🇷","🇨🇷|哥斯达黎加|costa[\\s_-]*rica"],
["古巴","🇨🇺","🇨🇺|古巴|cuba"],
["多米尼克","🇩🇲","🇩🇲|多米尼克|dominica"],
["多米尼加","🇩🇴","🇩🇴|多米尼加|dominican[\\s_-]*republic|dominican"],
["萨尔瓦多","🇸🇻","🇸🇻|萨尔瓦多|el[\\s_-]*salvador"],
["格林纳达","🇬🇩","🇬🇩|格林纳达|grenada"],
["危地马拉","🇬🇹","🇬🇹|危地马拉|guatemala"],
["海地","🇭🇹","🇭🇹|海地|haiti"],
["洪都拉斯","🇭🇳","🇭🇳|洪都拉斯|honduras"],
["牙买加","🇯🇲","🇯🇲|牙买加|jamaica"],
["尼加拉瓜","🇳🇮","🇳🇮|尼加拉瓜|nicaragua"],
["巴拿马","🇵🇦","🇵🇦|巴拿马|panama"],
["圣基茨和尼维斯","🇰🇳","🇰🇳|圣基茨和尼维斯|saint[\\s_-]*kitts|st[\\s_-]*kitts"],
["圣卢西亚","🇱🇨","🇱🇨|圣卢西亚|saint[\\s_-]*lucia|st[\\s_-]*lucia"],
["圣文森特和格林纳丁斯","🇻🇨","🇻🇨|圣文森特和格林纳丁斯|saint[\\s_-]*vincent|st[\\s_-]*vincent"],
["特立尼达和多巴哥","🇹🇹","🇹🇹|特立尼达和多巴哥|trinidad[\\s_-]*and[\\s_-]*tobago"],
["安提瓜和巴布达","🇦🇬","🇦🇬|安提瓜和巴布达|antigua[\\s_-]*and[\\s_-]*barbuda"],
["哥伦比亚","🇨🇴","🇨🇴|哥伦比亚|波哥大|麦德林|(?:^|[^A-Za-z])CO(?:$|[^A-Za-z])|bogot[aá]|medellin|colombia"],
["智利","🇨🇱","🇨🇱|智利|chile"],
["秘鲁","🇵🇪","🇵🇪|秘鲁|peru"],
["乌拉圭","🇺🇾","🇺🇾|乌拉圭|uruguay"],
["巴拉圭","🇵🇾","🇵🇾|巴拉圭|paraguay"],
["玻利维亚","🇧🇴","🇧🇴|玻利维亚|bolivia"],
["厄瓜多尔","🇪🇨","🇪🇨|厄瓜多尔|ecuador"],
["委内瑞拉","🇻🇪","🇻🇪|委内瑞拉|venezuela"],
["圭亚那","🇬🇾","🇬🇾|圭亚那|guyana"],
["苏里南","🇸🇷","🇸🇷|苏里南|suriname"],
["新西兰","🇳🇿","🇳🇿|新西兰|new[\\s_-]*zealand|auckland|奥克兰|wellington|惠灵顿"],
["斐济","🇫🇯","🇫🇯|斐济|fiji"],
["巴布亚新几内亚","🇵🇬","🇵🇬|巴布亚新几内亚|papua[\\s_-]*new[\\s_-]*guinea"],
["所罗门群岛","🇸🇧","🇸🇧|所罗门群岛|solomon[\\s_-]*islands"],
["瓦努阿图","🇻🇺","🇻🇺|瓦努阿图|vanuatu"],
["萨摩亚","🇼🇸","🇼🇸|萨摩亚|samoa"],
["汤加","🇹🇴","🇹🇴|汤加|tonga"],
["基里巴斯","🇰🇮","🇰🇮|基里巴斯|kiribati"],
["图瓦卢","🇹🇻","🇹🇻|图瓦卢|tuvalu"],
["瑙鲁","🇳🇷","🇳🇷|瑙鲁|nauru"],
["帕劳","🇵🇼","🇵🇼|帕劳|palau"],
["马绍尔群岛","🇲🇭","🇲🇭|马绍尔群岛|marshall[\\s_-]*islands"],
["密克罗尼西亚","🇫🇲","🇫🇲|密克罗尼西亚|micronesia|federated[\\s_-]*states[\\s_-]*of[\\s_-]*micronesia"],
["关岛","🇬🇺","🇬🇺|关岛|guam"],
["波多黎各","🇵🇷","🇵🇷|波多黎各|puerto[\\s_-]*rico"],
["百慕大","🇧🇲","🇧🇲|百慕大|bermuda"],
["格陵兰","🇬🇱","🇬🇱|格陵兰|greenland"],
["库拉索","🇨🇼","🇨🇼|库拉索|curacao|curaçao"],
["阿鲁巴","🇦🇼","🇦🇼|阿鲁巴|aruba"],
["开曼群岛","🇰🇾","🇰🇾|开曼群岛|cayman[\\s_-]*islands"],
["英属维尔京群岛","🇻🇬","🇻🇬|英属维尔京群岛|british[\\s_-]*virgin[\\s_-]*islands"],
["美属维尔京群岛","🇻🇮","🇻🇮|美属维尔京群岛|us[\\s_-]*virgin[\\s_-]*islands|u\\.s\\.[\\s_-]*virgin[\\s_-]*islands"],
["新喀里多尼亚","🇳🇨","🇳🇨|新喀里多尼亚|new[\\s_-]*caledonia"],
["法属波利尼西亚","🇵🇫","🇵🇫|法属波利尼西亚|french[\\s_-]*polynesia"],
["库克群岛","🇨🇰","🇨🇰|库克群岛|cook[\\s_-]*islands"],
["纽埃","🇳🇺","🇳🇺|纽埃|niue"]
];
const REGION_RES = REGION_DEFS.map(([name, , src]) => [name, new RegExp(src, "i")]);
// Strong info words (airport notices etc.) never prove a region,
// even when the name happens to contain a region code (HiClash
// strongExcludeFilter).
const STRONG_INFO =
  /剩余|已用|距离下次|下次重置|套餐|到期|过期|官网|官址|客服|订阅|工单|邮箱|网址|流量\s*[:：]|traffic\s*[:：]|\bexpire\b|\bhttps?:\/\/|t\.me\//iu;
// Full info-node filter (HiClash excludeFilter): names matching it
// are dropped from plain conversions unless they match a region.
const EXCLUDE_FILTER = new RegExp("\u7fa4|\u8fd4\u5229|\u5faa\u73af|\u5b98\u7f51|\u5ba2\u670d|\u7f51\u7ad9|\u7f51\u5740|\u83b7\u53d6|\u8ba2\u9605|\u6d41\u91cf|\u5230\u671f|\u673a\u573a|\u4e0b\u6b21|\u7248\u672c|\u5b98\u5740|\u5907\u7528|\u8fc7\u671f|\u5df2\u7528|\u8054\u7cfb|\u90ae\u7bb1|\u5de5\u5355|\u8d29\u5356|\u901a\u77e5|\u5012\u5356|\u9632\u6b62|\u56fd\u5185|\u5730\u5740|\u9891\u9053|\u7535\u62a5|\u65e0\u6cd5|\u8bf4\u660e|\u4f7f\u7528|\u63d0\u793a|\u8bbf\u95ee|\u652f\u6301|\u6559\u7a0b|\u5173\u6ce8|\u66f4\u65b0|\u4f5c\u8005|\u52a0\u5165|\u8d85\u65f6|\u6536\u85cf|\u4f18\u60e0|\u798f\u5229|\u9080\u8bf7|\u597d\u53cb|\u5931\u8054|\u9009\u62e9|\u5269\u4f59|\u516c\u76ca|\u53d1\u5e03|DIZTNA|\u901a\u8def|\u767b\u5f55|\u7981\u6b62|\u5b9a\u65f6|\u6e20\u9053|\u7262\u8bb0|\u6c38\u4e45|\u4f59\u989d|\u9601\u4e0b|\u672c\u7ad9|\u5237\u65b0|\u5bfc\u822a|\u5efa\u8bae|\u91cd\u7f6e|\u4ee5\u4e0b|\u8fc7\u6ee4|\u26a0\ufe0f|@|t\\.me\\/\\+|\\bexpire\\b|\\bhttps?:\\/\\/|\\btraffic\\b", "iu");
// Traditional → Simplified folding for region matching only (names
// themselves are never rewritten), ported from the script's
// traditionalToSimplified map: airport names often use Traditional
// forms while the region regexes are Simplified.
const TRAD2SIMP = {
  "灣": "湾", "國": "国", "臺": "台", "東": "东", "島": "岛",
  "亞": "亚", "倫": "伦", "蘭": "兰", "馬": "马", "賓": "宾",
  "紐": "纽", "約": "约", "達": "达", "磯": "矶", "聖": "圣",
  "門": "门", "韓": "韩", "羅": "罗", "蘇": "苏", "聯": "联",
  "愛": "爱", "爾": "尔", "烏": "乌", "薩": "萨", "華": "华",
  "頓": "顿", "維": "维", "緬": "缅", "廣": "广",
};
const TRAD_RE = new RegExp(`[${Object.keys(TRAD2SIMP).join("")}]`, "g");
function foldTrad(text) {
  return String(text).replace(TRAD_RE, (ch) => TRAD2SIMP[ch]);
}
// Rate / residential pseudo-regions (HiClash rateRegionDefinitions +
// homeRegionDefinitions): a node may join one of these IN ADDITION
// to its geographic region.
// Group icons (HiClash icon set) are mirrored with the rules
// (manifest icons/*.svg) and served from the deployer's own
// origin, never a third-party CDN: the placeholder is resolved
// with the request origin exactly like the skeleton rule URLs.
const ICON_BASE = "__PUBLIC_ORIGIN__/rules/icons/";
function iconUrl(file, origin) {
  return ICON_BASE.replace("__PUBLIC_ORIGIN__",
    origin || "__PUBLIC_ORIGIN__") + file;
}
const EXTRA_DEFS = [
  { name: "低倍率节点", icon: "Available.svg",
    re: new RegExp("^(?!.*(?:\u5269|\u671f)).*(?:(?<!\\d)0\\.[0-5]|(?<=[ \\[\\(|\uff5c\u4e28\u2223\u2503\\-\u2010\u2013\u2014\u2212\uff0d\ufe63])0[*\u00d7\u2715\u2716\u2a2f\u2a09x\u500d])|(?:(?<=[ \\[\\(|\uff5c\u4e28\u2223\u2503\\-\u2010\u2013\u2014\u2212\uff0d\ufe63])[*\u00d7\u2715\u2716\u2a2f\u2a09x]0(?=[ \\)\\]]|\u500d|$))|^(?!.*(?:\u5ba2\u6237\u7aef|\u8f6f\u4ef6)).*\u4e0b\u8f7d|\u4f4e\u500d|\u514d\u8d39|(?<![A-Za-z])free(?![A-Za-z])", "i") },
  { name: "高倍率节点", icon: "Airport.svg",
    re: new RegExp("(?<=[ \\[\\(|\uff5c\u4e28\u2223\u2503\\-\u2010\u2013\u2014\u2212\uff0d\ufe63])((?:[*\u00d7\u2715\u2716\u2a2f\u2a09x]\\s*(?:[2-9]\\d*|[1-9]\\d+)(?:\\.\\d+)?)|(?:(?<![\\d.])(?:[2-9]\\d*|[1-9]\\d+)(?:\\.\\d+)?\\s*(?:\u500d|[*\u00d7\u2715\u2716\u2a2f\u2a09x])))", "i") },
  { name: "家宽节点", icon: "Server.svg",
    re: new RegExp("\u5bb6\u5bbd|\u4f4f\u5b85|\u539f\u751f\\s*IP|\u5bb6\u5ead\u5bbd\u5e26|\\bISP\\b|\\bRES\\b|residential", "i") },
];
const AUTO_ICON = "Auto.svg";
const OTHER_ICON = "WorldMap.svg";
// Region assignment follows the script's getMatchedRegions: matches
// are computed on the folded name; when several geographic regions
// match, only the longest match(es) win. Rate / home matches are
// independent and always kept.
function matchedRegions(name) {
  const text = foldTrad(name);
  let best = -1;
  const hits = [];
  for (let i = 0; i < REGION_RES.length; i++) {
    const m = text.match(REGION_RES[i][1]);
    if (m) {
      // Two-letter codes match with boundary delimiters included
      // (" SS "); those delimiters are not region evidence and
      // must not outrank a real region word (香港) in the name.
      const len = m[0]
        .replace(/^[\s\-_|\[\]()]+|[\s\-_|\[\]()]+$/g, "").length;
      hits.push([i, len]);
      if (len > best) best = len;
    }
  }
  const geo = hits.filter(([, len]) => len === best).map(([i]) => i);
  const extras = [];
  for (let i = 0; i < EXTRA_DEFS.length; i++) {
    if (EXTRA_DEFS[i].re.test(text)) extras.push(i);
  }
  return { geo, extras };
}
// Ordered region pairs for a node list: geographic pairs in
// definition order, then rate / home pairs, then the catch-all
// "其他节点" pair for nodes with no geographic match. Strong info
// names join no pair at all.
function regionPlan(names, origin) {
  const buckets = new Map();
  const add = (key, pname, icon, n) => {
    if (!buckets.has(key)) {
      buckets.set(key, { name: pname, icon, members: [] });
    }
    buckets.get(key).members.push(n);
  };
  const matched = new Set();
  for (const n of names) {
    if (STRONG_INFO.test(n)) continue;
    const { geo, extras } = matchedRegions(n);
    for (const i of geo) add("g" + i, REGION_DEFS[i][0], "", n);
    for (const i of extras) {
      add("x" + i, EXTRA_DEFS[i].name,
        iconUrl(EXTRA_DEFS[i].icon, origin), n);
    }
    if (geo.length) matched.add(n);
  }
  const pairs = [];
  for (let i = 0; i < REGION_DEFS.length; i++) {
    const b = buckets.get("g" + i);
    if (b) pairs.push(b);
  }
  for (let i = 0; i < EXTRA_DEFS.length; i++) {
    const b = buckets.get("x" + i);
    if (b) pairs.push(b);
  }
  const other = names.filter(
    (n) => !matched.has(n) && !STRONG_INFO.test(n));
  if (other.length) {
    pairs.push({ name: "其他节点",
      icon: iconUrl(OTHER_ICON, origin), members: other });
  }
  const selectNames = pairs.map((q) => q.name);
  const pairNames = [];
  for (const q of pairs) pairNames.push(q.name + "-自动选择", q.name);
  return { pairs, selectNames, pairNames };
}
// The script's node filter for plain conversions: strong info names
// are dropped outright; other info-style names are dropped unless
// they match a region; real nodes always pass.
function keepPlainNode(name) {
  if (STRONG_INFO.test(name)) return false;
  // An exact reserved group name (e.g. a node literally named
  // 自动选择, whose 选择 trips EXCLUDE_FILTER) is a real node, not
  // an info notice: keep it and let preparePlainNodes rename it
  // to 节点-<name> like 默认代理 / GLOBAL.
  if (RESERVED_NAMES.has(name)) return true;
  if (matchedRegions(name).geo.length) return true;
  return !EXCLUDE_FILTER.test(name);
}
const INVISIBLE_CHARS =
  /[\u00AD\u180E\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u115F\u1160\u3164\uFFA0]/g;
const FLAG_RE = /[\u{1F1E6}-\u{1F1FF}]{2}/u;
// The script's normalizeProxyName: strip invisible characters, then
// move (or complete) the region flag to the front of the name.
function normalizePlainName(name) {
  const clean = String(name).replace(INVISIBLE_CHARS, "");
  const flag = clean.match(FLAG_RE)?.[0];
  const rest = (flag ? clean.replace(flag, "") : clean)
    .replace(/\s+/g, " ").trim();
  const { geo } = matchedRegions(clean);
  const regionFlag = flag || (geo.length ? REGION_DEFS[geo[0]][1] : undefined);
  return regionFlag ? `${regionFlag} ${rest}` : rest;
}
const RESERVED_NAMES = new Set([
  "默认代理", "GLOBAL", "手动选择", "自动选择", "负载均衡", "故障转移",
  "直连", "漏网之鱼", "远控工具", "AdBlock", "FCM", "YouTube", "Google",
  "Claude", "ClaudeAI", "GitHub", "AI", "Microsoft", "Apple", "Telegram",
  "Steam", "TikTok", "Twitter", "Meta", "Line", "Netflix", "Emby",
  "PikPak", "Spotify", "Crypto", "EHentai", "链式中转", "其他节点",
  "REJECT", "REJECT-DROP", "PASS", "DIRECT",
  "🇨🇳 直连 | 双栈", "🇨🇳 直连 | IPv4优先", "🇨🇳 直连 | IPv6优先",
  "🇨🇳 直连 | 仅IPv4", "🇨🇳 直连 | 仅IPv6",
  ...REGION_DEFS.map(([n]) => n),
  ...REGION_DEFS.map(([n]) => n + "-自动选择"),
  ...EXTRA_DEFS.map((d) => d.name),
  ...EXTRA_DEFS.map((d) => d.name + "-自动选择"),
  "其他节点-自动选择",
]);
// Plain-conversion node preparation, mirroring the script's
// filterAndNormalizeProxies: drop built-in / info nodes, normalize
// names, guard reserved names, dedupe keeping the first occurrence.
// Returns the kept nodes plus the original → final name map (for
// dialer-proxy reference repair).
function preparePlainNodes(nodes) {
  const kept = [];
  const renameMap = new Map();
  const used = new Set();
  for (const node of nodes) {
    const raw = String(node.name ?? "");
    const t = String(node.type ?? "").toLowerCase();
    if (t === "direct" || t === "reject") continue;
    if (!keepPlainNode(raw)) continue;
    let nn = normalizePlainName(raw);
    if (RESERVED_NAMES.has(nn)) {
      let cand = "节点-" + nn;
      let i = 2;
      while (used.has(cand) || RESERVED_NAMES.has(cand)) {
        cand = "节点-" + nn + "-" + i++;
      }
      nn = cand;
    }
    if (!renameMap.has(raw)) renameMap.set(raw, nn);
    if (used.has(nn)) continue;
    used.add(nn);
    kept.push(nn === raw ? node : { ...node, name: nn });
  }
  return { nodes: kept, renameMap };
}
// Chain node naming aligned with AngelaMihomo: entry nodes keep
// their original names; exit nodes carry the chain marker
// "⛓/ " (APP profile_chain_overlay provider prefix, user
// directive 2026-12-14). On any collision (cross-pool, within a
// pool, or against a group / reserved name) the later node takes
// a " (2)", " (3)", ... suffix after the marker. Entry names are
// claimed first. markExits=false is the plain text build, where
// the "exits" are the whole node set and stay unmarked.
const EXIT_MARK = "⛓/ ";
function dedupeChainNames(entryNames, exitNames, extraReserved = [],
                          markExits = true) {
  const used = new Set(
    [...RESERVED_NAMES, ...CHAIN_GROUPS, ...extraReserved]);
  const claim = (raw) => {
    let base = String(raw ?? "");
    if (!base) base = "节点";
    if (!used.has(base)) {
      used.add(base);
      return base;
    }
    let i = 2;
    let cand = `${base} (${i})`;
    while (used.has(cand)) cand = `${base} (${++i})`;
    used.add(cand);
    return cand;
  };
  const mark = (raw) => {
    const base = String(raw ?? "") || "节点";
    return base.startsWith(EXIT_MARK) ? base : EXIT_MARK + base;
  };
  return [entryNames.map(claim),
          exitNames.map((n) => claim(markExits ? mark(n) : n))];
}
const MEMBER_TOKENS = new Set(["@ENTRIES@", "@EXITS@", "@ALL@", "@POOL@"]);
const LINK_ALPHABET =
  "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_CHARS = ("abcdefghijklmnopqrstuvwxyz" +
  "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_");
const MANIFEST = rulesManifest;
const DST_SET = new Set(MANIFEST.map((e) => e.dst));
const STAGE = { cur: "-" };
const ECH_CFG_CACHE = new Map();

const LOGO_SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 96 96\" role=\"img\" aria-label=\"Subscription Converter\">\n  <defs>\n    <linearGradient id=\"g\" x1=\"0\" y1=\"1\" x2=\"1\" y2=\"0\">\n      <stop offset=\"0\" stop-color=\"#2dd4bf\"/>\n      <stop offset=\"1\" stop-color=\"#3b82f6\"/>\n    </linearGradient>\n  </defs>\n  <rect x=\"4\" y=\"4\" width=\"88\" height=\"88\" rx=\"22\" fill=\"url(#g)\"/>\n  <path d=\"M31 63 C31 33 65 63 65 33\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"6.5\" stroke-linecap=\"round\"/>\n  <circle cx=\"31\" cy=\"63\" r=\"7.5\" fill=\"#ffffff\"/>\n  <circle cx=\"65\" cy=\"33\" r=\"7.5\" fill=\"none\" stroke=\"#ffffff\" stroke-width=\"5\"/>\n  <circle cx=\"65\" cy=\"33\" r=\"2.2\" fill=\"#ffffff\"/>\n</svg>";

const PAGE = "<!DOCTYPE html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>订阅转换</title>\n<link rel=\"icon\" type=\"image/svg+xml\" href=\"/logo.svg\">\n<style>\n:root{color-scheme:dark}\n*{box-sizing:border-box}\nbody{font-family:Inter,system-ui,-apple-system,\"Segoe UI\",Roboto,\"PingFang SC\",\"Microsoft YaHei\",sans-serif;background:#060809;color:#eef6f5;margin:0;padding:24px 16px 40px}\n.wrap{max-width:600px;margin:0 auto}\nh1{font-size:31px;font-weight:800;letter-spacing:.05em;text-align:center;margin:0 0 8px;background:linear-gradient(90deg,#2dd4bf,#3b82f6);-webkit-background-clip:text;background-clip:text;color:transparent}\n.sub{color:#a3bab5;font-size:14px;margin:0;text-align:center}\n.hero{text-align:center;margin:10px 0 22px}\n.hero .logo{width:64px;height:64px}\n.hero-badge{display:inline-block;font-size:11px;letter-spacing:.28em;color:#5eead4;border:1px solid rgba(45,212,191,.45);background:rgba(20,184,166,.10);padding:5px 12px 5px 15px;border-radius:999px;margin-bottom:14px}\n.hero::after{content:\"\";display:block;width:64px;height:3px;border-radius:2px;margin:16px auto 0;background:linear-gradient(90deg,#2dd4bf,#3b82f6)}\n.card{background:#0c1113;border:1px solid #1f2a2f;border-radius:12px;padding:16px;margin-bottom:16px}\n.card h2{font-size:15px;margin:0 0 10px;color:#eef6f5}\n.restore{display:flex;gap:8px}\n.restore input{flex:1}\n.tabs{display:flex;gap:8px;margin-bottom:16px}\n.tabs button{flex:1;padding:11px;border:1px solid #31424a;border-radius:10px;background:#11181b;color:#c3d2d0;font-size:15px;cursor:pointer}\n.tabs button.on{background:linear-gradient(135deg,#14b8a6,#2563eb);color:#fff;border-color:#14b8a6}\nlabel{display:block;margin:16px 0 6px;color:#c3d2d0;font-size:14px}\nlabel:first-of-type{margin-top:4px}\nselect,textarea,input{width:100%;padding:10px;border-radius:8px;border:1px solid #31424a;background:#11181b;color:#eef6f5;font-size:15px}\nselect,textarea,input{transition:box-shadow .3s ease,border-color .3s ease}\nselect:focus,textarea:focus,input:focus{outline:none;border-color:#14b8a6;box-shadow:0 0 0 1.5px #14b8a6,0 0 0 6px rgba(20,184,166,.15)}\ntextarea{resize:vertical;font-family:inherit;line-height:1.5}\n.ta-wrap{position:relative}\n.clear{position:absolute;top:6px;right:6px;padding:3px 10px;border:1px solid #31424a;border-radius:6px;background:#162024;color:#a3bab5;font-size:12px;cursor:pointer}\n.go{margin-top:18px;width:100%;padding:13px;border:0;border-radius:10px;background:linear-gradient(135deg,#14b8a6,#2563eb);color:#fff;font-size:16px;cursor:pointer}\n.go:disabled{opacity:.55;cursor:wait}\n.err{display:none;color:#ef4444;font-size:14px;margin-top:10px}\n.ok{display:none;color:#22c55e;font-size:14px;margin-top:10px}\n.out{margin-top:18px;display:none}\n.link-row{background:#11181b;border:1px solid #1f2a2f;border-radius:10px;padding:12px;margin-top:10px}\n.link-row .tag{font-size:12px;color:#2dd4bf;margin-bottom:6px}\n.link-row .u{word-break:break-all;font-size:13px;color:#eef6f5;font-family:\"JetBrains Mono\",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}\n.link-row .ops{display:flex;gap:8px;margin-top:10px}\n.link-row .ops button,.link-row .ops a{flex:1;padding:9px;border:0;border-radius:8px;background:#1b272c;color:#eef6f5;font-size:14px;text-align:center;text-decoration:none;cursor:pointer}\n.link-row .ops a.imp{background:linear-gradient(135deg,#14b8a6,#2563eb);color:#fff}\n.note{color:#a3bab5;font-size:13px;margin-top:10px;line-height:1.6}\n/* Lucian UX/UI Prompt #008, #244, #434, #438 · MIT License */\n@keyframes ux-shake{15%,85%{transform:translateX(-2px)}30%,70%{transform:translateX(5px)}45%,55%{transform:translateX(-7px)}}\n.is-bad{box-shadow:0 0 0 1.5px #ef4444,0 0 0 6px rgba(239,68,68,.14)!important;border-color:#ef4444!important;animation:ux-shake .45s cubic-bezier(.36,.07,.19,.97)}\n#secN.is-busy textarea,#secN.is-busy select,#secN.is-busy input,#secC.is-busy textarea,#secC.is-busy select,#secC.is-busy input{opacity:.55;pointer-events:none}\n.go{position:relative}\n.go .go-l{display:block;transition:opacity .22s ease,filter .22s ease,transform .3s ease}\n.go[data-s=\"busy\"] .go-l,.go[data-s=\"ok\"] .go-l{opacity:0;filter:blur(4px);transform:scale(.92)}\n.go-sp{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;border:2.5px solid rgba(255,255,255,.28);border-top-color:#fff;opacity:0;pointer-events:none;animation:ux-spin .75s linear infinite;transition:opacity .2s ease}\n@keyframes ux-spin{to{transform:rotate(360deg)}}\n.go[data-s=\"busy\"] .go-sp{opacity:1;transition-delay:.15s}\n.go-ck{position:absolute;left:50%;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;fill:none;stroke:#fff;stroke-width:2.8;stroke-linecap:round;stroke-linejoin:round;opacity:0;transform:scale(.4);pointer-events:none;transition:opacity .2s ease,transform .4s cubic-bezier(.34,1.6,.5,1)}\n.go-ck path{stroke-dasharray:20;stroke-dashoffset:20;transition:stroke-dashoffset .38s ease .12s}\n.go[data-s=\"ok\"]{background:#10b981;animation:ux-pop .5s cubic-bezier(.34,1.7,.5,1)}\n@keyframes ux-pop{40%{transform:scale(1.03)}}\n.go[data-s=\"ok\"] .go-ck{opacity:1;transform:none}\n.go[data-s=\"ok\"] .go-ck path{stroke-dashoffset:0}\n.go-ring{position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 2px #10b981;opacity:0;pointer-events:none}\n.go[data-s=\"ok\"] .go-ring{animation:ux-ring .7s ease .1s}\n@keyframes ux-ring{0%{opacity:.7;transform:scale(1)}100%{opacity:0;transform:scale(1.12)}}\n.link-row .ops button.cp{display:flex;align-items:center;justify-content:center;gap:6px}\n.cp-ic{position:relative;width:16px;height:16px;flex:none}\n.cp-ic svg{position:absolute;inset:0;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;transition:opacity .25s ease,transform .5s cubic-bezier(.34,1.45,.64,1)}\n.cp-ic .cp-ok{opacity:0;transform:scale(.4) rotate(-30deg)}\n.cp-ic .cp-ok path{stroke-width:2.6;stroke-dasharray:22;stroke-dashoffset:22;transition:stroke-dashoffset .4s ease .1s}\nbutton.cp.is-copied{background:rgba(16,185,129,.22)!important;color:#4ade80!important}\nbutton.cp.is-copied .cp-i{opacity:0;transform:scale(.4) rotate(30deg)}\nbutton.cp.is-copied .cp-ok{opacity:1;transform:none}\nbutton.cp.is-copied .cp-ok path{stroke-dashoffset:0}\n@media (prefers-reduced-motion: reduce){.is-bad,.go[data-s=\"ok\"],.go[data-s=\"ok\"] .go-ring{animation:none}.go-sp{animation-duration:1.4s}}\n.hide{display:none}\nfooter{color:#5d726d;font-size:13px;margin-top:24px;line-height:1.6}\nfooter a{color:#5eead4}\n.updatenote{display:flex;gap:10px;align-items:center;background:rgba(20,184,166,.12);border:1px solid rgba(45,212,191,.45);color:#eef6f5;border-radius:10px;padding:10px 12px;margin-bottom:14px;font-size:14px}\n.updatenote a{color:#5eead4}\n.updatenote button{margin-left:auto;background:#1b272c;color:#eef6f5;border:0;border-radius:8px;padding:6px 12px;cursor:pointer}\n/* 结构层 (2.2): 双列 — 主表单左, 恢复卡右轨 */\n.wrap{max-width:860px}\n.wrap>.card{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:12px 16px;margin-bottom:16px}\n.wrap>.card h2{margin:0;font-size:14px;white-space:nowrap}\n.wrap>.card .restore{flex:1;min-width:220px}\n.wrap>.card .err,.wrap>.card .ok{flex-basis:100%;margin-top:2px}\n</style>\n</head>\n<body>\n<div class=\"wrap\">\n<div id=\"updatenote\" class=\"hide\"></div>\n<div id=\"fillnote\" class=\"hide\"></div>\n<header class=\"hero\">\n<img class=\"logo\" src=\"/logo.svg\" alt=\"Subscription Converter\">\n<div class=\"hero-badge\">SUBSCRIPTION CONVERTER</div>\n<h1>订阅转换</h1>\n<p class=\"sub\">把节点、订阅转成客户端能直接用的订阅链接，支持普通转换与链式代理。</p>\n<p class=\"note\" style=\"text-align:center\">支持输入：Shadowsocks、SSR、VMess、VLESS、Trojan、Hysteria、Hysteria2、TUIC、AnyTLS、Snell、NaiveProxy、SOCKS5、GOST Relay、HTTP(S) 端点、WireGuard / WARP（.conf 或 wireguard:// 链接）、MASQUE（Mihomo YAML 节点或 WARP MASQUE 账号 JSON，仅输出 Mihomo）；也可整块粘贴 Clash YAML、sing-box JSON、base64 订阅。Quantumult X 不支持 WireGuard / MASQUE。</p>\n</header>\n\n<div class=\"card\">\n<h2>已有短链？恢复上次的填写</h2>\n<div class=\"restore\">\n<input id=\"rcode\" placeholder=\"粘贴短码或完整链接\">\n<button class=\"go\" style=\"margin-top:0;width:auto;padding:10px 18px\" onclick=\"restore()\">恢复</button>\n</div>\n<div class=\"err\" id=\"rerr\">没找到这个短码</div>\n<div class=\"ok\" id=\"rok\">已恢复到下方表单，可修改后重新生成</div>\n</div>\n\n<div class=\"tabs\">\n<button id=\"tabN\" class=\"on\" onclick=\"mode('n')\">普通转换</button>\n<button id=\"tabC\" onclick=\"mode('c')\">链式代理</button>\n</div>\n\n<div id=\"secN\">\n<label>节点 / 订阅（每行一个，可任意混填）</label>\n<div class=\"ta-wrap\"><textarea id=\"u\" rows=\"6\" placeholder=\"ss://...&#10;trojan://...&#10;wireguard://... 或整块粘贴 WireGuard .conf&#10;https://订阅地址\"></textarea><button class=\"clear\" onclick=\"clr('u')\">清空</button></div>\n<label>目标格式</label>\n<select id=\"t\">\n<option value=\"clash\">Clash / Mihomo</option>\n<option value=\"singbox\">sing-box</option>\n<option value=\"v2ray\">V2Ray</option>\n<option value=\"surge\">Surge</option>\n<option value=\"loon\">Loon</option>\n<option value=\"quanx\">Quantumult X</option>\n</select>\n<label>自定义后缀（可选，不填则随机）</label>\n<input id=\"codeN\" placeholder=\"如 home，只用字母、数字、-、_\">\n<label>订阅名（可选，导入客户端时显示的名字）</label>\n<input id=\"nameN\" placeholder=\"如 UR丹佛\">\n<label>流量（可选，填总量，客户端里会显示额度）</label>\n<input id=\"trafficN\" placeholder=\"如 100G、1TB、500M，不填单位按 GB\">\n<label>已用（可选，源订阅报不出用量时手填，客户端里显示已用多少）</label>\n<input id=\"usedN\" placeholder=\"如 20G，不填单位按 GB\">\n<label>到期（可选，自建订阅自己填，客户端里显示到期日）</label>\n<input type=\"date\" id=\"expireN\">\n<label><input type=\"checkbox\" id=\"xpacketN\" style=\"width:auto\"> xhttp stream 模式自动改 packet-up（服务端在 Cloudflare 边缘之后时 stream 模式会卡死，勾选即同意自动改）</label>\n<button class=\"go\" id=\"goN\" data-s=\"idle\" onclick=\"genN()\"><span class=\"go-l\">生成转换链接</span><i class=\"go-sp\" aria-hidden=\"true\"></i><svg class=\"go-ck\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m5.5 12.5 4.5 4.5 8.5-9.5\"/></svg><i class=\"go-ring\" aria-hidden=\"true\"></i></button>\n<div class=\"err\" id=\"errN\"></div>\n<div class=\"out\" id=\"outN\"></div>\n</div>\n\n<div id=\"secC\" class=\"hide\">\n<label>入口（每行一个，可混填节点与订阅）</label>\n<div class=\"ta-wrap\"><textarea id=\"ein\" rows=\"4\" placeholder=\"链的第一站，如日本入口节点或入口订阅\"></textarea><button class=\"clear\" onclick=\"clr('ein')\">清空</button></div>\n<label>出口（每行一个，可混填节点与订阅）</label>\n<div class=\"ta-wrap\"><textarea id=\"eout\" rows=\"4\" placeholder=\"链的第二站，如美国出口节点或出口订阅\"></textarea><button class=\"clear\" onclick=\"clr('eout')\">清空</button></div>\n<label>目标格式</label>\n<select id=\"tc\">\n<option value=\"singbox\">sing-box</option>\n<option value=\"clash\">Mihomo / Clash</option>\n<option value=\"surge\">Surge</option>\n<option value=\"loon\">Loon</option>\n<option value=\"quanx\">Quantumult X</option>\n</select>\n<label>自定义后缀（可选，不填则随机）</label>\n<input id=\"codeC\" placeholder=\"如 chain，只用字母、数字、-、_\">\n<label>订阅名（可选，导入客户端时显示的名字）</label>\n<input id=\"nameC\" placeholder=\"如 UR丹佛\">\n<label>流量（可选，填总量，客户端里会显示额度）</label>\n<input id=\"trafficC\" placeholder=\"如 100G、1TB、500M，不填单位按 GB\">\n<label>已用（可选，源订阅报不出用量时手填，客户端里显示已用多少）</label>\n<input id=\"usedC\" placeholder=\"如 20G，不填单位按 GB\">\n<label>到期（可选，自建订阅自己填，客户端里显示到期日）</label>\n<input type=\"date\" id=\"expireC\">\n<label><input type=\"checkbox\" id=\"xpacketC\" style=\"width:auto\"> xhttp stream 模式自动改 packet-up（服务端在 Cloudflare 边缘之后时 stream 模式会卡死，勾选即同意自动改）</label>\n<button class=\"go\" id=\"goC\" data-s=\"idle\" onclick=\"genC()\"><span class=\"go-l\">生成链式订阅链接</span><i class=\"go-sp\" aria-hidden=\"true\"></i><svg class=\"go-ck\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m5.5 12.5 4.5 4.5 8.5-9.5\"/></svg><i class=\"go-ring\" aria-hidden=\"true\"></i></button>\n<div class=\"err\" id=\"errC\"></div>\n<div class=\"out\" id=\"outC\"></div>\n<p class=\"note\">链式边界：流量全程入口到出口，IPv4 不绕入口。出口是纯 IPv6 时，IPv4 目标只靠出口自带的 NAT64（节点自身的 dns / remote-dns-resolve / allowed-ips 等字段原样保留）；产物不注入公共 DNS64/NAT64，没有自有 NAT64 就不通，且不回落入口；IP 字面量 IPv4 同样不通。Loon 只有选中 ⛓ 链式代理时才是真链式，单独选链式落地或出口节点会绕过入口直连出口；V2Ray 分享链接没有链式概念，链式请求降级为只发出口节点链接，入口被丢弃。</p>\n<p class=\"note\">生成的链接可直接当订阅地址填进客户端，每次更新都会重新按入口到出口串好。短链里的字母代表格式：/m/ Mihomo、/s/ sing-box、/v/ V2Ray、/g/ Surge、/l/ Loon、/q/ Quantumult X，同一个码改字母就能切换格式，不用重新生成；/c/ 是自适应链接：按来取订阅的客户端自动出对应格式，认不出时按生成时选的格式出。</p>\n</div>\n\n<footer>运行在你自己的 Cloudflare 账号上（Workers + KV），订阅内容只保存在你的 KV 中，不经过任何第三方。<br>v1.1.50 · 仓库 <a href=\"https://github.com/dukangalex/subscription-chain-converter-cf\" target=\"_blank\" rel=\"noopener\">GitHub</a> · 频道 <a href=\"https://t.me/AngelaNexus\" target=\"_blank\" rel=\"noopener\">Telegram @AngelaNexus</a></footer>\n</div>\n<script>\nfunction $(id){return document.getElementById(id)}\nfunction mode(m){\n  $(\"secN\").className = m===\"n\" ? \"\" : \"hide\";\n  $(\"secC\").className = m===\"c\" ? \"\" : \"hide\";\n  $(\"tabN\").className = m===\"n\" ? \"on\" : \"\";\n  $(\"tabC\").className = m===\"c\" ? \"on\" : \"\";\n}\nfunction clr(id){$(id).value=\"\";$(id).focus()}\nfunction lines(id){\n  return $(id).value.split(/\\n+/).map(function(s){return s.trim()}).filter(function(s){return s.length>0});\n}\nfunction itemsOf(id){\n  var t=$(id).value.trim();\n  if(t && (t.charAt(0)===\"{\" || /(^|\\n)\\s*proxies\\s*:/.test(t) || /\[interface\]/i.test(t) || (/\\btype\\s*:/.test(t) && /\\bserver\\s*:/.test(t)))) return [t];\n  return lines(id);\n}\nfunction showErr(id,msg){var e=$(id);e.textContent=msg;e.style.display=\"block\"}\nfunction hideErr(id){$(id).style.display=\"none\"}\nfunction extractCode(s){\n  s=(s||\"\").trim();\n  if(!s) return \"\";\n  s=s.split(/[?#]/)[0];\n  var parts=s.split(\"/\").filter(function(p){return p.length>0});\n  return parts.length?parts[parts.length-1]:\"\";\n}\nfunction fmtExpire(ts){var d=new Date((+ts+8*3600)*1000);function p(n){return (n<10?\"0\":\"\")+n}return d.getUTCFullYear()+\"-\"+p(d.getUTCMonth()+1)+\"-\"+p(d.getUTCDate())}\nfunction fmtTraffic(b){var u=[\"B\",\"KB\",\"MB\",\"GB\",\"TB\"],i=0;b=+b||0;while(b>=1000&&i<4){b/=1000;i++}return (Math.round(b*10)/10)+u[i]}\nfunction restore(){\n  var code=extractCode($(\"rcode\").value);\n  $(\"rerr\").style.display=\"none\";$(\"rok\").style.display=\"none\";\n  if(!code){$(\"rerr\").style.display=\"block\";flagField($(\"rcode\"),true);return}\n  fetch(\"/api/link/\"+encodeURIComponent(code)).then(function(r){\n    if(!r.ok) throw new Error(\"nf\");\n    return r.json();\n  }).then(function(rec){\n    if(rec.kind===\"chain\"){\n      mode(\"c\");\n      $(\"ein\").value=(rec.entry||\"\").split(\"|\").join(\"\\n\");\n      $(\"eout\").value=(rec.exit||\"\").split(\"|\").join(\"\\n\");\n      if(rec.target) $(\"tc\").value=rec.target;\n      $(\"codeC\").value=code;\n      if(rec.name) $(\"nameC\").value=rec.name;\n      if(rec.traffic) $(\"trafficC\").value=fmtTraffic(rec.traffic);\n      if(rec.used) $(\"usedC\").value=fmtTraffic(rec.used);\n      if(rec.expire) $(\"expireC\").value=fmtExpire(rec.expire);\n      if(rec.xpacket) $(\"xpacketC\").checked=true;\n    }else{\n      mode(\"n\");\n      $(\"u\").value=(rec.url||\"\").split(\"|\").join(\"\\n\");\n      if(rec.target) $(\"t\").value=rec.target;\n      $(\"codeN\").value=code;\n      if(rec.name) $(\"nameN\").value=rec.name;\n      if(rec.traffic) $(\"trafficN\").value=fmtTraffic(rec.traffic);\n      if(rec.used) $(\"usedN\").value=fmtTraffic(rec.used);\n      if(rec.expire) $(\"expireN\").value=fmtExpire(rec.expire);\n      if(rec.xpacket) $(\"xpacketN\").checked=true;\n    }\n    $(\"rok\").style.display=\"block\";\n  }).catch(function(){\n    $(\"rerr\").style.display=\"block\";flagField($(\"rcode\"),true);\n  });\n}\nfunction copyText(btn,txt){\n  function done(){btn.classList.add(\"is-copied\");var tx=btn.querySelector(\".cp-tx\");if(tx)tx.textContent=\"已复制\";setTimeout(function(){btn.classList.remove(\"is-copied\");if(tx)tx.textContent=\"复制链接\"},1800)}\n  if(navigator.clipboard&&navigator.clipboard.writeText){\n    navigator.clipboard.writeText(txt).then(done).catch(function(){fallback()});\n  }else{fallback()}\n  function fallback(){\n    var ta=document.createElement(\"textarea\");\n    ta.value=txt;document.body.appendChild(ta);ta.select();\n    try{document.execCommand(\"copy\");done()}catch(e){}\n    document.body.removeChild(ta);\n  }\n}\nfunction linkRow(tag,url,imp){\n  var row=document.createElement(\"div\");row.className=\"link-row\";\n  var t=document.createElement(\"div\");t.className=\"tag\";t.textContent=tag;row.appendChild(t);\n  var u=document.createElement(\"div\");u.className=\"u\";u.textContent=url;row.appendChild(u);\n  var ops=document.createElement(\"div\");ops.className=\"ops\";\n  var cp=document.createElement(\"button\");cp.className=\"cp\";cp.innerHTML=\"<span class=\\\"cp-ic\\\"><svg class=\\\"cp-i\\\" viewBox=\\\"0 0 24 24\\\" aria-hidden=\\\"true\\\"><rect x=\\\"8.5\\\" y=\\\"8.5\\\" width=\\\"11\\\" height=\\\"11\\\" rx=\\\"2.5\\\"/><path d=\\\"M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2\\\"/></svg><svg class=\\\"cp-ok\\\" viewBox=\\\"0 0 24 24\\\" aria-hidden=\\\"true\\\"><path d=\\\"M5.5 12.5l4.2 4.2L18.5 8\\\"/></svg></span><span class=\\\"cp-tx\\\">复制链接</span>\";\n  cp.onclick=function(){copyText(cp,url)};\n  ops.appendChild(cp);\n  var op=document.createElement(\"button\");op.textContent=\"打开链接\";\n  op.onclick=function(){location.href=url};\n  ops.appendChild(op);\n  if(imp){\n    var a=document.createElement(\"a\");a.className=\"imp\";a.textContent=imp.label;a.href=imp.href;\n    ops.appendChild(a);\n  }\n  row.appendChild(ops);\n  return row;\n}\nfunction render(outId,rows,note){\n  var out=$(outId);out.innerHTML=\"\";\n  rows.forEach(function(r){out.appendChild(linkRow(r.tag,r.url,r.imp))});\n  if(note){\n    var n=document.createElement(\"div\");n.className=\"note\";n.textContent=note;out.appendChild(n);\n  }\n  out.style.display=\"block\";\n}\nfunction shorten(body){\n  return fetch(\"/shorten\",{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify(body)})\n    .then(function(r){return r.text().then(function(t){return {ok:r.ok,status:r.status,text:t}})});\n}\nfunction countItems(s){return (s||\"\").split(\"|\").filter(function(x){return x.trim().length>0}).length}\nfunction firstHostOf(s){\n  var f=((s||\"\").split(\"|\")[0]||\"\").split(\"#\")[0];\n  var m=f.match(/^[a-zA-Z][a-zA-Z0-9+.-]*:\\/\\/(?:[^@/?#]*@)?([^/:?#]+)/);\n  return m?m[1]:f.slice(0,40);\n}\nfunction describeOld(code,rec){\n  var head=\"后缀「\"+code+\"」是你之前生成过的一条\";\n  var tail=\"要继续用这个后缀，就点「继续用这个后缀」：会用这次填写的内容更新它，订阅地址保持不变，已经导入的客户端不用改，下次更新就会拿到新内容。不想用就换个后缀，你之前的链接不受影响。\";\n  if(!rec) return head+\"链接。\"+tail;\n  var kind=rec.kind===\"chain\"?\"链式代理\":\"普通转换\";\n  var bits=[];\n  if(rec.kind===\"chain\"){\n    bits.push(\"入口 \"+countItems(rec.entry)+\" 条、出口 \"+countItems(rec.exit)+\" 条\");\n  }else{\n    bits.push(\"共 \"+countItems(rec.url)+\" 条输入\");\n    var h=firstHostOf(rec.url); if(h) bits.push(\"第一条来自 \"+h);\n  }\n  if(rec.created) bits.push(\"生成于 \"+String(rec.created).slice(0,10));\n  return head+kind+\"链接（\"+bits.join(\"，\")+\"）。\"+tail;\n}\nfunction askOverwrite(sec,code,retry,codeInputId){\n  var out=$(sec===\"N\"?\"outN\":\"outC\");out.innerHTML=\"\";\n  var box=document.createElement(\"div\");box.className=\"link-row\";\n  var t=document.createElement(\"div\");t.className=\"tag\";t.textContent=\"这个后缀已经有你的一条链接了\";box.appendChild(t);\n  var u=document.createElement(\"div\");u.className=\"u\";u.style.fontFamily=\"inherit\";u.textContent=\"正在读取这条旧链接的内容…\";box.appendChild(u);\n  var ops=document.createElement(\"div\");ops.className=\"ops\";\n  var b1=document.createElement(\"button\");b1.textContent=\"继续用这个后缀\";b1.onclick=function(){retry()};\n  var b2=document.createElement(\"button\");b2.textContent=\"换个后缀\";b2.onclick=function(){out.style.display=\"none\";var i=$(codeInputId);i.focus();i.select();showErr(sec===\"N\"?\"errN\":\"errC\",\"已取消。换个后缀会生成新地址，你之前的链接不受影响\")};\n  ops.appendChild(b1);ops.appendChild(b2);box.appendChild(ops);out.appendChild(box);out.style.display=\"block\";\n  fetch(\"/api/link/\"+encodeURIComponent(code)).then(function(r){return r.ok?r.json():null}).then(function(rec){u.textContent=describeOld(code,rec)}).catch(function(){u.textContent=describeOld(code,null)});\n}\nvar RM=window.matchMedia(\"(prefers-reduced-motion: reduce)\").matches;\nfunction goState(btn,s){btn.dataset.s=s;if(s===\"busy\"){btn.setAttribute(\"aria-busy\",\"true\")}else{btn.removeAttribute(\"aria-busy\")}}\nfunction flagField(el,jump){\n  if(!el)return;\n  el.classList.remove(\"is-bad\");void el.offsetWidth;el.classList.add(\"is-bad\");\n  if(jump){el.scrollIntoView({behavior:RM?\"auto\":\"smooth\",block:\"center\"});\n  setTimeout(function(){try{el.focus({preventScroll:true})}catch(e){el.focus()}},RM?0:280)}\n  el.addEventListener(\"input\",function h(){el.classList.remove(\"is-bad\");el.removeEventListener(\"input\",h)});\n}\nfunction clearFlags(sec){Array.prototype.forEach.call(sec.querySelectorAll(\".is-bad\"),function(x){x.classList.remove(\"is-bad\")})}\nfunction genN(){attemptN(false)}\nfunction attemptN(force){\n  var it=itemsOf(\"u\");hideErr(\"errN\");clearFlags($(\"secN\"));\n  if(!it.length){showErr(\"errN\",\"先粘贴节点或订阅链接\");flagField($(\"u\"),true);return}\n  var tg=$(\"t\").value, cd=$(\"codeN\").value.trim(), nm=$(\"nameN\").value.trim(), tf=$(\"trafficN\").value.trim(), ud=$(\"usedN\").value.trim(), ex=$(\"expireN\").value, xp=$(\"xpacketN\").checked;\n  var body={target:tg,url:it.join(\"|\")}; if(cd)body.code=cd; if(force)body.force=true; if(nm)body.name=nm; if(tf)body.traffic=tf; if(ud)body.used=ud; if(ex)body.expire=ex; if(xp)body.xhttp_packet=1;\n  var btn=$(\"goN\");btn.disabled=true;goState(btn,\"busy\");$(\"secN\").classList.add(\"is-busy\");\n  shorten(body).then(function(res){\n    if(res.ok){goState(btn,\"ok\");\n      var url=res.text.trim(), code=extractCode(url);\n      if(code){\n        var rows=[\n          {tag:\"自适应（推荐）\",url:location.origin+\"/c/\"+code},\n          {tag:\"Mihomo\",url:location.origin+\"/m/\"+code,imp:{label:\"一键导入 Clash\",href:\"clash://install-config?url=\"+encodeURIComponent(location.origin+\"/m/\"+code)}},\n          {tag:\"sing-box\",url:location.origin+\"/s/\"+code,imp:{label:\"一键导入 sing-box\",href:\"sing-box://import-remote-profile?url=\"+encodeURIComponent(location.origin+\"/s/\"+code)}},\n          {tag:\"V2Ray\",url:location.origin+\"/v/\"+code},\n          {tag:\"Surge\",url:location.origin+\"/g/\"+code},\n          {tag:\"Loon\",url:location.origin+\"/l/\"+code},\n          {tag:\"Quantumult X\",url:location.origin+\"/q/\"+code}\n        ];\n        render(\"outN\",rows,force?\"已用原后缀更新：订阅地址没有变，客户端下次更新就会拿到新内容\":\"短链里的字母代表格式：/m/ Mihomo、/s/ sing-box、/v/ V2Ray、/g/ Surge、/l/ Loon、/q/ Quantumult X，同一个码改字母就能切换格式，不用重新生成；/c/ 是自适应链接：按来取订阅的客户端自动出对应格式，认不出时按生成时选的格式出。\");\n      }else{\n        render(\"outN\",[{tag:\"订阅链接\",url:url}],force?\"已用原后缀更新：订阅地址没有变，客户端下次更新就会拿到新内容\":\"\");\n      }\n    }else if(cd){\n      if(res.status===409&&!force){askOverwrite(\"N\",cd,function(){attemptN(true)},\"codeN\")}else{showErr(\"errN\",res.text||\"生成失败\");if(cd&&res.status===400)flagField($(\"codeN\"),true)}\n    }else{\n      var base=(tg===\"clash\"||tg===\"singbox\")?\"/conv\":\"/sub\";\n      var u2=location.origin+base+\"?target=\"+tg+\"&url=\"+encodeURIComponent(it.join(\"|\"))+(nm?\"&name=\"+encodeURIComponent(nm):\"\")+(tf?\"&traffic=\"+encodeURIComponent(tf):\"\")+(ud?\"&used=\"+encodeURIComponent(ud):\"\")+(ex?\"&expire=\"+encodeURIComponent(ex):\"\")+(xp?\"&xhttp_packet=1\":\"\");\n      render(\"outN\",[{tag:\"订阅链接（长链接）\",url:u2}],\"短链服务暂不可用，已生成长链接\");\n    }\n  }).catch(function(){\n    if(cd){showErr(\"errN\",\"生成失败，请稍后再试\")}\n    else{\n      var base=(tg===\"clash\"||tg===\"singbox\")?\"/conv\":\"/sub\";\n      var u2=location.origin+base+\"?target=\"+tg+\"&url=\"+encodeURIComponent(it.join(\"|\"))+(nm?\"&name=\"+encodeURIComponent(nm):\"\")+(tf?\"&traffic=\"+encodeURIComponent(tf):\"\")+(ud?\"&used=\"+encodeURIComponent(ud):\"\")+(ex?\"&expire=\"+encodeURIComponent(ex):\"\")+(xp?\"&xhttp_packet=1\":\"\");\n      render(\"outN\",[{tag:\"订阅链接（长链接）\",url:u2}],\"短链服务暂不可用，已生成长链接\");\n    }\n  }).finally(function(){\n    if(btn.dataset.s===\"ok\"){setTimeout(function(){goState(btn,\"idle\");btn.disabled=false;$(\"secN\").classList.remove(\"is-busy\")},RM?350:1000)}\n    else{goState(btn,\"idle\");btn.disabled=false;$(\"secN\").classList.remove(\"is-busy\")}\n  });\n}\nfunction genC(){attemptC(false)}\nfunction attemptC(force){\n  var a=itemsOf(\"ein\"), b=itemsOf(\"eout\");hideErr(\"errC\");clearFlags($(\"secC\"));\n  if(!a.length||!b.length){showErr(\"errC\",\"入口和出口都要填\");if(!a.length)flagField($(\"ein\"),true);else if(!b.length)flagField($(\"eout\"),true);if(!a.length&&!b.length)flagField($(\"eout\"),false);return}\n  var tg=$(\"tc\").value, cd=$(\"codeC\").value.trim(), nm=$(\"nameC\").value.trim(), tf=$(\"trafficC\").value.trim(), ud=$(\"usedC\").value.trim(), ex=$(\"expireC\").value, xp=$(\"xpacketC\").checked;\n  var body={target:tg,entry:a.join(\"|\"),exit:b.join(\"|\")}; if(cd)body.code=cd; if(force)body.force=true; if(nm)body.name=nm; if(tf)body.traffic=tf; if(ud)body.used=ud; if(ex)body.expire=ex; if(xp)body.xhttp_packet=1;\n  var btn=$(\"goC\");btn.disabled=true;goState(btn,\"busy\");$(\"secC\").classList.add(\"is-busy\");\n  shorten(body).then(function(res){\n    if(res.ok){goState(btn,\"ok\");\n      var url=res.text.trim(), code=extractCode(url);\n      if(code){\n        var rows=[\n          {tag:\"自适应（推荐）\",url:location.origin+\"/c/\"+code},\n          {tag:\"Mihomo\",url:location.origin+\"/m/\"+code,imp:{label:\"一键导入 Clash\",href:\"clash://install-config?url=\"+encodeURIComponent(location.origin+\"/m/\"+code)}},\n          {tag:\"sing-box\",url:location.origin+\"/s/\"+code,imp:{label:\"一键导入 sing-box\",href:\"sing-box://import-remote-profile?url=\"+encodeURIComponent(location.origin+\"/s/\"+code)}},\n          {tag:\"Surge\",url:location.origin+\"/g/\"+code},\n          {tag:\"Loon\",url:location.origin+\"/l/\"+code},\n          {tag:\"Quantumult X\",url:location.origin+\"/q/\"+code}\n        ];\n        render(\"outC\",rows,force?\"已用原后缀更新：订阅地址没有变，客户端下次更新就会拿到新内容\":\"\");\n      }else{\n        render(\"outC\",[{tag:\"订阅链接\",url:url}],force?\"已用原后缀更新：订阅地址没有变，客户端下次更新就会拿到新内容\":\"\");\n      }\n    }else if(cd){\n      if(res.status===409&&!force){askOverwrite(\"C\",cd,function(){attemptC(true)},\"codeC\")}else{showErr(\"errC\",res.text||\"生成失败\");if(cd&&res.status===400)flagField($(\"codeC\"),true)}\n    }else{\n      var u2=location.origin+\"/chain?target=\"+tg+\"&entry=\"+encodeURIComponent(a.join(\"|\"))+\"&exit=\"+encodeURIComponent(b.join(\"|\"))+(nm?\"&name=\"+encodeURIComponent(nm):\"\")+(tf?\"&traffic=\"+encodeURIComponent(tf):\"\")+(ud?\"&used=\"+encodeURIComponent(ud):\"\")+(ex?\"&expire=\"+encodeURIComponent(ex):\"\")+(xp?\"&xhttp_packet=1\":\"\");\n      render(\"outC\",[{tag:\"订阅链接（长链接）\",url:u2}],\"短链服务暂不可用，已生成长链接\");\n    }\n  }).catch(function(){\n    if(cd){showErr(\"errC\",\"生成失败，请稍后再试\")}\n    else{\n      var u2=location.origin+\"/chain?target=\"+tg+\"&entry=\"+encodeURIComponent(a.join(\"|\"))+\"&exit=\"+encodeURIComponent(b.join(\"|\"))+(nm?\"&name=\"+encodeURIComponent(nm):\"\")+(tf?\"&traffic=\"+encodeURIComponent(tf):\"\")+(ud?\"&used=\"+encodeURIComponent(ud):\"\")+(ex?\"&expire=\"+encodeURIComponent(ex):\"\")+(xp?\"&xhttp_packet=1\":\"\");\n      render(\"outC\",[{tag:\"订阅链接（长链接）\",url:u2}],\"短链服务暂不可用，已生成长链接\");\n    }\n  }).finally(function(){\n    if(btn.dataset.s===\"ok\"){setTimeout(function(){goState(btn,\"idle\");btn.disabled=false;$(\"secC\").classList.remove(\"is-busy\")},RM?350:1000)}\n    else{goState(btn,\"idle\");btn.disabled=false;$(\"secC\").classList.remove(\"is-busy\")}\n  });\n}\n\n// Update check: compare the version published in the repo's VERSION\n// file with the one built into this page; prompt only when newer.\n// The result is cached for a day; dismissing hides that version.\n(function(){\n  var CURVER=\"1.1.50\";\n  var REPO=\"https://github.com/dukangalex/subscription-chain-converter-cf\";\n  var KEY=\"conv_update_check\";\n  function ver(s){return String(s||\"\").trim().replace(/^v/,\"\").split(\".\").map(function(x){return parseInt(x,10)||0})}\n  function newer(a,b){var x=ver(a),y=ver(b);for(var k=0;k<3;k++){if((x[k]||0)!==(y[k]||0))return (x[k]||0)>(y[k]||0)}return false}\n  var store=null; try{store=JSON.parse(localStorage.getItem(KEY)||\"null\")}catch(e){}\n  function save(o){try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}}\n  function show(v){\n    if(store&&store.dismissed===v)return;\n    var bar=$(\"updatenote\"); if(!bar)return;\n    bar.innerHTML=\"\";\n    var s=document.createElement(\"span\");s.textContent=\"有新版本 v\"+v+\" 可用（当前 v\"+CURVER+\"）。\";bar.appendChild(s);\n    var a=document.createElement(\"a\");a.href=REPO;a.target=\"_blank\";a.rel=\"noopener\";a.textContent=\"去仓库查看更新\";bar.appendChild(a);\n    var x=document.createElement(\"button\");x.textContent=\"知道了\";\n    x.onclick=function(){bar.className=\"hide\";save({v:v,at:Date.now(),dismissed:v})};\n    bar.appendChild(x);bar.className=\"updatenote\";\n  }\n  if(store&&store.at&&(Date.now()-store.at<86400000)){if(store.v&&newer(store.v,CURVER))show(store.v);return;}\n  fetch(\"https://raw.githubusercontent.com/dukangalex/subscription-chain-converter-cf/main/VERSION\")\n    .then(function(r){return r.ok?r.text():null})\n    .then(function(t){\n      if(!t)return;\n      var v=t.trim().split(/\\s+/)[0];\n      if(!/^v?\\d+\\.\\d+\\.\\d+$/.test(v))return;\n      save({v:v,at:Date.now(),dismissed:store?store.dismissed:null});\n      if(newer(v,CURVER))show(v);\n    }).catch(function(){});\n})();\n\n// First-run helper: while the rule mirror has never been filled,\n// show a one-tap fill bar. The endpoint is tokenless only in this\n// bootstrap state; the worker also auto-fills in the background.\n(function(){\n  var bar=$(\"fillnote\"); if(!bar)return;\n  function hide(){bar.className=\"hide\"}\n  function check(){\n    fetch(\"/api/rules-status\").then(function(r){return r.json()}).then(function(d){\n      if(!d||d.filled){hide();return}\n      bar.innerHTML=\"\";\n      var s=document.createElement(\"span\");\n      s.textContent=\"规则镜像还没有填充（首次使用需要），不填充生成的配置会缺规则。\";\n      bar.appendChild(s);\n      var b=document.createElement(\"button\");b.textContent=\"立即填充\";\n      function finish(ok){\n        s.textContent=\"规则镜像已填充完成（\"+ok+\" 个文件），可以正常生成了。\";\n        b.textContent=\"完成\";setTimeout(hide,2500);\n      }\n      function poll(n){\n        fetch(\"/api/rules-status\").then(function(r){return r.json()}).then(function(d){\n          if(d&&d.filled&&!d.refreshing){finish(d.status?d.status.ok:0);return}\n          if(n>0){s.textContent=\"正在填充规则镜像，请稍候…\";setTimeout(function(){poll(n-1)},3000)}\n          else check();\n        }).catch(function(){if(n>0)setTimeout(function(){poll(n-1)},3000);else check()});\n      }\n      b.onclick=function(){\n        b.disabled=true;b.textContent=\"填充中…\";\n        fetch(\"/admin/refresh\",{method:\"POST\"}).then(function(r){return r.ok?r.json():null}).then(function(st){\n          if(st&&!st.partial&&typeof st.ok===\"number\")finish(st.ok);\n          else if(st&&st.partial)poll(40);\n          else check();\n        }).catch(function(){b.disabled=false;b.textContent=\"重试填充\"});\n      };\n      bar.appendChild(b);bar.className=\"updatenote\";\n    }).catch(function(){});\n  }\n  check();\n})();\n</script>\n</body>\n</html>\n";

// ------------------------------------------------------------ utilities
// Product version; the page footer shows the same literal — keep the
// two in step when bumping.
const VERSION = "1.1.50";
// Throttle for the first-run rule-mirror auto-fill (per isolate).
let lastAutoFill = 0;
const _enc = new TextEncoder();
const _dec = new TextDecoder();

function isObj(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function nonEmptyObj(v) {
  return isObj(v) && Object.keys(v).length > 0;
}

function safeDecode(s) {
  s = s ?? "";
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function b64ToBytes(s) {
  let t = String(s).replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  t += "=".repeat((4 - (t.length % 4)) % 4);
  const bin = atob(t);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function b64ToText(s) {
  return _dec.decode(b64ToBytes(s));
}

function intOr(v, dflt) {
  if (!v) return dflt;
  const n = Number(v);
  if (Number.isNaN(n)) throw new Error("bad int");
  return Math.trunc(n);
}

function toPort(v, dflt) {
  if (v === null || v === undefined || v === "" || v === 0) return dflt;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : dflt;
}

function partition(s, sep) {
  const i = s.indexOf(sep);
  if (i < 0) return [s, ""];
  return [s.slice(0, i), s.slice(i + sep.length)];
}

function rpartition(s, sep) {
  const i = s.lastIndexOf(sep);
  if (i < 0) return ["", s];
  return [s.slice(0, i), s.slice(i + sep.length)];
}

function qmap(searchParams) {
  const m = new Map();
  for (const k of new Set(searchParams.keys())) m.set(k, searchParams.getAll(k));
  return m;
}

function q1(q, key) {
  const v = q.get(key);
  return v && v.length ? v[0] : undefined;
}

// Map a fetching client's User-Agent to the subscription format it
// consumes, for the adaptive /c/ link. Only unambiguous clients are
// mapped; anything else returns "" and /c/ falls back to the format
// stored on the record.
function detectClientFormat(request) {
  let ua = "";
  try { ua = request.headers.get("User-Agent") || ""; } catch (e) {}
  if (/sing-box|\bSFI\b|\bSFA\b|\bSFM\b/i.test(ua)) return "singbox";
  if (/surge/i.test(ua)) return "surge";
  if (/loon/i.test(ua)) return "loon";
  if (/quantumult/i.test(ua)) return "quanx";
  if (/v2ray/i.test(ua)) return "v2ray";
  if (/clash|mihomo|stash/i.test(ua)) return "clash";
  return "";
}

function errMsg(e) {
  return e instanceof Error ? e.message : String(e);
}

// ------------------------------------------------------------- URI -> node
// Mihomo v1.19.35 xhttp-opts.max-receive-buffer-per-stream (bytes,
// HTTP/2 only; 0 = library default). The kernel rejects values
// outside 0..2147483647, so an out-of-range input is dropped rather
// than emitted into a config the core would refuse.
function xhttpWindow(v) {
  if (v === undefined || v === null || v === "") return undefined;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 2147483647 ? n : undefined;
}

function applyTransport(node, q) {
  // splithttp is the pre-rename alias of xhttp (Xray links in the
  // wild still carry it); normalize so every downstream path sees
  // one transport name.
  const rawNet = (q1(q, "type") || "tcp").toLowerCase();
  const net = rawNet === "splithttp" ? "xhttp" : rawNet;
  node.network = net;
  if (net === "ws") {
    const ws = {};
    const path = q1(q, "path");
    if (path) ws.path = path;
    const host = q1(q, "host");
    if (host) ws.headers = { Host: host };
    if (Object.keys(ws).length) node["ws-opts"] = ws;
  } else if (net === "grpc") {
    const sn = q1(q, "serviceName");
    if (sn) node["grpc-opts"] = { "grpc-service-name": sn };
  } else if (net === "xhttp") {
    // XHTTP: capture the full parameter set so emitters can either
    // keep the node native (Mihomo, opt-in) or degrade it to
    // WebSocket with path/host intact (everywhere else). The xmux
    // connection-reuse settings ride in the "extra" JSON (Xray-style
    // keys) and map to Mihomo's reuse-settings (kebab-case keys).
    const xh = {};
    const path = q1(q, "path");
    if (path) xh.path = path;
    const host = q1(q, "host");
    if (host) xh.host = host;
    xh.mode = q1(q, "mode") || "auto";
    // The deployment target is a Cloudflare-fronted Worker, and
    // the CF edge rejects POSTs carrying Content-Type:
    // application/grpc (verified live 2026-12-06: the edge answers
    // 403 while the same body with any other content type reaches
    // the Worker). Mihomo sends that header by default for
    // stream-one/stream-up; no-grpc-header turns it off.
    xh["no-grpc-header"] = true;
    const extra = q1(q, "extra");
    if (extra) {
      try {
        const ex = JSON.parse(extra) || {};
        // The padding fields are load-bearing, not cosmetic: the
        // edgetunnel-family server only routes a request to its
        // XHTTP handler when the request carries this feature marker
        // (a header named xPaddingHeader, or a query parameter named
        // xPaddingKey, with a ~100+ byte padding value). Without
        // them the session never reaches the XHTTP handler.
        // x-padding-obfs-mode is the master switch: Mihomo only
        // honors key/header/placement when it is true (default
        // false, in which case it sends a default Referer padding
        // the server does not recognize).
        if (ex.xPaddingObfsMode) xh["x-padding-obfs-mode"] = true;
        if (ex.xPaddingKey) xh["x-padding-key"] = String(ex.xPaddingKey);
        if (ex.xPaddingHeader) xh["x-padding-header"] = String(ex.xPaddingHeader);
        if (ex.xPaddingPlacement) xh["x-padding-placement"] = String(ex.xPaddingPlacement);
        if (ex.xPaddingMethod) xh["x-padding-method"] = String(ex.xPaddingMethod);
        const win = xhttpWindow(
          ex.maxReceiveBufferPerStream ?? ex["max-receive-buffer-per-stream"]);
        if (win !== undefined) xh["max-receive-buffer-per-stream"] = win;
        const dl = ex.downloadSettings || ex["download-settings"];
        if (dl && typeof dl === "object") {
          const ds = {};
          const dwin = xhttpWindow(
            dl.maxReceiveBufferPerStream ?? dl["max-receive-buffer-per-stream"]);
          if (dwin !== undefined) ds["max-receive-buffer-per-stream"] = dwin;
          if (dl.path) ds.path = String(dl.path);
          if (dl.host) ds.host = String(dl.host);
          if (dl.headers && typeof dl.headers === "object") {
            ds.headers = dl.headers;
          }
          if (Object.keys(ds).length) xh["download-settings"] = ds;
        }
        const xm = ex.xmux;
        if (xm && typeof xm === "object") {
          const rs = {};
          const XMUX_MAP = [
            ["maxConnections", "max-connections"],
            ["maxConcurrency", "max-concurrency"],
            ["cMaxReuseTimes", "c-max-reuse-times"],
            ["hMaxRequestTimes", "h-max-request-times"],
            ["hMaxReusableSecs", "h-max-reusable-secs"],
            ["hKeepAlivePeriod", "h-keep-alive-period"],
          ];
          for (const [src, dst] of XMUX_MAP) {
            const v = xm[src];
            if (v !== undefined && v !== null && v !== "") rs[dst] = v;
          }
          if (Object.keys(rs).length) xh["reuse-settings"] = rs;
        }
      } catch (e) { /* malformed extra: path/host/mode still apply */ }
    }
    const qwin = xhttpWindow(
      q1(q, "max-receive-buffer-per-stream") ??
      q1(q, "maxReceiveBufferPerStream"));
    if (qwin !== undefined) xh["max-receive-buffer-per-stream"] = qwin;
    node["xhttp-opts"] = xh;
    const alpn = q1(q, "alpn");
    if (alpn) {
      node.alpn = alpn.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
}

// XHTTP emission policy. A node parsed from an xhttp link carries
// network "xhttp" plus xhttp-opts. Mihomo consumes that natively
// (verified on current kernels 2026-12-13), so clash output keeps
// xhttp by default with mode/host/path/sni/alpn exactly as the
// link stated them; a deployment serving older kernels can opt
// out with XHTTP_NATIVE=0 (opts.xhttpNative === false). Share
// links (v2ray target) always keep xhttp: the link format is the
// protocol's native habitat. sing-box has no xhttp transport, and
// neither do the Surge/Loon/QuanX formats, so there the node
// degrades to WebSocket with the same path/host — and says so in
// its name, never silently.
const XHTTP_DOWNGRADE_MARK = "（xhttp降级WS）";
// Stream modes send one never-ending request body; behind the
// Cloudflare edge that body is held and the node hangs (measured
// 2026-12-06), while packet-up's finite POSTs pass. The converter
// cannot know where the server sits, so a kept-native stream-mode
// node carries the warning in its name — visible in every client,
// and the mode itself is left exactly as the link stated it.
const XHTTP_STREAM_MARK = "（stream模式，CF后需packet-up）";
const XHTTP_PACKET_MARK = "（已自动改packet-up）";
function applyXhttpPolicy(nodes, target, opts) {
  const native = target === "clash" &&
    !(opts && opts.xhttpNative === false);
  if (native || target === "v2ray") {
    for (const n of nodes) {
      if (String(n.network || "").toLowerCase() !== "xhttp") continue;
      const xh = n["xhttp-opts"] || (n["xhttp-opts"] = {});
      const mode = String(xh.mode || "").toLowerCase();
      if (mode !== "stream-up" && mode !== "stream-one") continue;
      // Explicit consent (xhttp_packet=1 in the conversion link,
      // or the page checkbox stored on the short link): rewrite
      // the mode and say so in the name. Without consent the mode
      // stays and the name carries the warning instead.
      if (opts && opts.xhttpPacket) {
        xh.mode = "packet-up";
        // Packet-up appends the session id after the path, so a
        // query string or a /proxyip= segment in it breaks
        // session routing (measured on a live deployment, 2026-12-13): strip
        // both, an empty remainder becomes "/".
        if (xh.path) {
          let p = String(xh.path).split("?")[0];
          p = p.replace(/\/proxyip=[^/]*/g, "");
          xh.path = p || "/";
        }
        // Packet-up session ids are appended to the path; a
        // /proxyip=<list> segment or ?ed= query in the issued path
        // breaks session routing at the server. Normalize to the
        // bare path (egress relay is the server's own concern).
        if (xh.path) {
          xh.path = String(xh.path).split('?')[0].replace(/\/proxyip=[^/]*/, '') || '/';
        }
        if (n.name && !String(n.name).endsWith(XHTTP_PACKET_MARK)) {
          n.name = String(n.name) + XHTTP_PACKET_MARK;
        }
      } else if (n.name &&
          !String(n.name).endsWith(XHTTP_STREAM_MARK)) {
        n.name = String(n.name) + XHTTP_STREAM_MARK;
      }
    }
    return nodes;
  }
  for (const n of nodes) {
    if (String(n.network || "").toLowerCase() !== "xhttp") continue;
    const xh = n["xhttp-opts"] || {};
    const ws = {};
    if (xh.path) ws.path = xh.path;
    if (xh.host) ws.headers = { Host: xh.host };
    n.network = "ws";
    if (Object.keys(ws).length) n["ws-opts"] = ws;
    else delete n["ws-opts"];
    delete n["xhttp-opts"];
    delete n.alpn;
    if (n.name && !String(n.name).endsWith(XHTTP_DOWNGRADE_MARK)) {
      n.name = String(n.name) + XHTTP_DOWNGRADE_MARK;
    }
  }
  return nodes;
}

// Inverse of the applyTransport extra mapping, for share links:
// rebuilds the "extra" JSON (xmux reuse settings + the padding
// feature fields) from the node's xhttp-opts.
function xmuxExtraOf(node) {
  const xh = node["xhttp-opts"] || {};
  const out = {};
  const rs = xh["reuse-settings"];
  if (rs) {
    const XMUX_MAP = [
      ["max-connections", "maxConnections"],
      ["max-concurrency", "maxConcurrency"],
      ["c-max-reuse-times", "cMaxReuseTimes"],
      ["h-max-request-times", "hMaxRequestTimes"],
      ["h-max-reusable-secs", "hMaxReusableSecs"],
      ["h-keep-alive-period", "hKeepAlivePeriod"],
    ];
    const xm = {};
    for (const [src, dst] of XMUX_MAP) {
      if (rs[src] !== undefined) xm[dst] = rs[src];
    }
    if (Object.keys(xm).length) out.xmux = xm;
  }
  if (xh["max-receive-buffer-per-stream"] !== undefined) {
    out.maxReceiveBufferPerStream = xh["max-receive-buffer-per-stream"];
  }
  const dl = xh["download-settings"];
  if (dl && typeof dl === "object") {
    const ds = {};
    if (dl["max-receive-buffer-per-stream"] !== undefined) {
      ds.maxReceiveBufferPerStream = dl["max-receive-buffer-per-stream"];
    }
    if (dl.path) ds.path = dl.path;
    if (dl.host) ds.host = dl.host;
    if (dl.headers) ds.headers = dl.headers;
    if (Object.keys(ds).length) out.downloadSettings = ds;
  }
  if (xh["x-padding-obfs-mode"]) out.xPaddingObfsMode = true;
  if (xh["x-padding-key"]) out.xPaddingKey = xh["x-padding-key"];
  if (xh["x-padding-header"]) out.xPaddingHeader = xh["x-padding-header"];
  if (xh["x-padding-placement"]) out.xPaddingPlacement = xh["x-padding-placement"];
  if (xh["x-padding-method"]) out.xPaddingMethod = xh["x-padding-method"];
  return Object.keys(out).length ? JSON.stringify(out) : "";
}

function applyTlsUri(node, q) {
  const sec = (q1(q, "security") || "none").toLowerCase();
  if (sec === "reality") {
    node.tls = true;
    const ro = {};
    const pbk = q1(q, "pbk");
    if (pbk) ro["public-key"] = pbk;
    const sid = q1(q, "sid");
    if (sid) ro["short-id"] = sid;
    node["reality-opts"] = ro;
  } else if (sec === "tls") {
    node.tls = true;
  }
  const sni = q1(q, "sni") ?? q1(q, "peer");
  if (sni) node.servername = sni;
  const fp = q1(q, "fp");
  if (fp) node["client-fingerprint"] = fp;
  const flow = q1(q, "flow");
  if (flow) node.flow = flow;
  const ai = q1(q, "allowInsecure");
  if (ai === "1" || ai === "true") node["skip-cert-verify"] = true;
}


// ------------------------------------------------- WireGuard / WARP / MASQUE
// Internal node shape is the Mihomo form (type: wireguard with
// private-key/public-key/ip/ipv6/allowed-ips/reserved/mtu), plus
// two internal-only fields clashEmit strips: _addresses (CIDR
// list, for sing-box endpoints) and _dns. MASQUE nodes keep the
// Mihomo type: masque shape; sing-box has no MASQUE in a stable
// release yet (1.15.0 alpha/beta), so they only emit to Mihomo.
function wgReserved(v) {
  if (Array.isArray(v)) {
    const a = v.map((x) => intOr(x, -1));
    return a.length === 3 && a.every((x) => x >= 0 && x <= 255)
      ? a : undefined;
  }
  if (typeof v === "number") return undefined;
  const t = String(v ?? "").trim();
  if (!t) return undefined;
  if (/^\d+\s*[,/]\s*\d+\s*[,/]\s*\d+$/.test(t)) {
    return wgReserved(t.split(/[,/]/));
  }
  try {
    const b = b64ToBytes(t);
    if (b.length === 3) return [b[0], b[1], b[2]];
  } catch { /* not base64 */ }
  return undefined;
}
function wgPeersOf(node) {
  const raw = Array.isArray(node.peers) && node.peers.length
    ? node.peers : [node];
  return raw.map((pr) => {
    const peer = {
      server: pr.server, port: toPort(pr.port, 51820),
      "public-key": pr["public-key"] || "",
    };
    const psk = pr["pre-shared-key"] || pr.presharedkey;
    if (psk) peer["pre-shared-key"] = psk;
    const allowed = pr["allowed-ips"] || node["allowed-ips"];
    // Default allowed-ips follows the interface address families:
    // an IPv6-only interface must not invent a 0.0.0.0/0 route it
    // has no IPv4 source address for (pure-IPv6 exits stay pure).
    peer["allowed-ips"] = Array.isArray(allowed) && allowed.length
      ? allowed.map(String)
      : [...(node.ip || !node.ipv6 ? ["0.0.0.0/0"] : []),
         ...(node.ipv6 ? ["::/0"] : [])];
    const res = wgReserved(pr.reserved ?? node.reserved);
    if (res) peer.reserved = res;
    const ka = intOr(pr["persistent-keepalive"] ??
      node["persistent-keepalive"], 0);
    if (ka > 0) peer["persistent-keepalive"] = ka;
    return peer;
  });
}
// Multi-Address .conf files (ULA + public /64 side by side) must
// not let a private address win the single-value fields (Mihomo
// ip/ipv6, Surge self-ip, Loon interface-ip): the public address
// is the exit source, ULA/private only fills in when it is the
// sole address of its family (kept as-is, never invented over).
function wgAddrPrivate(a) {
  const bare = String(a).split("/")[0].trim().toLowerCase();
  if (bare.includes(":")) {
    const h = parseInt(bare.split(":")[0] || "0", 16) || 0;
    return (h & 0xfe00) === 0xfc00 || // fc00::/7 ULA
      (h & 0xffc0) === 0xfe80 || bare === "::1"; // link-local, loopback
  }
  const p = bare.split(".").map((x) => parseInt(x, 10));
  if (p.length !== 4 || p.some((x) => Number.isNaN(x))) return false;
  return p[0] === 10 || p[0] === 127 ||
    (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
    (p[0] === 192 && p[1] === 168) ||
    (p[0] === 100 && p[1] >= 64 && p[1] <= 127) ||
    (p[0] === 169 && p[1] === 254);
}
function wgNormalize(node) {
  const t = String(node.type || "").toLowerCase();
  if (t === "masque") {
    if (node.udp === undefined) node.udp = true;
    if (node.mtu !== undefined) node.mtu = intOr(node.mtu, 1280);
    return node;
  }
  if (t !== "wireguard") return node;
  if (node.udp === undefined) node.udp = true;
  const bare = (v) => String(v).split("/")[0];
  if (!Array.isArray(node._addresses) || !node._addresses.length) {
    const addrs = [];
    if (node.ip) addrs.push(String(node.ip).includes("/")
      ? String(node.ip) : `${node.ip}/32`);
    if (node.ipv6) addrs.push(String(node.ipv6).includes("/")
      ? String(node.ipv6) : `${node.ipv6}/128`);
    if (addrs.length) node._addresses = addrs;
  }
  if (node.ip) node.ip = bare(node.ip);
  if (node.ipv6) node.ipv6 = bare(node.ipv6);
  if (Array.isArray(node._addresses) && node._addresses.length > 1) {
    // Public before private within each family, family order of
    // first appearance preserved; sing-box/v2ray keep every
    // address, single-value fields below pick the family head.
    const famRank = new Map();
    for (const a of node._addresses) {
      const f = String(a).includes(":") ? 6 : 4;
      if (!famRank.has(f)) famRank.set(f, famRank.size);
    }
    node._addresses = node._addresses.map(String)
      .map((a, i) => [a, i])
      .sort((x, y) =>
        famRank.get(x[0].includes(":") ? 6 : 4) -
          famRank.get(y[0].includes(":") ? 6 : 4) ||
        (wgAddrPrivate(x[0]) ? 1 : 0) - (wgAddrPrivate(y[0]) ? 1 : 0) ||
        x[1] - y[1])
      .map(([a]) => a);
  }
  for (const a of node._addresses || []) {
    if (a.includes(":") && !node.ipv6) node.ipv6 = bare(a);
    if (!a.includes(":") && !node.ip) node.ip = bare(a);
  }
  const dns = node._dns || node.dns;
  if (Array.isArray(dns) && dns.length) {
    node._dns = dns.map(String);
    node.dns = node._dns;
    if (node["remote-dns-resolve"] === undefined) {
      node["remote-dns-resolve"] = true;
    }
  }
  const peers = wgPeersOf(node);
  node.peers = peers;
  const first = peers[0];
  node.server = first.server;
  node.port = first.port;
  node["public-key"] = first["public-key"];
  if (first["pre-shared-key"]) {
    node["pre-shared-key"] = first["pre-shared-key"];
  }
  node["allowed-ips"] = first["allowed-ips"];
  if (first.reserved) node.reserved = first.reserved;
  else delete node.reserved;
  if (first["persistent-keepalive"]) {
    node["persistent-keepalive"] = first["persistent-keepalive"];
  }
  if (node.mtu !== undefined) node.mtu = intOr(node.mtu, 1280);
  return node;
}
// Obfuscation normalization, applied in gather() so the share-link,
// Clash YAML and sing-box JSON entrances share one rule. Providers
// hand out obfs=none (any case) for "no obfuscation"; Mihomo treats
// any obfs value as enabled and then demands an obfs password, so
// one such node rejects the whole config ("missing obfs password").
// none/empty therefore strips obfs + obfs-password + obfs-opts.
// A real obfs type (salamander) without a password can never
// connect and would poison every output format, so the node is
// dropped like other unusable nodes (a pool left empty errors
// explicitly at the builders). Snell obfs-opts mode none strips the
// same way; http/tls stay.
function obfsNormalize(node) {
  const t = String(node.type || "").toLowerCase();
  const off = (v) => {
    const x = String(v ?? "").trim().toLowerCase();
    return x === "" || x === "none" || x === "null";
  };
  if (t === "hysteria2" || t === "hy2") {
    let obfs = node.obfs;
    let pw = node["obfs-password"];
    if (isObj(obfs)) {
      if (pw === undefined || pw === null) pw = obfs.password;
      obfs = obfs.type;
    }
    if (off(obfs)) {
      delete node.obfs;
      delete node["obfs-password"];
      delete node["obfs-opts"];
      return node;
    }
    if (pw === undefined || pw === null || String(pw) === "") {
      return null;
    }
    node.obfs = String(obfs).trim().toLowerCase();
    node["obfs-password"] = pw;
    delete node["obfs-opts"];
    return node;
  }
  if (t === "snell") {
    const opts = isObj(node["obfs-opts"]) ? node["obfs-opts"] : null;
    const mode = opts ? opts.mode : node.obfs;
    if (off(mode)) {
      delete node.obfs;
      delete node["obfs-opts"];
      return node;
    }
    node["obfs-opts"] = { ...(opts || {}),
      mode: String(mode).trim().toLowerCase() };
    delete node.obfs;
    return node;
  }
  return node;
}
// Whole wg-quick / wgcf .conf text -> one node per [Peer]. WARP
// profiles from wgcf carry no Reserved (it lives in the register
// API's client_id); a nonstandard Reserved line is honored when
// present, absence stays absence (never invented as [0,0,0]).
function parseWgConf(text, nameHint) {
  const iface = { Address: [], DNS: [] };
  const peers = [];
  let cur = null;
  for (const rawLine of String(text).split(/\r\n|\r|\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) continue;
    const sec = line.match(/^\[([^\]]+)\]$/);
    if (sec) {
      const name = sec[1].trim().toLowerCase();
      cur = name === "peer" ? {} : name === "interface" ? iface : null;
      if (cur && cur !== iface) peers.push(cur);
      continue;
    }
    const eq = line.indexOf("=");
    if (!cur || eq < 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();
    if (cur === iface && (key === "Address" || key === "DNS")) {
      iface[key].push(...val.split(",").map((x) => x.trim())
        .filter(Boolean));
    } else if (cur === iface) {
      iface[key] = val;
    } else if (key === "AllowedIPs") {
      cur.AllowedIPs = [...(cur.AllowedIPs || []),
        ...val.split(",").map((x) => x.trim()).filter(Boolean)];
    } else {
      cur[key] = val;
    }
  }
  if (!iface.PrivateKey || !peers.length) return [];
  const out = [];
  for (const pr of peers) {
    if (!pr.PublicKey || !pr.Endpoint) continue;
    let host = pr.Endpoint, port = 51820;
    const m6 = pr.Endpoint.match(/^\[(.+)\]:(\d+)$/);
    const m4 = pr.Endpoint.match(/^(.+):(\d+)$/);
    if (m6) { host = m6[1]; port = Number(m6[2]); }
    else if (m4) { host = m4[1]; port = Number(m4[2]); }
    const warp = /cloudflareclient\.com$/i.test(host);
    const node = {
      name: nameHint || (warp ? "WARP" : "WireGuard"),
      type: "wireguard", server: host, port,
      "private-key": iface.PrivateKey,
      "public-key": pr.PublicKey,
      _addresses: iface.Address,
    };
    if (pr.PresharedKey) node["pre-shared-key"] = pr.PresharedKey;
    if (pr.AllowedIPs && pr.AllowedIPs.length) {
      node["allowed-ips"] = pr.AllowedIPs;
    }
    const res = wgReserved(pr.Reserved ?? iface.Reserved);
    if (res) node.reserved = res;
    if (iface.MTU) node.mtu = intOr(iface.MTU, 1280);
    if (iface.DNS.length) node._dns = iface.DNS;
    const ka = intOr(pr.PersistentKeepalive, 0);
    if (ka > 0) node["persistent-keepalive"] = ka;
    out.push(wgNormalize(node));
  }
  return out;
}
// WARP MASQUE account JSON (exported by registration tools):
// private_key (ECDSA P-256, SEC1 or PKCS#8 DER base64),
// endpoint_v4/v6 (+ endpoint_h2_* HTTP/2 fallback endpoints),
// endpoint_pub_key (PEM SPKI), ipv4/ipv6, plus account fields
// (license/id/access_token) that never enter the product.
// Mihomo wants private-key as base64 SEC1 DER (x509
// ParseECPrivateKey) and public-key as base64 SPKI DER with the
// PEM markers stripped, ip/ipv6 in CIDR form, port 443.
function pemB64(v) {
  return String(v ?? "")
    .replace(/-----BEGIN [^-]+-----/g, "")
    .replace(/-----END [^-]+-----/g, "")
    .replace(/\s+/g, "");
}
function bytesToB64(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}
function derChildren(bytes) {
  // Children of a DER SEQUENCE as [tag, contentBytes] pairs.
  const readTlv = (buf, off) => {
    const tag = buf[off];
    let len = buf[off + 1];
    let head = 2;
    if (len & 0x80) {
      const n = len & 0x7f;
      len = 0;
      for (let i = 0; i < n; i++) len = len * 256 + buf[off + 2 + i];
      head = 2 + n;
    }
    return [tag, buf.slice(off + head, off + head + len),
      off + head + len];
  };
  if (!bytes.length || bytes[0] !== 0x30) return null;
  const content = readTlv(bytes, 0)[1];
  const out = [];
  let off = 0;
  while (off < content.length) {
    const [tag, body, next] = readTlv(content, off);
    out.push([tag, body]);
    off = next;
  }
  return out;
}
function derTlv(tag, content) {
  const len = content.length;
  const head = len < 0x80 ? [tag, len]
    : [tag, 0x81, len];
  const out = new Uint8Array(head.length + len);
  out.set(head);
  out.set(content, head.length);
  return out;
}
function ecPrivateKeyB64(v) {
  const t = pemB64(v);
  try {
    let der = b64ToBytes(t);
    let kids = derChildren(der);
    if (kids && kids.length >= 3 && kids[1][0] === 0x30 &&
        kids[2][0] === 0x04) {
      // PKCS#8 wrapper: the OCTET STRING holds the SEC1 key.
      der = kids[2][1];
      kids = derChildren(der);
    }
    if (kids && kids.length >= 2 && kids[1][0] === 0x04 &&
        !kids.some(([tag]) => tag === 0xa0)) {
      // The SEC1 form inside PKCS#8 omits the curve OID, and
      // Mihomo's x509.ParseECPrivateKey rejects it ("unknown
      // elliptic curve"). Re-encode with the prime256v1 OID
      // as the [0] parameters element.
      const oid = new Uint8Array(
        [0x06, 0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07]);
      const parts = [];
      kids.forEach(([tag, body], i) => {
        parts.push(derTlv(tag, body));
        if (i === 1) parts.push(derTlv(0xa0, oid));
      });
      const bodyLen = parts.reduce((a, x) => a + x.length, 0);
      const body = new Uint8Array(bodyLen);
      let off = 0;
      for (const part of parts) { body.set(part, off); off += part.length; }
      return bytesToB64(derTlv(0x30, body));
    }
    return bytesToB64(der);
  } catch { /* keep as given */ }
  return t;
}
function parseWarpMasqueAccount(doc) {
  if (!isObj(doc) || !doc.private_key ||
      !(doc.endpoint_pub_key || doc.endpoint_v4)) return null;
  let server = String(doc.endpoint_v4 || doc.endpoint_v6 || "").trim();
  let network;
  if (!server) {
    server = String(doc.endpoint_h2_v4 || doc.endpoint_h2_v6 || "")
      .trim();
    if (server) network = "h2";
  }
  if (!server || !doc.endpoint_pub_key) return null;
  let port = toPort(doc.port ?? doc.endpoint_port, 443);
  const m6 = server.match(/^\[(.+)\]:(\d+)$/);
  const m4 = server.match(/^([^:]+):(\d+)$/);
  if (m6) { server = m6[1]; port = Number(m6[2]); }
  else if (m4) { server = m4[1]; port = Number(m4[2]); }
  const node = {
    name: "WARP MASQUE", type: "masque", server, port,
    "private-key": ecPrivateKeyB64(doc.private_key),
    "public-key": pemB64(doc.endpoint_pub_key),
    mtu: intOr(doc.mtu, 1280), udp: true,
  };
  if (network) node.network = network;
  if (doc.ipv4) {
    const v = String(doc.ipv4).trim();
    node.ip = v.includes("/") ? v : `${v}/32`;
  }
  if (doc.ipv6) {
    const v = String(doc.ipv6).trim();
    node.ipv6 = v.includes("/") ? v : `${v}/128`;
  }
  return wgNormalize(node);
}
function surgeWgSection(node, secName) {
  const lines = [`[WireGuard ${secName}]`,
    `private-key = ${node["private-key"] || ""}`];
  if (node.ip) lines.push(`self-ip = ${node.ip}`);
  if (node.ipv6) lines.push(`self-ip-v6 = ${node.ipv6}`);
  const dns = node._dns || node.dns;
  if (Array.isArray(dns) && dns.length) {
    lines.push(`dns-server = ${dns.join(", ")}`);
  }
  if (node.mtu) lines.push(`mtu = ${node.mtu}`);
  for (const pr of wgPeersOf(node)) {
    const bits = [`public-key = ${pr["public-key"]}`,
      `allowed-ips = "${pr["allowed-ips"].join(", ")}"`,
      `endpoint = ${urlHost(String(pr.server))}:${pr.port}`];
    if (pr["pre-shared-key"]) {
      bits.push(`preshared-key = ${pr["pre-shared-key"]}`);
    }
    if (pr.reserved) bits.push(`client-id = ${pr.reserved.join("/")}`);
    if (pr["persistent-keepalive"]) {
      bits.push(`keepalive = ${pr["persistent-keepalive"]}`);
    }
    lines.push(`peer = (${bits.join(", ")})`);
  }
  return lines.join("\n");
}

function parseUri(line) {
  line = String(line).trim();
  if (!line.includes("://")) return null;
  const idx = line.indexOf("://");
  const scheme = line.slice(0, idx).toLowerCase();
  const rest = line.slice(idx + 3);
  try {
    if (scheme === "vmess") {
      const doc = JSON.parse(b64ToText(rest.split("#")[0]));
      const node = {
        name: doc.ps || "vmess", type: "vmess", server: doc.add,
        port: intOr(doc.port, 443), uuid: doc.id,
        alterId: intOr(doc.aid, 0), cipher: doc.scy || "auto",
        network: String(doc.net || "tcp").toLowerCase(),
      };
      if (doc.tls === "tls") node.tls = true;
      if (doc.sni) node.servername = doc.sni;
      if (node.network === "ws") {
        const ws = {};
        if (doc.path) ws.path = doc.path;
        if (doc.host) ws.headers = { Host: doc.host };
        if (Object.keys(ws).length) node["ws-opts"] = ws;
      } else if (node.network === "grpc" && doc.path) {
        node["grpc-opts"] = { "grpc-service-name": doc.path };
      }
      return node;
    }
    if (scheme === "ssr") {
      const payload = b64ToText(rest.split("#")[0]);
      const qIdx = payload.indexOf("/?");
      const main = qIdx >= 0 ? payload.slice(0, qIdx) : payload;
      const parts = main.split(":");
      if (parts.length < 6) return null;
      const params = {};
      if (qIdx >= 0) {
        for (const kv of payload.slice(qIdx + 2).split("&")) {
          const eq = kv.indexOf("=");
          if (eq > 0) { try { params[kv.slice(0, eq)] = b64ToText(kv.slice(eq + 1)); } catch {} }
        }
      }
      const dec = (v) => { try { return b64ToText(v); } catch { return v; } };
      const node = {
        name: params.remarks || "ssr", type: "ssr", server: parts[0],
        port: intOr(parts[1], 8388), protocol: parts[2], cipher: parts[3],
        obfs: parts[4], password: dec(parts.slice(5).join(":")),
      };
      if (params.obfsparam) node["obfs-param"] = params.obfsparam;
      if (params.protoparam) node["protocol-param"] = params.protoparam;
      return node;
    }
    const u = new URL(line);
    const host = (u.hostname || "").replace(/^\[(.*)\]$/, "$1") || null; // URL.hostname keeps [] on IPv6 literals; mihomo wants bare
    const port = u.port ? Number(u.port) : null;
    const name = safeDecode(u.hash ? u.hash.slice(1) : "") || scheme;
    const q = qmap(u.searchParams);
    const user = safeDecode(u.username || "");
    if (scheme === "vless") {
      const node = {
        name, type: "vless", server: host, port: port || 443, uuid: user,
      };
      applyTlsUri(node, q);
      applyTransport(node, q);
      return node;
    }
    if (scheme === "trojan") {
      const node = {
        name, type: "trojan", server: host, port: port || 443,
        password: user, tls: true,
      };
      applyTlsUri(node, q);
      applyTransport(node, q);
      return node;
    }
    if (scheme === "ss") {
      if (u.username && u.hostname) {
        // SIP022 (ss2022) userinfo is plain method:password, NOT
        // base64: URL splits it into username=method and
        // password=key. Plain legacy links use the same shape.
        // Only a colon-free username is SIP002 base64 userinfo.
        let method, pwd;
        if (u.password) {
          method = safeDecode(u.username);
          pwd = safeDecode(u.password);
        } else if (safeDecode(u.username).includes(":")) {
          [method, pwd] = partition(safeDecode(u.username), ":");
        } else {
          let dec;
          try {
            dec = b64ToText(safeDecode(u.username));
          } catch {
            dec = safeDecode(u.username);
          }
          [method, pwd] = partition(dec, ":");
        }
        return {
          name, type: "ss", server: host, port: port || 8388,
          cipher: method, password: pwd,
        };
      }
      const doc = b64ToText(rest.split("#")[0]);
      const [cred, addr] = rpartition(doc, "@");
      const [method, pwd] = partition(cred, ":");
      const [h, p] = rpartition(addr, ":");
      return {
        name, type: "ss", server: h, port: intOr(p, 8388),
        cipher: method, password: pwd,
      };
    }
    if (scheme === "hysteria2" || scheme === "hy2") {
      const node = {
        name, type: "hysteria2", server: host, port: port || 443,
        password: user,
      };
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const obfs = q1(q, "obfs");
      if (obfs) node.obfs = obfs;
      const op = q1(q, "obfs-password");
      if (op) node["obfs-password"] = op;
      const ins = q1(q, "insecure");
      if (ins === "1" || ins === "true") node["skip-cert-verify"] = true;
      return node;
    }
    if (scheme === "tuic") {
      // tuic://uuid:password@host — URL.username is only the uuid;
      // the password lives in URL.password. The partition fallback
      // covers a percent-encoded colon inside the userinfo.
      const [uuid, userPwd] = partition(user, ":");
      const pwd = u.password ? safeDecode(u.password) : userPwd;
      const node = {
        name, type: "tuic", server: host, port: port || 443,
        uuid, password: pwd,
      };
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const alpn = q1(q, "alpn");
      if (alpn) node.alpn = [alpn];
      const cc = q1(q, "congestion_control");
      if (cc) node["congestion-controller"] = cc;
      const urm = q1(q, "udp_relay_mode");
      if (urm) node["udp-relay-mode"] = urm;
      return node;
    }
    if (scheme === "anytls") {
      const node = {
        name, type: "anytls", server: host, port: port || 443,
        password: user, tls: true,
      };
      const sni = q1(q, "sni");
      if (sni) node.servername = sni;
      return node;
    }
    if (scheme === "snell") {
      // snell://psk@host:port?version=6&userkey=<ClientID>&udp=1
      // Mihomo v1.19.35: userkey is the v6 per-user ClientID.
      const node = {
        name, type: "snell", server: host, port: port || 443,
        psk: q1(q, "psk") || user,
      };
      const ver = q1(q, "version");
      if (ver) node.version = intOr(ver, 0) || undefined;
      if (node.version === undefined) delete node.version;
      const uk = q1(q, "userkey") ?? q1(q, "userKey") ?? q1(q, "user-key");
      if (uk) node.userkey = uk;
      if (["1", "true"].includes(q1(q, "udp") || "")) node.udp = true;
      if (["1", "true"].includes(q1(q, "reuse") || "")) node.reuse = true;
      const smode = q1(q, "mode");
      if (smode) node.mode = smode;
      const obfs = q1(q, "obfs");
      if (obfs) {
        node["obfs-opts"] = { mode: obfs };
        const oh = q1(q, "obfs-host");
        if (oh) node["obfs-opts"].host = oh;
      }
      return node;
    }
    const gostFlags = {
      "gost-relay": {}, "relay": {},
      "relay+tls": { tls: true }, "relay+ws": { ws: true },
      "relay+wss": { ws: true, tls: true },
      "relay+mws": { ws: true, mux: true },
      "relay+mwss": { ws: true, mux: true, tls: true },
      "relay+mtls": { mux: true, tls: true },
    }[scheme];
    if (gostFlags) {
      // gost-relay://user:pass@host:port?ws=1&path=/ws&host=h&mux=1
      // (GOST relay+<transport> spellings map to the same flags).
      // Mihomo v1.19.35: ws + ws-opts{path,headers}; mux with tls
      // and no ws selects relay+mtls.
      const node = {
        name, type: "gost-relay", server: host, port: port || 443,
      };
      if (user) node.username = user;
      if (u.password) node.password = safeDecode(u.password);
      const flag = (key, dflt) => {
        const v = q1(q, key);
        if (v === undefined) return dflt;
        return ["1", "true"].includes(v.toLowerCase());
      };
      if (flag("forward", false)) node.forward = true;
      if (flag("udp", false)) node.udp = true;
      if (flag("tls", !!gostFlags.tls)) node.tls = true;
      if (flag("mux", !!gostFlags.mux)) node.mux = true;
      const wspath = q1(q, "path");
      const wshost = q1(q, "host");
      if (flag("ws", !!gostFlags.ws || !!(wspath || wshost))) {
        node.ws = true;
        const ws = {};
        if (wspath) ws.path = wspath;
        if (wshost) ws.headers = { Host: wshost };
        if (Object.keys(ws).length) node["ws-opts"] = ws;
      }
      const sni = q1(q, "sni");
      if (sni) node.sni = sni;
      const fp = q1(q, "fp") ?? q1(q, "client-fingerprint");
      if (fp) node["client-fingerprint"] = fp;
      const ins = q1(q, "insecure") ?? q1(q, "allowInsecure");
      if (ins === "1" || ins === "true") node["skip-cert-verify"] = true;
      return node;
    }
    if (scheme === "wireguard" || scheme === "wg") {
      // Community share-link form (no formal spec): private key in
      // userinfo, publickey/address/reserved/mtu/dns/presharedkey/
      // keepalive in the query — the parameter set Surge, v2rayN
      // and friends accept. A second form carries the whole .conf
      // base64-encoded (Amnezia-style); tell them apart by the
      // absence of "@" and "?".
      const bareRest = rest.split("#")[0];
      if (!bareRest.includes("@") && !bareRest.includes("?")) {
        const confNodes = parseWgConf(b64ToText(bareRest),
          name !== scheme ? name : null);
        if (!confNodes.length) return null;
        const node = confNodes[0];
        if (confNodes.length > 1) {
          node.peers = confNodes.flatMap((n) => wgPeersOf(n));
          wgNormalize(node);
        }
        return node;
      }
      const qn = {};
      for (const [k, v] of q.entries()) {
        qn[k.toLowerCase().replace(/[-_]/g, "")] =
          Array.isArray(v) ? v[0] : v;
      }
      const qv = (...keys) => {
        for (const k of keys) if (qn[k]) return qn[k];
        return "";
      };
      const priv = user || qv("privatekey", "secretkey");
      const pub = qv("publickey", "peerpublickey");
      if (!priv || !pub || !host) return null;
      const addrs = qv("address", "addresses", "localaddress")
        .split(",").map((x) => x.trim()).filter(Boolean);
      const ipQ = qv("ip"), ip6Q = qv("ipv6");
      if (ipQ) addrs.push(ipQ.includes("/") ? ipQ : `${ipQ}/32`);
      if (ip6Q) addrs.push(ip6Q.includes("/") ? ip6Q : `${ip6Q}/128`);
      const warp = /cloudflareclient\.com$/i.test(host);
      const node = {
        name: name !== scheme ? name : (warp ? "WARP" : "WireGuard"),
        type: "wireguard", server: host, port: port || 51820,
        "private-key": priv, "public-key": pub, _addresses: addrs,
      };
      const psk = qv("presharedkey");
      if (psk) node["pre-shared-key"] = psk;
      const allowed = qv("allowedips").split(",")
        .map((x) => x.trim()).filter(Boolean);
      if (allowed.length) node["allowed-ips"] = allowed;
      const res = wgReserved(qv("reserved"));
      if (res) node.reserved = res;
      const mtu = intOr(qv("mtu"), 0);
      if (mtu > 0) node.mtu = mtu;
      const dns = qv("dns").split(",").map((x) => x.trim())
        .filter(Boolean);
      if (dns.length) node._dns = dns;
      const ka = intOr(qv("keepalive", "persistentkeepalive"), 0);
      if (ka > 0) node["persistent-keepalive"] = ka;
      return wgNormalize(node);
    }
    if (scheme === "socks5" || scheme === "socks" || scheme === "socks5h") {
      const node = { name, type: "socks5", server: host, port: port || 1080 };
      if (user) node.username = user;
      if (u.password) node.password = safeDecode(u.password);
      if (q1(q, "udp") === "1" || q1(q, "udp") === "true") node.udp = true;
      return node;
    }
    if (scheme === "hysteria") {
      const node = { name, type: "hysteria", server: host, port: port || 443 };
      const proto = q1(q, "protocol"); if (proto) node.protocol = proto;
      const auth = q1(q, "auth") || user; if (auth) node["auth-str"] = auth;
      const peer = q1(q, "peer") || q1(q, "sni"); if (peer) node.sni = peer;
      const ins = q1(q, "insecure");
      if (ins === "1" || ins === "true") node["skip-cert-verify"] = true;
      const up = intOr(q1(q, "upmbps") || q1(q, "up"), 0);
      if (up > 0) node.up = up + " Mbps";
      const down = intOr(q1(q, "downmbps") || q1(q, "down"), 0);
      if (down > 0) node.down = down + " Mbps";
      const obfs = q1(q, "obfsParam") || q1(q, "obfs"); if (obfs) node.obfs = obfs;
      const alpn = q1(q, "alpn"); if (alpn) node.alpn = [alpn];
      return node;
    }
    if (scheme === "naive") {
      const node = { name, type: "naive", server: host, port: port || 443 };
      if (user) node.username = user;
      if (u.password) node.password = safeDecode(u.password);
      const sni = q1(q, "sni"); if (sni) node.sni = sni;
      const proto = q1(q, "protocol"); if (proto) node.protocol = proto;
      if (q1(q, "udp") === "1" || q1(q, "udp") === "true") node.udp = true;
      return node;
    }
    if (scheme === "http" || scheme === "https") {
      // HTTP(S) proxy endpoints are handed out as bare links
      // (https://host:port, optional userinfo and #name). Only the
      // strict endpoint shape counts: explicit port, no path, no
      // query — anything else is a subscription URL, not a node.
      if (!host || !port || (u.pathname !== "" && u.pathname !== "/") ||
          u.search) {
        return null;
      }
      const node = {
        name: name !== scheme ? name : `${scheme}-${port}`,
        type: "http", server: host, port,
      };
      if (u.username) node.username = safeDecode(u.username);
      if (u.password) node.password = safeDecode(u.password);
      if (scheme === "https") node.tls = true;
      return node;
    }
  } catch {
    return null;
  }
  return null;
}

// ------------------------------------------------- sing-box outbound -> node
function sbToNode(o) {
  const t = o.type;
  if (t === "wireguard") {
    // sing-box endpoint form (peers[]) and the legacy outbound
    // form (peer_public_key) both land on the Mihomo node shape.
    const node = {
      name: o.tag || "WireGuard", type: "wireguard",
      "private-key": o.private_key || "",
      _addresses: o.address || o.local_address || [],
    };
    if (o.mtu) node.mtu = o.mtu;
    if (Array.isArray(o.peers) && o.peers.length) {
      node.peers = o.peers.map((pr) => {
        const peer = {
          server: pr.address, port: pr.port || 51820,
          "public-key": pr.public_key || "",
          "allowed-ips": pr.allowed_ips || [],
        };
        if (pr.pre_shared_key) peer["pre-shared-key"] = pr.pre_shared_key;
        if (pr.reserved) peer.reserved = pr.reserved;
        if (pr.persistent_keepalive_interval) {
          peer["persistent-keepalive"] =
            pr.persistent_keepalive_interval;
        }
        return peer;
      });
    } else {
      node.server = o.server;
      node.port = o.server_port || 51820;
      node["public-key"] = o.peer_public_key || "";
      if (o.pre_shared_key) node["pre-shared-key"] = o.pre_shared_key;
      if (o.reserved) node.reserved = o.reserved;
    }
    return wgNormalize(node);
  }
  const node = { name: o.tag || t, type: t, server: o.server, port: o.server_port };
  const tls = o.tls || {};
  if (tls.enabled) {
    node.tls = true;
    if (tls.server_name) node.servername = tls.server_name;
    if (tls.insecure) node["skip-cert-verify"] = true;
    if (tls.utls && tls.utls.fingerprint) {
      node["client-fingerprint"] = tls.utls.fingerprint;
    }
    if (tls.reality && tls.reality.enabled) {
      node["reality-opts"] = {
        "public-key": tls.reality.public_key ?? "",
        "short-id": tls.reality.short_id ?? "",
      };
    }
  }
  const tr = o.transport || {};
  if (tr.type === "ws") {
    node.network = "ws";
    const ws = {};
    if (tr.path) ws.path = tr.path;
    const hdrs = tr.headers || {};
    const host = hdrs.Host ??
      hdrs[Object.keys(hdrs).find((k) => k.toLowerCase() === "host")];
    if (host) ws.headers = { Host: host };
    if (Object.keys(ws).length) node["ws-opts"] = ws;
  } else if (tr.type === "grpc") {
    node.network = "grpc";
    if (tr.service_name) {
      node["grpc-opts"] = { "grpc-service-name": tr.service_name };
    }
  }
  if (t === "vless" || t === "vmess" || t === "tuic") node.uuid = o.uuid;
  if (t === "vless" && o.flow) node.flow = o.flow;
  if (t === "vmess") {
    node.alterId = o.alter_id || 0;
    node.cipher = o.security || "auto";
  }
  if (t === "trojan" || t === "anytls") node.password = o.password;
  if (t === "shadowsocks") {
    node.type = "ss";
    node.cipher = o.method;
    node.password = o.password;
  }
  if (t === "socks") {
    node.type = "socks5";
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "http" || t === "naive") {
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "shadowtls") {
    if (o.version) node.version = o.version;
    if (o.password) node.password = o.password;
  }
  if (t === "hysteria") {
    if (o.auth_str) node["auth-str"] = o.auth_str;
    if (o.up_mbps) node.up = o.up_mbps + " Mbps";
    if (o.down_mbps) node.down = o.down_mbps + " Mbps";
    if (o.obfs) node.obfs = o.obfs;
  }
  if (t === "ssh") {
    if (o.user) node.username = o.user;
    if (o.password) node.password = o.password;
    if (o.private_key) node["private-key"] = o.private_key;
  }
  if (t === "tuic") {
    node.password = o.password;
    if (o.congestion_control) node["congestion-controller"] = o.congestion_control;
    if (o.udp_relay_mode) node["udp-relay-mode"] = o.udp_relay_mode;
  }
  if (t === "socks") {
    node.type = "socks5";
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "http") {
    if (o.username) node.username = o.username;
    if (o.password) node.password = o.password;
  }
  if (t === "hysteria2") {
    node.password = o.password || o.auth;
    if (isObj(o.obfs) && Object.keys(o.obfs).length) {
      // Keep type/password verbatim (incl. type none and a missing
      // password); obfsNormalize in gather() strips or drops.
      node.obfs = o.obfs.type || "salamander";
      if (o.obfs.password) node["obfs-password"] = o.obfs.password;
    } else if (typeof o.obfs === "string" && o.obfs) {
      node.obfs = o.obfs;
    }
  }
  return node;
}

// ---------------------------------------------------------------- gathering
function isSbOutbound(o) {
  // A sing-box outbound pasted on its own (or in a bare array) is
  // told apart from a Clash node by its sing-box-only fields:
  // server_port / tag / tls-as-object / transport. A Clash node
  // carries name/port and tls as a boolean, none of these.
  if (!isObj(o) || !o.type) return false;
  if (!o.server &&
      !(o.type === "wireguard" && Array.isArray(o.peers))) {
    return false;
  }
  return "server_port" in o || "tag" in o || isObj(o.tls) ||
    "transport" in o;
}
function nodeOrSb(o) {
  return isSbOutbound(o) ? sbToNode(o) : o;
}
// Dedent retries for a YAML fragment copied out of an indented
// config (e.g. the lines under proxies:). The paste path trims the
// whole item, which strips the first line's indent but leaves the
// rest, so besides the plain common-prefix dedent we also rebuild
// the alignment the trim destroyed: shift the remaining lines left
// so list items / mapping keys line up with the first line again.
function dedentCandidates(text) {
  const lines = String(text).split(/\r\n|\r|\n/);
  const nonEmpty = lines.filter((l) => l.trim());
  if (nonEmpty.length < 2) return [];
  const indentOf = (l) => l.match(/^[ \t]*/)[0];
  const commonPrefix = (arr) => {
    let pre = indentOf(arr[0]);
    for (const l of arr.slice(1)) {
      const ind = indentOf(l);
      let i = 0;
      while (i < pre.length && i < ind.length && pre[i] === ind[i]) i++;
      pre = pre.slice(0, i);
      if (!pre) break;
    }
    return pre;
  };
  const out = [];
  const push = (cand) => {
    if (cand && cand !== text && !out.includes(cand)) out.push(cand);
  };
  const pre = commonPrefix(nonEmpty);
  if (pre) {
    push(lines.map((l) =>
      l.startsWith(pre) ? l.slice(pre.length) : l).join("\n"));
  }
  const firstIdx = lines.findIndex((l) => l.trim());
  const rest = lines.slice(firstIdx + 1).filter((l) => l.trim());
  if (rest.length) {
    const restPre = commonPrefix(rest);
    const first = lines[firstIdx].trimStart();
    let shift = 0;
    if (/^-(\s|$)/.test(first)) {
      const dashAtCommon = rest.some((l) =>
        indentOf(l) === restPre && /^-(\s|$)/.test(l.trimStart()));
      shift = dashAtCommon ? restPre.length : restPre.length - 2;
    } else if (/^[^:\s][^:]*:(\s|$)/.test(first)) {
      shift = restPre.length;
    }
    if (shift > 0 && rest.every((l) => indentOf(l).length >= shift)) {
      push(lines.map((l, i) => {
        if (i <= firstIdx || !l.trim()) return l;
        return l.slice(shift);
      }).join("\n"));
    }
  }
  return out;
}
async function classifyYaml(text, depth) {
  const doc = yamlLoad(text);
  if (Array.isArray(doc)) {
    const items = doc.filter((o) => isObj(o) && o.type &&
      (o.server || isSbOutbound(o)));
    if (items.length) return items.map(nodeOrSb);
  }
  if (isObj(doc)) {
    // A single pasted node (no proxies: wrapper), e.g. one
    // WireGuard node copied out of a Mihomo config — or one
    // sing-box outbound, which nodeOrSb converts.
    if (doc.type && (doc.server || isSbOutbound(doc))) {
      return [nodeOrSb(doc)];
    }
    if (Array.isArray(doc.proxies) && doc.proxies.length) {
      return doc.proxies.filter(isObj).map(nodeOrSb);
    }
    if (nonEmptyObj(doc["proxy-providers"]) && depth < 2) {
      // Full Mihomo configs often carry nodes only via providers:
      // resolve each provider URL and gather its nodes instead.
      const nodes = [];
      for (const pv of Object.values(doc["proxy-providers"])) {
        const url = isObj(pv) ? pv.url : undefined;
        if (url) nodes.push(...await nodesFromUrl(url, depth + 1));
      }
      if (nodes.length) return nodes;
    }
  }
  return [];
}
async function classifyText(text, depth) {
  const original = String(text);
  text = original.trim();
  if (!text) return [];
  if (/\[interface\]/i.test(text) && /privatekey\s*=/i.test(text)) {
    const confNodes = parseWgConf(text);
    if (confNodes.length) return confNodes;
  }
  if (text.startsWith("{")) {
    try {
      const doc = JSON.parse(text);
      const masqueNode = parseWarpMasqueAccount(doc);
      if (masqueNode) return [masqueNode];
      if (isObj(doc) && doc.type &&
          (doc.server || isSbOutbound(doc))) {
        return [nodeOrSb(doc)];
      }
      if (isObj(doc) &&
          (Array.isArray(doc.outbounds) || Array.isArray(doc.endpoints))) {
        const leaves = (doc.outbounds || [])
          .filter((o) => isObj(o) && !GROUP_TYPES.has(o.type) &&
            !BUILTIN_TYPES.has(o.type) && o.server);
        const eps = (doc.endpoints || [])
          .filter((o) => isObj(o) && o.type === "wireguard");
        const nodes = [...leaves, ...eps].map(sbToNode);
        if (nodes.length) return nodes;
      }
    } catch {
      // fall through to the YAML attempt, like the Python service
    }
  }
  for (const cand of new Set([text, ...dedentCandidates(original),
                      ...dedentCandidates(text)])) {
    try {
      const nodes = await classifyYaml(cand, depth);
      if (nodes.length) return nodes;
    } catch {
      // fall through to the next candidate / format
    }
  }
  try {
    const decoded = b64ToText(text);
    if (decoded.includes("://") || decoded.includes("proxies:") ||
        /\[interface\]/i.test(decoded)) {
      const inner = await classifyText(decoded, depth);
      if (inner.length) return inner;
    }
  } catch {
    // fall through
  }
  const out = [];
  for (const l of text.split(/\r\n|\r|\n/)) {
    const n = parseUri(l);
    if (n) out.push(n);
  }
  return out;
}

// Subscription fetches are capped and briefly cached: a client
// polling its subscription must not amplify into repeated outbound
// requests against the source, and an oversized or endless response
// must not be read whole into memory.
const FETCH_MAX_BYTES = 8 * 1024 * 1024;
const FETCH_CACHE = new Map();
const FETCH_CACHE_MS = 60000;

async function fetchTextWithUa(url, ua) {
  const key = ua + "\n" + url;
  const hit = FETCH_CACHE.get(key);
  if (hit && Date.now() - hit.at < FETCH_CACHE_MS) return hit.value;
  const resp = await fetch(url, {
    headers: { "User-Agent": ua },
    signal: AbortSignal.timeout(20000),
  });
  if (!resp.ok) throw new Error("HTTP " + resp.status);
  const reader = resp.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > FETCH_MAX_BYTES) {
      await reader.cancel();
      throw new Error("response too large");
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) { buf.set(c, off); off += c.length; }
  const value = [new TextDecoder().decode(buf),
    resp.headers.get("subscription-userinfo")];
  if (FETCH_CACHE.size > 200) FETCH_CACHE.clear();
  FETCH_CACHE.set(key, { at: Date.now(), value });
  return value;
}

async function nodesFromUrl(url, depth, sink) {
  // Aggregators serve different renditions per UA: a Mihomo client UA
  // gets the full Clash YAML (incl. ECH options); a browser UA gets a
  // reduced format. Try the client UA first, browser UA as fallback.
  for (const ua of ["clash-verge/2.2.3",
    "sing-box/1.15.0", BROWSER_UA]) {
    try {
      const [text, ui] = await fetchTextWithUa(url, ua);
      const found = await classifyText(text, depth);
      if (found.length) {
        // The rendition actually used donates its usage counters.
        uiAccumulate(sink, ui);
        return found;
      }
    } catch {
      continue;
    }
  }
  return [];
}

// ws-opts headers arrive with a lowercase host key from some
// providers / pasted YAML+JSON; Mihomo and the emitters key on
// Host, so fold any case variant into Host here — the one layer
// every entrance (link / YAML / JSON) passes through.
function wsHostNormalize(node) {
  const ws = node["ws-opts"];
  if (!isObj(ws) || !isObj(ws.headers)) return node;
  const keys = Object.keys(ws.headers)
    .filter((k) => k !== "Host" && k.toLowerCase() === "host");
  if (!keys.length) return node;
  const headers = { ...ws.headers };
  if (headers.Host === undefined) headers.Host = headers[keys[0]];
  for (const k of keys) delete headers[k];
  return { ...node, "ws-opts": { ...ws, headers } };
}

async function gather(items, sink) {
  const nodes = [];
  const seen = new Map();
  for (let item of String(items).split("|").slice(0, 50)) {
    item = item.trim();
    if (!item) continue;
    let found;
    if (item.includes("\n")) {
      // A whole pasted document (Clash YAML, sing-box JSON):
      // classify it like fetched subscription content.
      found = await classifyText(item, 0);
    } else if (item.startsWith("http://") || item.startsWith("https://")) {
      const pn = parseUri(item);
      found = pn ? [pn] : await nodesFromUrl(item, 0, sink);
    } else {
      const n = parseUri(item);
      if (n) {
        found = [n];
      } else if (!item.includes("://")) {
        // Pasted subscription content rather than a link — most
        // often the base64 block a provider hands out as a .txt;
        // classify it like fetched content.
        found = await classifyText(item, 0);
      } else {
        found = [];
      }
    }
    for (let n of found) {
      if (!n.server || !n.type) continue;
      n = obfsNormalize(wgNormalize(n));
      if (!n) continue;
      n = wsHostNormalize(n);
      if (["username", "password"].some((k) =>
            typeof n[k] === "string" &&
            ["none", "null"].includes(n[k].trim().toLowerCase()))) {
        n = { ...n };
        for (const k of ["username", "password"]) {
          if (typeof n[k] === "string" &&
              ["none", "null"].includes(n[k].trim().toLowerCase())) {
            delete n[k];
          }
        }
      }
      let name = String(n.name || n.type);
      if (seen.has(name)) {
        const c = seen.get(name) + 1;
        seen.set(name, c);
        name = `${name}-${c}`;
        n = { ...n, name };
      } else {
        seen.set(name, 1);
      }
      nodes.push(n);
    }
  }
  return nodes;
}

// ------------------------------------------------------------- node -> emit
function tlsSb(node) {
  const tls = { enabled: true };
  const sni = node.servername || node.sni;
  if (sni) tls.server_name = sni;
  if (node["skip-cert-verify"]) tls.insecure = true;
  if (node["client-fingerprint"]) {
    tls.utls = { enabled: true, fingerprint: node["client-fingerprint"] };
  }
  const ro = node["reality-opts"];
  if (nonEmptyObj(ro)) {
    tls.reality = {
      enabled: true,
      public_key: ro["public-key"] ?? "",
      short_id: ro["short-id"] ?? "",
    };
  }
  const eo = node["ech-opts"];
  if (isObj(eo) && eo.enable && eo["query-server-name"]) {
    tls.ech = { enabled: true, query_server_name: eo["query-server-name"] };
  }
  return tls;
}

function transportSb(node) {
  const net = String(node.network || "tcp").toLowerCase();
  if (net === "ws") {
    const ws = node["ws-opts"] || {};
    const tr = { type: "ws", path: ws.path || "/" };
    const hdrs = ws.headers || {};
    const host = hdrs.Host ?? hdrs.host;
    if (host) tr.headers = { Host: host };
    return tr;
  }
  if (net === "grpc") {
    return {
      type: "grpc",
      service_name: (node["grpc-opts"] || {})["grpc-service-name"] || "",
    };
  }
  return null;
}

function sbEmit(node) {
  const t = String(node.type || "").toLowerCase();
  if (t === "wireguard") {
    // sing-box carries WireGuard as a top-level endpoint, not an
    // outbound; the assemblers split endpoints out of the leaf
    // list into sk.endpoints (groups still reference the tag).
    const ep = {
      type: "wireguard", tag: String(node.name || t),
      // An IPv6-only node keeps an IPv6-only address list: the
      // 172.16.0.2/32 fallback is only for nodes with no address
      // at all, never invented next to a real IPv6 address.
      address: node._addresses && node._addresses.length
        ? node._addresses
        : [...(node.ip ? [`${node.ip}/32`] : []),
           ...(node.ipv6 ? [`${node.ipv6}/128`] : []),
           ...(!node.ip && !node.ipv6 ? ["172.16.0.2/32"] : [])],
      private_key: node["private-key"] || "",
      peers: wgPeersOf(node).map((pr) => {
        const peer = {
          address: pr.server, port: pr.port,
          public_key: pr["public-key"],
          allowed_ips: pr["allowed-ips"],
        };
        if (pr["pre-shared-key"]) {
          peer.pre_shared_key = pr["pre-shared-key"];
        }
        if (pr.reserved) peer.reserved = pr.reserved;
        if (pr["persistent-keepalive"]) {
          peer.persistent_keepalive_interval =
            pr["persistent-keepalive"];
        }
        return peer;
      }),
    };
    if (node.mtu) ep.mtu = node.mtu;
    return ep;
  }
  const ob = {
    type: t, tag: String(node.name || t), server: node.server,
    server_port: toPort(node.port, 443),
    // sing-box 1.12 migration: replaces the legacy outbound DNS rule.
    // The chain builders repoint it at dns-cn via sbLeafFix.
    domain_resolver: "dns_resolver",
  };
  if (t === "shadowsocks" || t === "ss") {
    ob.type = "shadowsocks";
    ob.method = node.cipher || "aes-256-gcm";
    ob.password = node.password || "";
  } else if (t === "vless") {
    ob.uuid = node.uuid || "";
    if (node.flow) ob.flow = node.flow;
    if (node.tls || nonEmptyObj(node["reality-opts"])) ob.tls = tlsSb(node);
    const tr = transportSb(node);
    if (tr) ob.transport = tr;
  } else if (t === "vmess") {
    ob.uuid = node.uuid || "";
    ob.alter_id = intOr(node.alterId, 0);
    ob.security = node.cipher || "auto";
    if (node.tls || nonEmptyObj(node["reality-opts"])) ob.tls = tlsSb(node);
    const tr = transportSb(node);
    if (tr) ob.transport = tr;
  } else if (t === "trojan") {
    ob.password = node.password || "";
    ob.tls = tlsSb(node);
    const tr = transportSb(node);
    if (tr) ob.transport = tr;
  } else if (t === "tuic") {
    ob.uuid = node.uuid || "";
    ob.password = node.password || "";
    if (node["congestion-controller"]) {
      ob.congestion_control = node["congestion-controller"];
    }
    if (node["udp-relay-mode"]) ob.udp_relay_mode = node["udp-relay-mode"];
    const tls = { enabled: true };
    if (node.sni) tls.server_name = node.sni;
    if (node.alpn) tls.alpn = node.alpn;
    if (node["skip-cert-verify"]) tls.insecure = true;
    ob.tls = tls;
  } else if (t === "hysteria2" || t === "hy2") {
    ob.type = "hysteria2";
    ob.password = node.password || "";
    if (node.obfs && node["obfs-password"] &&
        String(node.obfs).trim().toLowerCase() !== "none") {
      ob.obfs = { type: node.obfs, password: node["obfs-password"] };
    }
    const tls = { enabled: true };
    if (node.sni) tls.server_name = node.sni;
    if (node["skip-cert-verify"]) tls.insecure = true;
    ob.tls = tls;
  } else if (t === "anytls") {
    ob.password = node.password || "";
    ob.tls = tlsSb(node);
  } else if (t === "http") {
    if (node.username) ob.username = node.username;
    if (node.password) ob.password = node.password;
    if (node.tls) ob.tls = tlsSb(node);
  } else if (t === "socks5" || t === "socks") {
    ob.type = "socks";
    ob.version = "5";
    if (node.username) ob.username = node.username;
    if (node.password) ob.password = node.password;
  } else {
    throw new Error(`unsupported node type for sing-box: ${t}`);
  }
  return ob;
}

// sing-box has no snell / gost-relay outbound (and no xhttp
// transport — those nodes arrive here already degraded to ws), so
// unsupported types are dropped from sing-box output instead of
// failing the whole conversion.
const SB_SUPPORTED = new Set(["ss", "shadowsocks", "vless", "vmess",
  "trojan", "tuic", "hysteria2", "hy2", "anytls", "http", "socks5",
  "socks", "wireguard"]);
// MASQUE is deliberately absent: sing-box stable has no MASQUE
// endpoint (1.15.0 alpha/beta only), so masque nodes drop here
// and a masque-only pool errors explicitly at the builders.
function sbEmitAll(nodes) {
  return nodes
    .filter((n) => SB_SUPPORTED.has(String(n.type || "").toLowerCase()))
    .map(sbEmit);
}

function clashEmit(node) {
  const p = {};
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith("_")) continue;
    if (v !== null && v !== undefined) p[k] = v;
  }
  if (String(p.type || "").toLowerCase() === "wireguard") {
    if (Array.isArray(p.peers) && p.peers.length > 1) {
      // Multi-peer form: Mihomo ignores the top-level peer fields
      // when peers[] is present; drop the mirrors so the output
      // says one thing once.
      for (const k of ["server", "port", "public-key",
        "pre-shared-key", "allowed-ips", "reserved",
        "persistent-keepalive"]) delete p[k];
    } else {
      delete p.peers;
    }
  }
  if (String(p.type || "").toLowerCase() === "ss" && !("cipher" in p)) {
    p.cipher = "aes-256-gcm";
  }
  return p;
}

// ------------------------------------------- native text-format renderers
// V2Ray share links, Surge, Loon and Quantumult X are rendered natively
// here — no external subconverter is involved for any supported target.
// The line formats are grounded in two public references, checked
// 2026-11: subconverter's generators (src/generator/config/
// subexport.cpp: proxyToSingle / proxyToSurge / proxyToLoon /
// proxyToQuanX) and the clients' own sample configs (Quantumult X
// sample.conf v1.5.5, the Surge manual, Loon sample configs). Where
// the two disagree the client sample wins; every such call, and every
// deliberate deviation, is noted at the site and in
// NATIVE_FORMATS_REPORT.md.
//
// Node support follows the CLIENT, not the wish: a protocol a client
// cannot express is skipped (never emitted as a broken line). Surge
// has no VLESS and no TUIC (the Surge team's own statement; Mac users
// are pointed at the External Proxy Program), Quantumult X has no
// Hysteria2 / TUIC / Snell, share links have no Snell / SSR / SOCKS5 /
// HTTP form. gRPC transport exists only in the share-link formats
// (and clash / sing-box); Surge, Loon and Quantumult X skip gRPC
// nodes.
//
// Quantumult X section names are the client's real ones —
// [server_local] for server lines, [policy] for static /
// url-latency-benchmark groups, [filter_local] for rules. (An earlier
// design note called them [proxy_local] / [proxy_group]; Quantumult X
// has no such sections and would silently ignore them.)
const TEXT_TARGETS = new Set(["v2ray", "surge", "loon", "quanx"]);
const ALL_TARGETS = new Set(["clash", "singbox", ...TEXT_TARGETS]);
const TEST_URL = "https://www.gstatic.com/generate_204";
const AUTO_GROUP = "自动测速";
const CHAIN_GROUP = "⛓ 链式代理";

function textToB64(s) {
  const bytes = _enc.encode(s);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

function b64UrlText(s) {
  return textToB64(s).replace(/\+/g, "-").replace(/\//g, "_")
    .replace(/=+$/, "");
}

function nodeType(node) {
  const t = String(node.type || "").toLowerCase();
  return t === "hy2" ? "hysteria2" : t;
}

function hostOf(node) {
  return String(node.server ?? "");
}

function urlHost(host) {
  return host.includes(":") && !host.startsWith("[")
    ? `[${host}]` : host;
}

function sniOf(node) {
  return node.servername || node.sni || "";
}

function wsHostOf(node) {
  const h = (node["ws-opts"] || {}).headers || {};
  return h.Host || h.host || "";
}

function wsPathOf(node) {
  return (node["ws-opts"] || {}).path || "";
}

function grpcNameOf(node) {
  return (node["grpc-opts"] || {})["grpc-service-name"] || "";
}

function netOf(node) {
  return String(node.network || "tcp").toLowerCase();
}

function realityOf(node) {
  return nonEmptyObj(node["reality-opts"]) ? node["reality-opts"] : null;
}

function txtName(name) {
  // Remarks in the INI-style formats: '=' breaks Surge's parser
  // (subconverter replaces it with '-') and ',' is the parameter
  // separator, so both are neutralized. References are built from the
  // same sanitized names, so groups and rules stay consistent.
  return String(name ?? "").replace(/=/g, "-").replace(/,/g, " ")
    .replace(/\s+/g, " ").trim();
}

// ------------------------------------------------------------ share links
function ssPluginSip002(node) {
  const pl = String(node.plugin || "");
  const o = node["plugin-opts"] || {};
  if (pl === "obfs") {
    const parts = ["obfs-local", "obfs=" + (o.mode || "http")];
    if (o.host) parts.push("obfs-host=" + o.host);
    return parts.join(";");
  }
  if (pl === "v2ray-plugin") {
    const parts = ["v2ray-plugin", "mode=" + (o.mode || "websocket")];
    if (o.tls) parts.push("tls");
    if (o.host) parts.push("host=" + o.host);
    if (o.path) parts.push("path=" + o.path);
    return parts.join(";");
  }
  return "";
}

function nodeToShareLink(node) {
  const t = nodeType(node);
  const host = urlHost(hostOf(node));
  const port = portOf(node);
  const frag = "#" + encodeURIComponent(String(node.name || t));
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const q = (pairs) => {
    const p = pairs.filter(([, v]) => v !== "" && v !== undefined &&
      v !== null);
    return p.length
      ? "?" + p.map(([k, v]) => k + "=" + encodeURIComponent(v)).join("&")
      : "";
  };
  if (t === "ss" || t === "shadowsocks") {
    // SIP022: 2022 methods must use plain method:password userinfo
    // (password percent-encoded), never base64.
    const cipher = node.cipher || "aes-256-gcm";
    const cred = cipher.startsWith("2022-")
      ? `${cipher}:${encodeURIComponent(node.password || "")}`
      : b64UrlText(`${cipher}:${node.password || ""}`);
    const plugin = ssPluginSip002(node);
    return `ss://${cred}@${host}:${port}` +
      (plugin ? "/?plugin=" + encodeURIComponent(plugin) : "") + frag;
  }
  if (t === "vmess") {
    const doc = {
      v: "2", ps: String(node.name || "vmess"), add: hostOf(node),
      port: String(port), id: node.uuid || "",
      aid: String(intOr(node.alterId, 0)),
      scy: node.cipher || "auto", net, type: "none",
      host: wsHostOf(node), path: wsPathOf(node),
      tls: node.tls ? "tls" : "",
    };
    if (net === "grpc") doc.path = grpcNameOf(node);
    if (sni) doc.sni = sni;
    if (Array.isArray(node.alpn) && node.alpn.length) {
      doc.alpn = node.alpn.join(",");
    }
    if (node["client-fingerprint"]) doc.fp = node["client-fingerprint"];
    return "vmess://" + textToB64(JSON.stringify(doc));
  }
  if (t === "vless") {
    const ro = realityOf(node);
    const xh = net === "xhttp" ? (node["xhttp-opts"] || {}) : {};
    return `vless://${node.uuid || ""}@${host}:${port}` + q([
      ["encryption", "none"],
      ["security", ro ? "reality" : node.tls ? "tls" : "none"],
      ["sni", sni], ["fp", node["client-fingerprint"] || ""],
      ["pbk", ro ? ro["public-key"] || "" : ""],
      ["sid", ro ? ro["short-id"] || "" : ""],
      ["flow", node.flow || ""], ["type", net],
      ["host", net === "xhttp" ? (xh.host || "") : wsHostOf(node)],
      ["path", net === "xhttp" ? (xh.path || "") : wsPathOf(node)],
      ["mode", net === "xhttp" ? (xh.mode || "") : ""],
      ["extra", net === "xhttp" ? xmuxExtraOf(node) : ""],
      ["alpn", net === "xhttp" && Array.isArray(node.alpn) ? node.alpn.join(",") : ""],
      ["serviceName", net === "grpc" ? grpcNameOf(node) : ""],
      ["allowInsecure", scv ? "1" : ""],
    ]) + frag;
  }
  if (t === "trojan") {
    const xh = net === "xhttp" ? (node["xhttp-opts"] || {}) : {};
    return `trojan://${encodeURIComponent(node.password || "")}` +
      `@${host}:${port}` + q([
        ["sni", sni], ["type", net],
        ["host", net === "xhttp" ? (xh.host || "") : wsHostOf(node)],
        ["path", net === "xhttp" ? (xh.path || "") : wsPathOf(node)],
        ["mode", net === "xhttp" ? (xh.mode || "") : ""],
        ["extra", net === "xhttp" ? xmuxExtraOf(node) : ""],
        ["alpn", net === "xhttp" && Array.isArray(node.alpn) ? node.alpn.join(",") : ""],
        ["serviceName", net === "grpc" ? grpcNameOf(node) : ""],
        ["allowInsecure", scv ? "1" : ""],
      ]) + frag;
  }
  if (t === "hysteria2") {
    return `hysteria2://${encodeURIComponent(node.password || "")}` +
      `@${host}:${port}` + q([
        ["sni", sni], ["obfs", node.obfs || ""],
        ["obfs-password", node["obfs-password"] || ""],
        ["insecure", scv ? "1" : ""],
      ]) + frag;
  }
  if (t === "tuic") {
    return `tuic://${node.uuid || ""}:` +
      `${encodeURIComponent(node.password || "")}@${host}:${port}` + q([
        ["sni", sni],
        ["alpn", Array.isArray(node.alpn) ? node.alpn.join(",") : ""],
        ["congestion_control", node["congestion-controller"] || ""],
        ["udp_relay_mode", node["udp-relay-mode"] || ""],
        ["allowInsecure", scv ? "1" : ""],
      ]) + frag;
  }
  if (t === "anytls") {
    return `anytls://${encodeURIComponent(node.password || "")}` +
      `@${host}:${port}` + q([
        ["sni", sni], ["insecure", scv ? "1" : ""],
      ]) + frag;
  }
  if (t === "http") {
    const auth = node.username
      ? encodeURIComponent(String(node.username)) +
        (node.password
          ? ":" + encodeURIComponent(String(node.password)) : "") + "@"
      : "";
    return `${node.tls ? "https" : "http"}://${auth}${host}:${port}` + frag;
  }
  if (t === "wireguard") {
    // Community wireguard:// form (Surge/v2rayN parameter set).
    const addrs = node._addresses && node._addresses.length
      ? node._addresses
      : [node.ip ? `${node.ip}/32` : "",
         node.ipv6 ? `${node.ipv6}/128` : ""].filter(Boolean);
    const dns = node._dns || node.dns;
    return `wireguard://${encodeURIComponent(node["private-key"] || "")}` +
      `@${host}:${portOf(node)}` + q([
        ["publickey", node["public-key"] || ""],
        ["address", addrs.join(",")],
        ["presharedkey", node["pre-shared-key"] || ""],
        ["reserved", Array.isArray(node.reserved)
          ? node.reserved.join(",") : ""],
        ["mtu", node.mtu || ""],
        ["dns", Array.isArray(dns) ? dns.join(",") : ""],
        ["keepalive", node["persistent-keepalive"] || ""],
        ["allowedips", Array.isArray(node["allowed-ips"]) &&
          node["allowed-ips"].join(",") !== "0.0.0.0/0,::/0" &&
          node["allowed-ips"].join(",") !== "0.0.0.0/0"
          ? node["allowed-ips"].join(",") : ""],
      ]) + frag;
  }
  // snell, ssr, socks5, masque, ... have no standard share link;
  // skip rather than emit something no client can import.
  return null;
}

function portOf(node) {
  return toPort(node.port, 443);
}

// ------------------------------------------------------------------ Surge
// Line style follows subconverter's proxyToSurge (", " separators,
// key=value params). Per Surge's own manual the Hysteria2 type
// keyword is "hysteria2" (subconverter's "hysteria" predates it).
function surgeEmit(node) {
  const t = nodeType(node);
  const host = hostOf(node);
  const port = portOf(node);
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const parts = [];
  const wsParams = () => {
    parts.push("ws=true");
    const p = wsPathOf(node);
    if (p) parts.push("ws-path=" + p);
    const h = wsHostOf(node);
    if (h) parts.push("ws-headers=Host:" + h);
  };
  if (t === "ss" || t === "shadowsocks") {
    parts.push("ss", host, String(port),
      "encrypt-method=" + (node.cipher || "aes-256-gcm"),
      "password=" + (node.password || ""));
    const pl = String(node.plugin || "");
    const o = node["plugin-opts"] || {};
    if (pl === "obfs") {
      parts.push("obfs=" + (o.mode || "http"));
      if (o.host) parts.push("obfs-host=" + o.host);
    } else if (pl) {
      return null; // v2ray-plugin & friends: Surge cannot express them
    }
  } else if (t === "vmess") {
    if (net !== "tcp" && net !== "ws") return null;
    parts.push("vmess", host, String(port),
      "username=" + (node.uuid || ""),
      "tls=" + (node.tls ? "true" : "false"),
      "vmess-aead=" + (intOr(node.alterId, 0) === 0 ? "true" : "false"));
    if (net === "ws") wsParams();
    const effSni = sni || wsHostOf(node);
    if (node.tls && effSni) parts.push("sni=" + effSni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "trojan") {
    if (net !== "tcp" && net !== "ws") return null;
    parts.push("trojan", host, String(port),
      "password=" + (node.password || ""));
    if (net === "ws") wsParams();
    const effSni = sni || wsHostOf(node);
    if (effSni) parts.push("sni=" + effSni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "hysteria2") {
    parts.push("hysteria2", host, String(port),
      "password=" + (node.password || ""));
    if (node.obfs) {
      parts.push("obfs=" + node.obfs);
      if (node["obfs-password"]) {
        parts.push("obfs-password=" + node["obfs-password"]);
      }
    }
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "anytls") {
    if (realityOf(node)) return null; // AnyTLS+Reality needs a kernel
    parts.push("anytls", host, String(port),
      "password=" + (node.password || ""));
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "snell") {
    parts.push("snell", host, String(port),
      "psk=" + (node.psk || node.password || ""));
    const o = node["obfs-opts"] || {};
    if (o.mode) {
      parts.push("obfs=" + o.mode);
      if (o.host) parts.push("obfs-host=" + o.host);
    }
    if (node.version) parts.push("version=" + node.version);
  } else if (t === "socks5") {
    parts.push(node.tls ? "socks5-tls" : "socks5", host, String(port));
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    if (node.tls && sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "http") {
    parts.push("http", host, String(port));
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    parts.push("tls=" + (node.tls ? "true" : "false"));
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "wireguard") {
    // Two-part form: the [Proxy] line only names a detached
    // [WireGuard <section>] block; renderPairs fills the unique
    // section name and attaches the block to the pair.
    return "wireguard, section-name=__WGSECTION__";
  } else {
    // vless, tuic, ssr, masque, ... — Surge has no native syntax
    // for them (see the header note); skip.
    return null;
  }
  if (node.tfo === true) parts.push("tfo=true");
  if (node.udp === true) parts.push("udp-relay=true");
  return parts.join(", ");
}

// ------------------------------------------------------------------- Loon
// Line style follows subconverter's proxyToLoon: "Name = type,host,
// port,..." with positional credentials in double quotes. VLESS is
// emitted in Loon 3.x's own syntax (transport / over-tls / flow /
// public-key / short-id / sni), which subconverter does not generate.
function loonEmit(node) {
  const t = nodeType(node);
  const host = hostOf(node);
  const port = portOf(node);
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const parts = [];
  const quoted = (v) => `"${String(v ?? "")}"`;
  if (t === "ss" || t === "shadowsocks") {
    parts.push("Shadowsocks", host, String(port),
      node.cipher || "aes-256-gcm", quoted(node.password || ""));
    const pl = String(node.plugin || "");
    const o = node["plugin-opts"] || {};
    if (pl === "obfs") {
      parts.push(String(o.mode || "http"));
      if (o.host) parts.push(String(o.host));
    } else if (pl) {
      return null;
    }
  } else if (t === "ssr") {
    parts.push("ShadowsocksR", host, String(port),
      node.cipher || "aes-256-cfb", quoted(node.password || ""),
      "protocol=" + (node.protocol || "origin"),
      "protocol-param=" + (node["protocol-param"] || ""),
      "obfs=" + (node.obfs || "plain"),
      "obfs-param=" + (node["obfs-param"] || ""));
  } else if (t === "vmess") {
    if (net !== "tcp" && net !== "ws") return null;
    const method = !node.cipher || node.cipher === "auto"
      ? "chacha20-ietf-poly1305" : node.cipher;
    parts.push("vmess", host, String(port), method,
      quoted(node.uuid || ""),
      "over-tls=" + (node.tls ? "true" : "false"));
    if (node.tls && sni) parts.push("tls-name=" + sni);
    if (net === "ws") {
      parts.push("transport=ws");
      if (wsPathOf(node)) parts.push("path=" + wsPathOf(node));
      if (wsHostOf(node)) parts.push("host=" + wsHostOf(node));
    } else {
      parts.push("transport=tcp");
    }
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "vless") {
    if (net !== "tcp" && net !== "ws") return null;
    parts.push("VLESS", host, String(port), quoted(node.uuid || ""));
    if (net === "ws") {
      parts.push("transport=ws");
      if (wsPathOf(node)) parts.push("path=" + wsPathOf(node));
      if (wsHostOf(node)) parts.push("host=" + wsHostOf(node));
    } else {
      parts.push("transport=tcp");
    }
    if (node.flow) parts.push("flow=" + node.flow);
    const ro = realityOf(node);
    if (ro) {
      parts.push("public-key=" + quoted(ro["public-key"] || ""));
      if (ro["short-id"]) parts.push("short-id=" + ro["short-id"]);
    }
    parts.push("over-tls=" + (node.tls || ro ? "true" : "false"));
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "trojan") {
    parts.push("trojan", host, String(port), quoted(node.password || ""));
    if (net === "ws") {
      parts.push("transport=ws");
      if (wsPathOf(node)) parts.push("path=" + wsPathOf(node));
      if (wsHostOf(node)) parts.push("host=" + wsHostOf(node));
    }
    if (sni) parts.push("tls-name=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "hysteria2") {
    parts.push("hysteria2", host, String(port), quoted(node.password || ""));
    if (node.obfs) {
      parts.push("obfs=" + node.obfs);
      if (node["obfs-password"]) {
        parts.push("obfs-password=" + node["obfs-password"]);
      }
    }
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "tuic") {
    parts.push("tuic", host, String(port), quoted(node.uuid || ""),
      quoted(node.password || ""));
    const alpn = Array.isArray(node.alpn) && node.alpn.length
      ? node.alpn[0] : "h3";
    parts.push("alpn=" + alpn);
    if (node["congestion-controller"]) {
      parts.push("congestion-controller=" + node["congestion-controller"]);
    }
    if (node["udp-relay-mode"]) {
      parts.push("udp-relay-mode=" + node["udp-relay-mode"]);
    }
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "anytls") {
    parts.push("anytls", host, String(port), quoted(node.password || ""));
    if (sni) parts.push("sni=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "snell") {
    parts.push("snell", host, String(port),
      "psk=" + (node.psk || node.password || ""));
    const o = node["obfs-opts"] || {};
    if (o.mode) {
      parts.push("obfs=" + o.mode);
      if (o.host) parts.push("obfs-host=" + o.host);
    }
    if (node.version) parts.push("version=" + node.version);
  } else if (t === "socks5") {
    parts.push("socks5", host, String(port));
    if (node.username || node.password) {
      parts.push(String(node.username || ""), quoted(node.password || ""));
    }
    parts.push("over-tls=" + (node.tls ? "true" : "false"));
    if (node.tls && sni) parts.push("tls-name=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "http") {
    parts.push(node.tls ? "https" : "http", host, String(port));
    if (node.username || node.password) {
      parts.push(String(node.username || ""), quoted(node.password || ""));
    }
    if (node.tls && sni) parts.push("tls-name=" + sni);
    if (scv) parts.push("skip-cert-verify=true");
  } else if (t === "wireguard") {
    // Loon single-line form; dns/dnsv6 split by family, values
    // with commas or "=" quoted. udp=true is appended below.
    parts.push("WireGuard");
    if (node.ip) parts.push("interface-ip=" + node.ip);
    if (node.ipv6) parts.push("interface-ipv6=" + node.ipv6);
    parts.push("private-key=" + quoted(node["private-key"] || ""));
    if (node.mtu) parts.push("mtu=" + node.mtu);
    const dns = node._dns || node.dns || [];
    const dns4 = dns.filter((d) => !String(d).includes(":"));
    const dns6 = dns.filter((d) => String(d).includes(":"));
    if (dns4.length) parts.push("dns=" + dns4.join(","));
    if (dns6.length) parts.push("dnsv6=" + dns6.join(","));
    const peers = wgPeersOf(node);
    const ka = peers[0] && peers[0]["persistent-keepalive"];
    if (ka) parts.push("keepalive=" + ka);
    const peerStrs = peers.map((pr) => {
      const bits = ["public-key=" + quoted(pr["public-key"])];
      if (pr["pre-shared-key"]) {
        bits.push("preshared-key=" + quoted(pr["pre-shared-key"]));
      }
      if (pr.reserved) {
        bits.push(`reserved=[${pr.reserved.join(",")}]`);
      }
      bits.push("allowed-ips=" + quoted(pr["allowed-ips"].join(",")));
      bits.push(`endpoint=${urlHost(String(pr.server))}:${pr.port}`);
      return "{" + bits.join(",") + "}";
    });
    parts.push(`peers=[${peerStrs.join(",")}]`);
  } else {
    return null;
  }
  if (node.tfo === true) parts.push("fast-open=true");
  if (node.udp === true) parts.push("udp=true");
  return parts.join(",");
}

// ------------------------------------------------------------------ QuanX
// Line style follows the official sample.conf: "type=host:port,
// key=value, ..., tag=Name" in [server_local]; groups are [policy]
// lines. Reality uses reality-base64-pubkey / reality-hex-shortid
// (sample.conf), which subconverter's older QuanX generator lacks.
function quanxEmit(node) {
  const t = nodeType(node);
  const host = hostOf(node);
  const port = portOf(node);
  const sni = sniOf(node);
  const scv = node["skip-cert-verify"] === true;
  const net = netOf(node);
  const ro = realityOf(node);
  const parts = [];
  const realityParams = () => {
    if (!ro) return;
    parts.push("reality-base64-pubkey=" + (ro["public-key"] || ""));
    if (ro["short-id"]) {
      parts.push("reality-hex-shortid=" + ro["short-id"]);
    }
  };
  // Shared vmess/vless transport mapping (sample.conf): ws -> obfs=
  // ws|wss, plain TLS -> obfs=over-tls; obfs-host carries the SNI /
  // WS host. gRPC has no QuanX form.
  const obfsParams = (withTls) => {
    if (net === "grpc") return false;
    if (net === "ws") {
      parts.push("obfs=" + (withTls ? "wss" : "ws"));
      const h = wsHostOf(node) || sni;
      if (h) parts.push("obfs-host=" + h);
      if (wsPathOf(node)) parts.push("obfs-uri=" + wsPathOf(node));
    } else if (withTls) {
      parts.push("obfs=over-tls");
      if (sni) parts.push("obfs-host=" + sni);
    }
    return true;
  };
  if (t === "ss" || t === "shadowsocks") {
    parts.push(`shadowsocks=${host}:${port}`,
      "method=" + (node.cipher || "aes-256-gcm"),
      "password=" + (node.password || ""));
    const pl = String(node.plugin || "");
    const o = node["plugin-opts"] || {};
    if (pl === "obfs") {
      parts.push("obfs=" + (o.mode || "http"));
      if (o.host) parts.push("obfs-host=" + o.host);
    } else if (pl === "v2ray-plugin") {
      parts.push("obfs=" + (o.tls ? "wss" : "ws"));
      if (o.host) parts.push("obfs-host=" + o.host);
      if (o.path) parts.push("obfs-uri=" + o.path);
    } else if (pl) {
      return null;
    }
  } else if (t === "ssr") {
    parts.push(`shadowsocks=${host}:${port}`,
      "method=" + (node.cipher || "aes-256-cfb"),
      "password=" + (node.password || ""),
      "ssr-protocol=" + (node.protocol || "origin"));
    if (node["protocol-param"]) {
      parts.push("ssr-protocol-param=" + node["protocol-param"]);
    }
    parts.push("obfs=" + (node.obfs || "plain"));
    if (node["obfs-param"]) parts.push("obfs-host=" + node["obfs-param"]);
  } else if (t === "vmess") {
    const method = !node.cipher || node.cipher === "auto"
      ? "chacha20-ietf-poly1305" : node.cipher;
    parts.push(`vmess=${host}:${port}`, "method=" + method,
      "password=" + (node.uuid || ""));
    if (intOr(node.alterId, 0) !== 0) parts.push("aead=false");
    if (!obfsParams(!!node.tls || !!ro)) return null;
    realityParams();
    if (scv) parts.push("tls-verification=false");
  } else if (t === "vless") {
    parts.push(`vless=${host}:${port}`, "method=none",
      "password=" + (node.uuid || ""));
    if (!obfsParams(!!node.tls || !!ro)) return null;
    realityParams();
    if (node.flow) parts.push("vless-flow=" + node.flow);
    if (scv) parts.push("tls-verification=false");
  } else if (t === "trojan") {
    parts.push(`trojan=${host}:${port}`,
      "password=" + (node.password || ""));
    if (net === "ws") {
      // sample.conf: trojan over WS uses obfs=wss and must not also
      // carry over-tls / tls-host.
      parts.push("obfs=wss");
      const h = wsHostOf(node) || sni;
      if (h) parts.push("obfs-host=" + h);
      if (wsPathOf(node)) parts.push("obfs-uri=" + wsPathOf(node));
      realityParams();
    } else if (net === "tcp") {
      parts.push("over-tls=true");
      if (sni) parts.push("tls-host=" + sni);
      realityParams();
      if (scv) parts.push("tls-verification=false");
    } else {
      return null;
    }
  } else if (t === "anytls") {
    parts.push(`anytls=${host}:${port}`,
      "password=" + (node.password || ""), "over-tls=true");
    if (sni) parts.push("tls-host=" + sni);
    realityParams();
    if (scv) parts.push("tls-verification=false");
  } else if (t === "socks5") {
    parts.push(`socks5=${host}:${port}`);
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    if (node.tls) {
      parts.push("over-tls=true");
      if (sni) parts.push("tls-host=" + sni);
      realityParams();
      if (scv) parts.push("tls-verification=false");
    }
  } else if (t === "http") {
    parts.push(`http=${host}:${port}`);
    if (node.username) parts.push("username=" + node.username);
    if (node.password) parts.push("password=" + node.password);
    if (node.tls) {
      parts.push("over-tls=true");
      if (sni) parts.push("tls-host=" + sni);
      realityParams();
      if (scv) parts.push("tls-verification=false");
    }
  } else {
    // hysteria2, tuic, snell, wireguard, ... — Quantumult X cannot
    // express them; skip.
    return null;
  }
  if (node.tfo === true) parts.push("fast-open=true");
  if (node.udp === true) parts.push("udp-relay=true");
  return parts.join(", ");
}

// ------------------------------------------------------- text assembling
const TEXT_EMITTERS = { surge: surgeEmit, loon: loonEmit, quanx: quanxEmit };

// Surge WireGuard section names (wg1, wg2, ...) are numbered by a
// per-build state object: a fresh build always restarts at wg1
// (no cross-request accumulation in a long-lived isolate), while
// the entry and exit tiers of one chain build share the state so
// their section names never collide inside one config.
function renderPairs(target, nodes, wgState = { seq: 0 }) {
  const emit = TEXT_EMITTERS[target];
  const out = [];
  for (const n of nodes) {
    let body = emit(n);
    if (body === null) continue;
    const pair = { name: txtName(n.name), body };
    if (target === "surge" && body.includes("__WGSECTION__")) {
      const sec = `wg${++wgState.seq}`;
      pair.body = body.replace("__WGSECTION__", sec);
      pair.section = surgeWgSection(n, sec);
    }
    out.push(pair);
  }
  return out;
}

// Text formats share the chain naming rule: original names, no
// prefix, deduped after txtName sanitizing (entry pool first).
function dedupeTextPairs(entries, exits) {
  const [en, xn] = dedupeChainNames(
    (entries || []).map((p) => p.name), exits.map((p) => p.name),
    ["Proxy", AUTO_GROUP, CHAIN_GROUP,
     "DIRECT", "direct", "REJECT", "reject"], !!entries);
  (entries || []).forEach((p, i) => { p.name = en[i]; });
  exits.forEach((p, i) => { p.name = xn[i]; });
}

const PRIVATE_RULES = [
  ["10.0.0.0/8"], ["100.64.0.0/10"], ["127.0.0.0/8"],
  ["172.16.0.0/12"], ["192.168.0.0/16"],
];

function assembleSurge(entries, exits) {
  const lines = [
    "# Generated by subscription-chain-converter (native Surge renderer)",
    "[General]", "loglevel = notify", "", "[Proxy]", "DIRECT = direct",
  ];
  for (const p of entries || []) lines.push(`${p.name} = ${p.body}`);
  for (const p of exits) {
    lines.push(`${p.name} = ${p.body}` +
      (entries ? `, underlying-proxy=${ENTRY_AUTO}` : ""));
  }
  const en = (entries || []).map((p) => p.name);
  const xn = exits.map((p) => p.name);
  // Region groups sit on the entry side in chain mode (picking a
  // region node stays one-hop; picking the trailing 链式落地 goes
  // through the chain), on all nodes in plain mode. Each region
  // select defaults to its auto subgroup (first member).
  const plan = regionPlan(entries ? en : xn);
  lines.push("", "[Proxy Group]");
  // T578 (B2): the main select group carries no DIRECT member —
  // a direct entry may only live in a group with an explicit
  // direct-traffic purpose, matching the clash/sing-box outputs.
  // Direct stays reachable through the CN/private rules below.
  // Exit nodes are only reachable through the 链式落地 group.
  // Proxy ranks first in the group section (2026-12-14).
  const main = entries
    ? [EXIT_AUTO, AUTO_GROUP, ...plan.selectNames, ...en]
    : [AUTO_GROUP, ...plan.selectNames, ...xn];
  lines.push(`Proxy = select, ${main.join(", ")}`);
  if (entries) {
    lines.push(`${EXIT_AUTO_SUB} = url-test, ${xn.join(", ")}, ` +
      `url=${TEST_URL}, interval=180, tolerance=200`);
    lines.push(`${EXIT_AUTO} = select, ${EXIT_AUTO_SUB}, ${xn.join(", ")}`);
    lines.push(`${ENTRY_AUTO_SUB} = url-test, ${en.join(", ")}, ` +
      `url=${TEST_URL}, interval=180, tolerance=200`);
    lines.push(`${ENTRY_AUTO} = select, ${ENTRY_AUTO_SUB}, ${en.join(", ")}`);
  }
  lines.push(`${AUTO_GROUP} = url-test, ${(entries ? en : xn).join(", ")}, ` +
    `url=${TEST_URL}, interval=180, tolerance=200`);
  // Region groups rank last in the group section (2026-12-14).
  for (const r of plan.pairs) {
    lines.push(`${r.name}-自动选择 = url-test, ${r.members.join(", ")}, ` +
      `url=${TEST_URL}, interval=180, tolerance=200`);
    lines.push(`${r.name} = select, ${r.name}-自动选择, ` +
      `${r.members.join(", ")}` + (entries ? `, ${EXIT_AUTO}` : ""));
  }
  lines.push("", "[Rule]");
  for (const [cidr] of PRIVATE_RULES) {
    lines.push(`IP-CIDR,${cidr},DIRECT,no-resolve`);
  }
  lines.push("IP-CIDR6,::1/128,DIRECT,no-resolve",
    "GEOIP,CN,DIRECT", "FINAL,Proxy");
  for (const p of [...(entries || []), ...exits]) {
    if (p.section) lines.push("", p.section);
  }
  return lines.join("\n") + "\n";
}

function assembleLoon(entries, exits) {
  const lines = [
    "# Generated by subscription-chain-converter (native Loon renderer)",
    "[Proxy]",
  ];
  for (const p of entries || []) lines.push(`${p.name} = ${p.body}`);
  for (const p of exits) lines.push(`${p.name} = ${p.body}`);
  const en = (entries || []).map((p) => p.name);
  const xn = exits.map((p) => p.name);
  const plan = regionPlan(entries ? en : xn);
  if (entries) {
    // Loon's native chaining is a Chain policy (Loon 3.1+): the
    // hops are traversed in listed order, entry group first, exit
    // group second — the same shape as the clash dialer-proxy
    // layout, expressed with Loon's own mechanism.
    lines.push("", "[Proxy Chain]",
      `${CHAIN_GROUP} = ${ENTRY_AUTO},${EXIT_AUTO},udp=true`);
  }
  lines.push("", "[Proxy Group]");
  // T578 (B2): no DIRECT member in the main group (see Surge note).
  // Proxy ranks first in the group section (2026-12-14).
  const main = entries
    ? [CHAIN_GROUP, EXIT_AUTO, AUTO_GROUP, ...plan.selectNames, ...en]
    : [AUTO_GROUP, ...plan.selectNames, ...xn];
  lines.push(`Proxy = select,${main.join(",")}`);
  if (entries) {
    lines.push(`${EXIT_AUTO_SUB} = url-test,${xn.join(",")},` +
      `url=${TEST_URL},interval=180,tolerance=200`);
    lines.push(`${EXIT_AUTO} = select,${EXIT_AUTO_SUB},${xn.join(",")}`);
    lines.push(`${ENTRY_AUTO_SUB} = url-test,${en.join(",")},` +
      `url=${TEST_URL},interval=180,tolerance=200`);
    lines.push(`${ENTRY_AUTO} = select,${ENTRY_AUTO_SUB},${en.join(",")}`);
  }
  lines.push(`${AUTO_GROUP} = url-test,${(entries ? en : xn).join(",")},` +
    `url=${TEST_URL},interval=180,tolerance=200`);
  // Region groups rank last in the group section (2026-12-14).
  for (const r of plan.pairs) {
    lines.push(`${r.name}-自动选择 = url-test,${r.members.join(",")},` +
      `url=${TEST_URL},interval=180,tolerance=200`);
    lines.push(`${r.name} = select,${r.name}-自动选择,` +
      `${r.members.join(",")}` + (entries ? `,${EXIT_AUTO}` : ""));
  }
  lines.push("", "[Rule]");
  for (const [cidr] of PRIVATE_RULES) {
    lines.push(`IP-CIDR,${cidr},DIRECT,no-resolve`);
  }
  lines.push("IP-CIDR6,::1/128,DIRECT,no-resolve",
    "GEOIP,CN,DIRECT", "FINAL,Proxy");
  return lines.join("\n") + "\n";
}

function assembleQuanx(entries, exits) {
  const lines = [
    "# Generated by subscription-chain-converter (native Quantumult X renderer)",
    "[general]", `server_check_url = ${TEST_URL}`, "", "[server_local]",
  ];
  for (const p of entries || []) lines.push(`${p.body}, tag=${p.name}`);
  for (const p of exits) {
    lines.push(`${p.body}` +
      (entries ? `, via-server=${ENTRY_AUTO}` : "") +
      `, tag=${p.name}`);
  }
  const en = (entries || []).map((p) => p.name);
  const xn = exits.map((p) => p.name);
  const plan = regionPlan(entries ? en : xn);
  lines.push("", "[policy]");
  // T578 (B2): no direct member in the main group (see Surge note).
  // Proxy ranks first in the policy section (2026-12-14).
  const main = entries
    ? [EXIT_AUTO, AUTO_GROUP, ...plan.selectNames, ...en]
    : [AUTO_GROUP, ...plan.selectNames, ...xn];
  lines.push(`static=Proxy, ${main.join(", ")}`);
  if (entries) {
    lines.push(`url-latency-benchmark=${EXIT_AUTO_SUB}, ${xn.join(", ")}, ` +
      "check-interval=180, tolerance=200");
    lines.push(`static=${EXIT_AUTO}, ${EXIT_AUTO_SUB}, ${xn.join(", ")}`);
    lines.push(`url-latency-benchmark=${ENTRY_AUTO_SUB}, ${en.join(", ")}, ` +
      "check-interval=180, tolerance=200");
    lines.push(`static=${ENTRY_AUTO}, ${ENTRY_AUTO_SUB}, ${en.join(", ")}`);
  }
  lines.push(`url-latency-benchmark=${AUTO_GROUP}, ` +
    `${(entries ? en : xn).join(", ")}, ` +
    "check-interval=180, tolerance=200");
  // Region groups rank last in the policy section (2026-12-14).
  for (const r of plan.pairs) {
    lines.push(`url-latency-benchmark=${r.name}-自动选择, ` +
      `${r.members.join(", ")}, check-interval=180, tolerance=200`);
    lines.push(`static=${r.name}, ${r.name}-自动选择, ` +
      `${r.members.join(", ")}` + (entries ? `, ${EXIT_AUTO}` : ""));
  }
  lines.push("", "[filter_local]");
  for (const [cidr] of PRIVATE_RULES) {
    lines.push(`ip-cidr, ${cidr}, direct`);
  }
  lines.push("ip6-cidr, ::1/128, direct", "geoip, cn, direct",
    "final, Proxy");
  return lines.join("\n") + "\n";
}

const TEXT_ASSEMBLERS = {
  surge: assembleSurge, loon: assembleLoon, quanx: assembleQuanx,
};

const TEXT_FORMAT_NAMES = {
  surge: "Surge", loon: "Loon", quanx: "Quantumult X",
};

function buildTextPlain(target, nodes) {
  if (target === "v2ray") {
    const links = [];
    for (const n of nodes) {
      const link = nodeToShareLink(n);
      if (link) links.push(link);
    }
    if (!links.length) {
      throw new Error("没有可输出为分享链接的节点");
    }
    return [textToB64(links.join("\n") + "\n"),
      "text/plain; charset=utf-8"];
  }
  const pairs = renderPairs(target, nodes);
  dedupeTextPairs(null, pairs);
  if (!pairs.length) {
    throw new Error(`没有 ${TEXT_FORMAT_NAMES[target]} 可用的节点` +
      "（该客户端不支持所给协议）");
  }
  let body = TEXT_ASSEMBLERS[target](null, pairs);
  {
    const skippedTypes = target === "quanx"
      ? ["wireguard", "masque"] : ["masque"];
    const skipped = nodes.filter((n) =>
      skippedTypes.includes(nodeType(n))).length;
    if (skipped) {
      body = `# ${skipped} 个 ${target === "quanx" ? "WireGuard/MASQUE" : "MASQUE"} 节点 ` +
        `${TEXT_FORMAT_NAMES[target]} 不支持，已跳过\n` + body;
    }
  }
  return [body, "text/plain; charset=utf-8"];
}

async function mergeTextChain(target, entryItems, exitItems, opts, sink) {
  if (target === "v2ray") {
    // Share links have no chaining concept (no dialer-proxy, no
    // group indirection): a chain request degrades to the plain
    // link set of the EXIT tier — the entry hop is dropped, the
    // exit endpoints stay reachable. Entries are not even fetched.
    STAGE.cur = "exit-convert";
    const xnodes = applyXhttpPolicy(
      chainPool(await gather(exitItems, sink)), "v2ray", opts);
    if (!xnodes.length) throw new Error("没有可用节点");
    STAGE.cur = "merge";
    return buildTextPlain("v2ray", xnodes);
  }
  STAGE.cur = "entry-convert";
  const enodes = applyXhttpPolicy(chainPool(await gather(entryItems, sink)), target, opts);
  if (!enodes.length) throw new Error("没有可用节点");
  STAGE.cur = "exit-convert";
  const xnodes = applyXhttpPolicy(chainPool(await gather(exitItems, sink)), target, opts);
  if (!xnodes.length) throw new Error("没有可用节点");
  STAGE.cur = "merge";
  const wgState = { seq: 0 };
  const entries = renderPairs(target, enodes, wgState);
  const exits = renderPairs(target, xnodes, wgState);
  dedupeTextPairs(entries, exits);
  if (!entries.length || !exits.length) {
    throw new Error(`没有 ${TEXT_FORMAT_NAMES[target]} 可用的` +
      "入口或出口节点（该客户端不支持所给协议）");
  }
  let body = TEXT_ASSEMBLERS[target](entries, exits);
  {
    const skippedTypes = target === "quanx"
      ? ["wireguard", "masque"] : ["masque"];
    const skipped = [...enodes, ...xnodes].filter((n) =>
      skippedTypes.includes(nodeType(n))).length;
    if (skipped) {
      body = `# ${skipped} 个 ${target === "quanx" ? "WireGuard/MASQUE" : "MASQUE"} 节点 ` +
        `${TEXT_FORMAT_NAMES[target]} 不支持，已跳过\n` + body;
    }
  }
  return [body, "text/plain; charset=utf-8"];
}

function buildChainFor(target, entry, exit_, origin, opts, sink) {
  if (target === "singbox") return mergeSingbox(entry, exit_, origin, opts, sink);
  if (target === "clash") return mergeClash(entry, exit_, origin, opts, sink);
  return mergeTextChain(target, entry, exit_, opts, sink);
}

// ------------------------------------------------------- own rule system
// The chain configs are assembled from the bundled skeletons (copied
// verbatim from the VPS backend): groups, rules, DNS and sniffer are
// frozen, and every rule file is an official source (MetaCubeX
// meta-rules-dat for mihomo, SagerNet sing-geosite / sing-geoip for
// sing-box) served from this deployment's own KV mirror under /rules/.
// The __PUBLIC_ORIGIN__ placeholder inside the skeletons is replaced
// with the request origin at generation time.
function materialize(raw, origin) {
  return JSON.parse(JSON.stringify(raw).replaceAll("__PUBLIC_ORIGIN__", origin));
}

function fillMembers(mem, entryNames, exitNames) {
  if (!Array.isArray(mem)) return mem;
  const out = [];
  for (const m of mem) {
    if (m === "@ENTRIES@") out.push(...entryNames);
    else if (m === "@EXITS@") out.push(...exitNames);
    // @POOL@ is the entry-side node pool (自动选择): entry
    // nodes in chain mode, and in plain mode (no entry tier)
    // all nodes, which arrive as exits.
    else if (m === "@POOL@") {
      out.push(...(entryNames.length ? entryNames : exitNames));
    }
    else if (MEMBER_TOKENS.has(m)) out.push(...entryNames, ...exitNames);
    else out.push(m);
  }
  return out;
}

// Group composition (APP-verified): 默认代理 chain mode
// [链式落地, 自动选择, ...regions] with 链式落地 the default
// landing; plain mode [自动选择, ...regions] defaulting to
// 自动选择. Policy groups chain [默认代理, 自动选择,
// ...regions, 链式落地] (链式落地 last), plain [默认代理,
// 自动选择, ...regions]; 漏网之鱼 chain [默认代理, ...regions,
// 链式落地], plain [默认代理, ...regions] (sing-box keeps
// 直连 right after 默认代理). No 手动选择 / 故障转移 /
// 负载均衡 top-level groups exist. Region selectors therefore
// enter 默认代理 right after 自动选择, and policy / catch-all
// groups right before the trailing 链式落地.
function insertRegionsAfterAuto(members, regionNames) {
  const add = regionNames.filter((n) => !members.includes(n));
  const at = members.indexOf("自动选择");
  if (at < 0) return [...members, ...add];
  return [...members.slice(0, at + 1), ...add, ...members.slice(at + 1)];
}

function insertRegionsBeforeChain(members, regionNames) {
  const add = regionNames.filter((n) => !members.includes(n));
  const at = members.indexOf(EXIT_AUTO);
  if (at < 0) return [...members, ...add];
  return [...members.slice(0, at), ...add, ...members.slice(at)];
}

// Group list order (2026-12-14): 默认代理 first, the other
// functional / policy groups in the middle, region groups last.
function defaultGroupFirst(groups, key) {
  const i = groups.findIndex((g) => g[key] === "默认代理");
  if (i > 0) groups.unshift(groups.splice(i, 1)[0]);
  return groups;
}

// Chain group order, AngelaMihomo style (2026-12-15): 默认代理
// first, then the visible 链式落地 and 链式入口 select groups
// (each followed by its hidden auto subgroup), then the
// remaining functional / policy groups in their existing order,
// region groups last (callers append them before calling).
// 链式入口 is a visible group: the entry hop can be picked
// manually or left on its auto subgroup, mirroring 链式落地.
function chainGroupOrder(groups, key) {
  const head = ["默认代理", EXIT_AUTO, EXIT_AUTO_SUB,
    ENTRY_AUTO, ENTRY_AUTO_SUB];
  const front = [];
  for (const name of head) {
    const i = groups.findIndex((g) => g[key] === name);
    if (i >= 0) front.push(groups.splice(i, 1)[0]);
  }
  groups.unshift(...front);
  return groups;
}

function sbLeafFix(o) {
  if (o.type === "wireguard") return o; // endpoint: no dial fields
  // Per-node normalization the sing-box overlay script applies:
  // domain_resolver is repointed at the skeleton's CN DNS (any legacy
  // domain_strategy is folded into it and dropped), TCP keep-alive
  // defaults are set on non-endpoint outbounds, and a stray name field
  // differing from the tag is removed.
  const st = String(o.domain_strategy || "");
  const cur = o.domain_resolver;
  if (isObj(cur)) {
    cur.server = "dns-cn";
    if (st && !cur.strategy) cur.strategy = st;
  } else if (cur || st) {
    o.domain_resolver = st ? { server: "dns-cn", strategy: st } : "dns-cn";
  }
  delete o.domain_strategy;
  if (o.type !== "wireguard") {
    o.tcp_keep_alive = "60s";
    if (!o.tcp_keep_alive_interval) o.tcp_keep_alive_interval = "60s";
  }
  if (o.name && o.name !== o.tag) delete o.name;
  return o;
}

// True chain (chain mode only): traffic travels entry -> exit
// for every protocol family; IPv4 never falls back to the
// entry hop. No public DNS64/NAT64 segment is injected: a
// pure-IPv6 exit reaches IPv4 destinations only through its
// own NAT64 (the node's own dns / remote-dns-resolve /
// allowed-ips fields are preserved untouched), otherwise
// IPv4 simply does not connect -- fail-closed, no fallback.
// Policy groups whose skeleton default-selected names a region:
// in chain mode the region groups sit on the entry side, so
// preselecting one would bypass the chain landing; chain builds
// preselect 默认代理 instead (plain builds keep the skeleton).
const CHAIN_POLICY_GROUPS = ["Claude", "AI", "EHentai", "TikTok",
  "Crypto"];

// D3: a group's default-selected must name one of its members.
// The skeleton preselects a region (美国 / 日本) for some policy
// groups; when that region has no nodes in this subscription the
// preselection is corrected to 默认代理 (or the first member),
// never left pointing outside the group.
function fixDefaultSelected(groups) {
  for (const g of groups || []) {
    if (!isObj(g) || !g["default-selected"] ||
        !Array.isArray(g.proxies)) continue;
    if (g.proxies.includes(g["default-selected"])) continue;
    if (g.proxies.includes("默认代理")) {
      g["default-selected"] = "默认代理";
    } else if (g.proxies.length) {
      g["default-selected"] = g.proxies[0];
    } else {
      delete g["default-selected"];
    }
  }
  return groups;
}

// D6: one field template for clash region groups in plain and
// chain builds alike. The auto / load-balance subgroups share
// every field (balance adds only its strategy); the visible
// select carries the same test fields and an icon, minus the
// url-test-only tolerance / exclude-type / hidden. Tolerance is
// 200 everywhere, matching the chain-tier speed-test groups.
// Icons resolve to the deployer's own mirror (see iconUrl).
function clashRegionGroups(plan, origin, test) {
  const groups = [];
  for (const r of plan.pairs) {
    const autoName = `${r.name}-自动选择`;
    const balanceName = `${r.name}-负载均衡`;
    const base = {
      url: test.url, interval: test.interval, timeout: test.timeout,
      lazy: test.lazy, "max-failed-times": 3,
      "empty-fallback": "REJECT",
    };
    groups.push({
      name: autoName, type: "url-test", ...base, tolerance: 200,
      "exclude-type": "DIRECT", icon: iconUrl(AUTO_ICON, origin),
      hidden: true, proxies: r.members,
    });
    groups.push({
      name: r.name, type: "select", ...base,
      icon: r.icon || iconUrl(OTHER_ICON, origin),
      proxies: [autoName, ...r.members, balanceName],
    });
    groups.push({
      name: balanceName, type: "load-balance",
      strategy: "sticky-sessions", ...base, tolerance: 200,
      "exclude-type": "DIRECT", icon: iconUrl(AUTO_ICON, origin),
      hidden: true, proxies: r.members,
    });
  }
  return groups;
}

// Sing-box twin of the region template: urltest subgroup plus a
// selector defaulting to it, tolerance 200 in plain and chain
// builds alike (sing-box has no load-balance type / icon field).
function singboxRegionPairs(plan, interval) {
  const pairs = [];
  for (const r of plan.pairs) {
    const autoTag = `${r.name}-自动选择`;
    pairs.push({
      type: "urltest", tag: autoTag, outbounds: r.members,
      url: "https://www.gstatic.com/generate_204",
      interval, tolerance: 200,
      interrupt_exist_connections: false,
    });
    pairs.push({
      type: "selector", tag: r.name,
      outbounds: [autoTag, ...r.members],
      default: autoTag, interrupt_exist_connections: false,
    });
  }
  return pairs;
}

function ownClashChain(eprox, xprox, origin) {
  const sk = materialize(skeletonClash, origin);
  const [en, xn] = dedupeChainNames(
    eprox.map((p) => p.name), xprox.map((p) => p.name));
  // Entry nodes dial directly: a source dialer-proxy would chain
  // the entry hop through some other group and break the
  // entry -> exit order, so it is stripped. Exit nodes lose any
  // source ip-version (the chain decides address family, and a
  // pinned family would let it dodge the exit) and
  // are covered with dialer-proxy = 链式入口.
  const entries = eprox.map((p, i) => {
    const e = { ...p, name: en[i] };
    delete e["dialer-proxy"];
    return e;
  });
  const exits = xprox.map((p, i) => {
    const x = { ...p, name: xn[i], "dialer-proxy": ENTRY_AUTO };
    delete x["ip-version"];
    if (Array.isArray(x.peers)) {
      x.peers = x.peers.map((pr) => ({ ...pr }));
    }
    // MASQUE in QUIC mode needs the entry hop to forward UDP to
    // the WARP endpoint; many entries cannot (Vision blocks
    // UDP/443, XUDP datagram limits close the QUIC transport),
    // and the tunnel then dies with "use of closed network
    // connection". As a chain exit, default to network: h2
    // (CONNECT-IP over TCP through the entry) unless the node
    // explicitly chose a network. Plain conversion keeps QUIC.
    if (String(x.type || "").toLowerCase() === "masque" &&
        !x.network) {
      x.network = "h2";
    }
    return x;
  });
  const specials = (sk.proxies || []).filter((x) => x !== "@NODES@");
  sk.proxies = [...entries, ...exits, ...specials];
  for (const g of sk["proxy-groups"] || []) {
    g.proxies = fillMembers(g.proxies, en, xn);
    // Chain policy/function groups default to 默认代理 (which
    // itself defaults to 链式落地); 链式落地 stays a member so
    // the user can pick their own exit per group. Explicit
    // default-selected on every such group, not just the five
    // region-preselected ones.
    if (g.name !== "默认代理" && Array.isArray(g.proxies) &&
        g.proxies.includes("默认代理") &&
        g.proxies.includes(EXIT_AUTO)) {
      g.proxies = ["默认代理",
        ...g.proxies.filter((m) => m !== "默认代理")];
      g["default-selected"] = "默认代理";
    }
  }
  // Region groups on the entry side, AngelaMihomo style: each
  // region select defaults to its auto subgroup (first member),
  // then the entry nodes of that region, then its hidden
  // load-balance subgroup (same test parameters as the auto
  // subgroup) — no 链式落地 inside a region group.
  // 默认代理 keeps 链式落地 first, then 自动选择, regions;
  // policy groups and 漏网之鱼 take regions before their
  // trailing 链式落地; GLOBAL appends the region pairs.
  // 自动选择, 远控工具, AdBlock, 直连, the chain tiers and
  // the region groups themselves get no injection.
  const plan = regionPlan(en, origin);
  const regionGroups = clashRegionGroups(plan, origin, {
    url: "https://www.gstatic.com/generate_204",
    interval: 180, timeout: 5000, lazy: false,
  });
  if (regionGroups.length) {
    const NO_INJECT = new Set(["自动选择", "远控工具",
      "AdBlock", "直连", ...CHAIN_GROUPS]);
    for (const g of sk["proxy-groups"] || []) {
      if (!Array.isArray(g.proxies)) continue;
      const add = (names) => {
        g.proxies = [...g.proxies,
          ...names.filter((n) => !g.proxies.includes(n))];
      };
      if (g.name === "默认代理") {
        g.proxies = insertRegionsAfterAuto(g.proxies, plan.selectNames);
      } else if (g.name === "GLOBAL") add(plan.pairNames);
      else if (!NO_INJECT.has(g.name)) {
        g.proxies = insertRegionsBeforeChain(
          g.proxies, plan.selectNames);
      }
    }
    // Region groups rank last in the group list (2026-12-14).
    sk["proxy-groups"] = [...(sk["proxy-groups"] || []), ...regionGroups];
  }
  chainGroupOrder(sk["proxy-groups"] || [], "name");
  fixDefaultSelected(sk["proxy-groups"] || []);
  return [yamlDump(sk, { noRefs: true, lineWidth: 80 }),
    "text/yaml; charset=utf-8"];
}

function ownSingboxChain(enodes, xnodes, origin) {
  const sk = materialize(skeletonSingbox, origin);
  const [en, xn] = dedupeChainNames(
    enodes.map((o) => o.tag), xnodes.map((o) => o.tag), ["direct"]);
  const entries = enodes.map((o0, i) => {
    const o = sbLeafFix({ ...o0 });
    delete o.detour;
    o.tag = en[i];
    return o;
  });
  const exits = xnodes.map((o0, i) => {
    const o = sbLeafFix({ ...o0 });
    o.tag = xn[i];
    o.detour = ENTRY_AUTO;
    return o;
  });
  const endpoints = [...entries, ...exits]
    .filter((o) => o.type === "wireguard");
  if (endpoints.length) sk.endpoints = endpoints;
  const out = [];
  for (const o of sk.outbounds || []) {
    if (o.type === "@nodes@") {
      out.push(...entries.filter((x) => x.type !== "wireguard"),
        ...exits.filter((x) => x.type !== "wireguard"));
      continue;
    }
    if ("outbounds" in o) o.outbounds = fillMembers(o.outbounds, en, xn);
    out.push(o);
  }
  // Region pairs on the entry side (see ownClashChain): urltest
  // subgroup plus a selector defaulting to it and the entry
  // nodes — sing-box has no load-balance type, so no balance
  // subgroup, and no 链式落地 inside a region group. Regions
  // enter 默认代理 after 自动选择 (chain stays first / the
  // default) and policy groups / 漏网之鱼 before the trailing
  // 链式落地; 自动选择, 远控工具, AdBlock, 直连 and the chain
  // tiers get none.
  const plan = regionPlan(en);
  const regionPairs = singboxRegionPairs(plan, "180s");
  if (regionPairs.length) {
    const NO_INJECT = new Set(["自动选择", "远控工具",
      "AdBlock", "直连", ...CHAIN_GROUPS]);
    for (const g of out) {
      if (!Array.isArray(g.outbounds)) continue;
      if (g.tag === "默认代理") {
        g.outbounds = insertRegionsAfterAuto(
          g.outbounds, plan.selectNames);
      } else if (!NO_INJECT.has(g.tag)) {
        g.outbounds = insertRegionsBeforeChain(
          g.outbounds, plan.selectNames);
      }
    }
    // Region pairs rank last among outbounds (2026-12-14).
    out.push(...regionPairs);
  }
  chainGroupOrder(out, "tag");
  sk.outbounds = out;
  return [JSON.stringify(sk, null, 2), "application/json; charset=utf-8"];
}

// ------------------------------------------------------------- ECH fix
function echQueryNames(cfg) {
  // ECH query names that need a live DNS HTTPS fetch at dial time:
  // outbounds/endpoints whose tls.ech has no inline config list.
  const names = [];
  for (const key of ["outbounds", "endpoints"]) {
    for (const o of cfg[key] || []) {
      if (!isObj(o)) continue;
      const tls = o.tls || {};
      const ech = tls.ech || {};
      if (!isObj(ech) || !Object.keys(ech).length) continue;
      if (ech.enabled === false) continue;
      let q = String(ech.query_server_name || ech["query-server-name"] || "").trim();
      if (!q && !ech.config) q = String(tls.server_name || "").trim();
      if (q && !names.includes(q)) names.push(q);
    }
  }
  return names;
}

async function fetchEchConfig(name) {
  // Fetch the live ECHConfigList for a query name via AliDNS DoH (JSON
  // API), generation-side where the network is clean. The HTTPS
  // record's TTL is about a minute, so a phone-side fetch lands on
  // nearly every fresh chained connection; inlining the config at
  // generation time removes that round trip from the dial path.
  if (ECH_CFG_CACHE.has(name)) return ECH_CFG_CACHE.get(name);
  let result = null;
  try {
    const url = "https://dns.alidns.com/resolve?name=" +
      encodeURIComponent(name) + "&type=HTTPS";
    const resp = await fetch(url, {
      headers: { Accept: "application/dns-json", "User-Agent": BROWSER_UA },
      signal: AbortSignal.timeout(6000),
    });
    const data = await resp.json();
    for (const ans of data.Answer || []) {
      const text = String(ans.data || "");
      if (text.includes('ech="')) {
        result = text.split('ech="', 2)[1].split('"', 1)[0] || null;
        if (result) break;
        result = null;
      }
    }
  } catch {
    result = null;
  }
  ECH_CFG_CACHE.set(name, result);
  return result;
}

async function ensureEchRoute(cfg) {
  // ECH self-sufficiency for generated full configs: airport entry
  // nodes carry ECH whose config list is fetched with a DNS HTTPS
  // query at dial time, but the generated DNS rules reject HTTPS/SVCB
  // queries wholesale, so every chained dial would die with
  // "fetch ECH config list: REFUSED". The current ECHConfigList is
  // inlined into each ECH outbound at generation time, a dedicated
  // AliDNS DoH server detoured via a plain direct outbound serves as
  // the fallback route, and a prepended domain rule routes the ECH
  // names to it (before the reject rule).
  const names = echQueryNames(cfg);
  if (!names.length) return cfg;
  for (const key of ["outbounds", "endpoints"]) {
    for (const o of cfg[key] || []) {
      if (!isObj(o)) continue;
      const ech = (o.tls || {}).ech || {};
      if (!isObj(ech) || !Object.keys(ech).length) continue;
      if (ech.enabled === false || ech.config) continue;
      const q = String(ech.query_server_name || ech["query-server-name"] || "").trim();
      if (!q) continue;
      const fetched = await fetchEchConfig(q);
      if (fetched) {
        // sing-box wants the ECHConfigList PEM-armored; the label
        // must be "ECH CONFIGS" (with the space, hard-checked in
        // sing-box's source) or it refuses to start.
        const chunks = [];
        for (let i = 0; i < fetched.length; i += 64) {
          chunks.push(fetched.slice(i, i + 64));
        }
        ech.config = ["-----BEGIN ECH CONFIGS-----\n" + chunks.join("\n") +
          "\n-----END ECH CONFIGS-----"];
      }
    }
  }
  const outs = cfg.outbounds || (cfg.outbounds = []);
  let bypass = null;
  for (const o of outs) {
    if (isObj(o) && o.type === "direct" && o.tag) {
      if (String(o.tag).toLowerCase() === "direct") {
        bypass = o;
        break;
      }
      if (bypass === null) bypass = o;
    }
  }
  if (bypass === null) {
    bypass = { type: "direct", tag: "direct", connect_timeout: "8s" };
    outs.push(bypass);
  } else if (!["connect_timeout", "domain_resolver", "override_address",
    "override_port", "proxy_protocol"].some((k) => k in bypass)) {
    // An empty direct outbound is not a valid detour target.
    bypass.connect_timeout = "8s";
  }
  const dns = cfg.dns || (cfg.dns = {});
  const servers = dns.servers || (dns.servers = []);
  let tag = null;
  for (const s of servers) {
    if (isObj(s) && String(s.tag || "").startsWith("ech-")) {
      tag = s.tag;
      s.detour = bypass.tag;
      break;
    }
  }
  if (tag === null) {
    tag = "ech-dns";
    if (!servers.some((s) => isObj(s) && s.tag === tag)) {
      servers.push({
        type: "https", tag: "ech-dns", server: "223.5.5.5",
        server_port: 443, path: "/dns-query",
        tls: { enabled: true, server_name: "dns.alidns.com" },
        detour: bypass.tag,
      });
    }
  }
  const rules = dns.rules || (dns.rules = []);
  const covered = new Set();
  for (const r of rules) {
    if (isObj(r) && r.server === tag) {
      if (typeof r.domain === "string") covered.add(r.domain.toLowerCase());
      else if (Array.isArray(r.domain)) {
        for (const x of r.domain) covered.add(String(x).toLowerCase());
      }
    }
  }
  const missing = names.filter((n) => !covered.has(n.toLowerCase()));
  if (missing.length) {
    rules.unshift({ domain: missing, action: "route", server: tag });
  }
  return cfg;
}

async function echFixBody(body) {
  let cfg;
  try {
    cfg = JSON.parse(body);
  } catch {
    return body;
  }
  if (echQueryNames(cfg).length) {
    await ensureEchRoute(cfg);
    return JSON.stringify(cfg, null, 2);
  }
  return body;
}

// ------------------------------------------------------------------ merges

function markChainGroupsClash(cfg) {
  // Group names stay as the skeleton / region plan made them
  // (自动选择 / 链式落地-自动选择 keep their plain names,
  // AngelaMihomo style — no chain glyph). Only two adjustments
  // remain: 默认代理 keeps 链式落地 first (chain mode defaults
  // to the chain landing), and the speed test parameters are
  // overwritten on the chain tier auto subgroups and the region
  // auto / load-balance subgroups only (name ends with
  // -自动选择 or -负载均衡 over a pure entry or pure exit
  // pool). The 自动选择 entry pool keeps its skeleton
  // parameters.
  const exits = new Set((cfg.proxies || [])
    .filter((p) => isObj(p) && p["dialer-proxy"]).map((p) => p.name));
  const entriesC = new Set((cfg.proxies || [])
    .filter((p) => isObj(p) && !p["dialer-proxy"]).map((p) => p.name));
  const groups = cfg["proxy-groups"] || [];
  if (!exits.size || !groups.length) return cfg;
  const chainParams = { url: "https://www.gstatic.com/generate_204",
    interval: 180, tolerance: 200, lazy: false, timeout: 5000,
    "max-failed-times": 3 };
  for (const g of groups) {
    if (!isObj(g)) continue;
    const mem = (g.proxies || []).filter((m) => typeof m === "string");
    if (["url-test", "fallback", "load-balance"].includes(g.type) &&
        (String(g.name || "").endsWith("-自动选择") ||
         String(g.name || "").endsWith("-负载均衡")) && mem.length &&
        (mem.every((m) => exits.has(m)) ||
         mem.every((m) => entriesC.has(m)))) {
      Object.assign(g, chainParams);
    }
    if (g.name === "默认代理" && Array.isArray(g.proxies) &&
        g.proxies.includes(EXIT_AUTO)) {
      g.proxies = [EXIT_AUTO,
        ...g.proxies.filter((m) => m !== EXIT_AUTO)];
    }
    // Chain policy/function groups default to 默认代理 (which
    // itself defaults to 链式落地); 链式落地 stays a member so
    // the user can pick their own exit per group. Explicit
    // default-selected on every such group, not just the five
    // region-preselected ones.
    if (g.name !== "默认代理" && Array.isArray(g.proxies) &&
        g.proxies.includes("默认代理") &&
        g.proxies.includes(EXIT_AUTO)) {
      g.proxies = ["默认代理",
        ...g.proxies.filter((m) => m !== "默认代理")];
      g["default-selected"] = "默认代理";
    }
  }
  fixDefaultSelected(groups);
  return cfg;
}

function finishChainClash(body) {
  try {
    const cfg = yamlLoad(body);
    if (isObj(cfg)) {
      markChainGroupsClash(cfg);
      return yamlDump(cfg, { noRefs: true, lineWidth: 80 });
    }
  } catch {
    /* fail open: serve the unmarked config */
  }
  return body;
}

function markChainGroupsSingbox(cfg) {
  // Sing-box twin of markChainGroupsClash: no renaming, 默认代理
  // keeps 链式落地 first and as its default, and speed test
  // parameters are overwritten only on the chain tier / region
  // auto subgroups (-自动选择 over a pure entry or exit pool);
  // the 自动选择 entry pool keeps its skeleton parameters.
  const obs = cfg.outbounds || [];
  const exits = new Set(obs
    .filter((o) => isObj(o) && o.detour).map((o) => o.tag));
  if (!exits.size || !obs.length) return cfg;
  const entriesS = new Set(obs
    .filter((o) => isObj(o) && !o.detour && !("outbounds" in o))
    .map((o) => o.tag));
  for (const o of obs) {
    if (!isObj(o)) continue;
    const mem = (o.outbounds || []).filter((m) => typeof m === "string");
    if (o.type === "urltest" &&
        String(o.tag || "").endsWith("-自动选择") && mem.length &&
        (mem.every((m) => exits.has(m)) ||
         mem.every((m) => entriesS.has(m)))) {
      o.interval = "180s";
      o.tolerance = 200;
    }
    if (o.tag === "默认代理" && Array.isArray(o.outbounds) &&
        o.outbounds.includes(EXIT_AUTO)) {
      o.outbounds = [EXIT_AUTO,
        ...o.outbounds.filter((m) => m !== EXIT_AUTO)];
      o.default = EXIT_AUTO;
    }
    // D4: chain policy selectors default to 默认代理, TikTok and
    // Crypto included (the clash twin sets default-selected the
    // same way; the sing-box skeleton carries the same default).
    if (o.tag !== "默认代理" && Array.isArray(o.outbounds) &&
        o.outbounds.includes("默认代理") &&
        o.outbounds.includes(EXIT_AUTO)) {
      o.outbounds = ["默认代理",
        ...o.outbounds.filter((m) => m !== "默认代理")];
      o.default = "默认代理";
    }
  }
  return cfg;
}

function finishChainSingbox(body) {
  try {
    const cfg = JSON.parse(body);
    if (isObj(cfg)) {
      markChainGroupsSingbox(cfg);
      return JSON.stringify(cfg, null, 2);
    }
  } catch {
    /* fail open: serve the unmarked config */
  }
  return body;
}

// Chain pools never contain built-in endpoints: a source config's
// direct / reject entries are configuration artifacts, not nodes —
// as exits they would break the two-hop lock (an exit picked as
// DIRECT leaves the chain at the entry side), and as entries they
// silently degrade the chain to one hop.
function chainPool(nodes) {
  return nodes.filter((n) => {
    const t = String(n.type ?? "").toLowerCase();
    return t !== "direct" && t !== "reject";
  });
}

async function mergeSingbox(entryItems, exitItems, origin, opts, sink) {
  STAGE.cur = "entry-convert";
  const enodesRaw = applyXhttpPolicy(chainPool(await gather(entryItems, sink)), "singbox", opts);
  if (!enodesRaw.length) throw new Error("没有可用节点");
  const enodes = sbEmitAll(enodesRaw);
  STAGE.cur = "exit-convert";
  const xnodesRaw = applyXhttpPolicy(chainPool(await gather(exitItems, sink)), "singbox", opts);
  if (!xnodesRaw.length) throw new Error("没有可用节点");
  const xnodes = sbEmitAll(xnodesRaw);
  STAGE.cur = "merge";
  if (!enodes.length || !xnodes.length) {
    const masqueOnly = [...enodesRaw, ...xnodesRaw].some((n) =>
      String(n.type || "").toLowerCase() === "masque");
    if (masqueOnly) {
      throw new Error("MASQUE 节点 sing-box 正式版不支持，仅 Mihomo 可用");
    }
    throw new Error("入口或出口没有可用节点");
  }
  const built = ownSingboxChain(enodes, xnodes, origin);
  return [await echFixBody(finishChainSingbox(built[0])), built[1]];
}

async function mergeClash(entryItems, exitItems, origin, opts, sink) {
  STAGE.cur = "entry-convert";
  const eproxRaw = applyXhttpPolicy(chainPool(await gather(entryItems, sink)), "clash", opts);
  if (!eproxRaw.length) throw new Error("没有可用节点");
  const eprox = eproxRaw.map(clashEmit);
  STAGE.cur = "exit-convert";
  const xproxRaw = applyXhttpPolicy(chainPool(await gather(exitItems, sink)), "clash", opts);
  if (!xproxRaw.length) throw new Error("没有可用节点");
  const xprox = xproxRaw.map(clashEmit);
  STAGE.cur = "merge";
  if (!eprox.length || !xprox.length) {
    throw new Error("入口或出口没有可用节点");
  }
  const built = ownClashChain(eprox, xprox, origin);
  return [finishChainClash(built[0]), built[1]];
}

// ------------------------------------------------------- plain conversion
// Plain (non-chain) clash / sing-box conversions are assembled from
// the same own skeleton with the entry tier removed: nodes form the
// exit/manual tiers and the 链式入口 group (and every reference to
// it) is dropped. The four text targets are rendered natively by the
// renderers above (buildTextPlain), so no target needs an external
// subconverter anymore.
async function buildConfig(target, items, origin, opts, sink) {
  const nodes = await gather(items, sink);
  if (!nodes.length) throw new Error("没有可用节点");
  if (TEXT_TARGETS.has(target)) {
    applyXhttpPolicy(nodes, target, opts);
    return buildTextPlain(target, nodes);
  }
  // Plain clash / sing-box conversions follow the HiClash script's
  // design: info nodes are filtered out and names normalized before
  // anything is emitted (chain conversions keep their own pipeline).
  const plain = preparePlainNodes(nodes);
  applyXhttpPolicy(plain.nodes, target, opts);
  if (!plain.nodes.length) throw new Error("没有可用节点");
  if (target === "singbox") {
    const emitted = sbEmitAll(plain.nodes).map((o) => {
      sbLeafFix(o);
      delete o.detour;
      return o;
    });
    if (!emitted.length) {
      if (plain.nodes.some((n) =>
        String(n.type || "").toLowerCase() === "masque")) {
        throw new Error(
          "MASQUE 节点 sing-box 正式版不支持，仅 Mihomo 可用");
      }
      throw new Error("没有可用节点");
    }
    const tags = emitted.map((o) => o.tag);
    const sk = materialize(skeletonSingbox, origin);
    const endpoints = emitted.filter((o) => o.type === "wireguard");
    if (endpoints.length) sk.endpoints = endpoints;
    const out = [];
    for (const o of sk.outbounds || []) {
      if (o.type === "@nodes@") {
        out.push(...emitted.filter((x) => x.type !== "wireguard"));
        continue;
      }
      if ("outbounds" in o) o.outbounds = fillMembers(o.outbounds, [], tags);
      out.push(o);
    }
    // Plain mode has no chain tiers at all (the script design has
    // none): both tier outbounds are dropped and every reference to
    // them is stripped; a selector whose default pointed at a tier
    // falls back to its first member.
    const sbOut = out.filter(
      (o) => !CHAIN_GROUPS.includes(o.tag));
    for (const g of sbOut) {
      if (Array.isArray(g.outbounds)) {
        g.outbounds = g.outbounds.filter(
          (m) => !CHAIN_GROUPS.includes(m));
      }
      if (CHAIN_GROUPS.includes(g.default) &&
          Array.isArray(g.outbounds) && g.outbounds.length) {
        g.default = g.outbounds[0];
      }
    }
    // Region pairs (geographic + rate / home + catch-all), appended
    // after every other outbound so they rank last (2026-12-14);
    // region selectors enter 默认代理 after 自动选择,
    // join every service selector, and join GLOBAL as pairs.
    const sbPlan = regionPlan(tags);
    const sbPairs = singboxRegionPairs(sbPlan, "1m");
    if (sbPairs.length) {
      sbOut.push(...sbPairs);
      const SB_NO_APPEND = new Set(["GLOBAL", "默认代理",
        "自动选择", "远控工具", "AdBlock", "直连"]);
      for (const g of sbOut) {
        if (!Array.isArray(g.outbounds)) continue;
        if (g.tag === "默认代理") {
          g.outbounds = insertRegionsAfterAuto(
            g.outbounds, sbPlan.selectNames);
        } else if (g.tag === "GLOBAL") {
          g.outbounds = [...g.outbounds,
            ...sbPlan.pairNames.filter((t) => !g.outbounds.includes(t))];
        } else if (!SB_NO_APPEND.has(g.tag) &&
                   !sbPlan.pairNames.includes(g.tag) &&
                   g.type === "selector") {
          g.outbounds = [...g.outbounds,
            ...sbPlan.selectNames.filter((t) => !g.outbounds.includes(t))];
        }
        if (g.default && !g.outbounds.includes(g.default)) {
          g.default = g.outbounds[0];
        }
      }
    }
    for (const g of sbOut) {
      if (g.tag === "默认代理" && Array.isArray(g.outbounds) &&
          g.outbounds.includes("自动选择")) {
        // Plain (non-chain) default of 默认代理 is the auto-pick
        // group (2026-12-06 spec supplement); chain builds put the
        // chain landing group first instead.
        g.outbounds = ["自动选择",
          ...g.outbounds.filter((m) => m !== "自动选择")];
        g.default = "自动选择";
      }
    }
    defaultGroupFirst(sbOut, "tag");
    sk.outbounds = sbOut;
    return [JSON.stringify(sk, null, 2), "application/json; charset=utf-8"];
  }
  const proxies = plain.nodes.map((n) => {
    const p = clashEmit(n);
    // Repair dialer-proxy references that pointed at renamed nodes.
    if (p["dialer-proxy"] && plain.renameMap.has(p["dialer-proxy"])) {
      p["dialer-proxy"] = plain.renameMap.get(p["dialer-proxy"]);
    }
    return p;
  });
  const names = proxies.map((p) => String(p.name));
  const sk = materialize(skeletonClash, origin);
  const specials = (sk.proxies || []).filter((x) => x !== "@NODES@");
  sk.proxies = [...proxies, ...specials];
  const groups = [];
  for (const g of sk["proxy-groups"] || []) {
    // Plain mode has no chain tiers (the script design has none):
    // both tier groups are dropped and references stripped.
    if (CHAIN_GROUPS.includes(g.name)) continue;
    g.proxies = fillMembers(g.proxies, [], names);
    if (Array.isArray(g.proxies)) {
      g.proxies = g.proxies.filter(
        (m) => !CHAIN_GROUPS.includes(m));
    }
    groups.push(g);
  }
  // Region pairs (geographic + rate / home + catch-all) in the
  // script's createRegionGroup shape, placed at the very end of
  // the group list (region groups rank last, 2026-12-14); region
  // selectors enter 默认代理 after 自动选择, join every
  // service group and 漏网之鱼,
  // and join GLOBAL as auto+select pairs. (Per the user's standing
  // instruction the auto group is each region selector's default —
  // first member — where the script lists it last.)
  const plan = regionPlan(names, origin);
  const regionGroups = clashRegionGroups(plan, origin, {
    url: "https://www.apple.com/library/test/success.html",
    interval: 600, timeout: 3000, lazy: true,
  });
  if (regionGroups.length) {
    groups.push(...regionGroups);
    const NO_APPEND = new Set(["GLOBAL", "默认代理",
      "自动选择", "远控工具", "直连", "AdBlock"]);
    for (const g of groups) {
      if (!Array.isArray(g.proxies)) continue;
      if (g.name === "默认代理") {
        g.proxies = insertRegionsAfterAuto(g.proxies, plan.selectNames);
      } else if (g.name === "GLOBAL") {
        g.proxies = [...g.proxies,
          ...plan.pairNames.filter((n) => !g.proxies.includes(n))];
      } else if (!NO_APPEND.has(g.name) &&
                 !plan.pairNames.includes(g.name) &&
                 !String(g.name).endsWith("-负载均衡")) {
        g.proxies = [...g.proxies,
          ...plan.selectNames.filter((n) => !g.proxies.includes(n))];
      }
    }
  }
  for (const g of groups) {
    if (g.name === "默认代理" && Array.isArray(g.proxies) &&
        g.proxies.includes("自动选择")) {
      // Plain (non-chain) default of 默认代理 is the auto-pick
      // group (2026-12-06 spec supplement); chain builds put the
      // chain landing group first instead.
      g.proxies = ["自动选择",
        ...g.proxies.filter((m) => m !== "自动选择")];
    }
  }
  fixDefaultSelected(groups);
  defaultGroupFirst(groups, "name");
  sk["proxy-groups"] = groups;
  return [yamlDump(sk, { noRefs: true, lineWidth: 80 }),
    "text/yaml; charset=utf-8"];
}

// ------------------------------------------------------------- short links
// Generated subscription URLs used to embed the original entry/exit
// subscription URLs (tokens included) in plaintext. A short link
// keeps only an opaque code in the URL; the mapping lives in KV.
async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", _enc.encode(text));
  return [...new Uint8Array(buf)]
    .map((b) => b.toString(16).padStart(2, "0")).join("");
}

function linkIdentity(record) {
  // A link's identity is its content only (kind + entry/exit, resp.
  // kind + url). The target format is NOT part of the identity; the
  // /m/ vs /s/ path letter picks it at fetch time.
  return JSON.stringify([
    record.kind ?? null, record.entry ?? null,
    record.exit ?? null, record.url ?? null,
  ]);
}

function samePayload(a, b) {
  return isObj(a) && isObj(b) &&
    (a.kind ?? null) === (b.kind ?? null) &&
    (a.entry ?? null) === (b.entry ?? null) &&
    (a.exit ?? null) === (b.exit ?? null) &&
    (a.url ?? null) === (b.url ?? null);
}

function validCode(code) {
  // User-chosen codes accept the full ASCII letter/digit set (the
  // random generator's alphabet is narrower on purpose, dropping
  // look-alike characters, but users will type 0/1/i/l/o).
  const cps = [...String(code)];
  return cps.length >= 3 && cps.length <= 32 &&
    cps.every((ch) => CODE_CHARS.includes(ch));
}

function genCode() {
  const L = LINK_ALPHABET.length;
  const limit = 256 - (256 % L);
  const buf = new Uint8Array(1);
  let code = "";
  while (code.length < 10) {
    crypto.getRandomValues(buf);
    if (buf[0] < limit) code += LINK_ALPHABET[buf[0] % L];
  }
  return code;
}

// ------------------------------------------------- D1 advanced store
// The links live in D1 when the optional DB binding is present:
// relational rows make the content-hash dedupe a lookup instead of
// a second KV key, and every served short link can be counted.
// Schema is created lazily (CREATE TABLE IF NOT EXISTS) so a
// one-click deployment needs no migration step.
const SQL_LINKS_SCHEMA = [
  "CREATE TABLE IF NOT EXISTS links (" +
  "code TEXT PRIMARY KEY, kind TEXT NOT NULL, target TEXT, " +
  "url TEXT, entry TEXT, exit TEXT, hash TEXT NOT NULL, " +
  "created_at TEXT NOT NULL, hits INTEGER NOT NULL DEFAULT 0)",
  "CREATE INDEX IF NOT EXISTS idx_links_hash ON links(hash)",
  "CREATE TABLE IF NOT EXISTS refresh_log (" +
  "id INTEGER PRIMARY KEY AUTOINCREMENT, time TEXT NOT NULL, " +
  "ok INTEGER NOT NULL, failed TEXT NOT NULL)",
];
const SQL_LINK_BY_CODE =
  "SELECT code, kind, target, url, entry, exit, name, traffic, used, expire, xpacket, hits, created_at FROM links " +
  "WHERE code = ?";
const SQL_CODE_BY_HASH = "SELECT code FROM links WHERE hash = ?";
const SQL_LINK_INSERT =
  "INSERT INTO links (code, kind, target, url, entry, exit, hash, " +
  "created_at, name, traffic, used, expire, xpacket) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
const SQL_LINK_HIT = "UPDATE links SET hits = hits + 1 WHERE code = ?";
const SQL_LINK_UPDATE =
  "UPDATE links SET kind = ?, target = ?, url = ?, entry = ?, " +
  "exit = ?, hash = ?, name = ?, traffic = ?, used = ?, expire = ?, xpacket = ? WHERE code = ?";
const SQL_LINK_SET_NAME =
  "UPDATE links SET name = ? WHERE code = ?";
const SQL_LINK_SET_TRAFFIC =
  "UPDATE links SET traffic = ? WHERE code = ?";
const SQL_LINK_SET_USED =
  "UPDATE links SET used = ? WHERE code = ?";
const SQL_LINK_SET_EXPIRE =
  "UPDATE links SET expire = ? WHERE code = ?";
const SQL_LINK_SET_XPACKET =
  "UPDATE links SET xpacket = ? WHERE code = ?";
const SQL_REFRESH_LOG =
  "INSERT INTO refresh_log (time, ok, failed) VALUES (?, ?, ?)";

let _dbReady = null;
async function ensureDb(env) {
  if (!env.DB) return false;
  if (!_dbReady) {
    _dbReady = (async () => {
      for (const sql of SQL_LINKS_SCHEMA) {
        await env.DB.prepare(sql).run();
      }
      // The name column arrived after the first deployments; add
      // it where missing (a duplicate-column error just means the
      // migration already ran).
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN name TEXT").run();
      } catch { /* already there */ }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN traffic INTEGER").run();
      } catch { /* already there */ }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN used INTEGER").run();
      } catch { /* already there */ }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN expire INTEGER").run();
      } catch { /* already there */ }
      try {
        await env.DB.prepare(
          "ALTER TABLE links ADD COLUMN xpacket INTEGER").run();
      } catch { /* already there */ }
      return true;
    })().catch((e) => {
      _dbReady = null;
      throw e;
    });
  }
  return _dbReady;
}

function rowToRecord(row) {
  if (!row) return null;
  const rec = { kind: row.kind, target: row.target };
  if (row.url != null) rec.url = row.url;
  if (row.entry != null) rec.entry = row.entry;
  if (row.exit != null) rec.exit = row.exit;
  if (row.name != null) rec.name = row.name;
  if (row.traffic != null) rec.traffic = row.traffic;
  if (row.used != null) rec.used = row.used;
  if (row.expire != null) rec.expire = row.expire;
  if (row.xpacket != null) rec.xpacket = row.xpacket;
  rec.hits = row.hits ?? 0;
  if (row.created_at != null) rec.created = row.created_at;
  return rec;
}

async function dbGetLink(env, code) {
  await ensureDb(env);
  const row = await env.DB.prepare(SQL_LINK_BY_CODE).bind(code).first();
  return rowToRecord(row);
}

async function dbStoreLink(env, record, wantCode, hash, force) {
  await ensureDb(env);
  const db = env.DB;
  if (wantCode) {
    const existing = await dbGetLink(env, wantCode);
    if (existing) {
      if (samePayload(existing, record)) {
        if (record.name && existing.name !== record.name) {
          await db.prepare(SQL_LINK_SET_NAME).bind(
            record.name, wantCode).run();
        }
        if (record.traffic && existing.traffic !== record.traffic) {
          await db.prepare(SQL_LINK_SET_TRAFFIC).bind(
            record.traffic, wantCode).run();
        }
        if (record.used && existing.used !== record.used) {
          await db.prepare(SQL_LINK_SET_USED).bind(
            record.used, wantCode).run();
        }
        if (record.expire && existing.expire !== record.expire) {
          await db.prepare(SQL_LINK_SET_EXPIRE).bind(
            record.expire, wantCode).run();
        }
        if (record.xpacket && existing.xpacket !== record.xpacket) {
          await db.prepare(SQL_LINK_SET_XPACKET).bind(
            record.xpacket, wantCode).run();
        }
        return wantCode;
      }
      if (!force) return null;
      await db.prepare(SQL_LINK_UPDATE).bind(
        record.kind, record.target ?? null, record.url ?? null,
        record.entry ?? null, record.exit ?? null, hash,
        record.name ?? null, record.traffic ?? null,
        record.used ?? null, record.expire ?? null,
        record.xpacket ?? null, wantCode).run();
      return wantCode;
    }
    await db.prepare(SQL_LINK_INSERT).bind(
      wantCode, record.kind, record.target ?? null, record.url ?? null,
      record.entry ?? null, record.exit ?? null, hash,
      new Date().toISOString(), record.name ?? null,
      record.traffic ?? null, record.used ?? null,
      record.expire ?? null, record.xpacket ?? null).run();
    return wantCode;
  }
  const byHash = await db.prepare(SQL_CODE_BY_HASH).bind(hash).first();
  if (byHash && byHash.code) {
    const rec = await dbGetLink(env, byHash.code);
    if (rec && samePayload(rec, record)) {
      if (record.name && rec.name !== record.name) {
        await db.prepare(SQL_LINK_SET_NAME).bind(
          record.name, byHash.code).run();
      }
      if (record.traffic && rec.traffic !== record.traffic) {
        await db.prepare(SQL_LINK_SET_TRAFFIC).bind(
          record.traffic, byHash.code).run();
      }
      if (record.used && rec.used !== record.used) {
        await db.prepare(SQL_LINK_SET_USED).bind(
          record.used, byHash.code).run();
      }
      if (record.expire && rec.expire !== record.expire) {
        await db.prepare(SQL_LINK_SET_EXPIRE).bind(
          record.expire, byHash.code).run();
      }
      if (record.xpacket && rec.xpacket !== record.xpacket) {
        await db.prepare(SQL_LINK_SET_XPACKET).bind(
          record.xpacket, byHash.code).run();
      }
      return byHash.code;
    }
  }
  let code = genCode();
  while (await dbGetLink(env, code)) code = genCode();
  await db.prepare(SQL_LINK_INSERT).bind(
    code, record.kind, record.target ?? null, record.url ?? null,
    record.entry ?? null, record.exit ?? null, hash,
    new Date().toISOString(), record.name ?? null,
    record.traffic ?? null, record.used ?? null,
    record.expire ?? null, record.xpacket ?? null).run();
  return code;
}

// D9: short-link records carry a created timestamp on every
// storage path. D1 writes created_at at insert and rowToRecord
// surfaces it as created; the KV path stamps the same field on
// the JSON record (an overwrite keeps the original stamp, like
// the D1 UPDATE, and a legacy record is backfilled on reuse).
function stampCreated(record, existing) {
  return { ...record,
    created: (existing && existing.created) ||
      record.created || new Date().toISOString() };
}

async function storeLink(env, record, wantCode, force) {
  // With wantCode: return it when free or already bound to the same
  // payload; null when taken by a different payload, unless force is
  // set (the user confirmed the overwrite), in which case the code is
  // rebound to the new payload in place. Without:
  // reuse the code of an identical payload (via the identity index),
  // else generate a random one. D1 when bound, KV otherwise; a D1
  // failure falls back to KV for that call (reads check D1 first,
  // then KV, so either home resolves).
  const hash = await sha256Hex(linkIdentity(record));
  if (env.DB) {
    try {
      return await dbStoreLink(env, record, wantCode, hash, force);
    } catch {
      /* fall through to KV */
    }
  }
  if (wantCode) {
    const existing = await env.KV.get("link:" + wantCode, "json");
    if (existing) {
      if (samePayload(existing, record)) {
        let dirty = false;
        if (!existing.created) {
          existing.created = new Date().toISOString();
          dirty = true;
        }
        if (record.name && existing.name !== record.name) {
          existing.name = record.name; dirty = true;
        }
        if (record.traffic && existing.traffic !== record.traffic) {
          existing.traffic = record.traffic; dirty = true;
        }
        if (record.used && existing.used !== record.used) {
          existing.used = record.used; dirty = true;
        }
        if (record.expire && existing.expire !== record.expire) {
          existing.expire = record.expire; dirty = true;
        }
        if (record.xpacket && existing.xpacket !== record.xpacket) {
          existing.xpacket = record.xpacket; dirty = true;
        }
        if (dirty) {
          await env.KV.put("link:" + wantCode,
            JSON.stringify(existing));
        }
        return wantCode;
      }
      if (!force) return null;
      // The old payload's idx entry is left behind on purpose: every
      // reuse path re-checks samePayload before trusting it, so a
      // stale idx can cost a lookup but never a wrong link. (This
      // also keeps the KV surface to get/put, as everywhere else.)
    }
    await env.KV.put("link:" + wantCode,
      JSON.stringify(stampCreated(record, existing)));
    await env.KV.put("idx:" + hash, wantCode);
    return wantCode;
  }
  const idxKey = "idx:" + hash;
  const existingCode = await env.KV.get(idxKey);
  if (existingCode) {
    const rec = await env.KV.get("link:" + existingCode, "json");
    if (rec && samePayload(rec, record)) {
      let dirty = false;
      if (!rec.created) {
        rec.created = new Date().toISOString();
        dirty = true;
      }
      if (record.name && rec.name !== record.name) {
        rec.name = record.name; dirty = true;
      }
      if (record.traffic && rec.traffic !== record.traffic) {
        rec.traffic = record.traffic; dirty = true;
      }
      if (record.used && rec.used !== record.used) {
        rec.used = record.used; dirty = true;
      }
      if (record.expire && rec.expire !== record.expire) {
        rec.expire = record.expire; dirty = true;
      }
      if (record.xpacket && rec.xpacket !== record.xpacket) {
        rec.xpacket = record.xpacket; dirty = true;
      }
      if (dirty) {
        await env.KV.put("link:" + existingCode, JSON.stringify(rec));
      }
      return existingCode;
    }
  }
  let code = genCode();
  while (await env.KV.get("link:" + code)) code = genCode();
  await env.KV.put("link:" + code,
    JSON.stringify(stampCreated(record)));
  await env.KV.put(idxKey, code);
  return code;
}

async function getLink(env, code) {
  if (env.DB) {
    try {
      const rec = await dbGetLink(env, code);
      if (rec) return rec;
    } catch {
      /* fall through to KV */
    }
  }
  return env.KV.get("link:" + code, "json");
}

async function bumpLinkHit(env, code) {
  if (!env.DB) return;
  try {
    await ensureDb(env);
    await env.DB.prepare(SQL_LINK_HIT).bind(code).run();
  } catch {
    /* hit counting is best-effort */
  }
}

// ------------------------------------------------------------ rules mirror
// Declared behaviors per hosted clash .mrs file, from the skeleton's
// rule-providers. A provider's declared behavior must match the class
// of the file behind its URL (geosite = domain, geoip = ipcidr): a
// crossed mapping makes the core reject the provider outright with
// "invalid behavior" (T206), so the refresh refuses to store one.
const MRS_DECLARED = (() => {
  const map = new Map();
  const rp = (skeletonClash && skeletonClash["rule-providers"]) || {};
  for (const p of Object.values(rp)) {
    if (!p || (p.behavior !== "domain" && p.behavior !== "ipcidr")) {
      continue;
    }
    const m = String(p.url || "").match(/\/rules\/(clash\/[^/?#]+)$/);
    if (!m) continue;
    if (!map.has(m[1])) map.set(m[1], new Set());
    map.get(m[1]).add(p.behavior);
  }
  return map;
})();

function validRule(entry, bytes) {
  const dst = entry.dst;
  // A near-empty sing-box rule set is a legitimately tiny .srs
  // (geosite-threads.srs is 62 bytes); judge it by its magic.
  if (dst.endsWith(".srs")) {
    return bytes.length >= 16 &&
      bytes[0] === 0x53 && bytes[1] === 0x52 && bytes[2] === 0x53;
  }
  if (dst.endsWith(".svg")) {
    const head = _dec.decode(bytes.slice(0, 2048));
    return head.includes("<svg") || head.trimStart().startsWith("<?xml");
  }
  if (bytes.length < 64) return false;
  // Binary rule files must not be an HTML error page in disguise.
  let i = 0;
  while (i < bytes.length &&
    [0x20, 0x09, 0x0a, 0x0d, 0x0b, 0x0c].includes(bytes[i])) i++;
  if (i < bytes.length && bytes[i] === 0x3c) return false;
  if (dst.startsWith("clash/") && dst.endsWith(".mrs")) {
    const declared = MRS_DECLARED.get(dst);
    if (declared) {
      const cls = entry.src.includes("/geosite/") ? "domain"
        : entry.src.includes("/geoip/") ? "ipcidr" : null;
      if (!cls || !declared.has(cls)) return false;
    }
  }
  return true;
}

async function putRule(env, dst, bytes) {
  // R2 (optional RULES binding) is the natural home for the mirror:
  // object storage for large binaries, no KV value-size ceiling.
  // Without it the mirror lives in KV under rule:<dst> as before.
  if (env.RULES) {
    await env.RULES.put(dst, bytes);
    return;
  }
  await env.KV.put("rule:" + dst, bytes);
}

async function getRule(env, dst) {
  // R2 first, KV second: copies mirrored before the R2 tier was
  // enabled keep serving until the next refresh lands them in R2.
  if (env.RULES) {
    try {
      const obj = await env.RULES.get(dst);
      if (obj) return obj.arrayBuffer();
    } catch {
      /* fall through to KV */
    }
  }
  return env.KV.get("rule:" + dst, "arrayBuffer");
}

const REFRESH_SLICE = 40;

// One slice of a rule-mirror refresh. A run is stateful in KV
// (meta:refresh_run) because a full manifest does not fit into one
// invocation on the free plan (50 subrequests — a single-shot
// refresh silently lost every file past the fiftieth). Each slice
// fetches at most REFRESH_SLICE files; the run is then continued by
// refreshToCompletion (self-call chain) or resumed by a later page
// visit. Downloads go to the rule mirror (R2 when bound, else KV);
// a failed download keeps the previous copy. Completion writes
// meta:rules_status and, when D1 is bound, the refresh log.
// Concurrent runs share the one record and merge — worst case a
// slice is fetched twice and the counts self-correct next run.
async function refreshSlice(env) {
  let run = null;
  try {
    run = JSON.parse((await env.KV.get("meta:refresh_run")) || "null");
  } catch {}
  if (!run) {
    run = { nonce: crypto.randomUUID(), offset: 0, ok: 0, failed: [],
            started: new Date().toISOString() };
  }
  const part = MANIFEST.slice(run.offset, run.offset + REFRESH_SLICE);
  const chunk = 8;
  for (let i = 0; i < part.length; i += chunk) {
    const sub = part.slice(i, i + chunk);
    await Promise.all(sub.map(async (entry) => {
      try {
        const resp = await fetch(entry.src, {
          headers: { "User-Agent": REFRESH_UA },
          signal: AbortSignal.timeout(120000),
        });
        if (!resp.ok) throw new Error("HTTP " + resp.status);
        const buf = new Uint8Array(await resp.arrayBuffer());
        if (!validRule(entry, buf)) throw new Error("validation failed");
        await putRule(env, entry.dst, buf);
        run.ok++;
      } catch {
        run.failed.push(entry.dst);
      }
    }));
  }
  run.offset += part.length;
  if (run.offset < MANIFEST.length) {
    await env.KV.put("meta:refresh_run", JSON.stringify(run));
    return { done: false, run };
  }
  const status = { time: new Date().toISOString(), ok: run.ok,
                   failed: run.failed };
  await env.KV.put("meta:rules_status", JSON.stringify(status));
  await env.KV.delete("meta:refresh_run");
  if (env.DB) {
    try {
      await ensureDb(env);
      await env.DB.prepare(SQL_REFRESH_LOG)
        .bind(status.time, status.ok, JSON.stringify(status.failed)).run();
    } catch {
      /* the log is an audit extra; the KV status stays canonical */
    }
  }
  return { done: true, status };
}

// Drive a refresh run to completion across invocations: run one
// slice here; if more remain, hand off to a fresh invocation of
// this same worker through its public origin (nonce-checked) and
// pass the final result back. Without an origin, return the
// partial state and leave the run for the next page visit.
async function refreshToCompletion(env, origin) {
  const r = await refreshSlice(env);
  if (r.done) return r.status;
  const partial = { partial: true, ok: r.run.ok, failed: r.run.failed,
                    remaining: MANIFEST.length - r.run.offset };
  if (!origin) return partial;
  try {
    const resp = await fetch(
      origin + "/admin/refresh?cont=" + encodeURIComponent(r.run.nonce),
      { method: "POST" });
    if (!resp.ok) return partial;
    return await resp.json();
  } catch {
    return partial;
  }
}

// -------------------------------------------------------------- HTTP layer
function cleanSubName(raw) {
  // Sanitize a user-chosen subscription display name: it travels in
  // response headers, so strip control characters and quotes,
  // collapse whitespace, cap the length.
  const s = String(raw || "").replace(/[\u0000-\u001f\u007f"]+/g, " ")
    .replace(/\s+/g, " ").trim();
  return s ? s.slice(0, 80) : null;
}

function nameHeaders(name) {
  // Clients name the imported profile from one of these two
  // headers: Content-Disposition filename, or profile-title.
  if (!name) return {};
  return {
    "Content-Disposition":
      "attachment; filename*=UTF-8''" + encodeURIComponent(name),
    "profile-title":
      "base64:" + btoa(String.fromCharCode(
        ...new TextEncoder().encode(name))),
  };
}

function cleanTraffic(raw) {
  // Parse a user-typed traffic amount ("100", "100G", "1.5TB",
  // "500M") into total bytes. Bare numbers are GB; decimal units.
  let s = String(raw || "").trim().toUpperCase().replace(/[,\s]+/g, "");
  if (!s) return 0;
  let mult = 1e9;
  const units = [["TB", 1e12], ["T", 1e12], ["GB", 1e9], ["G", 1e9],
    ["MB", 1e6], ["M", 1e6], ["KB", 1e3], ["K", 1e3], ["B", 1]];
  for (const [suf, m] of units) {
    if (s.endsWith(suf)) { s = s.slice(0, -suf.length); mult = m; break; }
  }
  const v = parseFloat(s);
  if (!isFinite(v) || v <= 0) return 0;
  return Math.floor(v * mult);
}

function cleanExpire(raw) {
  // Hand-filled expiry for self-built sources: a YYYY-MM-DD date
  // (the day counts in full, Beijing time) or raw epoch seconds.
  const s = String(raw ?? "").trim();
  if (!s) return 0;
  if (/^\d{9,10}$/.test(s)) return parseInt(s, 10);
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 0;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3], 15, 59, 59) / 1000;
  return t > 0 ? Math.floor(t) : 0;
}

function userinfoHeader(total) {
  return total ? `upload=0; download=0; total=${total}` : null;
}

// Usage relay: source subscriptions answer with a
// subscription-userinfo header of their own; the counters of every
// source fetched during one conversion accumulate into a sink and
// are re-served on the converted subscription, so clients show the
// real used amount instead of a permanent zero. A manually stored
// traffic total overrides the relayed total; expiry is the
// earliest source expiry.
function parseUserinfo(h) {
  if (!h) return null;
  const out = { upload: 0, download: 0, total: 0, expire: 0 };
  let any = false;
  for (const part of String(h).split(";")) {
    const m = part.match(
      /^\s*(upload|download|total|expire)\s*=\s*(\d+)\s*$/);
    if (m) {
      out[m[1]] = parseInt(m[2], 10) || 0;
      any = true;
    }
  }
  return any ? out : null;
}

function newUiSink() {
  return { upload: 0, download: 0, total: 0, expire: 0, seen: false };
}

function uiAccumulate(sink, h) {
  if (!sink) return;
  const ui = parseUserinfo(h);
  if (!ui) return;
  sink.upload += ui.upload;
  sink.download += ui.download;
  sink.total += ui.total;
  if (ui.expire && (!sink.expire || ui.expire < sink.expire)) {
    sink.expire = ui.expire;
  }
  sink.seen = true;
}

function userinfoFromSink(sink, manualTotal, manualUsed,
    manualExpire) {
  const seen = !!(sink && sink.seen);
  if (seen) {
    const total = manualTotal || sink.total;
    const expire = sink.expire || manualExpire || 0;
    let h = `upload=${sink.upload}; download=${sink.download}; ` +
      `total=${total}`;
    if (expire) h += `; expire=${expire}`;
    return h;
  }
  // No relayed counters (link-only sources report none): the
  // hand-filled figures are served as-is — used as the download
  // counter against the hand-filled total, plus the hand-filled
  // expiry — so a self-built subscription still shows its usage
  // and deadline in the client. With only a used amount, it
  // doubles as the total so the number renders at all.
  const used = manualUsed || 0;
  const total = manualTotal || used;
  const expire = manualExpire || 0;
  if (!total && !used && !expire) return null;
  let h = `upload=0; download=${used}; total=${total}`;
  if (expire) h += `; expire=${expire}`;
  return h;
}

function send(body, { status = 200, ctype = "text/plain; charset=utf-8", name = null, userinfo = null } = {}) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": ctype,
      // Browser-based converter frontends call this backend cross-origin.
      "Access-Control-Allow-Origin": "*",
      ...nameHeaders(name),
      ...(userinfo ? { "subscription-userinfo": userinfo } : {}),
    },
  });
}

async function proxyToConverter(env, pathAndQuery, ua, name = null, userinfo = null) {
  const base = (env.EXTERNAL_SUBCONVERTER_URL || "").replace(/\/+$/, "");
  if (!base) {
    return send(
      "Unknown target format. clash, singbox, v2ray, surge, loon " +
      "and quanx are rendered natively by this converter; any other " +
      "target needs the EXTERNAL_SUBCONVERTER_URL variable set to " +
      "an external subconverter base URL.", { status: 501 });
  }
  try {
    const resp = await fetch(base + pathAndQuery, {
      headers: { "User-Agent": ua },
    });
    const body = await resp.arrayBuffer();
    return send(body, {
      status: resp.status,
      ctype: resp.headers.get("Content-Type") || "text/plain",
      name,
      userinfo,
    });
  } catch (e) {
    return send(`backend proxy failed: ${errMsg(e)}`, { status: 502 });
  }
}

async function handleShorten(request, env) {
  let data = {};
  const text = await request.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      return send("bad request", { status: 400 });
    }
    if (!isObj(data)) return send("bad request", { status: 400 });
  }
  const S = (v) => (v ? String(v) : "");
  const target = S(data.target);
  const entry = S(data.entry);
  const exit_ = S(data.exit);
  const items = S(data.url);
  const want = S(data.code).trim();
  const subName = cleanSubName(data.name);
  if (want && !validCode(want)) {
    return send("自定义后缀只能用字母、数字、-、_，长度 3 到 32",
      { status: 400 });
  }
  let record;
  if (entry || exit_) {
    if (!ALL_TARGETS.has(target) || !entry || !exit_) {
      return send("bad request", { status: 400 });
    }
    record = { kind: "chain", target, entry, exit: exit_ };
  } else if (items && target) {
    record = { kind: "conv", target, url: items };
  } else {
    return send("bad request", { status: 400 });
  }
  if (subName) record.name = subName;
  const traffic = cleanTraffic(data.traffic);
  if (traffic) record.traffic = traffic;
  const usedAmt = cleanTraffic(data.used);
  if (usedAmt) record.used = usedAmt;
  const expireTs = cleanExpire(data.expire);
  if (expireTs) record.expire = expireTs;
  if (data.xhttp_packet === 1 || data.xhttp_packet === "1" ||
      data.xhttp_packet === true) {
    record.xpacket = 1;
  }
  const code = await storeLink(env, record, want || null,
    data.force === true);
  if (code === null) {
    return send("这个后缀已被占用，换一个试试", { status: 409 });
  }
  const host = request.headers.get("Host") || new URL(request.url).host;
  const p = { clash: "m", singbox: "s" }[target];
  if (p) return send(`https://${host}/${p}/${code}`);
  return send(`https://${host}/c/${code}`);
}

async function handleFetch(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname;
  const origin = url.origin;
  // XHTTP is emitted natively for clash by default; a deployment
  // serving older Mihomo kernels opts out with XHTTP_NATIVE=0.
  const convOpts = { xhttpNative: !(env && env.XHTTP_NATIVE === "0") };

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "*",
        "Content-Length": "0",
      },
    });
  }

  if (request.method === "POST") {
    if (path === "/shorten") return handleShorten(request, env);
    if (path === "/admin/refresh") {
      const origin = new URL(request.url).origin;
      try { await env.KV.put("meta:origin", origin); } catch {}
      // Slice continuation: a nonce matching the in-flight run
      // authorizes the next slice (see refreshSlice).
      const cont = url.searchParams.get("cont");
      if (cont) {
        let run = null;
        try {
          run = JSON.parse((await env.KV.get("meta:refresh_run")) || "null");
        } catch {}
        if (!run || run.nonce !== cont) {
          return send("unauthorized", { status: 401 });
        }
        const status = await refreshToCompletion(env, origin);
        return send(JSON.stringify(status),
          { ctype: "application/json; charset=utf-8" });
      }
      const token = env.REFRESH_TOKEN;
      const authed = !!token &&
        request.headers.get("Authorization") === `Bearer ${token}`;
      // First-run bootstrap: while the mirror has never been
      // refreshed (no meta:rules_status), a tokenless call is
      // allowed so a fresh one-click deployment can fill the
      // mirror without dashboard secret setup first. The refresh
      // only downloads the bundled manifest's official URLs, and
      // the window closes permanently after the first success.
      if (!authed && (await env.KV.get("meta:rules_status"))) {
        return send("unauthorized", { status: 401 });
      }
      const status = await refreshToCompletion(env, origin);
      return send(JSON.stringify(status),
        { ctype: "application/json; charset=utf-8" });
    }
    return send("not found", { status: 404 });
  }
  if (request.method !== "GET") return send("not found", { status: 404 });

  if (path === "/api/rules-status") {
    let st = null;
    try {
      st = JSON.parse((await env.KV.get("meta:rules_status")) || "null");
    } catch {}
    const refreshing = !!(await env.KV.get("meta:refresh_run"));
    return send(JSON.stringify({ filled: !!st, status: st, refreshing }),
      { ctype: "application/json; charset=utf-8" });
  }
  if (path === "/" || path === "/index.html") {
    // Self-healing mirror: a browser page visit starts (or resumes)
    // a rule refresh in the background whenever the mirror was never
    // filled, a refresh run is unfinished, or the last refresh left
    // failures — throttled per isolate. A fresh one-click deployment
    // thus becomes usable without any manual step, and a partial
    // mirror repairs itself. The page additionally shows a one-tap
    // fill bar with progress (PAGE fillnote). The visit's origin is
    // remembered so the Cron handler can chain refresh slices too.
    if ((request.headers.get("Accept") || "").includes("text/html") &&
        Date.now() - lastAutoFill > 10 * 60 * 1000) {
      const origin = new URL(request.url).origin;
      try { await env.KV.put("meta:origin", origin); } catch {}
      let need = false;
      try {
        const run = await env.KV.get("meta:refresh_run");
        const st = JSON.parse(
          (await env.KV.get("meta:rules_status")) || "null");
        need = !!run || !st || !!(st.failed && st.failed.length);
      } catch {}
      if (need) {
        lastAutoFill = Date.now();
        ctx.waitUntil(refreshToCompletion(env, origin));
      }
    }
    return send(PAGE, { ctype: "text/html; charset=utf-8" });
  }
  if (path.startsWith("/rules/")) {
    let rel = path.slice("/rules/".length);
    try {
      rel = decodeURIComponent(rel);
    } catch {
      /* keep raw */
    }
    if (!DST_SET.has(rel)) return send("not found", { status: 404 });
    const data = await getRule(env, rel);
    if (!data) return send("not found", { status: 404 });
    const ctype = rel.endsWith(".svg")
      ? "image/svg+xml" : "application/octet-stream";
    return send(data, { ctype });
  }

  // Saved-config restore: hand the stored record back as JSON so the
  // page can refill its form from a short code (the code is the
  // bearer credential for the record, same trust model as the link
  // itself).
  if (path.startsWith("/api/link/")) {
    const raw = path.slice("/api/link/".length);
    let code = raw;
    try {
      code = decodeURIComponent(raw);
    } catch {
      /* keep raw */
    }
    code = code.replace(/^\/+|\/+$/g, "");
    const rec = code ? await getLink(env, code) : null;
    if (!rec) return send("link not found", { status: 404 });
    return send(JSON.stringify(rec),
      { ctype: "application/json; charset=utf-8" });
  }

  const fmt = { c: null, m: "clash", s: "singbox", g: "surge",
                l: "loon", q: "quanx", v: "v2ray" };
  const sm = path.match(/^\/([cmsglqv])\/(.+)$/);
  if (sm && path.length > 3) {
    const code = sm[2].replace(/^\/+|\/+$/g, "");
    const rec = code ? await getLink(env, code) : null;
    if (!rec) return send("link not found", { status: 404 });
    // Count the fetch (D1 tier only; fire-and-forget via waitUntil).
    if (ctx && ctx.waitUntil) ctx.waitUntil(bumpLinkHit(env, code));
    // The path letter picks the output format (m = Mihomo / clash,
    // s = sing-box, g = Surge, l = Loon, q = Quantumult X,
    // v = V2Ray). /c/ is the adaptive link: it serves the format
    // the fetching client identifies as (User-Agent), falling back
    // to the format the link was created with.
    let want = fmt[sm[1]];
    if (!want) {
      want = detectClientFormat(request) || rec.target || "";
    }
    if (rec.kind === "chain") {
      STAGE.cur = "start";
      try {
        const sink = newUiSink();
        const [body, ctype] = await buildChainFor(
          want, rec.entry, rec.exit, origin,
          { ...convOpts, xhttpPacket: !!rec.xpacket }, sink);
        return send(body, { ctype, name: rec.name, userinfo: userinfoFromSink(sink, rec.traffic, rec.used, rec.expire) });
      } catch (e) {
        return send(`chain generate failed at ${STAGE.cur}: ${errMsg(e)}`,
          { status: 502 });
      }
    }
    const target = want;
    const items = rec.url || "";
    if (ALL_TARGETS.has(target) && items) {
      try {
        const sink = newUiSink();
        const [body, ctype] = await buildConfig(target, items, origin,
          { ...convOpts, xhttpPacket: !!rec.xpacket }, sink);
        return send(body, { ctype, name: rec.name, userinfo: userinfoFromSink(sink, rec.traffic, rec.used, rec.expire) });
      } catch (e) {
        return send(`convert failed: ${errMsg(e)}`, { status: 502 });
      }
    }
    const q = new URLSearchParams({ target, url: items }).toString();
    return proxyToConverter(env, "/sub?" + q, BROWSER_UA, rec.name, userinfoFromSink(null, rec.traffic, rec.used, rec.expire));
  }

  if (path === "/logo.svg") {
    return send(LOGO_SVG, { ctype: "image/svg+xml" });
  }
  if (path === "/version") {
    return send("subscription-converter cf-worker " + VERSION);
  }
  if (path === "/sub") {
    const target = url.searchParams.get("target") || "";
    const items = url.searchParams.get("url") || "";
    const subName = cleanSubName(url.searchParams.get("name"));
    const subTraffic = cleanTraffic(url.searchParams.get("traffic"));
    const subUsed = cleanTraffic(url.searchParams.get("used"));
    const subExpire = cleanExpire(url.searchParams.get("expire"));
    const subPacket = url.searchParams.get("xhttp_packet") === "1";
    if (ALL_TARGETS.has(target) && items) {
      try {
        const sink = newUiSink();
        const [body, ctype] = await buildConfig(target, items, origin,
          { ...convOpts, xhttpPacket: subPacket }, sink);
        return send(body, { ctype, name: subName, userinfo: userinfoFromSink(sink, subTraffic, subUsed, subExpire) });
      } catch (e) {
        return send(`convert failed: ${errMsg(e)}`, { status: 502 });
      }
    }
    return proxyToConverter(env, path + url.search,
      request.headers.get("User-Agent") || BROWSER_UA, subName, userinfoFromSink(null, subTraffic, subUsed, subExpire));
  }
  if (path === "/conv") {
    const target = url.searchParams.get("target") || "";
    const items = url.searchParams.get("url") || "";
    const subName = cleanSubName(url.searchParams.get("name"));
    const subTraffic = cleanTraffic(url.searchParams.get("traffic"));
    const subUsed = cleanTraffic(url.searchParams.get("used"));
    const subExpire = cleanExpire(url.searchParams.get("expire"));
    const subPacket = url.searchParams.get("xhttp_packet") === "1";
    if (!ALL_TARGETS.has(target) || !items) {
      return send("bad request", { status: 400 });
    }
    try {
      const sink = newUiSink();
      const [body, ctype] = await buildConfig(target, items, origin,
        { ...convOpts, xhttpPacket: subPacket }, sink);
      return send(body, { ctype, name: subName, userinfo: userinfoFromSink(sink, subTraffic, subUsed, subExpire) });
    } catch (e) {
      return send(`convert failed: ${errMsg(e)}`, { status: 502 });
    }
  }
  if (path === "/chain") {
    const target = url.searchParams.get("target") || "";
    const entry = url.searchParams.get("entry") || "";
    const exit_ = url.searchParams.get("exit") || "";
    const subName = cleanSubName(url.searchParams.get("name"));
    const subTraffic = cleanTraffic(url.searchParams.get("traffic"));
    const subUsed = cleanTraffic(url.searchParams.get("used"));
    const subExpire = cleanExpire(url.searchParams.get("expire"));
    const subPacket = url.searchParams.get("xhttp_packet") === "1";
    if (!ALL_TARGETS.has(target) || !entry || !exit_) {
      return send(
        "bad request: need target=clash|singbox|v2ray|surge|loon|quanx, entry, exit",
        { status: 400 });
    }
    STAGE.cur = "start";
    try {
      const sink = newUiSink();
      const [body, ctype] = await buildChainFor(target, entry, exit_,
        origin, { ...convOpts, xhttpPacket: subPacket }, sink);
      return send(body, { ctype, name: subName, userinfo: userinfoFromSink(sink, subTraffic, subUsed, subExpire) });
    } catch (e) {
      return send(`chain generate failed at ${STAGE.cur}: ${errMsg(e)}`,
        { status: 502 });
    }
  }
  return send("not found", { status: 404 });
}

export default {
  fetch: (request, env, ctx) => handleFetch(request, env, ctx),
  async scheduled(event, env, ctx) {
    // Chain refresh slices through the last origin a request used;
    // without one, the first slice still runs and the next page
    // visit resumes the run.
    let origin = null;
    try { origin = await env.KV.get("meta:origin"); } catch {}
    ctx.waitUntil(refreshToCompletion(env, origin));
  },
};
