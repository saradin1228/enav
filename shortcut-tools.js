/*!
 * ENavigation 捷径增强（不改动 CDN 主程序包）
 * ------------------------------------------------------------
 * 1. 添加捷径时根据站点链接自动填写捷径名称（常见站点内置中文名，其余取域名）；
 * 2. 隐藏「添加/编辑捷径」弹窗里对普通用户无意义的 ID 输入框；
 * 3. 支持为每个捷径自定义图标（图片链接 / 上传本地图片，自动压缩为 64px），
 *    按「链接 + 名称」独立保存在本机浏览器 localStorage（enavCustomIcons），同域名不同捷径互不影响；
 * 4. 自定义搜索引擎支持多个（名称 / 地址 / 图标），增删改并即时启用；未自定义图标时自动用网站 favicon；
 * 5. 搜索引擎下拉列表支持删除不需要的内置引擎（悬停显示 ×，可一键恢复）；
 * 6. 搜索引擎列表（自定义引擎含图标、已删除的内置引擎）随云同步备份与恢复；
 * 7. 隐藏设置面板里因固定主题/布局而失效的选项（主题与壁纸、时间、自动收缩）。
 */
(function () {
  "use strict";
  if (window.__enavShortcutToolsInstalled) return;
  window.__enavShortcutToolsInstalled = true;

  var ENGINE_ICON_KEY = "enavCustomEngineIcon";
  var ICON_MAP_KEY = "enavCustomIcons";
  var HIDDEN_ENGINES_KEY = "enavHiddenEngines";

  var SHORTCUT_TITLES = ["添加捷径", "编辑捷径", "新增捷徑", "編輯捷徑", "Add shortcut", "Edit shortcut"];
  var ID_LABELS = ["ID", "id"];
  var NAME_LABELS = ["捷径名称", "捷徑名稱", "Shortcut name"];
  var URL_LABELS = ["站点链接", "站點連結", "URL"];
  var CANCEL_TEXTS = ["取消", "Cancel"];
  var CUSTOM_ONLY_LABELS = ["自定义", "自訂", "Custom"];
  var CUSTOM_CONFIG_LABELS = ["自定义配置", "自訂配置", "Custom settings", "Custom config"];

  var SITE_NAMES = {
    "baidu.com": "百度", "pan.baidu.com": "百度网盘", "tieba.baidu.com": "百度贴吧", "fanyi.baidu.com": "百度翻译",
    "map.baidu.com": "百度地图", "baike.baidu.com": "百度百科", "zhidao.baidu.com": "百度知道", "translate.baidu.com": "百度翻译",
    "google.com": "Google", "mail.google.com": "Gmail", "drive.google.com": "Google Drive", "docs.google.com": "Google 文档",
    "translate.google.com": "Google 翻译", "gemini.google.com": "Gemini", "youtube.com": "YouTube", "youtu.be": "YouTube",
    "bing.com": "必应", "zhihu.com": "知乎", "github.com": "GitHub", "gist.github.com": "GitHub Gist",
    "raw.githubusercontent.com": "GitHub Raw", "github.io": "GitHub Pages",
    "bilibili.com": "哔哩哔哩", "b23.tv": "哔哩哔哩", "taobao.com": "淘宝", "tmall.com": "天猫", "jd.com": "京东",
    "qq.com": "腾讯", "mail.qq.com": "QQ邮箱", "docs.qq.com": "腾讯文档", "v.qq.com": "腾讯视频", "weixin.qq.com": "微信",
    "mp.weixin.qq.com": "微信公众号", "weibo.com": "微博", "weibo.cn": "微博", "douyin.com": "抖音",
    "xiaohongshu.com": "小红书", "xhslink.com": "小红书", "douban.com": "豆瓣", "163.com": "网易",
    "mail.163.com": "网易邮箱", "music.163.com": "网易云音乐", "126.com": "网易邮箱", "sohu.com": "搜狐",
    "sina.com.cn": "新浪", "iqiyi.com": "爱奇艺", "youku.com": "优酷", "mgtv.com": "芒果TV",
    "tencent.com": "腾讯", "cloud.tencent.com": "腾讯云", "aliyun.com": "阿里云", "alibaba.com": "阿里巴巴",
    "1688.com": "1688", "alipay.com": "支付宝", "ant.design": "Ant Design", "feishu.cn": "飞书",
    "larksuite.com": "飞书", "dingtalk.com": "钉钉", "wps.cn": "WPS", "kdocs.cn": "金山文档",
    "yuque.com": "语雀", "notion.so": "Notion", "notion.site": "Notion", "figma.com": "Figma", "canva.com": "Canva",
    "openai.com": "OpenAI", "chatgpt.com": "ChatGPT", "chat.openai.com": "ChatGPT", "claude.ai": "Claude",
    "deepseek.com": "DeepSeek", "chat.deepseek.com": "DeepSeek", "doubao.com": "豆包", "kimi.com": "Kimi",
    "kimi.moonshot.cn": "Kimi", "moonshot.cn": "Kimi", "trae.ai": "Trae", "trae.com.cn": "Trae", "cursor.com": "Cursor",
    "workbuddy.cn": "WorkBuddy", "gitee.com": "Gitee", "gitlab.com": "GitLab", "csdn.net": "CSDN",
    "juejin.cn": "稀土掘金", "cnblogs.com": "博客园", "segmentfault.com": "SegmentFault", "stackoverflow.com": "Stack Overflow",
    "npmjs.com": "npm", "pypi.org": "PyPI", "docker.com": "Docker", "hub.docker.com": "Docker Hub",
    "vercel.com": "Vercel", "netlify.com": "Netlify", "cloudflare.com": "Cloudflare", "aws.amazon.com": "AWS",
    "azure.com": "Azure", "microsoft.com": "微软", "office.com": "Microsoft 365", "apple.com": "Apple", "icloud.com": "iCloud",
    "x.com": "X", "twitter.com": "X", "facebook.com": "Facebook", "instagram.com": "Instagram", "reddit.com": "Reddit",
    "wikipedia.org": "维基百科", "zh.wikipedia.org": "维基百科", "youdao.com": "有道", "dict.youdao.com": "有道词典",
    "12306.cn": "铁路12306", "amap.com": "高德地图", "pinduoduo.com": "拼多多", "meituan.com": "美团",
    "dianping.com": "大众点评", "ctrip.com": "携程", "ele.me": "饿了么", "jianshu.com": "简书", "sspai.com": "少数派",
    "ithome.com": "IT之家", "36kr.com": "36氪", "hupu.com": "虎扑", "pixiv.net": "Pixiv", "acfun.cn": "AcFun",
    "twitch.tv": "Twitch", "netflix.com": "Netflix", "spotify.com": "Spotify", "steampowered.com": "Steam",
    "store.steampowered.com": "Steam", "epicgames.com": "Epic Games", "blizzard.com": "暴雪", "mi.com": "小米",
    "huawei.com": "华为", "oppo.com": "OPPO", "vivo.com": "vivo", "samsung.com": "三星", "lenovo.com": "联想",
    "dell.com": "戴尔", "hp.com": "惠普", "intel.com": "Intel", "amd.com": "AMD", "nvidia.com": "NVIDIA",
    "ctyun.cn": "天翼云", "189.cn": "中国电信", "10086.cn": "中国移动", "10010.com": "中国联通", "kuaishou.com": "快手",
    "toutiao.com": "今日头条", "bytedance.com": "字节跳动", "zhipuai.cn": "智谱AI", "bigmodel.cn": "智谱AI",
    "minimax.io": "MiniMax", "qwen.ai": "通义千问", "tongyi.aliyun.com": "通义千问", "yiyan.baidu.com": "文心一言",
    "hailuoai.com": "海螺AI", "jianying.com": "剪映", "capcut.com": "CapCut", "xunlei.com": "迅雷", "so.com": "360搜索",
    "360.cn": "360", "sogou.com": "搜狗", "sm.cn": "神马搜索", "hao123.com": "hao123", "2345.com": "2345",
    "search.yahoo.com": "雅虎搜索", "yahoo.com": "雅虎", "search.yahoo.co.jp": "雅虎日本", "yahoo.co.jp": "雅虎日本",
    "duckduckgo.com": "DuckDuckGo", "search.brave.com": "Brave Search", "startpage.com": "Startpage",
    "ecosia.org": "Ecosia", "yandex.com": "Yandex", "yandex.ru": "Yandex", "search.naver.com": "Naver",
    "www.google.com": "Google", "www.bing.com": "必应", "www.baidu.com": "百度", "www.so.com": "360搜索",
    "www.sogou.com": "搜狗", "search.marginalia.nu": "Marginalia"
  };

  var CSS = [
    ".enav-hidden-field,.enav-hidden-setting{display:none !important}",
    ".enav-icon-form-item{display:grid !important;grid-template-columns:1fr !important;margin:0 0 6px !important}",
    ".enav-icon-form-item > .n-form-item-label{display:flex;align-items:center;gap:5px;width:auto;height:auto;padding:0 0 6px 2px;font-size:14px;line-height:1.6;color:inherit}",
    ".enav-icon-form-item > .n-form-item-blank{display:flex;flex-direction:column;align-items:stretch;width:100%;min-width:0}",
    ".enav-icon-row{display:flex;align-items:center;gap:8px;width:100%}",
    ".enav-icon-preview{width:36px;height:36px;flex:none;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;border-radius:8px;border:1px solid rgba(160,180,220,.32);background:rgba(15,22,36,.45);color:#93a3bd;font-size:11px;box-sizing:border-box}",
    ".enav-icon-preview img{width:100%;height:100%;object-fit:contain;display:block}",
    ".enav-icon-preview .enav-icon-ph[hidden],.enav-icon-preview img[hidden]{display:none !important}",
    ".enav-icon-input{flex:1;min-width:110px;height:34px;padding:0 10px;border-radius:6px;border:1px solid rgba(160,180,220,.32);background:rgba(15,22,36,.45);color:#eef3fb;font-size:13px;line-height:34px;outline:none;box-sizing:border-box;transition:border-color .15s,box-shadow .15s}",
    ".enav-icon-input::placeholder{color:#93a3bd}",
    ".enav-icon-input:focus{border-color:rgba(150,180,240,.85);box-shadow:0 0 0 2px rgba(90,130,220,.22)}",
    ".enav-icon-btn{cursor:pointer;height:34px;padding:0 11px;border-radius:6px;border:1px solid rgba(160,180,220,.34);background:rgba(44,58,84,.78);color:#e2ebf9;font-size:12px;line-height:32px;white-space:nowrap;box-sizing:border-box;transition:background-color .15s}",
    ".enav-icon-btn:hover{background:rgba(66,86,122,.92)}",
    ".enav-icon-btn:active{transform:scale(.98)}",
    ".enav-icon-optional{font-size:12px;font-weight:400;opacity:.55}",
    ".enav-icon-hint{margin-top:6px;font-size:12px;line-height:1.5;color:#93a3bd}",
    ".enav-custom-icon{object-fit:contain !important;border-radius:7px !important}",
    ".enav-engine-icon{width:1em;height:1em;object-fit:contain;display:inline-block;border-radius:3px;vertical-align:middle}",
    "#main .search-input .engine > .enav-engine-icon{width:20px;height:20px}",
    ".engine > .enav-engine-icon{flex:none;margin-right:6px}",
    ".engine.enav-engine-manageable{position:relative}",
    ".enav-engine-del{position:absolute;top:2px;right:2px;width:18px;height:18px;padding:0;margin:0;border:none;border-radius:50%;background:rgba(120,60,70,.85);color:#fff;font-size:13px;line-height:18px;text-align:center;cursor:pointer;opacity:0;transition:opacity .12s;z-index:3;box-shadow:0 1px 4px rgba(0,0,0,.35)}",
    ".all-engine:hover .enav-engine-del{opacity:.5}",
    ".engine.enav-engine-manageable:hover .enav-engine-del,.enav-engine-del:focus{opacity:1}",
    ".enav-engine-del:hover{background:rgba(200,60,70,.95);opacity:1}",
    ".enav-engine-restore{margin-top:10px;padding:6px 8px;border-radius:6px;border:1px dashed rgba(160,180,220,.35);color:#b9c7e0;font-size:12px;line-height:1.5;text-align:center;cursor:pointer;user-select:none}",
    ".enav-engine-restore:hover{background:rgba(80,100,140,.28);color:#eef3fb}",
    "@media (hover:none){.enav-engine-del{opacity:.7}}",
    /* 我的搜索引擎（多自定义引擎） */
    ".enav-ce-section{margin-top:2px}",
    ".all-engine.enav-ce-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:0 10px 10px !important;width:100%;box-sizing:border-box}",
    "@media (max-width:798px){.all-engine.enav-ce-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}",
    "@media (max-width:580px){.all-engine.enav-ce-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}",
    ".enav-ce-head{display:flex;align-items:center;justify-content:space-between;padding:2px 16px 8px;font-size:12px;color:#9fb0cc;letter-spacing:.5px}",
    ".enav-ce-manage-link{cursor:pointer;color:#a9c1f0;font-size:12px;border:none;background:none;padding:2px 4px}",
    ".enav-ce-manage-link:hover{color:#fff;text-decoration:underline}",
    ".engine.enav-ce-item .enav-ce-icon{width:20px;height:20px;flex:0 0 auto;margin-right:12px;border-radius:4px;object-fit:contain}",
    ".engine.enav-ce-item .enav-ce-edit,.engine.enav-ce-item .enav-ce-del{position:absolute;top:2px;width:18px;height:18px;padding:0;margin:0;border:none;border-radius:50%;color:#fff;font-size:12px;line-height:18px;text-align:center;cursor:pointer;opacity:0;transition:opacity .12s;z-index:3;box-shadow:0 1px 4px rgba(0,0,0,.35)}",
    ".engine.enav-ce-item .enav-ce-edit{right:23px;background:rgba(70,100,150,.9)}",
    ".engine.enav-ce-item .enav-ce-del{right:2px;background:rgba(120,60,70,.9)}",
    ".all-engine.enav-ce-grid:hover .enav-ce-edit,.all-engine.enav-ce-grid:hover .enav-ce-del{opacity:.6}",
    ".engine.enav-ce-item:hover .enav-ce-edit,.engine.enav-ce-item:hover .enav-ce-del{opacity:1}",
    "@media (hover:none){.engine.enav-ce-item .enav-ce-edit,.engine.enav-ce-item .enav-ce-del{opacity:.65}}",
    /* 自定义引擎管理弹窗 */
    ".enav-mgr-mask{position:fixed;inset:0;z-index:4000;display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;background:rgba(5,8,16,.58);backdrop-filter:blur(4px)}",
    ".enav-mgr-dialog{width:min(760px,94vw);max-height:88vh;overflow:auto;border-radius:16px;border:1px solid rgba(160,180,220,.28);background:rgba(22,30,49,.97);color:#eef3fb;box-shadow:0 18px 60px rgba(0,0,0,.5);padding:18px 20px 20px;box-sizing:border-box;font-size:14px;text-align:left}",
    ".enav-mgr-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}",
    ".enav-mgr-title{font-size:17px;font-weight:600}",
    ".enav-mgr-close{width:30px;height:30px;border:none;border-radius:8px;background:rgba(44,58,84,.8);color:#dbe7ff;font-size:18px;line-height:30px;cursor:pointer;padding:0}",
    ".enav-mgr-close:hover{background:rgba(70,92,132,.95)}",
    ".enav-mgr-list{display:flex;flex-direction:column;gap:8px;margin-bottom:14px;max-height:228px;overflow:auto}",
    ".enav-mgr-empty{padding:14px 12px;border-radius:10px;border:1px dashed rgba(160,180,220,.28);color:#93a3bd;font-size:13px;text-align:center}",
    ".enav-mgr-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(44,58,84,.48);border:1px solid rgba(160,180,220,.18);cursor:pointer}",
    ".enav-mgr-row:hover{border-color:rgba(160,180,220,.4)}",
    ".enav-mgr-row.on{border-color:rgba(130,170,250,.7);background:rgba(60,84,130,.55)}",
    ".enav-mgr-row > img{width:24px;height:24px;border-radius:5px;object-fit:contain;flex:none}",
    ".enav-mgr-info{flex:1;min-width:0}",
    ".enav-mgr-rname{font-size:14px;font-weight:600;display:flex;align-items:center;gap:6px}",
    ".enav-mgr-rurl{font-size:12px;color:#9fb0cc;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
    ".enav-mgr-badge{font-size:11px;font-weight:400;padding:1px 6px;border-radius:999px;background:rgba(120,160,240,.34);color:#dbe7ff}",
    ".enav-mgr-badge.editing{background:rgba(240,190,110,.28);color:#ffe6bd}",
    ".enav-mgr-btn{cursor:pointer;height:30px;padding:0 12px;border-radius:7px;border:1px solid rgba(160,180,220,.34);background:rgba(44,58,84,.82);color:#e2ebf9;font-size:12px;white-space:nowrap;box-sizing:border-box}",
    ".enav-mgr-btn:hover{background:rgba(66,86,122,.95)}",
    ".enav-mgr-btn.primary{background:linear-gradient(135deg,#4a63d8,#7b5be6);border-color:transparent;color:#fff;height:34px;padding:0 18px;font-size:13px}",
    ".enav-mgr-btn.primary:hover{filter:brightness(1.1)}",
    ".enav-mgr-btn.danger:hover{background:rgba(150,60,72,.85)}",
    ".enav-mgr-section{margin-top:4px;padding-top:14px;border-top:1px dashed rgba(160,180,220,.25)}",
    ".enav-mgr-formtitle{font-size:14px;font-weight:600;margin-bottom:8px}",
    ".enav-mgr-presets{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}",
    ".enav-mgr-chip{cursor:pointer;height:26px;padding:0 10px;border-radius:999px;border:1px solid rgba(160,180,220,.3);background:rgba(44,58,84,.55);color:#cfdcf2;font-size:12px;line-height:24px}",
    ".enav-mgr-chip:hover{background:rgba(80,104,150,.85);color:#fff}",
    ".enav-mgr-field{margin-bottom:10px}",
    ".enav-mgr-field > label{display:block;font-size:12px;color:#b9c7e0;margin-bottom:5px}",
    ".enav-mgr-field input{width:100%;height:36px;padding:0 10px;border-radius:8px;border:1px solid rgba(160,180,220,.32);background:rgba(12,18,32,.6);color:#eef3fb;font-size:13px;outline:none;box-sizing:border-box;line-height:34px}",
    ".enav-mgr-field input::placeholder{color:#7f8ea9}",
    ".enav-mgr-field input:focus{border-color:rgba(150,180,240,.85);box-shadow:0 0 0 2px rgba(90,130,220,.22)}",
    ".enav-mgr-hint{font-size:12px;color:#93a3bd;line-height:1.5;margin-top:5px}",
    ".enav-mgr-hint.enav-mgr-warn{color:#ffcf8a}",
    ".enav-mgr-icon-slot .enav-icon-form-item{margin-bottom:8px !important}",
    ".enav-mgr-error{color:#ff9a9a;font-size:12px;min-height:16px;margin-top:2px}",
    ".enav-mgr-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:8px}"
  ].join("\n");

  function injectCss() {
    if (document.getElementById("enav-shortcut-tools-style")) return;
    var st = document.createElement("style");
    st.id = "enav-shortcut-tools-style";
    st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---------------- 基础工具 ---------------- */

  function toast(type, msg, dur) {
    try {
      if (window.$message && typeof window.$message[type] === "function") {
        window.$message[type](msg, { duration: dur || 3000 });
        return;
      }
    } catch (e) {}
    try { console.log("[enav-tools] " + msg); } catch (e) {}
  }

  function getPinia() {
    try {
      var app = document.getElementById("app").__vue_app__;
      var gp = app && app.config && app.config.globalProperties;
      return gp && gp.$pinia ? gp.$pinia : null;
    } catch (e) { return null; }
  }

  function getSiteStore() {
    try {
      var p = getPinia();
      return p ? p._s.get("siteData") : null;
    } catch (e) { return null; }
  }

  function allShortcuts() {
    var store = getSiteStore();
    var out = [];
    if (!store || !Array.isArray(store.shortcutData)) return out;
    for (var i = 0; i < store.shortcutData.length; i++) {
      var g = store.shortcutData[i];
      if (!g || !Array.isArray(g.shortcuts)) continue;
      for (var j = 0; j < g.shortcuts.length; j++) {
        if (g.shortcuts[j]) out.push(g.shortcuts[j]);
      }
    }
    return out;
  }

  function normalizeUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (u.indexOf("//") === 0) u = "https:" + u;
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = "https://" + u;
    return u;
  }

  function parseUrl(u) {
    try { return new URL(normalizeUrl(u)); } catch (e) { return null; }
  }

  function normHostKey(host) {
    return String(host || "").toLowerCase().replace(/\.$/, "").replace(/^www\./, "");
  }

  function hostFromUrl(u) {
    var p = parseUrl(u);
    return p ? p.host.toLowerCase() : "";
  }

  function hostFromSrc(src) {
    if (!src || typeof src !== "string") return "";
    var m = /^https?:\/\/favicon\.im\/([^/?#]+)/i.exec(src);
    if (m) { try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); } }
    m = /^https?:\/\/ico\.kucat\.cn\/[^?#]*\?url=([^&#]+)/i.exec(src);
    if (m) { return hostFromUrl(m[1]); }
    m = /^https?:\/\/api\.xinac\.net\/icon\/\?url=([^&#]+)/i.exec(src);
    if (m) { return normHostKey(decodeURIComponent(m[1])); }
    m = /^https?:\/\/icons\.duckduckgo\.com\/ip3\/([^/?#]+)\.ico/i.exec(src);
    if (m) { return m[1].toLowerCase(); }
    if (/^https?:\/\//i.test(src)) {
      try {
        var pu = new URL(src);
        if (/\.ico$/i.test(pu.pathname) || /favicon/i.test(pu.pathname) || pu.pathname === "/") {
          return pu.host.toLowerCase();
        }
      } catch (e) {}
    }
    return "";
  }

  function hostMatches(hostA, urlStr) {
    var hb = hostFromUrl(urlStr);
    if (!hostA || !hb) return false;
    if (hostA === hb) return true;
    return normHostKey(hostA) === normHostKey(hb);
  }

  function getIconMap() {
    try {
      var m = JSON.parse(localStorage.getItem(ICON_MAP_KEY) || "{}");
      return m && typeof m === "object" && !Array.isArray(m) ? m : {};
    } catch (e) { return {}; }
  }

  function saveIconMap(map) {
    try {
      var keys = Object.keys(map || {});
      if (!keys.length) localStorage.removeItem(ICON_MAP_KEY);
      else localStorage.setItem(ICON_MAP_KEY, JSON.stringify(map));
      return true;
    } catch (e) {
      toast("error", "图标保存失败：浏览器存储空间不足，请改小图片或减少自定义图标");
      return false;
    }
  }

  function hostKeyOf(urlOrHost) {
    var h = String(urlOrHost || "");
    if (/^https?:\/\//i.test(h)) h = hostFromUrl(h);
    return normHostKey(h);
  }

  // 捷径图标按「链接 + 名称」独立保存：同域名的不同捷径互不影响，移动分组后仍保留
  var SC_ICON_PREFIX = "sc\u0001";

  function keyUrl(url) {
    var u = normalizeUrl(url);
    if (!u) return "";
    try {
      var p = new URL(u);
      var path = p.pathname.replace(/\/+$/, "");
      return p.protocol + "//" + p.host.toLowerCase() + path + p.search + p.hash;
    } catch (e) {
      return u.replace(/\/+$/, "");
    }
  }

  function shortcutIconKey(url, name) {
    var u = keyUrl(url);
    if (!u) return "";
    return SC_ICON_PREFIX + u + "\u0002" + String(name || "").trim();
  }

  // 在数据里找到某条捷径：优先链接+名称精确匹配；链接唯一时容忍名称略有差异
  function findShortcutForIcon(url, name) {
    var store = getSiteStore();
    var target = keyUrl(url);
    if (!store || !Array.isArray(store.shortcutData) || !target) return null;
    var nm = String(name || "").trim();
    var hits = [];
    for (var i = 0; i < store.shortcutData.length; i++) {
      var g = store.shortcutData[i];
      if (!g || !Array.isArray(g.shortcuts)) continue;
      for (var j = 0; j < g.shortcuts.length; j++) {
        var sc = g.shortcuts[j];
        if (!sc) continue;
        if (keyUrl(sc.url) !== target) continue;
        if (nm && String(sc.name || "").trim() === nm) return sc;
        hits.push(sc);
      }
    }
    return hits.length === 1 ? hits[0] : null;
  }

  function findIconFor(url, name) {
    var sc = findShortcutForIcon(url, name);
    if (!sc) return "";
    var k = shortcutIconKey(sc.url, sc.name);
    return k ? (getIconMap()[k] || "") : "";
  }

  function deriveName(url) {
    var p = parseUrl(url);
    if (!p) return "";
    var host = p.hostname.toLowerCase().replace(/\.$/, "");
    if (!host) return "";
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.indexOf(":") >= 0) return host;
    var bare = host.replace(/^www\./, "");
    if (SITE_NAMES[bare]) return SITE_NAMES[bare];
    if (SITE_NAMES[host]) return SITE_NAMES[host];
    // 尝试逐级匹配父域名（如 a.b.example.com -> example.com）
    var parts = bare.split(".");
    for (var i = 1; i < parts.length - 1; i++) {
      var parent = parts.slice(i).join(".");
      if (SITE_NAMES[parent]) return SITE_NAMES[parent];
    }
    if (parts.length === 1) return parts[0];
    // 取主域名
    var multiSuffix = /^(com|net|org|gov|edu|co|ac|or|ne|go)\.[a-z]{2}$/;
    var label;
    if (parts.length >= 3 && multiSuffix.test(parts.slice(-2).join("."))) {
      label = parts[parts.length - 3];
    } else {
      label = parts[parts.length - 2];
    }
    if (!label || /^xn--/i.test(label)) return bare;
    if (/^[a-z0-9-]+$/i.test(label)) {
      label = label.replace(/[-_]+/g, " ");
      label = label.replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); });
    }
    return label;
  }

  /* ---------------- 模态框与表单工具 ---------------- */

  function isModalOpen(el) {
    if (!el || !el.isConnected) return false;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || parseFloat(cs.opacity) === 0) return false;
    var wrap = el.closest(".n-modal-container, .n-modal-body-wrapper");
    if (wrap) {
      var wcs = window.getComputedStyle(wrap);
      if (wcs.display === "none" || wcs.visibility === "hidden" || parseFloat(wcs.opacity) === 0) return false;
    }
    return true;
  }

  function getOpenModal() {
    var modals = document.querySelectorAll(".n-modal");
    for (var i = modals.length - 1; i >= 0; i--) {
      var m = modals[i];
      if (!isModalOpen(m)) continue;
      var head = m.querySelector(".n-card-header__main");
      var title = head ? String(head.textContent || "").trim() : "";
      if (SHORTCUT_TITLES.indexOf(title) >= 0) return { el: m, type: "shortcut", title: title };
    }
    return null;
  }

  function formItemByLabels(modal, labels) {
    var items = modal.querySelectorAll(".n-form-item");
    for (var i = 0; i < items.length; i++) {
      var lab = items[i].querySelector(".n-form-item-label__text");
      var txt = lab ? String(lab.textContent || "").trim() : "";
      if (!txt) continue;
      for (var j = 0; j < labels.length; j++) {
        if (txt.toLowerCase() === labels[j].toLowerCase()) return items[i];
      }
    }
    return null;
  }

  function inputOf(item) {
    if (!item) return null;
    return item.querySelector("input:not([type=file]):not([type=checkbox]):not([type=radio])");
  }

  function setNativeValue(input, val) {
    try {
      var proto = input.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      var setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      setter.call(input, val);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } catch (e) {
      try { input.value = val; } catch (e2) {}
    }
  }

  function isCancelText(txt) {
    txt = String(txt || "").trim();
    for (var i = 0; i < CANCEL_TEXTS.length; i++) {
      if (txt.toLowerCase() === CANCEL_TEXTS[i].toLowerCase()) return true;
    }
    return false;
  }

  /* ---------------- 图标输入控件 ---------------- */

  function buildIconField(kind) {
    var wrap = document.createElement("div");
    wrap.className = "n-form-item n-form-item--medium-size n-form-item--top-labelled enav-icon-form-item";
    wrap.setAttribute("data-kind", kind);
    var labelText = kind === "engine" ? "自定义图标" : "捷径图标";
    var placeholder = kind === "engine"
      ? "图片链接（留空自动使用网站图标）"
      : "图片链接（留空使用网站默认图标）";
    wrap.dataset.ph = placeholder;
    wrap.innerHTML =
      '<label class="n-form-item-label"><span class="n-form-item-label__text">' +
      labelText +
      '</span><span class="enav-icon-optional">可选</span></label>' +
      '<div class="n-form-item-blank"><div class="enav-icon-row">' +
      '<span class="enav-icon-preview"><span class="enav-icon-ph">默认</span><img alt="" hidden></span>' +
      '<input type="text" class="enav-icon-input" placeholder="' + placeholder + '" spellcheck="false" autocomplete="off">' +
      '<button type="button" class="enav-icon-btn enav-icon-upload">上传图片</button>' +
      '<button type="button" class="enav-icon-btn enav-icon-clear">清除</button>' +
      '<input type="file" class="enav-icon-file" accept="image/*" hidden>' +
      '</div><div class="enav-icon-hint">' +
      (kind === "engine"
        ? "留空时自动使用该搜索引擎网站的默认图标；也可粘贴图片地址或上传本地图片（压缩到 64px 内，保存在本机浏览器）"
        : "可粘贴图片地址，或上传本地图片（自动压缩到 64px 内，保存在当前浏览器）") +
      "</div>" +
      "</div>";
    return wrap;
  }

  function iconInputs(field) {
    return {
      input: field.querySelector(".enav-icon-input"),
      preview: field.querySelector(".enav-icon-preview"),
      img: field.querySelector(".enav-icon-preview img"),
      ph: field.querySelector(".enav-icon-ph"),
      upload: field.querySelector(".enav-icon-upload"),
      clear: field.querySelector(".enav-icon-clear"),
      file: field.querySelector(".enav-icon-file")
    };
  }

  // 图片以 dataURL 形式保存时，输入框只显示提示文案，避免一长串 base64 占满输入框
  function fieldIconValue(field) {
    if (!field) return "";
    if (field.__enavLocalIcon) return field.__enavLocalIcon;
    var r = iconInputs(field);
    return r.input ? String(r.input.value || "").trim() : "";
  }

  function setFieldIcon(field, val) {
    if (!field) return;
    var r = iconInputs(field);
    val = String(val || "").trim();
    if (val.indexOf("data:") === 0) {
      field.__enavLocalIcon = val;
      r.input.value = "";
      r.input.placeholder = "已上传本地图片（重新上传可更换，或粘贴图片链接）";
    } else {
      field.__enavLocalIcon = "";
      r.input.value = val;
      r.input.placeholder = field.dataset.ph || "图片链接";
    }
    updatePreview(field, val);
  }

  function updatePreview(field, val) {
    var r = iconInputs(field);
    if (!r.img) return;
    val = String(val || "").trim();
    var curSrc = r.img.getAttribute("src") || "";
    if (!val) {
      if (!curSrc && r.img.hidden && r.ph.textContent === "默认") return;
      r.img.hidden = true;
      r.ph.hidden = false;
      r.ph.textContent = "默认";
      try { r.img.removeAttribute("src"); } catch (e) {}
      return;
    }
    if (curSrc === val && !r.img.hidden) return;
    r.img.onload = function () { r.ph.hidden = true; r.img.hidden = false; };
    r.img.onerror = function () { r.img.hidden = true; r.ph.hidden = false; r.ph.textContent = "无法加载"; };
    r.ph.hidden = true;
    r.img.hidden = false;
    r.img.src = val;
  }

  function fileToIcon(file, cb) {
    var fr = new FileReader();
    fr.onerror = function () { cb(null, "读取图片失败"); };
    fr.onload = function () {
      var raw = String(fr.result || "");
      if (!raw) return cb(null, "读取图片失败");
      if (file.type === "image/svg+xml") return cb(raw);
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (!w || !h) return cb(raw);
          var max = 64;
          var scale = Math.min(max / w, max / h);
          if (!isFinite(scale) || scale <= 0) return cb(raw);
          if (scale > 1) scale = Math.max(scale, 1); // 小图放大到 64 内以便高分屏清晰
          var cw = Math.max(1, Math.round(w * scale));
          var ch = Math.max(1, Math.round(h * scale));
          if (cw > max) cw = max;
          if (ch > max) ch = max;
          var canvas = document.createElement("canvas");
          canvas.width = cw;
          canvas.height = ch;
          var ctx = canvas.getContext("2d");
          ctx.imageSmoothingEnabled = true;
          if ("imageSmoothingQuality" in ctx) ctx.imageSmoothingQuality = "high";
          ctx.drawImage(img, 0, 0, cw, ch);
          cb(canvas.toDataURL("image/png"));
        } catch (e) {
          cb(raw);
        }
      };
      img.onerror = function () { cb(null, "无法解析这张图片"); };
      img.src = raw;
    };
    fr.readAsDataURL(file);
  }

  function bindIconField(field, modal, kind) {
    if (field.__enavBound) return;
    field.__enavBound = true;
    var r = iconInputs(field);
    function stateOf() {
      if (kind === "engine") return modal.__enavEngineIconState || (modal.__enavEngineIconState = { dirty: false, auto: "" });
      return modal.__enavIconState || (modal.__enavIconState = { host: null, auto: "" });
    }

    r.input.addEventListener("input", function () {
      // 手动输入链接时放弃之前上传的本地图片
      field.__enavLocalIcon = "";
      r.input.placeholder = field.dataset.ph || "图片链接";
      var st = stateOf();
      st.dirty = true;
      st.auto = "";
      updatePreview(field, r.input.value);
    });
    r.upload.addEventListener("click", function () { r.file.click(); });
    r.file.addEventListener("change", function () {
      var f = r.file.files && r.file.files[0];
      try { r.file.value = ""; } catch (e) {}
      if (!f) return;
      if (!/^image\//i.test(f.type || "")) { toast("error", "请选择图片文件"); return; }
      if (f.size > 10 * 1024 * 1024) { toast("error", "图片太大，请选择 10MB 以内的图片"); return; }
      fileToIcon(f, function (dataUrl, err) {
        if (!dataUrl) { toast("error", err || "图片处理失败"); return; }
        var st = stateOf();
        st.dirty = true;
        st.auto = "";
        setFieldIcon(field, dataUrl);
      });
    });
    r.clear.addEventListener("click", function () {
      var st = stateOf();
      st.dirty = true;
      st.auto = "";
      setFieldIcon(field, "");
    });
  }

  /* ---------------- 捷径弹窗增强 ---------------- */

  function bindPositiveAction(modal, onSaved) {
    var footer = modal.querySelector(".n-card__footer");
    if (!footer || footer.__enavPosBound) return;
    footer.__enavPosBound = true;
    footer.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("button") : null;
      if (!btn) return;
      var txt = String(btn.textContent || "").trim();
      if (isCancelText(txt)) return;
      if (!modal.__enavPending) {
        modal.__enavPending = {};
      }
      modal.__enavPending[onSaved.name] = onSaved.capture();
      var pending = modal.__enavPending[onSaved.name];
      var started = Date.now();
      function poll() {
        if (modal.__enavPending[onSaved.name] !== pending) return; // 再次点击覆盖
        var closed = !isModalOpen(modal);
        if (closed) {
          modal.__enavPending[onSaved.name] = null;
          try { onSaved.commit(pending); } catch (err) {}
          return;
        }
        if (Date.now() - started > 2200) {
          modal.__enavPending[onSaved.name] = null;
          return;
        }
        setTimeout(poll, 100);
      }
      setTimeout(poll, 120);
    }, true);
  }

  var SHORTCUT_EDIT_TITLES = ["编辑捷径", "編輯捷徑", "Edit shortcut"];

  function modalTitle(modal) {
    var head = modal.querySelector(".n-card-header__main");
    return head ? String(head.textContent || "").trim() : "";
  }

  function enhanceShortcutModal(modal) {
    // 1) 隐藏 ID
    var idItem = formItemByLabels(modal, ID_LABELS);
    if (idItem && !idItem.classList.contains("enav-hidden-field")) idItem.classList.add("enav-hidden-field");

    var nameItem = formItemByLabels(modal, NAME_LABELS);
    var urlItem = formItemByLabels(modal, URL_LABELS);
    if (!nameItem || !urlItem) return;
    var nameInput = inputOf(nameItem);
    var urlInput = inputOf(urlItem);
    if (!nameInput || !urlInput) return;

    // 2) 注入图标字段
    var field = modal.querySelector(".enav-icon-form-item");
    if (!field) {
      field = buildIconField("shortcut");
      urlItem.parentNode.insertBefore(field, urlItem.nextSibling);
    }
    var refs = {
      nameInput: nameInput,
      urlInput: urlInput,
      iconField: field,
      iconInput: field.querySelector(".enav-icon-input")
    };
    modal.__enavRefs = refs;
    bindIconField(field, modal, "shortcut");

    function iconState() {
      return modal.__enavIconState || (modal.__enavIconState = { dirty: false, auto: "", sig: "" });
    }

    // 编辑弹窗：记住被编辑捷径的原始图标键，改名/改链接/换图标时把图标一起迁移
    function ensureOrigKey() {
      if (modal.__enavOrigChecked) return;
      var ur = urlInput.value.trim();
      if (!ur) return;
      modal.__enavOrigChecked = true;
      if (SHORTCUT_EDIT_TITLES.indexOf(modalTitle(modal)) < 0) {
        modal.__enavOrigKey = "";
        return;
      }
      var sc = findShortcutForIcon(ur, nameInput.value.trim());
      modal.__enavOrigKey = sc ? shortcutIconKey(sc.url, sc.name) : "";
    }

    // 图标预填：编辑已有捷径时显示它自己的图标；新增时仅当数据里已存在同链接同名的捷径才带出图标
    function prefillIcon() {
      ensureOrigKey();
      var st = iconState();
      var url = urlInput.value.trim();
      var nm = nameInput.value.trim();
      var sig = (modal.__enavOrigKey || "") + "\u0003" + keyUrl(url) + "\u0003" + nm;
      if (st.sig === sig) return;
      st.sig = sig;
      if (st.dirty) return;
      var found = "";
      if (modal.__enavOrigKey) {
        found = getIconMap()[modal.__enavOrigKey] || "";
      } else if (url) {
        found = findIconFor(url, nm);
      }
      setFieldIcon(field, found);
      st.auto = found;
    }

    // 3) URL 输入：自动填名称 & 预填已有图标
    if (!urlInput.__enavAutoBound) {
      urlInput.__enavAutoBound = true;
      var handler = function () {
        var refsNow = modal.__enavRefs;
        if (!refsNow) return;
        var url = refsNow.urlInput.value.trim();
        var current = refsNow.nameInput.value;
        var auto = modal.__enavAutoName || "";
        var derived = deriveName(url);
        if (derived && (!current || current === auto)) {
          if (current !== derived) {
            setNativeValue(refsNow.nameInput, derived.slice(0, 14));
          }
          modal.__enavAutoName = derived.slice(0, 14);
        } else if (!url && current === auto && auto) {
          setNativeValue(refsNow.nameInput, "");
          modal.__enavAutoName = "";
        }
        prefillIcon();
      };
      urlInput.addEventListener("input", handler);
      urlInput.addEventListener("change", handler);
      urlInput.addEventListener("paste", function () { setTimeout(handler, 0); });
    }
    // 首次扫描 / Vue 稍后回填 URL 时同步预填图标
    prefillIcon();

    // 4) 保存后写入图标
    bindPositiveAction(modal, {
      name: "shortcut",
      capture: function () {
        var r = modal.__enavRefs;
        return {
          url: r ? r.urlInput.value.trim() : "",
          name: r ? r.nameInput.value.trim() : "",
          icon: r ? fieldIconValue(r.iconField) : "",
          origKey: modal.__enavOrigKey || ""
        };
      },
      commit: function (p) {
        if (!p || !p.url) return;
        var sc = findShortcutForIcon(p.url, p.name);
        var key = shortcutIconKey(sc ? sc.url : p.url, sc ? sc.name : p.name);
        if (key) commitShortcutIcon(key, p.icon || "", p.origKey || "");
      }
    });
  }

  function commitShortcutIcon(key, icon, origKey) {
    if (!key) return;
    var map = getIconMap();
    var changed = false;
    if (icon) {
      if (map[key] !== icon) { map[key] = icon; changed = true; }
    } else if (Object.prototype.hasOwnProperty.call(map, key)) {
      delete map[key];
      changed = true;
    }
    if (origKey && origKey !== key && Object.prototype.hasOwnProperty.call(map, origKey)) {
      delete map[origKey];
      changed = true;
    }
    if (changed && saveIconMap(map)) schedule();
  }

  /* ---------------- 自定义搜索引擎弹窗增强 ---------------- */

  function getStoredEngineIcon() {
    try { return localStorage.getItem(ENGINE_ICON_KEY) || ""; } catch (e) { return ""; }
  }

  // 当前自定义搜索引擎地址（优先读 setData store，其次读其本地持久化副本）
  function getEngineUrl() {
    try {
      var p = getPinia();
      var st = p ? p._s.get("setData") : null;
      if (st && st.customEngineUrl) return String(st.customEngineUrl).trim();
    } catch (e) {}
    try {
      var raw = JSON.parse(localStorage.getItem("setData") || "null");
      if (raw && raw.customEngineUrl) return String(raw.customEngineUrl).trim();
    } catch (e) {}
    return "";
  }

  function defaultEngineIconFrom(url) {
    var host = hostFromUrl(url);
    if (!host) return "";
    return "https://favicon.im/" + host + "?larger=true";
  }

  /* ---------------- 图标渲染 ---------------- */

  function findGroupByName(name) {
    var store = getSiteStore();
    if (!store || !Array.isArray(store.shortcutData) || !name) return null;
    for (var i = 0; i < store.shortcutData.length; i++) {
      var g = store.shortcutData[i];
      if (g && String(g.name || "").trim() === name) return g;
    }
    return null;
  }

  function tileGroupName(tile) {
    var fv = tile.closest ? tile.closest("#enav-folder-view") : null;
    if (fv) {
      var title = fv.querySelector(".efv-title");
      if (!title) return "";
      var spans = title.querySelectorAll("span");
      for (var i = spans.length - 1; i >= 0; i--) {
        if (spans[i].classList && spans[i].classList.contains("efv-folder-ico")) continue;
        var t = String(spans[i].textContent || "").trim();
        if (t) return t;
      }
      return String(title.textContent || "").trim();
    }
    var sg = tile.closest ? tile.closest(".shortcut-group") : null;
    if (sg) {
      var strong = sg.querySelector(".group-meta strong");
      if (strong) return String(strong.textContent || "").trim();
    }
    return "";
  }

  // 把 DOM 里的捷径卡片对应回数据里的那条捷径（同名捷径也能按分组 / 位置区分）
  function resolveTileShortcut(tile, img) {
    var nameEl = tile.querySelector(".name, .efv-name");
    var name = nameEl ? String(nameEl.textContent || "").trim() : "";
    var srcHost = hostFromSrc(img.getAttribute("src") || img.src || "");
    var grp = findGroupByName(tileGroupName(tile));
    if (grp && Array.isArray(grp.shortcuts) && grp.shortcuts.length) {
      var sc = null;
      var inFolder = !!(tile.closest && tile.closest("#enav-folder-view"));
      if (inFolder && tile.dataset && tile.dataset.idx !== undefined) {
        var idx = parseInt(tile.dataset.idx, 10);
        if (idx >= 0 && grp.shortcuts[idx] && String(grp.shortcuts[idx].name || "").trim() === name) {
          sc = grp.shortcuts[idx];
        }
      } else {
        var grid = tile.parentElement;
        var tiles = [];
        if (grid) {
          for (var i = 0; i < grid.children.length; i++) {
            var ch = grid.children[i];
            if (ch.classList && ch.classList.contains("shortcut-item") && !ch.classList.contains("add-card")) tiles.push(ch);
          }
        }
        var pos = tiles.indexOf(tile);
        if (pos >= 0 && grp.shortcuts[pos] && String(grp.shortcuts[pos].name || "").trim() === name) {
          sc = grp.shortcuts[pos];
        }
      }
      if (sc) return sc;
      // 组内兜底：同名只有一条时直接命中；多条时再看图标主机
      var byName = [];
      for (var k = 0; k < grp.shortcuts.length; k++) {
        var cs = grp.shortcuts[k];
        if (cs && String(cs.name || "").trim() === name) byName.push(cs);
      }
      if (byName.length === 1) return byName[0];
      if (byName.length > 1) {
        for (var m = 0; m < byName.length; m++) {
          if (srcHost && hostMatches(srcHost, byName[m].url)) return byName[m];
        }
      }
    }
    // 全局兜底
    var all = allShortcuts();
    var hit = null;
    for (var a = 0; a < all.length; a++) {
      if (String(all[a].name || "").trim() !== name) continue;
      if (srcHost && hostMatches(srcHost, all[a].url)) return all[a];
      if (!hit) hit = all[a];
    }
    return hit;
  }

  function findIconForDomTile(tile, img) {
    var sc = resolveTileShortcut(tile, img);
    var srcHost = hostFromSrc(img.getAttribute("src") || img.src || "");
    var host = sc ? hostFromUrl(sc.url) : srcHost;
    var icon = "";
    if (sc) {
      var k = shortcutIconKey(sc.url, sc.name);
      if (k) icon = getIconMap()[k] || "";
    }
    return { icon: icon, host: host || srcHost };
  }

  function resetImgToDefault(img, host) {
    delete img.dataset.enavIcon;
    img.classList.remove("enav-custom-icon");
    var h = host || img.dataset.enavHost || "";
    if (h) {
      img.dataset.enavHost = h;
      img.src = "https://favicon.im/" + h + "?larger=true";
    }
  }

  function applyShortcutIcons() {
    var imgs = document.querySelectorAll("#main .shortcut-item .shortcut-icon img, #enav-folder-view .efv-item .efv-icon img, #main .shortcut-icon img");
    for (var i = 0; i < imgs.length; i++) {
      var img = imgs[i];
      if (img.closest && img.closest(".enav-icon-preview")) continue;
      var tile = img.closest(".shortcut-item, .efv-item");
      if (!tile) continue;
      var info = findIconForDomTile(tile, img);
      var icon = info.icon;
      if (info.host && img.dataset.enavHost !== info.host) img.dataset.enavHost = info.host;
      if (icon) {
        if (img.dataset.enavIcon === icon) {
          // 已是目标图标，确保 src 未被 Vue 重渲染覆盖
          if (img.getAttribute("src") !== icon && img.dataset.enavIconFailed !== icon) {
            img.src = icon;
          }
          continue;
        }
        if (img.dataset.enavIconFailed === icon) continue;
        img.dataset.enavIcon = icon;
        img.classList.add("enav-custom-icon");
        img.src = icon;
      } else {
        if (img.dataset.enavIcon) {
          resetImgToDefault(img, info.host || img.dataset.enavHost);
        }
      }
    }
  }

  function applyEngineIconTo(el, icon) {
    if (!el) return;
    var svg = null;
    var kids = el.children;
    for (var i = 0; i < kids.length; i++) {
      if (kids[i].tagName && kids[i].tagName.toLowerCase() === "svg") { svg = kids[i]; break; }
    }
    var img = el.querySelector(":scope > img.enav-engine-icon");
    if (!icon) {
      if (img) img.remove();
      if (svg) svg.style.display = "";
      return;
    }
    if (!svg && !img) return;
    if (!img) {
      img = document.createElement("img");
      img.className = "enav-engine-icon";
      img.alt = "";
      img.onerror = function () {
        img.dataset.enavFailed = icon;
        img.style.display = "none";
        if (svg) svg.style.display = "";
      };
      img.onload = function () {
        img.style.display = "";
        if (svg) svg.style.display = "none";
      };
      el.insertBefore(img, el.firstChild);
    }
    if (img.getAttribute("src") !== icon) img.src = icon;
    if (img.complete && img.naturalWidth > 0) {
      img.style.display = "";
      if (svg) svg.style.display = "none";
    } else if (img.dataset.enavFailed === icon) {
      img.style.display = "none";
      if (svg) svg.style.display = "";
    }
  }

  function isCustomUse(svg) {
    if (!svg) return false;
    var use = svg.querySelector("use");
    if (!use) return false;
    var href = use.getAttribute("href") || use.getAttribute("xlink:href") || "";
    return /#icon-custom$/i.test(href) || /icon-custom/.test(href);
  }

  function applyEngineIcons() {
    var icon = activeCustomEngineIcon();
    // 搜索框当前引擎图标（仅当当前选中「自定义」类引擎时替换）
    var boxIcon = document.querySelector("#main .search-input .engine");
    if (boxIcon) {
      var boxSvg = boxIcon.querySelector(":scope > svg");
      if (boxSvg && isCustomUse(boxSvg)) applyEngineIconTo(boxIcon, icon);
      else applyEngineIconTo(boxIcon, "");
    }
  }

  /* ---------------- 多个自定义搜索引擎 ---------------- */

  var CUSTOM_ENGINES_KEY = "enavCustomEngines";
  var BUILTIN_KEYS = ["baidu", "bing", "google", "bilibili", "zhihu", "weibo", "taobao", "jingdong", "sogou", "search-360", "duckduckgo", "yandex", "github"];
  var ENGINE_PRESETS = [
    { name: "雅虎搜索", url: "https://search.yahoo.com/search?p=" },
    { name: "Google", url: "https://www.google.com/search?q=" },
    { name: "必应", url: "https://www.bing.com/search?q=" },
    { name: "百度", url: "https://www.baidu.com/s?wd=" },
    { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
    { name: "搜狗", url: "https://www.sogou.com/web?query=" },
    { name: "360 搜索", url: "https://www.so.com/s?q=" },
    { name: "Yandex", url: "https://yandex.com/search/?text=" },
    { name: "GitHub", url: "https://github.com/search?q=" }
  ];

  var mgrMask = null;
  var mgrEditId = "";

  function newEngineId() {
    return "ce_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function normalizeEngineUrl(u) {
    u = String(u || "").trim();
    if (!u) return "";
    if (u.indexOf("//") === 0) u = "https:" + u;
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(u)) u = "https://" + u;
    return u;
  }

  function validateEngineUrl(raw) {
    raw = String(raw || "").trim();
    if (!raw) return { ok: false, msg: "请输入搜索引擎地址" };
    if (/\s/.test(raw)) return { ok: false, msg: "地址中不能包含空格" };
    var u = normalizeEngineUrl(raw);
    if (!/^https?:\/\//i.test(u)) return { ok: false, msg: "地址需以 http:// 或 https:// 开头" };
    try {
      var p = new URL(u);
      if (!p.hostname || p.hostname.indexOf(".") < 0) return { ok: false, msg: "请检查网址是否正确" };
      return { ok: true, url: u };
    } catch (e) {
      return { ok: false, msg: "请检查网址是否正确" };
    }
  }

  function normalizeEngineList(arr) {
    if (!Array.isArray(arr)) return [];
    var out = [], seen = {};
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (!e || typeof e !== "object" || !e.url) continue;
      var id = String(e.id || "") || newEngineId();
      while (seen[id]) id = newEngineId();
      seen[id] = 1;
      var url = String(e.url).trim();
      out.push({
        id: id,
        name: String(e.name || "").trim() || deriveName(url) || hostFromUrl(url) || "自定义引擎",
        url: url,
        icon: typeof e.icon === "string" ? e.icon : ""
      });
    }
    return out;
  }

  function loadCustomEngines() {
    try {
      var a = JSON.parse(localStorage.getItem(CUSTOM_ENGINES_KEY) || "[]");
      return normalizeEngineList(a);
    } catch (err) { return []; }
  }

  function rawWriteCustomEngines(list) {
    try {
      if (!list || !list.length) localStorage.removeItem(CUSTOM_ENGINES_KEY);
      else localStorage.setItem(CUSTOM_ENGINES_KEY, JSON.stringify(list));
      return true;
    } catch (err) { return false; }
  }

  function saveCustomEngines(list) {
    if (!rawWriteCustomEngines(list)) {
      toast("error", "保存失败：浏览器存储空间不足，请改小图片或减少自定义引擎");
      return false;
    }
    pushCustomEnginesToStore(list || []);
    return true;
  }

  function getCustomEngineById(id) {
    var list = loadCustomEngines();
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function getActiveCustomEntry() {
    var st = getSetStore();
    if (!st || st.searchEngine !== "custom") return null;
    var u = normalizeEngineUrl(st.customEngineUrl || "");
    if (!u) return null;
    var list = loadCustomEngines();
    for (var i = 0; i < list.length; i++) {
      if (normalizeEngineUrl(list[i].url) === u) return list[i];
    }
    return null;
  }

  function activeCustomEngineIcon() {
    var e = getActiveCustomEntry();
    if (e) return e.icon || defaultEngineIconFrom(e.url);
    var custom = getStoredEngineIcon();
    if (custom) return custom;
    return defaultEngineIconFrom(getEngineUrl());
  }

  // 兼容旧版：把 setData.customEngineUrl（及旧的自定义图标）迁移成一条自定义引擎记录
  function migrateCustomEngine() {
    try {
      var st = getSetStore();
      var raw = st && st.customEngineUrl ? String(st.customEngineUrl).trim() : "";
      if (!raw) {
        var ls = JSON.parse(localStorage.getItem("setData") || "null");
        if (ls && ls.customEngineUrl) raw = String(ls.customEngineUrl).trim();
      }
      if (!raw) return;
      var url = normalizeEngineUrl(raw);
      if (!/^https?:\/\//i.test(url)) return;
      var list = loadCustomEngines();
      for (var i = 0; i < list.length; i++) {
        if (normalizeEngineUrl(list[i].url) === url) return;
      }
      var oldIcon = getStoredEngineIcon();
      list.push({
        id: newEngineId(),
        name: deriveName(url) || hostFromUrl(url) || "自定义引擎",
        url: url,
        icon: oldIcon || ""
      });
      if (saveCustomEngines(list)) {
        legacyEngineMigrated = true;
        if (oldIcon) {
          try { localStorage.removeItem(ENGINE_ICON_KEY); } catch (e) {}
        }
      }
    } catch (e) {}
  }

  function getOriginalCustomItem() {
    var els = document.querySelectorAll(".all-engine:not(.enav-ce-grid) > .engine");
    for (var i = 0; i < els.length; i++) {
      if (engineKeyOf(els[i]) === "custom") return els[i];
    }
    return null;
  }

  function firstVisibleBuiltinKey(excludeKey) {
    var hidden = getHiddenEngines();
    for (var i = 0; i < BUILTIN_KEYS.length; i++) {
      var k = BUILTIN_KEYS[i];
      if (k !== excludeKey && hidden.indexOf(k) < 0) return k;
    }
    return "";
  }

  function switchToEngine(engineKey) {
    var st = getSetStore();
    if (!st || !engineKey) return;
    try {
      if (typeof st.setSearchEngine === "function") st.setSearchEngine(engineKey);
      else st.searchEngine = engineKey;
    } catch (e) {}
  }

  // 设为当前使用的自定义引擎：写入 customEngineUrl，并让主程序切到 custom（同时关闭下拉）
  function activateCustomEngine(url) {
    var st = getSetStore();
    if (!st || !url) return;
    try { st.customEngineUrl = url; } catch (e) {}
    var orig = getOriginalCustomItem();
    if (orig && orig.click) {
      try { orig.click(); } catch (e) {}
    }
    try {
      if (st.searchEngine !== "custom") {
        if (typeof st.setSearchEngine === "function") st.setSearchEngine(url, true);
        else { st.customEngineUrl = url; st.searchEngine = "custom"; }
      }
    } catch (e) {}
    try {
      var ls = JSON.parse(localStorage.getItem("setData") || "null");
      if (ls) {
        ls.customEngineUrl = url;
        if (ls.searchEngine !== "custom") ls.searchEngine = "custom";
        localStorage.setItem("setData", JSON.stringify(ls));
      }
    } catch (e) {}
    schedule();
  }

  function buildCustomEngineItem(e, activeUrl) {
    var item = document.createElement("div");
    item.className = "engine enav-ce-item" + (activeUrl && normalizeEngineUrl(e.url) === activeUrl ? " choose" : "");
    item.setAttribute("data-v-86e42bdf", "");
    item.dataset.enavCeId = e.id;
    item.title = e.name + "\n" + e.url;
    var fallback = defaultEngineIconFrom(e.url);
    var img = document.createElement("img");
    img.className = "enav-ce-icon";
    img.alt = "";
    img.draggable = false;
    img.src = e.icon || fallback;
    img.onerror = function () {
      if (fallback && img.getAttribute("src") !== fallback) {
        img.dataset.enavTried = "1";
        img.src = fallback;
      } else {
        img.style.visibility = "hidden";
        img.dataset.enavTried = "1";
      }
    };
    var name = document.createElement("span");
    name.className = "name";
    name.setAttribute("data-v-86e42bdf", "");
    name.textContent = e.name;
    var edit = document.createElement("button");
    edit.type = "button";
    edit.className = "enav-ce-edit";
    edit.title = "编辑此搜索引擎";
    edit.setAttribute("aria-label", "编辑此搜索引擎");
    edit.textContent = "✎";
    var del = document.createElement("button");
    del.type = "button";
    del.className = "enav-ce-del";
    del.title = "删除此搜索引擎";
    del.setAttribute("aria-label", "删除此搜索引擎");
    del.textContent = "×";
    item.appendChild(img);
    item.appendChild(name);
    item.appendChild(edit);
    item.appendChild(del);
    return item;
  }

  function applyCustomEngines() {
    var grid = document.querySelector(".all-engine:not(.enav-ce-grid)");
    if (!grid) return;
    var wrap = grid.parentElement;
    if (!wrap) return;
    var list = loadCustomEngines();
    var section = wrap.querySelector(":scope > .enav-ce-section");
    if (!list.length) {
      if (section) section.remove();
      return;
    }
    var st = getSetStore();
    var activeUrl = st && st.searchEngine === "custom" ? normalizeEngineUrl(st.customEngineUrl || "") : "";
    var sig = activeUrl + "|" + JSON.stringify(list.map(function (e) { return [e.id, e.name, e.url, e.icon]; }));
    if (!section) {
      section = document.createElement("div");
      section.className = "enav-ce-section";
      wrap.appendChild(section);
    }
    if (section.dataset.enavSig !== sig) {
      section.dataset.enavSig = sig;
      section.innerHTML = "";
      var head = document.createElement("div");
      head.className = "enav-ce-head";
      var title = document.createElement("span");
      title.textContent = "我的搜索引擎";
      var mgr = document.createElement("button");
      mgr.type = "button";
      mgr.className = "enav-ce-manage-link";
      mgr.textContent = "管理 / 添加";
      head.appendChild(title);
      head.appendChild(mgr);
      section.appendChild(head);
      var g = document.createElement("div");
      g.className = "all-engine enav-ce-grid";
      g.setAttribute("data-v-86e42bdf", "");
      for (var i = 0; i < list.length; i++) g.appendChild(buildCustomEngineItem(list[i], activeUrl));
      section.appendChild(g);
    }
    var restore = wrap.querySelector(":scope > .enav-engine-restore");
    if (restore && restore !== wrap.lastElementChild) wrap.appendChild(restore);
  }

  function clearStoredCustomUrl() {
    var st = getSetStore();
    try { if (st) st.customEngineUrl = ""; } catch (e) {}
    try {
      var ls = JSON.parse(localStorage.getItem("setData") || "null");
      if (ls && ls.customEngineUrl) {
        ls.customEngineUrl = "";
        localStorage.setItem("setData", JSON.stringify(ls));
      }
    } catch (e) {}
  }

  function nextFallbackAfterCustomDelete() {
    var fb = firstVisibleBuiltinKey("");
    if (fb) return { engine: fb, unhide: "" };
    var list = loadCustomEngines();
    if (list.length) return { custom: list[0].url };
    // 内置引擎已全部隐藏且没有其它自定义引擎：取消隐藏一个内置引擎，避免没有任何可用引擎
    var hidden = getHiddenEngines();
    var unhide = hidden.indexOf("google") >= 0 ? "google" : (hidden[0] || "google");
    return { engine: unhide, unhide: unhide };
  }

  function deleteCustomEntry(id) {
    var list = loadCustomEngines();
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) { idx = i; break; }
    if (idx < 0) return;
    var ent = list[idx];
    var st = getSetStore();
    var entUrl = normalizeEngineUrl(ent.url);
    var curUrl = st ? normalizeEngineUrl(st.customEngineUrl || "") : "";
    var wasActive = !!(st && st.searchEngine === "custom" && curUrl === entUrl);
    var wasStoredUrl = !!curUrl && curUrl === entUrl;
    list.splice(idx, 1);
    if (!saveCustomEngines(list)) return;
    if (wasActive) {
      var next = nextFallbackAfterCustomDelete();
      if (next.custom) {
        activateCustomEngine(next.custom);
      } else if (next.engine) {
        if (next.unhide) {
          var hidden = getHiddenEngines().filter(function (k) { return k !== next.unhide; });
          saveHiddenEngines(hidden);
        }
        // 清掉旧地址，避免下次刷新时被 migrateCustomEngine 当成旧配置重新迁移回来
        clearStoredCustomUrl();
        switchToEngine(next.engine);
      }
    } else if (wasStoredUrl) {
      clearStoredCustomUrl();
    }
    if (mgrEditId === id) {
      mgrEditId = "";
      if (isEngineManagerOpen()) fillManagerForm("");
    }
    if (isEngineManagerOpen()) refreshManagerList();
    toast("success", "已删除「" + ent.name + "」");
    schedule();
  }

  /* ---------------- 自定义引擎管理弹窗 ---------------- */

  function isEngineManagerOpen() {
    return !!(mgrMask && mgrMask.isConnected);
  }

  function closeEngineManager() {
    if (mgrMask) { try { mgrMask.remove(); } catch (e) {} }
    mgrMask = null;
    mgrEditId = "";
    schedule();
  }

  function bindManagerIcon(field, urlGetter) {
    var r = iconInputs(field);
    function autoPreview() {
      if (fieldIconValue(field)) return;
      var u = normalizeEngineUrl(urlGetter ? urlGetter() : "");
      updatePreview(field, defaultEngineIconFrom(u));
    }
    r.input.addEventListener("input", function () {
      field.__enavLocalIcon = "";
      r.input.placeholder = field.dataset.ph || "图片链接";
      updatePreview(field, r.input.value);
    });
    r.upload.addEventListener("click", function () { r.file.click(); });
    r.file.addEventListener("change", function () {
      var f = r.file.files && r.file.files[0];
      try { r.file.value = ""; } catch (e) {}
      if (!f) return;
      if (!/^image\//i.test(f.type || "")) { toast("error", "请选择图片文件"); return; }
      if (f.size > 10 * 1024 * 1024) { toast("error", "图片太大，请选择 10MB 以内的图片"); return; }
      fileToIcon(f, function (dataUrl, err) {
        if (!dataUrl) { toast("error", err || "图片处理失败"); return; }
        setFieldIcon(field, dataUrl);
      });
    });
    r.clear.addEventListener("click", function () {
      setFieldIcon(field, "");
      setTimeout(autoPreview, 0);
    });
    return { refreshAuto: autoPreview };
  }

  function buildManagerDom() {
    var mask = document.createElement("div");
    mask.className = "enav-mgr-mask";
    mask.innerHTML =
      '<div class="enav-mgr-dialog" role="dialog" aria-modal="true" aria-label="我的搜索引擎">' +
        '<div class="enav-mgr-head"><span class="enav-mgr-title">我的搜索引擎</span><button type="button" class="enav-mgr-close" aria-label="关闭">×</button></div>' +
        '<div class="enav-mgr-list"></div>' +
        '<div class="enav-mgr-section">' +
          '<div class="enav-mgr-formtitle">添加搜索引擎</div>' +
          '<div class="enav-mgr-presets"></div>' +
          '<div class="enav-mgr-field"><label>名称</label><input type="text" class="enav-mgr-name" placeholder="例如：雅虎搜索（留空则根据网址自动命名）" spellcheck="false" autocomplete="off"></div>' +
          '<div class="enav-mgr-field"><label>搜索地址</label><input type="text" class="enav-mgr-url" placeholder="例如：https://search.yahoo.com/search?p=" spellcheck="false" autocomplete="off"><div class="enav-mgr-hint">搜索关键词会自动拼接在地址末尾，地址通常以 = 结尾，例如 https://search.yahoo.com/search?p=</div></div>' +
          '<div class="enav-mgr-icon-slot"></div>' +
          '<div class="enav-mgr-error"></div>' +
          '<div class="enav-mgr-actions"><button type="button" class="enav-mgr-btn enav-mgr-cancel">取消</button><button type="button" class="enav-mgr-btn primary enav-mgr-save">保存并启用</button></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(mask);

    var refs = {
      nameInput: mask.querySelector(".enav-mgr-name"),
      urlInput: mask.querySelector(".enav-mgr-url"),
      hintEl: mask.querySelector(".enav-mgr-hint"),
      errorEl: mask.querySelector(".enav-mgr-error"),
      titleEl: mask.querySelector(".enav-mgr-formtitle"),
      saveBtn: mask.querySelector(".enav-mgr-save"),
      listEl: mask.querySelector(".enav-mgr-list"),
      presetsEl: mask.querySelector(".enav-mgr-presets")
    };
    var iconField = buildIconField("engine");
    mask.querySelector(".enav-mgr-icon-slot").appendChild(iconField);
    refs.iconField = iconField;
    refs.iconCtl = bindManagerIcon(iconField, function () { return refs.urlInput.value; });
    mask.__refs = refs;

    for (var i = 0; i < ENGINE_PRESETS.length; i++) {
      (function (ps) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "enav-mgr-chip";
        chip.textContent = ps.name;
        chip.addEventListener("click", function () {
          refs.nameInput.value = ps.name;
          refs.urlInput.value = ps.url;
          refs.errorEl.textContent = "";
          refs.hintEl.classList.remove("enav-mgr-warn");
          refs.hintEl.textContent = "搜索关键词会自动拼接在地址末尾，地址通常以 = 结尾，例如 https://search.yahoo.com/search?p=";
          setFieldIcon(iconField, "");
          refs.iconCtl.refreshAuto();
        });
        refs.presetsEl.appendChild(chip);
      })(ENGINE_PRESETS[i]);
    }

    refs.urlInput.addEventListener("input", function () {
      refs.errorEl.textContent = "";
      var v = refs.urlInput.value.trim();
      if (v && v.slice(-1) !== "=") {
        refs.hintEl.classList.add("enav-mgr-warn");
        refs.hintEl.textContent = "注意：地址没有以 = 结尾，搜索时关键词会直接拼在末尾，可能拼错。常见写法：https://search.yahoo.com/search?p=";
      } else {
        refs.hintEl.classList.remove("enav-mgr-warn");
        refs.hintEl.textContent = "搜索关键词会自动拼接在地址末尾，地址通常以 = 结尾，例如 https://search.yahoo.com/search?p=";
      }
      refs.iconCtl.refreshAuto();
    });

    mask.querySelector(".enav-mgr-close").addEventListener("click", closeEngineManager);
    mask.querySelector(".enav-mgr-cancel").addEventListener("click", closeEngineManager);
    mask.addEventListener("click", function (e) { if (e.target === mask) closeEngineManager(); });
    refs.saveBtn.addEventListener("click", function () { saveManagerForm(); });
    refs.nameInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveManagerForm(); } });
    refs.urlInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); saveManagerForm(); } });

    refs.listEl.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var row = t.closest(".enav-mgr-row");
      if (!row) return;
      var id = row.dataset.id || "";
      if (t.closest(".enav-mgr-row-edit")) {
        mgrEditId = id;
        fillManagerForm(id);
        refreshManagerList();
        try { refs.nameInput.focus(); } catch (err) {}
      } else if (t.closest(".enav-mgr-row-del")) {
        deleteCustomEntry(id);
      } else if (id) {
        var ent = getCustomEngineById(id);
        if (ent) {
          activateCustomEngine(ent.url);
          toast("success", "已切换为「" + ent.name + "」");
          refreshManagerList();
        }
      }
    });
    mgrMask = mask;
  }

  function fillManagerForm(id) {
    if (!mgrMask) return;
    var refs = mgrMask.__refs;
    var ent = id ? getCustomEngineById(id) : null;
    refs.errorEl.textContent = "";
    refs.hintEl.classList.remove("enav-mgr-warn");
    refs.hintEl.textContent = "搜索关键词会自动拼接在地址末尾，地址通常以 = 结尾，例如 https://search.yahoo.com/search?p=";
    if (ent) {
      refs.titleEl.textContent = "编辑搜索引擎";
      refs.saveBtn.textContent = "保存修改";
      refs.nameInput.value = ent.name;
      refs.urlInput.value = ent.url;
      setFieldIcon(refs.iconField, ent.icon || "");
      refs.iconCtl.refreshAuto();
    } else {
      mgrEditId = "";
      refs.titleEl.textContent = "添加搜索引擎";
      refs.saveBtn.textContent = "保存并启用";
      refs.nameInput.value = "";
      refs.urlInput.value = "";
      setFieldIcon(refs.iconField, "");
    }
  }

  function refreshManagerList() {
    if (!mgrMask) return;
    var refs = mgrMask.__refs;
    var listEl = refs.listEl;
    var list = loadCustomEngines();
    var st = getSetStore();
    var activeUrl = st && st.searchEngine === "custom" ? normalizeEngineUrl(st.customEngineUrl || "") : "";
    listEl.innerHTML = "";
    if (!list.length) {
      var empty = document.createElement("div");
      empty.className = "enav-mgr-empty";
      empty.textContent = "还没有添加自定义搜索引擎，在下方添加一个吧（例如雅虎搜索）。";
      listEl.appendChild(empty);
      return;
    }
    for (var i = 0; i < list.length; i++) {
      (function (e) {
        var isOn = normalizeEngineUrl(e.url) === activeUrl;
        var row = document.createElement("div");
        row.className = "enav-mgr-row" + (isOn ? " on" : "");
        row.dataset.id = e.id;
        row.title = "点击设为当前使用的搜索引擎";
        var fallback = defaultEngineIconFrom(e.url);
        var img = document.createElement("img");
        img.alt = "";
        img.src = e.icon || fallback;
        img.onerror = function () {
          if (fallback && img.getAttribute("src") !== fallback) img.src = fallback;
          else img.style.visibility = "hidden";
        };
        var info = document.createElement("div");
        info.className = "enav-mgr-info";
        var rn = document.createElement("div");
        rn.className = "enav-mgr-rname";
        rn.appendChild(document.createTextNode(e.name));
        if (isOn) {
          var b = document.createElement("span");
          b.className = "enav-mgr-badge";
          b.textContent = "使用中";
          rn.appendChild(b);
        }
        if (mgrEditId === e.id) {
          var eb = document.createElement("span");
          eb.className = "enav-mgr-badge editing";
          eb.textContent = "编辑中";
          rn.appendChild(eb);
        }
        var ru = document.createElement("div");
        ru.className = "enav-mgr-rurl";
        ru.textContent = e.url;
        info.appendChild(rn);
        info.appendChild(ru);
        var edit = document.createElement("button");
        edit.type = "button";
        edit.className = "enav-mgr-btn enav-mgr-row-edit";
        edit.textContent = "编辑";
        var del = document.createElement("button");
        del.type = "button";
        del.className = "enav-mgr-btn danger enav-mgr-row-del";
        del.textContent = "删除";
        row.appendChild(img);
        row.appendChild(info);
        row.appendChild(edit);
        row.appendChild(del);
        listEl.appendChild(row);
      })(list[i]);
    }
  }

  function openEngineManager(editId) {
    if (!mgrMask || !mgrMask.isConnected) buildManagerDom();
    mgrEditId = editId || "";
    fillManagerForm(mgrEditId);
    refreshManagerList();
    mgrMask.style.display = "flex";
    try { mgrMask.__refs.nameInput.focus(); } catch (e) {}
    schedule();
  }

  function saveManagerForm() {
    if (!mgrMask) return;
    var refs = mgrMask.__refs;
    var v = validateEngineUrl(refs.urlInput.value);
    if (!v.ok) { refs.errorEl.textContent = v.msg; return; }
    var name = refs.nameInput.value.trim();
    if (!name) name = deriveName(v.url) || hostFromUrl(v.url) || "自定义引擎";
    name = name.slice(0, 24);
    var icon = fieldIconValue(refs.iconField) || "";
    var list = loadCustomEngines();
    var oldEntry = null;
    if (mgrEditId) {
      for (var i = 0; i < list.length; i++) if (list[i].id === mgrEditId) { oldEntry = list[i]; break; }
    }
    if (oldEntry) {
      var st = getSetStore();
      var oldUrl = normalizeEngineUrl(oldEntry.url);
      var wasActive = !!(st && st.searchEngine === "custom" && normalizeEngineUrl(st.customEngineUrl || "") === oldUrl);
      oldEntry.name = name;
      oldEntry.url = v.url;
      oldEntry.icon = icon;
      if (!saveCustomEngines(list)) return;
      if (wasActive) {
        try { st.customEngineUrl = v.url; } catch (e) {}
        try {
          var ls = JSON.parse(localStorage.getItem("setData") || "null");
          if (ls) {
            ls.customEngineUrl = v.url;
            if (ls.searchEngine !== "custom") ls.searchEngine = "custom";
            localStorage.setItem("setData", JSON.stringify(ls));
          }
        } catch (e) {}
      }
      closeEngineManager();
      toast("success", "已保存「" + name + "」");
      schedule();
      return;
    }
    list.push({ id: newEngineId(), name: name, url: v.url, icon: icon });
    if (!saveCustomEngines(list)) return;
    closeEngineManager();
    activateCustomEngine(v.url);
    toast("success", "已添加并启用「" + name + "」");
    schedule();
  }

  /* ---------------- 搜索引擎列表管理（删除 / 恢复） ---------------- */

  function getSetStore() {
    try {
      var p = getPinia();
      return p ? p._s.get("setData") : null;
    } catch (e) { return null; }
  }

  /* ---------------- 搜索引擎列表云同步 ----------------
   * 列表本身存在 localStorage（enavCustomEngines / enavHiddenEngines），
   * 同时镜像到 setData 的 customEngines / hiddenEngines 字段：
   *   - 主程序自动上传 / 手动上传会把这些字段一起写进 Gist；
   *   - 云端恢复（新设备 / 下载覆盖）会写回 setData，这里监听到变化后落盘并刷新界面。
   * 启动时把本地列表写入 setData 不会触发一次多余的自动上传（临时关闭 autoSync）。
   */

  var SYNC_ENGINES_KEY = "customEngines";
  var SYNC_HIDDEN_KEY = "hiddenEngines";
  var syncReady = false;
  var syncSuppressing = false;
  var syncRestoreTimer = null;
  var legacyEngineMigrated = false;

  function hasOwn(obj, key) {
    return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
  }

  function suppressBootUpload(st) {
    if (!st || !st.autoSync) return;
    try {
      st.autoSync = false;
      syncSuppressing = true;
      if (syncRestoreTimer) clearTimeout(syncRestoreTimer);
      syncRestoreTimer = setTimeout(function () {
        syncRestoreTimer = null;
        if (!syncSuppressing) return;
        syncSuppressing = false;
        try {
          var s = getSetStore();
          if (s && !s.autoSync) s.autoSync = true;
        } catch (e) {}
      }, 800);
    } catch (e) {}
  }

  function pushCustomEnginesToStore(list) {
    if (!syncReady) return;
    var st = getSetStore();
    if (!st || !st.$state) return;
    try {
      list = list || [];
      if (hasOwn(st.$state, SYNC_ENGINES_KEY) && JSON.stringify(st.$state[SYNC_ENGINES_KEY]) === JSON.stringify(list)) return;
      st.$state[SYNC_ENGINES_KEY] = list;
    } catch (e) {}
  }

  function pushHiddenEnginesToStore(list) {
    if (!syncReady) return;
    var st = getSetStore();
    if (!st || !st.$state) return;
    try {
      list = list || [];
      if (hasOwn(st.$state, SYNC_HIDDEN_KEY) && JSON.stringify(st.$state[SYNC_HIDDEN_KEY]) === JSON.stringify(list)) return;
      st.$state[SYNC_HIDDEN_KEY] = list;
    } catch (e) {}
  }

  function applySyncedEngines(norm, remoteJson) {
    var cur = loadCustomEngines();
    var curJson = JSON.stringify(cur);
    var normJson = JSON.stringify(norm);
    if (normJson !== curJson) {
      rawWriteCustomEngines(norm);
      if (isEngineManagerOpen()) {
        if (mgrEditId && !getCustomEngineById(mgrEditId)) {
          mgrEditId = "";
          fillManagerForm("");
        }
        refreshManagerList();
      }
      toast("success", "已同步搜索引擎列表（" + norm.length + " 个）");
      schedule();
    }
    if (remoteJson !== undefined && normJson !== remoteJson) {
      try {
        var st = getSetStore();
        if (st && st.$state) st.$state[SYNC_ENGINES_KEY] = norm;
      } catch (e) {}
    }
  }

  function applySyncedHidden(norm, remoteJson) {
    var cur = getHiddenEngines();
    var curJson = JSON.stringify(cur);
    var normJson = JSON.stringify(norm);
    if (normJson !== curJson) {
      rawWriteHiddenEngines(norm);
      schedule();
    }
    if (remoteJson !== undefined && normJson !== remoteJson) {
      try {
        var st = getSetStore();
        if (st && st.$state) st.$state[SYNC_HIDDEN_KEY] = norm;
      } catch (e) {}
    }
  }

  function pullSyncState() {
    var st = getSetStore();
    if (!st || !st.$state) return;
    var s = st.$state;

    if (!syncReady) {
      var localList = loadCustomEngines();
      var localHidden = getHiddenEngines();
      var localListJson = JSON.stringify(localList);
      var localHiddenJson = JSON.stringify(localHidden);
      var hasList = hasOwn(s, SYNC_ENGINES_KEY);
      var hasHidden = hasOwn(s, SYNC_HIDDEN_KEY);
      var storeList = hasList && Array.isArray(s[SYNC_ENGINES_KEY]) ? normalizeEngineList(s[SYNC_ENGINES_KEY]) : null;
      var storeHidden = hasHidden && Array.isArray(s[SYNC_HIDDEN_KEY]) ? normalizeHiddenList(s[SYNC_HIDDEN_KEY]) : null;
      var storeListJson = storeList ? JSON.stringify(storeList) : "";
      var storeHiddenJson = storeHidden ? JSON.stringify(storeHidden) : "";

      // 本地没有但 setData 里有（例如上次只写进 setData）：先采纳 setData，避免误删
      if (!localList.length && storeList && storeList.length) {
        rawWriteCustomEngines(storeList);
        localList = storeList;
        localListJson = storeListJson;
      }
      if (!localHidden.length && storeHidden && storeHidden.length) {
        rawWriteHiddenEngines(storeHidden);
        localHidden = storeHidden;
        localHiddenJson = storeHiddenJson;
      }

      var needPush = false;
      if (!hasList || JSON.stringify(s[SYNC_ENGINES_KEY]) !== localListJson) needPush = true;
      if (!hasHidden || JSON.stringify(s[SYNC_HIDDEN_KEY]) !== localHiddenJson) needPush = true;
      // 规范化本地存储（补齐缺失的 id 等），保证后续比较稳定
      rawWriteCustomEngines(localList);
      rawWriteHiddenEngines(localHidden);
      syncReady = true;
      if (needPush) {
        // 若本地数据本来就是干净的（无历史迁移），启动时仅回填字段，不额外触发一次云端上传
        var shouldUpload = legacyEngineMigrated || !st.autoSync || !st.hasSynced;
        if (!shouldUpload) suppressBootUpload(st);
        try {
          if (JSON.stringify(s[SYNC_ENGINES_KEY]) !== localListJson) s[SYNC_ENGINES_KEY] = localList;
          if (JSON.stringify(s[SYNC_HIDDEN_KEY]) !== localHiddenJson) s[SYNC_HIDDEN_KEY] = localHidden;
        } catch (e) {}
      } else {
        // 规范化后回写一次，保证后续比较稳定
        try {
          if (storeList && storeListJson !== JSON.stringify(s[SYNC_ENGINES_KEY])) s[SYNC_ENGINES_KEY] = storeList;
          if (storeHidden && storeHiddenJson !== JSON.stringify(s[SYNC_HIDDEN_KEY])) s[SYNC_HIDDEN_KEY] = storeHidden;
        } catch (e) {}
      }
      return;
    }

    // 运行期：检测由云端恢复 / 下载覆盖写入 setData 的变化
    if (hasOwn(s, SYNC_ENGINES_KEY)) {
      var remoteList = s[SYNC_ENGINES_KEY];
      if (Array.isArray(remoteList)) {
        var normList = normalizeEngineList(remoteList);
        applySyncedEngines(normList, JSON.stringify(remoteList));
      }
    } else {
      try { s[SYNC_ENGINES_KEY] = loadCustomEngines(); } catch (e) {}
    }
    if (hasOwn(s, SYNC_HIDDEN_KEY)) {
      var remoteHidden = s[SYNC_HIDDEN_KEY];
      if (Array.isArray(remoteHidden)) {
        var normHidden = normalizeHiddenList(remoteHidden);
        applySyncedHidden(normHidden, JSON.stringify(remoteHidden));
      }
    } else {
      try { s[SYNC_HIDDEN_KEY] = getHiddenEngines(); } catch (e) {}
    }
  }

  function engineKeyOf(el) {
    if (!el) return "";
    var nameEl = el.querySelector(":scope > .name");
    var txt = nameEl ? String(nameEl.textContent || "").trim() : "";
    if (txt) {
      if (CUSTOM_CONFIG_LABELS.indexOf(txt) >= 0) return "customConfig";
      if (CUSTOM_ONLY_LABELS.indexOf(txt) >= 0) return "custom";
    }
    var use = el.querySelector(":scope > svg use");
    if (!use) return "";
    var href = use.getAttribute("xlink:href") || use.getAttribute("href") || "";
    var m = /#icon-([a-z0-9-]+)/i.exec(href);
    return m ? m[1].toLowerCase() : "";
  }

  function normalizeHiddenList(a) {
    if (!Array.isArray(a)) return [];
    var out = [];
    for (var i = 0; i < a.length; i++) {
      if (typeof a[i] === "string" && a[i] && out.indexOf(a[i]) < 0) out.push(a[i]);
    }
    return out;
  }

  function getHiddenEngines() {
    try {
      return normalizeHiddenList(JSON.parse(localStorage.getItem(HIDDEN_ENGINES_KEY) || "[]"));
    } catch (e) { return []; }
  }

  function rawWriteHiddenEngines(list) {
    try {
      if (!list || !list.length) localStorage.removeItem(HIDDEN_ENGINES_KEY);
      else localStorage.setItem(HIDDEN_ENGINES_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function saveHiddenEngines(list) {
    list = normalizeHiddenList(list);
    rawWriteHiddenEngines(list);
    pushHiddenEnginesToStore(list);
  }

  function applyEngineList() {
    var grids = document.querySelectorAll(".all-engine:not(.enav-ce-grid)");
    if (!grids.length) return;
    var hidden = getHiddenEngines();
    for (var g = 0; g < grids.length; g++) {
      var grid = grids[g];
      var items = grid.children;
      for (var i = 0; i < items.length; i++) {
        var el = items[i];
        if (!el.classList || !el.classList.contains("engine")) continue;
        if (!el.querySelector(":scope > .name")) continue;
        var key = engineKeyOf(el);
        if (!key) continue;
        if (key === "customConfig") continue;
        if (key === "custom") {
          // 旧版单个「自定义」入口隐藏，改由「我的搜索引擎」列表替代
          el.dataset.enavOriginalCustom = "1";
          if (el.style.getPropertyValue("display") !== "none" || el.style.getPropertyPriority("display") !== "important") {
            el.style.setProperty("display", "none", "important");
          }
          continue;
        }
        if (hidden.indexOf(key) >= 0) {
          el.dataset.enavHidden = "1";
          if (el.style.getPropertyValue("display") !== "none" || el.style.getPropertyPriority("display") !== "important") {
            el.style.setProperty("display", "none", "important");
          }
        } else if (el.dataset.enavHidden === "1") {
          delete el.dataset.enavHidden;
          el.style.removeProperty("display");
        }
        el.classList.add("enav-engine-manageable");
        if (!el.querySelector(":scope > .enav-engine-del")) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "enav-engine-del";
          btn.title = "从列表删除此搜索引擎";
          btn.setAttribute("aria-label", "删除此搜索引擎");
          btn.textContent = "×";
          el.appendChild(btn);
        }
      }
      var wrap = grid.parentElement;
      if (!wrap) continue;
      var restore = wrap.querySelector(":scope > .enav-engine-restore");
      if (hidden.length) {
        if (!restore) {
          restore = document.createElement("div");
          restore.className = "enav-engine-restore";
          wrap.appendChild(restore);
        }
        restore.textContent = "已删除 " + hidden.length + " 个搜索引擎，点此恢复全部";
      } else if (restore) {
        restore.remove();
      }
    }
  }

  // 当前使用的内置引擎被隐藏（例如从云端同步了其他设备的删除记录）时，切到第一个可用引擎
  function enforceVisibleActiveEngine() {
    var hidden = getHiddenEngines();
    if (!hidden.length) return;
    var st = getSetStore();
    if (!st || !st.searchEngine || hidden.indexOf(st.searchEngine) < 0) return;
    var fb = firstVisibleBuiltinKey("");
    if (fb) switchToEngine(fb);
    else {
      var customList = loadCustomEngines();
      if (customList.length) activateCustomEngine(customList[0].url);
    }
  }

  function deleteEngineItem(el) {
    var key = engineKeyOf(el);
    if (!key || key === "customConfig" || key === "custom") return;
    var nameEl = el.querySelector(":scope > .name");
    var label = nameEl ? String(nameEl.textContent || "").trim() : key;
    var hidden = getHiddenEngines();
    if (hidden.indexOf(key) < 0) hidden.push(key);
    var remainingBuiltin = [];
    for (var i = 0; i < BUILTIN_KEYS.length; i++) {
      if (BUILTIN_KEYS[i] !== key && hidden.indexOf(BUILTIN_KEYS[i]) < 0) remainingBuiltin.push(BUILTIN_KEYS[i]);
    }
    var customList = loadCustomEngines();
    if (!remainingBuiltin.length && !customList.length) {
      toast("error", "至少需要保留一个搜索引擎");
      return;
    }
    saveHiddenEngines(hidden);
    var st = getSetStore();
    try {
      if (st && st.searchEngine === key) {
        if (remainingBuiltin.length) switchToEngine(remainingBuiltin[0]);
        else activateCustomEngine(customList[0].url);
      }
    } catch (e) {}
    toast("success", "已从列表删除「" + label + "」");
    schedule();
  }

  /* ---------------- 全局错误兜底（自定义图标加载失败时回退默认） ---------------- */

  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG") return;
    if (img.dataset && img.dataset.enavIcon) {
      e.stopPropagation();
      var failed = img.dataset.enavIcon;
      var host = img.dataset.enavHost || "";
      img.dataset.enavIconFailed = failed;
      delete img.dataset.enavIcon;
      img.classList.remove("enav-custom-icon");
      if (host) img.src = "https://favicon.im/" + host + "?larger=true";
    }
  }, true);

  /* ---------------- 设置面板清理：隐藏因站点固定视觉/布局而失效的选项 ---------------- */

  var HIDDEN_SETTING_GROUPS = ["主题与壁纸", "主題與桌布", "Theme & Wallpaper", "时间", "時間", "Time"];
  var HIDDEN_SETTING_ROWS = ["自动收缩", "自動收縮", "Auto collapse"];

  function applySettingsCleanup() {
    var boxes = document.querySelectorAll(".n-scrollbar-content");
    for (var c = 0; c < boxes.length; c++) {
      var box = boxes[c];
      if (!box.querySelector(".set-item")) continue;
      var children = box.children;
      var inHiddenGroup = false;
      for (var i = 0; i < children.length; i++) {
        var el = children[i];
        if (el.tagName === "H6") {
          var title = String(el.textContent || "").trim();
          inHiddenGroup = HIDDEN_SETTING_GROUPS.indexOf(title) >= 0;
          if (inHiddenGroup) el.classList.add("enav-hidden-setting");
        } else if (el.classList && el.classList.contains("set-item")) {
          if (inHiddenGroup) {
            el.classList.add("enav-hidden-setting");
            continue;
          }
          var first = el.querySelector("span");
          var label = first ? String(first.textContent || "").trim() : "";
          if (HIDDEN_SETTING_ROWS.indexOf(label) >= 0) el.classList.add("enav-hidden-setting");
        }
      }
    }
  }

  /* ---------------- 扫描循环 ---------------- */

  var scanTimer = null;
  function schedule() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () {
      scanTimer = null;
      scan();
    }, 60);
  }

  function scan() {
    pullSyncState();
    var mod = getOpenModal();
    if (mod && mod.type === "shortcut") enhanceShortcutModal(mod.el);
    applyShortcutIcons();
    applyEngineIcons();
    applyEngineList();
    enforceVisibleActiveEngine();
    applyCustomEngines();
    applySettingsCleanup();
  }

  // 旧数据迁移：过去图标按主机名保存在 enavCustomIcons（或直接存在捷径的 icon 字段），
  // 现在统一迁移到「链接 + 名称」的逐捷径键下，同域名的不同捷径随后可各自设置独立图标。
  function migrateLegacyIcons() {
    try {
      var map = getIconMap();
      var changed = false;
      var legacyKeys = [];
      Object.keys(map).forEach(function (k) {
        if (k.indexOf(SC_ICON_PREFIX) !== 0) legacyKeys.push(k);
      });
      if (legacyKeys.length) {
        var list = allShortcuts();
        for (var li = 0; li < legacyKeys.length; li++) {
          var oldKey = legacyKeys[li];
          var icon = map[oldKey];
          delete map[oldKey];
          changed = true;
          if (typeof icon !== "string" || !icon) continue;
          var host = normHostKey(oldKey);
          for (var i = 0; i < list.length; i++) {
            var s = list[i];
            if (!s) continue;
            if (hostKeyOf(s.url) !== host) continue;
            var nk = shortcutIconKey(s.url, s.name);
            if (nk && !map[nk]) map[nk] = icon;
          }
        }
      }
      var all = allShortcuts();
      for (var j = 0; j < all.length; j++) {
        var sc = all[j];
        if (sc && sc.icon) {
          var k2 = shortcutIconKey(sc.url, sc.name);
          if (k2 && !map[k2]) { map[k2] = sc.icon; changed = true; }
        }
      }
      if (changed) saveIconMap(map);
    } catch (e) {}
  }

  function start() {
    injectCss();
    migrateLegacyIcons();
    migrateCustomEngine();
    var mo = new MutationObserver(function () { schedule(); });
    mo.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["src", "class", "style", "value"]
    });
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (t && t.closest) {
        // 管理弹窗内部由它自己的监听处理
        if (t.closest(".enav-mgr-mask")) return;
        var ceItem = t.closest(".enav-ce-item");
        if (ceItem) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          var cid = ceItem.dataset.enavCeId || "";
          if (t.closest(".enav-ce-del")) { deleteCustomEntry(cid); return; }
          if (t.closest(".enav-ce-edit")) { openEngineManager(cid); return; }
          var ent0 = getCustomEngineById(cid);
          if (ent0) {
            activateCustomEngine(ent0.url);
            toast("success", "已切换为「" + ent0.name + "」");
          }
          return;
        }
        if (t.closest(".enav-ce-manage-link")) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          openEngineManager("");
          return;
        }
        var del = t.closest(".enav-engine-del");
        if (del) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          var item = del.closest(".engine");
          if (item) deleteEngineItem(item);
          return;
        }
        var res = t.closest(".enav-engine-restore");
        if (res) {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          saveHiddenEngines([]);
          toast("success", "已恢复全部搜索引擎");
          schedule();
          return;
        }
        // 「自定义配置」入口改为打开多引擎管理弹窗
        var engItem = t.closest(".engine");
        if (engItem && !engItem.closest(".enav-ce-grid") && engineKeyOf(engItem) === "customConfig") {
          e.preventDefault();
          e.stopPropagation();
          if (e.stopImmediatePropagation) e.stopImmediatePropagation();
          openEngineManager("");
          return;
        }
      }
      schedule();
    }, true);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isEngineManagerOpen()) {
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        closeEngineManager();
        return;
      }
      schedule();
    }, true);
    setInterval(scan, 900);
    schedule();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
  window.addEventListener("load", function () { schedule(); });
})();
