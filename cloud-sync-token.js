/*!
 * ENavigation 云同步增强：只需 GitHub Token
 * ------------------------------------------------------------
 * 原版云同步需要同时填写 GitHub Token 与 Gist ID（需先手动建 Gist）。
 * 本脚本在不改动 CDN 上的主程序包的前提下，接管「只有 Token」的场景：
 *   1. 用户在 设置 → 其他设置 → 云同步 里只填 Token（或访问 index.html#token=xxx）；
 *   2. 自动在账号下查找包含 enavigation.json 的 Gist（优先本脚本创建的私有 Gist）；
 *   3. 找不到就用当前本地数据自动创建一个私有 Gist；
 *   4. 若本机还是初始数据（首次使用/清过数据），自动从云端恢复书签、待办、便签与设置；
 *   5. 写入 gistId 后，自动同步开关与主程序自带的“改动 3 秒后自动上传”立即生效。
 * 已经配置过 Gist ID 的老用户不受影响。
 */
(function () {
  "use strict";
  if (window.__enavTokenOnlySyncInstalled) return;
  window.__enavTokenOnlySyncInstalled = true;

  var API = "https://api.github.com";
  var FILE_NAME = "enavigation.json";
  var GIST_DESC = "ENavigation 云同步数据";
  var EXCL = ["githubToken", "gistId", "autoSync", "hasSynced"];
  var INTENT_KEY = "enavSyncIntent";
  var STABLE_MS = 1200;
  var RETRY_MS = 15000;
  var MAX_ATTEMPTS = 2;
  var UPLOAD_LABELS = [
    "上传", "下载",
    "上傳", "下載",
    "Upload", "Download"
  ];

  var resolving = false;
  var pushingLegacy = false;
  var triedToken = "";
  var pendingToken = "";
  var pendingSince = 0;
  var attemptCount = 0;
  var lastAttemptAt = 0;
  var lastError = "";
  var lastErrorToken = "";
  var verifiedGistKey = "";
  var gistCheckInFlight = false;
  var gistFailKey = "";
  var gistFailAt = 0;
  var GIST_RETRY_MS = 60000;

  /* ---------------- 基础工具 ---------------- */

  function pushToast(type, msg, duration) {
    try {
      if (window.$message && typeof window.$message[type] === "function") {
        window.$message[type](msg, { duration: duration });
        return true;
      }
    } catch (e) {}
    return false;
  }

  function toast(type, msg, duration) {
    var dur = duration || (type === "error" ? 5000 : 2600);
    if (pushToast(type, msg, dur)) {
      // 偶尔与页面自身的欢迎提示交替时，naive-ui 的消息容器会被连带销毁，这里补发一次
      setTimeout(function () {
        try {
          var list = document.querySelectorAll(".n-message");
          var found = false;
          for (var i = 0; i < list.length; i++) {
            if ((list[i].textContent || "").indexOf(msg) >= 0) { found = true; break; }
          }
          if (!found) pushToast(type, msg, dur);
        } catch (e) {}
      }, 700);
      return;
    }
    try { console[type === "error" ? "warn" : "info"]("[enav-sync] " + msg); } catch (e) {}
  }

  function getPinia() {
    try {
      var app = document.getElementById("app") && document.getElementById("app").__vue_app__;
      var gp = app && app.config && app.config.globalProperties;
      return (gp && gp.$pinia) || null;
    } catch (e) { return null; }
  }

  function getStore(id) {
    try {
      var pinia = getPinia();
      return pinia && pinia._s ? pinia._s.get(id) || null : null;
    } catch (e) { return null; }
  }

  function authHeaders(token, withJson) {
    var h = { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" };
    if (withJson) h["Content-Type"] = "application/json";
    return h;
  }

  function filesBody(content) {
    var files = {};
    files[FILE_NAME] = { content: content };
    return files;
  }

  function describeHttpError(status, apiMessage, action) {
    if (status === 401) return "Token 无效或已过期（401），请重新生成后填写";
    if (status === 403) return "Token 没有 Gist 权限或已触发限流（403）" + (apiMessage ? "：" + apiMessage : "");
    if (status === 404) return "找不到云端数据，或 Token 缺少 Gist 权限（404）" + (apiMessage ? "：" + apiMessage : "");
    return action + "失败（HTTP " + status + "）" + (apiMessage ? "：" + apiMessage : "");
  }

  async function readError(r, action) {
    var apiMessage = "";
    try { var j = await r.json(); apiMessage = (j && j.message) || ""; } catch (e) {}
    var err = new Error(describeHttpError(r.status, apiMessage, action));
    err.status = r.status;
    if (r.status === 401 || r.status === 403 || r.status === 404) err.noRetry = true;
    return err;
  }

  /* ---------------- GitHub Gist 操作 ---------------- */

  async function listGists(token) {
    var all = [];
    var url = API + "/gists?per_page=100";
    for (var page = 0; page < 5 && url; page++) {
      var r = await fetch(url, { method: "GET", headers: authHeaders(token, false), cache: "no-store" });
      if (!r.ok) throw await readError(r, "读取 Gist 列表");
      var arr = await r.json();
      if (!Array.isArray(arr) || !arr.length) break;
      all = all.concat(arr);
      if (arr.length < 100) break;
      var next = "";
      try {
        var link = r.headers.get("link") || "";
        var m = link.match(/<([^>]+)>;\s*rel="next"/i);
        if (m) next = m[1];
      } catch (e) {}
      url = next || (API + "/gists?per_page=100&page=" + (page + 2));
    }
    return all;
  }

  function pickSyncGist(gists) {
    var hits = [];
    for (var i = 0; i < gists.length; i++) {
      var g = gists[i];
      if (g && g.files && Object.prototype.hasOwnProperty.call(g.files, FILE_NAME)) hits.push(g);
    }
    if (!hits.length) return null;
    hits.sort(function (a, b) {
      var da = a.description === GIST_DESC ? 1 : 0;
      var db = b.description === GIST_DESC ? 1 : 0;
      if (da !== db) return db - da;
      return String(b.updated_at || "").localeCompare(String(a.updated_at || ""));
    });
    return hits[0];
  }

  async function createGist(token, payload) {
    var r = await fetch(API + "/gists", {
      method: "POST",
      headers: authHeaders(token, true),
      body: JSON.stringify({
        description: GIST_DESC,
        public: false,
        files: filesBody(JSON.stringify(payload, null, 2))
      })
    });
    if (!r.ok) throw await readError(r, "创建 Gist");
    var j = await r.json();
    if (!j || !j.id) throw new Error("创建 Gist 失败：GitHub 返回数据异常");
    return j;
  }

  async function fetchGistPayload(token, gistId) {
    var r = await fetch(API + "/gists/" + encodeURIComponent(gistId), {
      method: "GET",
      headers: authHeaders(token, false),
      cache: "no-store"
    });
    if (!r.ok) throw await readError(r, "下载云端数据");
    var j = await r.json();
    var f = j && j.files && j.files[FILE_NAME];
    if (!f || typeof f.content !== "string") throw new Error("Gist 中没有 " + FILE_NAME + " 文件");
    if (f.truncated) throw new Error("云端数据文件过大，内容被截断，无法自动恢复");
    return JSON.parse(f.content);
  }

  async function uploadGist(token, gistId, payload) {
    var r = await fetch(API + "/gists/" + encodeURIComponent(gistId), {
      method: "PATCH",
      headers: authHeaders(token, true),
      body: JSON.stringify({ files: filesBody(JSON.stringify(payload, null, 2)) })
    });
    if (!r.ok) throw await readError(r, "上传到云端");
    return await r.json().catch(function () { return {}; });
  }

  /* ---------------- 数据打包 / 恢复 ---------------- */

  function buildPayload(setStore, siteStore) {
    var settings = {};
    var state = (setStore && setStore.$state) || {};
    Object.keys(state).forEach(function (k) {
      if (EXCL.indexOf(k) < 0) settings[k] = state[k];
    });
    return {
      todoData: siteStore.todoData || [],
      noteData: siteStore.noteData || [],
      shortcutData: siteStore.shortcutData || [],
      searchHistory: siteStore.searchHistory || [],
      settings: settings
    };
  }

  function countPayload(payload) {
    var items = 0, groups = 0;
    var arr = payload && Array.isArray(payload.shortcutData) ? payload.shortcutData : [];
    for (var i = 0; i < arr.length; i++) {
      var g = arr[i];
      if (!g) continue;
      groups++;
      if (Array.isArray(g.shortcuts)) items += g.shortcuts.length;
    }
    return { groups: groups, items: items };
  }

  function sigShortcuts(arr) {
    if (!Array.isArray(arr)) return "";
    return arr.map(function (g) {
      var list = (g && Array.isArray(g.shortcuts) ? g.shortcuts : []).map(function (s) {
        return ((s && s.name) || "") + "\u0001" + ((s && s.url) || "");
      }).join("\u0002");
      return ((g && g.name) || "") + "\u0003" + list;
    }).sort().join("\u0004");
  }

  /* 本地是否仍是初始（种子）数据：用于判断新设备应自动从云端恢复而不是覆盖云端 */
  function isPristineLocal(siteStore) {
    var seed = window.__ENAV_SEED__;
    if (!seed || !siteStore) return false;
    try {
      if (sigShortcuts(siteStore.shortcutData) !== sigShortcuts(seed.shortcutData)) return false;
      if ((siteStore.todoData || []).length > 0) return false;
      if ((siteStore.noteData || []).length > 0) return false;
      if ((siteStore.searchHistory || []).length > 0) return false;
      return true;
    } catch (e) { return false; }
  }

  function applyCloudPayload(setStore, siteStore, payload) {
    if (!payload || typeof payload !== "object") throw new Error("云端数据格式不正确");
    if (Array.isArray(payload.todoData)) siteStore.todoData = payload.todoData;
    if (Array.isArray(payload.noteData)) siteStore.noteData = payload.noteData;
    if (Array.isArray(payload.shortcutData)) siteStore.shortcutData = payload.shortcutData;
    if (Array.isArray(payload.searchHistory)) siteStore.searchHistory = payload.searchHistory;
    var settings = payload.settings || {};
    Object.keys(settings).forEach(function (k) {
      if (EXCL.indexOf(k) >= 0) return;
      // customEngines / hiddenEngines 由 shortcut-tools.js 维护，可能尚未挂到 $state 上
      if (Object.prototype.hasOwnProperty.call(setStore.$state, k) || k === "customEngines" || k === "hiddenEngines") {
        setStore.$state[k] = settings[k];
      }
    });
  }

  /* 已保存的 Gist ID 可能因以下原因失效：Gist 被删除、换了 Token（换了账号/权限）。
   * 此时主程序的上传/下载只会报 404，且 Gist ID 输入框已被隐藏无法清空。
   * 这里在启动和 Token/Gist ID 变化时轻量校验一次：确认 404 就清掉旧关联，
   * 交给下面的「仅凭 Token」流程重新查找或创建 Gist。 */
  function clearStoredGist(setStore) {
    try { setStore.autoSync = false; } catch (e) {}
    try { setStore.gistId = ""; } catch (e) {}
    try { setStore.hasSynced = false; } catch (e) {}
    try {
      var ls = JSON.parse(localStorage.getItem("setData") || "null");
      if (ls) {
        delete ls.gistId;
        ls.hasSynced = false;
        ls.autoSync = false;
        localStorage.setItem("setData", JSON.stringify(ls));
      }
    } catch (e) {}
    // 让后续仅 Token 流程立即重新解析（不沿用旧的尝试计数）
    verifiedGistKey = "";
    triedToken = "";
    attemptCount = 0;
    pendingToken = "";
  }

  function maybeVerifyGist(setStore, token, gistId) {
    var key = token + "|" + gistId;
    if (verifiedGistKey === key || gistCheckInFlight) return;
    var now = Date.now();
    if (gistFailKey === key && now - gistFailAt < GIST_RETRY_MS) return;
    gistCheckInFlight = true;
    fetch(API + "/gists/" + encodeURIComponent(gistId), {
      method: "GET",
      headers: authHeaders(token, false),
      cache: "no-store"
    }).then(function (r) {
      if (r.ok) {
        verifiedGistKey = key;
        gistFailKey = "";
        return;
      }
      if (r.status === 404 || r.status === 410) {
        var cur = getStore("setData");
        if (!cur || !isSameToken(cur, token) || String(cur.gistId || "").trim() !== gistId) return;
        clearStoredGist(cur);
        lastError = "";
        lastErrorToken = "";
        toast("info", "原云端 Gist 已不存在（可能被删除或换了 Token），正在重新关联云端…", 4000);
        return;
      }
      // 401/403/网络异常：保留现有配置，稍后重试
      gistFailKey = key;
      gistFailAt = Date.now();
    }, function () {
      gistFailKey = key;
      gistFailAt = Date.now();
    }).then(function () {
      gistCheckInFlight = false;
    });
  }

  /* ---------------- 核心流程：仅凭 Token 完成配置 ---------------- */

  function isSameToken(setStore, token) {
    return String(setStore.githubToken || "").trim() === token;
  }

  async function configureFromToken(setStore, siteStore, token) {
    resolving = true;
    try {
      var gists = await listGists(token);
      var existing = pickSyncGist(gists);
      var localPayload = buildPayload(setStore, siteStore);
      var localCount = countPayload(localPayload);

      if (existing) {
        var id = existing.id;
        var intentPush = false;
        try { intentPush = sessionStorage.getItem(INTENT_KEY) === "push"; } catch (e) {}

        // 新设备（本地还是初始数据）：自动从云端恢复，而不是把初始数据盖上去
        if (!intentPush && isPristineLocal(siteStore)) {
          var cloudPayload = await fetchGistPayload(token, id);
          var cloudCount = countPayload(cloudPayload);
          if (cloudCount.items > 0) {
            if (!isSameToken(setStore, token)) return;
            applyCloudPayload(setStore, siteStore, cloudPayload);
            setStore.gistId = id;
            setStore.autoSync = true;
            setStore.hasSynced = true;
            lastError = ""; lastErrorToken = "";
            toast("success", "云同步已开启：已从云端恢复 " + cloudCount.groups + " 组 / " + cloudCount.items + " 个书签", 4000);
            return;
          }
          // 云端是空的：把本地数据补传上去
          await uploadGist(token, id, localPayload);
          if (!isSameToken(setStore, token)) return;
          setStore.gistId = id;
          setStore.autoSync = true;
          setStore.hasSynced = true;
          lastError = ""; lastErrorToken = "";
          toast("success", "云同步已开启：已关联云端 Gist 并上传 " + localCount.groups + " 组 / " + localCount.items + " 个书签", 4000);
          return;
        }

        // 本地已有自己的数据：关联已有 Gist 并把本地数据上传（与旧版配置页行为一致）
        setStore.gistId = id;
        setStore.autoSync = true;
        await uploadGist(token, id, localPayload);
        setStore.hasSynced = true;
        lastError = ""; lastErrorToken = "";
        toast("success", "云同步已开启：已关联已有 Gist 并上传 " + localCount.groups + " 组 / " + localCount.items + " 个书签", 4000);
        return;
      }

      // 账号下还没有同步用的 Gist：自动创建一个私有 Gist
      var created = await createGist(token, localPayload);
      if (!isSameToken(setStore, token)) return;
      setStore.gistId = created.id;
      setStore.autoSync = true;
      setStore.hasSynced = true;
      lastError = ""; lastErrorToken = "";
      toast("success", "云同步已开启：已自动创建私有 Gist 并上传 " + localCount.groups + " 组 / " + localCount.items + " 个书签", 4000);
    } catch (err) {
      var msg = (err && err.message) || String(err);
      lastError = msg;
      lastErrorToken = token;
      if (err && err.noRetry) attemptCount = MAX_ATTEMPTS;
      toast("error", "云同步自动配置失败：" + msg);
    } finally {
      resolving = false;
      try { sessionStorage.removeItem(INTENT_KEY); } catch (e) {}
    }
  }

  /* 兼容旧版配置页：带 gist 参数时会要求把本地数据推到指定 Gist */
  async function maybeHandleIntentPush(setStore, siteStore, token) {
    var intent = "";
    try { intent = sessionStorage.getItem(INTENT_KEY) || ""; } catch (e) {}
    if (intent !== "push" || pushingLegacy || resolving) return;
    if (!setStore.githubToken || !setStore.gistId) return;
    pushingLegacy = true;
    try {
      var payload = buildPayload(setStore, siteStore);
      await uploadGist(token, String(setStore.gistId), payload);
      setStore.autoSync = true;
      setStore.hasSynced = true;
      var c = countPayload(payload);
      toast("success", "云同步已开启：已上传 " + c.groups + " 组 / " + c.items + " 个书签", 4000);
    } catch (err) {
      toast("error", "云同步上传失败：" + ((err && err.message) || String(err)));
    } finally {
      pushingLegacy = false;
      try { sessionStorage.removeItem(INTENT_KEY); } catch (e) {}
    }
  }

  /* ---------------- 设置面板 UI 调整 ---------------- */

  function langOf(setStore) {
    var l = String((setStore && setStore.language) || "zh-CN");
    if (l.indexOf("en") === 0) return "en";
    if (l.indexOf("zh-TW") === 0 || l.indexOf("zh-HK") === 0) return "tw";
    return "cn";
  }

  var TOKEN_TIP = {
    cn: "只需填写 Token（需有 Gists 读写权限）：会自动创建/关联私有 Gist，改动约 3 秒后自动上传",
    tw: "只需填寫 Token（需有 Gists 讀寫權限）：會自動建立/關聯私有 Gist，改動約 3 秒後自動上傳",
    en: "Token only (needs Gists read & write): the private Gist is created or linked automatically, and changes upload after ~3s"
  };

  function findSettingRow(title) {
    var rows = document.querySelectorAll(".set-item");
    for (var i = 0; i < rows.length; i++) {
      var first = rows[i].querySelector("span");
      if (first && (first.textContent || "").trim() === title) return rows[i];
    }
    return null;
  }

  function applyDomTweaks() {
    if (!document.querySelector(".set-item")) return;
    var setStore = getStore("setData");

    // 隐藏 Gist ID 一行：只需 Token
    var gistRow = findSettingRow("Gist ID");
    if (gistRow && gistRow.style.display !== "none") {
      gistRow.style.display = "none";
      gistRow.setAttribute("data-enav-auto-hidden", "1");
    }

    // Token 提示语改为“只需 Token”
    var tokenRow = findSettingRow("GitHub Token");
    if (tokenRow) {
      var spans = tokenRow.querySelectorAll("span");
      if (spans.length >= 2) {
        var tip = TOKEN_TIP[langOf(setStore)];
        if (spans[1].textContent !== tip) spans[1].textContent = tip;
      }
    }
  }

  /* Token 未就绪时点“上传/下载”，给出明确提示而不是误导性的“请先填写 Gist ID” */
  function onCaptureClick(e) {
    var t = e.target;
    var btn = t && t.closest ? t.closest("button") : null;
    if (!btn) return;
    var label = (btn.textContent || "").trim();
    if (UPLOAD_LABELS.indexOf(label) < 0) return;
    var setStore = getStore("setData");
    if (!setStore) return;
    var token = String(setStore.githubToken || "").trim();
    if (!token || setStore.gistId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (resolving) {
      toast("info", "正在自动关联云端 Gist，请稍候…");
    } else if (lastError && lastErrorToken === token) {
      toast("error", "云同步尚未就绪：" + lastError);
    } else {
      toast("info", "正在自动关联云端 Gist，请稍候…");
    }
  }
  document.addEventListener("click", onCaptureClick, true);

  /* ---------------- 启动：等待应用挂载后接管 ---------------- */

  function tick() {
    try { applyDomTweaks(); } catch (e) {}

    var setStore = getStore("setData");
    var siteStore = getStore("siteData");
    if (!setStore || !siteStore) return;

    var token = String(setStore.githubToken || "").trim();
    if (!token) {
      triedToken = ""; pendingToken = ""; attemptCount = 0; lastError = ""; lastErrorToken = "";
      return;
    }

    if (setStore.gistId) {
      maybeHandleIntentPush(setStore, siteStore, token);
      maybeVerifyGist(setStore, token, String(setStore.gistId).trim());
      return;
    }
    if (resolving) return;

    var now = Date.now();
    if (token !== pendingToken) { pendingToken = token; pendingSince = now; }
    if (token !== triedToken) {
      if (now - pendingSince < STABLE_MS) return; // 等输入/粘贴稳定，避免拿半截 Token 去请求
      triedToken = token;
      attemptCount = 0;
    }
    if (attemptCount >= MAX_ATTEMPTS) return;
    if (attemptCount > 0 && now - lastAttemptAt < RETRY_MS) return;

    attemptCount++;
    lastAttemptAt = now;
    configureFromToken(setStore, siteStore, token);
  }

  /* 支持直接打开 index.html#token=xxx（可选旧参数 &gist=xxx）完成配置 */
  function consumeStartupHash() {
    var raw = (location.hash || "").replace(/^#/, "");
    if (!raw || raw.indexOf("token=") < 0) return;
    var params;
    try { params = new URLSearchParams(raw); } catch (e) { return; }
    var token = (params.get("token") || "").trim();
    if (!token) return;
    try {
      var setData = JSON.parse(localStorage.getItem("setData") || "{}") || {};
      setData.githubToken = token;
      setData.autoSync = true;
      var legacyGist = (params.get("gist") || "").trim();
      if (legacyGist) {
        setData.gistId = legacyGist;
        setData.hasSynced = true;
      } else {
        delete setData.gistId;
        setData.hasSynced = false;
      }
      localStorage.setItem("setData", JSON.stringify(setData));
      if (legacyGist) { try { sessionStorage.setItem(INTENT_KEY, "push"); } catch (e) {} }
    } catch (e) {}
    try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {}
  }

  consumeStartupHash();
  setInterval(tick, 600);
})();
