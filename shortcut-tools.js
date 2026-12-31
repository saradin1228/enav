/*!
 * ENavigation 捷径增强（不改动 CDN 主程序包）
 * ------------------------------------------------------------
 * 1. 添加捷径时根据站点链接自动填写捷径名称（常见站点内置中文名，其余取域名）；
 * 2. 隐藏「添加/编辑捷径」弹窗里对普通用户无意义的 ID 输入框；
 * 3. 支持为每个捷径自定义图标（图片链接 / 上传本地图片，自动压缩为 64px），
 *    图标保存在捷径对象的 icon 字段中，随 siteData 一起本地持久化与云同步；
 * 4. 自定义搜索引擎也支持设置图标：未自定义时自动使用该搜索引擎网站的默认图标（favicon），
 *    自定义图标保存在 localStorage；
 * 5. 搜索引擎下拉列表支持删除不需要的引擎（悬停显示 ×，可一键恢复）。
 */
(function () {
  "use strict";
  if (window.__enavShortcutToolsInstalled) return;
  window.__enavShortcutToolsInstalled = true;

  var ENGINE_ICON_KEY = "enavCustomEngineIcon";
  var ICON_MAP_KEY = "enavCustomIcons";
  var HIDDEN_ENGINES_KEY = "enavHiddenEngines";

  var SHORTCUT_TITLES = ["添加捷径", "编辑捷径", "新增捷徑", "編輯捷徑", "Add shortcut", "Edit shortcut"];
  var ENGINE_TITLES = ["自定义搜索引擎", "自訂搜尋引擎", "Custom search engine"];
  var ID_LABELS = ["ID", "id"];
  var NAME_LABELS = ["捷径名称", "捷徑名稱", "Shortcut name"];
  var URL_LABELS = ["站点链接", "站點連結", "URL"];
  var ENGINE_URL_LABELS = ["搜索引擎地址", "搜尋引擎網址", "Search engine URL"];
  var CANCEL_TEXTS = ["取消", "Cancel"];
  var CUSTOM_ENGINE_LABELS = ["自定义", "自定义配置", "自訂", "自訂配置", "Custom", "Custom settings", "Custom config"];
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
    "360.cn": "360", "sogou.com": "搜狗", "sm.cn": "神马搜索", "hao123.com": "hao123", "2345.com": "2345"
  };

  var CSS = [
    ".enav-hidden-field{display:none !important}",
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
    "@media (hover:none){.enav-engine-del{opacity:.7}}"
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

  function findShortcutByUrl(url) {
    var target = normalizeUrl(url);
    var list = allShortcuts();
    for (var i = 0; i < list.length; i++) {
      if (normalizeUrl(list[i].url) === target) return list[i];
    }
    // 宽松比较：忽略末尾斜杠
    var t2 = target.replace(/\/+$/, "");
    for (var j = 0; j < list.length; j++) {
      if (normalizeUrl(list[j].url).replace(/\/+$/, "") === t2) return list[j];
    }
    return null;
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

  function getHostIcon(hostOrUrl) {
    var k = hostKeyOf(hostOrUrl);
    if (!k) return "";
    var map = getIconMap();
    return map[k] || "";
  }

  function setHostIcon(hostOrUrl, icon) {
    var k = hostKeyOf(hostOrUrl);
    if (!k) return false;
    var map = getIconMap();
    if (icon) map[k] = icon;
    else delete map[k];
    return saveIconMap(map);
  }

  function findIconFor(url, host) {
    var h = host || hostFromUrl(url);
    var icon = getHostIcon(h);
    if (icon) return icon;
    var sc = findShortcutByUrl(url);
    if (sc && sc.icon) return sc.icon;
    return "";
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
      var type = "";
      if (SHORTCUT_TITLES.indexOf(title) >= 0) type = "shortcut";
      else if (ENGINE_TITLES.indexOf(title) >= 0) type = "engine";
      if (type) return { el: m, type: type, title: title };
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
        // 图标预填
        var host = hostFromUrl(url);
        var st = modal.__enavIconState || (modal.__enavIconState = { host: null, auto: "" });
        if (st.host !== host) {
          st.host = host;
          if (!st.dirty) {
            var cur = fieldIconValue(refsNow.iconField);
            if (cur && cur !== st.auto) { st.dirty = true; }
            else {
              var found = host ? findIconFor(url, host) : "";
              setFieldIcon(refsNow.iconField, found);
              st.auto = found;
            }
          }
        }
      };
      urlInput.addEventListener("input", handler);
      urlInput.addEventListener("change", handler);
      urlInput.addEventListener("paste", function () { setTimeout(handler, 0); });
    }
    // 首次扫描同步一次（编辑弹窗预填 URL 时不会触发 input 事件，需要主动预填图标）
    if (!modal.__enavInitDone) {
      modal.__enavInitDone = true;
      var existingIcon = "";
      var ur = urlInput.value.trim();
      if (ur) {
        existingIcon = findIconFor(ur, hostFromUrl(ur));
        var ist = modal.__enavIconState || (modal.__enavIconState = { host: null, auto: "" });
        ist.host = hostFromUrl(ur);
        ist.auto = existingIcon;
        setFieldIcon(field, existingIcon);
      } else {
        setFieldIcon(field, "");
      }
    } else if (urlInput.value.trim() && modal.__enavIconState && modal.__enavIconState.host === null) {
      // 弹窗打开时 URL 稍后才由 Vue 填充
      var u2 = urlInput.value.trim();
      var h2 = hostFromUrl(u2);
      var st2 = modal.__enavIconState;
      st2.host = h2;
      if (!st2.dirty) {
        var found2 = findIconFor(u2, h2);
        st2.auto = found2;
        setFieldIcon(field, found2);
      }
    }

    // 4) 保存后写入图标字段
    bindPositiveAction(modal, {
      name: "shortcut",
      capture: function () {
        var r = modal.__enavRefs;
        return { url: r ? r.urlInput.value.trim() : "", icon: r ? fieldIconValue(r.iconField) : "" };
      },
      commit: function (p) {
        if (!p || !p.url) return;
        var sc = findShortcutByUrl(p.url);
        if (!sc) return;
        commitShortcutIcon(sc.url, p.icon || "");
      }
    });
  }

  function commitShortcutIcon(url, icon) {
    if (!url) return;
    if (setHostIcon(url, icon || "")) {
      schedule();
    }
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

  // 引擎图标：优先用户自定义的图标，否则自动取该搜索引擎网站的默认图标（favicon）
  function effectiveEngineIcon() {
    var custom = getStoredEngineIcon();
    if (custom) return custom;
    return defaultEngineIconFrom(getEngineUrl());
  }

  function saveEngineIcon(icon) {
    try {
      if (icon) localStorage.setItem(ENGINE_ICON_KEY, icon);
      else localStorage.removeItem(ENGINE_ICON_KEY);
    } catch (e) {
      toast("error", "图标保存失败：浏览器存储空间不足");
    }
    schedule();
  }

  function enhanceEngineModal(modal) {
    var urlItem = formItemByLabels(modal, ENGINE_URL_LABELS);
    if (!urlItem) {
      // 不同语言兜底：第一个表单项
      urlItem = modal.querySelector(".n-form-item");
    }
    if (!urlItem) return;
    var urlInput = inputOf(urlItem);
    var field = modal.querySelector(".enav-icon-form-item");
    if (!field) {
      field = buildIconField("engine");
      urlItem.parentNode.insertBefore(field, urlItem.nextSibling);
    }
    bindIconField(field, modal, "engine");
    var r = iconInputs(field);

    // 未填自定义图标时，预览框自动显示该搜索引擎网站的默认图标
    function previewAuto() {
      if (fieldIconValue(field)) return;
      var u = urlInput ? urlInput.value.trim() : "";
      var auto = defaultEngineIconFrom(u) || defaultEngineIconFrom(getEngineUrl());
      updatePreview(field, auto);
    }
    if (urlInput && !urlInput.__enavEngBound) {
      urlInput.__enavEngBound = true;
      var onUrl = function () { previewAuto(); };
      urlInput.addEventListener("input", onUrl);
      urlInput.addEventListener("change", onUrl);
    }
    if (r.clear && !r.clear.__enavEngBound) {
      r.clear.__enavEngBound = true;
      r.clear.addEventListener("click", function () { setTimeout(previewAuto, 0); });
    }
    if (!modal.__enavEngineInit) {
      modal.__enavEngineInit = true;
      setFieldIcon(field, getStoredEngineIcon());
    }
    previewAuto();

    bindPositiveAction(modal, {
      name: "engine",
      capture: function () { return { icon: fieldIconValue(field) }; },
      commit: function (p) {
        if (!p) return;
        saveEngineIcon(p.icon || "");
      }
    });
  }

  /* ---------------- 图标渲染 ---------------- */

  function findIconForDomTile(tile, img) {
    var nameEl = tile.querySelector(".name, .efv-name");
    var name = nameEl ? String(nameEl.textContent || "").trim() : "";
    var srcHost = hostFromSrc(img.getAttribute("src") || img.src || "");
    var list = allShortcuts();
    var host = "";
    var i, s;
    // 优先用名称在数据里找到对应捷径，拿到准确主机名
    if (name) {
      for (i = 0; i < list.length; i++) {
        if (list[i].name === name) {
          var h0 = hostFromUrl(list[i].url);
          if (!srcHost || hostMatches(srcHost, list[i].url)) { host = h0; break; }
          if (!host) host = h0;
        }
      }
    }
    if (!host) host = srcHost;
    var icon = getHostIcon(host);
    if (!icon && name) {
      for (i = 0; i < list.length; i++) {
        s = list[i];
        if (s.name === name && s.icon) { icon = s.icon; break; }
      }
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
    var icon = effectiveEngineIcon();
    // 搜索框当前引擎图标
    var boxIcon = document.querySelector("#main .search-input .engine");
    if (boxIcon) {
      var boxSvg = boxIcon.querySelector(":scope > svg");
      if (boxSvg && isCustomUse(boxSvg)) applyEngineIconTo(boxIcon, icon);
      else applyEngineIconTo(boxIcon, "");
    }
    // 下拉列表中的「自定义 / 自定义配置」
    var engines = document.querySelectorAll(".engine");
    for (var i = 0; i < engines.length; i++) {
      var el = engines[i];
      if (el.closest && el.closest(".search-input") && el === boxIcon) continue;
      var nameEl = el.querySelector(":scope > .name");
      if (!nameEl) continue;
      var txt = String(nameEl.textContent || "").trim();
      if (CUSTOM_ENGINE_LABELS.indexOf(txt) >= 0) applyEngineIconTo(el, icon);
    }
  }

  /* ---------------- 搜索引擎列表管理（删除 / 恢复） ---------------- */

  function getSetStore() {
    try {
      var p = getPinia();
      return p ? p._s.get("setData") : null;
    } catch (e) { return null; }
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

  function getHiddenEngines() {
    try {
      var a = JSON.parse(localStorage.getItem(HIDDEN_ENGINES_KEY) || "[]");
      if (!Array.isArray(a)) return [];
      var out = [];
      for (var i = 0; i < a.length; i++) {
        if (typeof a[i] === "string" && a[i] && out.indexOf(a[i]) < 0) out.push(a[i]);
      }
      return out;
    } catch (e) { return []; }
  }

  function saveHiddenEngines(list) {
    try {
      if (!list || !list.length) localStorage.removeItem(HIDDEN_ENGINES_KEY);
      else localStorage.setItem(HIDDEN_ENGINES_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  // 列表里所有内置引擎的 key（按界面顺序，不含自定义/自定义配置）
  function builtinEngineKeys() {
    var keys = [];
    var els = document.querySelectorAll(".all-engine > .engine");
    for (var i = 0; i < els.length; i++) {
      var k = engineKeyOf(els[i]);
      if (k && k !== "custom" && k !== "customConfig" && keys.indexOf(k) < 0) keys.push(k);
    }
    return keys;
  }

  function applyEngineList() {
    var grids = document.querySelectorAll(".all-engine");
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
        if (hidden.indexOf(key) >= 0) {
          if (el.dataset.enavHidden !== "1") {
            el.dataset.enavHidden = "1";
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

  function clearCustomEngine() {
    var st = getSetStore();
    var fallback = "google";
    try {
      var hidden = getHiddenEngines();
      var all = builtinEngineKeys();
      for (var i = 0; i < all.length; i++) {
        if (hidden.indexOf(all[i]) < 0) { fallback = all[i]; break; }
      }
    } catch (e) {}
    try {
      if (st) {
        st.customEngineUrl = "";
        if (st.searchEngine === "custom") {
          if (typeof st.setSearchEngine === "function") st.setSearchEngine(fallback);
          else st.searchEngine = fallback;
        }
      }
    } catch (e) {}
    try { localStorage.removeItem(ENGINE_ICON_KEY); } catch (e) {}
    try {
      var raw = JSON.parse(localStorage.getItem("setData") || "null");
      if (raw) {
        raw.customEngineUrl = "";
        if (raw.searchEngine === "custom") raw.searchEngine = fallback;
        localStorage.setItem("setData", JSON.stringify(raw));
      }
    } catch (e) {}
    schedule();
  }

  function deleteEngineItem(el) {
    var key = engineKeyOf(el);
    if (!key || key === "customConfig") return;
    var nameEl = el.querySelector(":scope > .name");
    var label = nameEl ? String(nameEl.textContent || "").trim() : key;
    if (key === "custom") {
      clearCustomEngine();
      toast("success", "已清除自定义搜索引擎");
      return;
    }
    var hidden = getHiddenEngines();
    if (hidden.indexOf(key) < 0) hidden.push(key);
    var all = builtinEngineKeys();
    var remaining = [];
    for (var i = 0; i < all.length; i++) {
      if (all[i] !== key && hidden.indexOf(all[i]) < 0) remaining.push(all[i]);
    }
    if (!remaining.length) {
      toast("error", "至少需要保留一个搜索引擎");
      return;
    }
    saveHiddenEngines(hidden);
    var st = getSetStore();
    try {
      if (st && st.searchEngine === key) {
        if (typeof st.setSearchEngine === "function") st.setSearchEngine(remaining[0]);
        else st.searchEngine = remaining[0];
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
    var mod = getOpenModal();
    if (mod) {
      if (mod.type === "shortcut") enhanceShortcutModal(mod.el);
      else if (mod.type === "engine") enhanceEngineModal(mod.el);
    }
    applyShortcutIcons();
    applyEngineIcons();
    applyEngineList();
  }

  function migrateLegacyIcons() {
    try {
      var list = allShortcuts();
      var map = getIconMap();
      var changed = false;
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (s && s.icon) {
          var k = hostKeyOf(s.url);
          if (k && !map[k]) { map[k] = s.icon; changed = true; }
        }
      }
      if (changed) saveIconMap(map);
    } catch (e) {}
  }

  function start() {
    injectCss();
    migrateLegacyIcons();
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
      }
      schedule();
    }, true);
    document.addEventListener("keydown", function () { schedule(); }, true);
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
