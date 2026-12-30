(function () {
  if (window.__enavSyncGuardInstalled) return;
  window.__enavSyncGuardInstalled = true;

  var origFetch = window.fetch.bind(window);
  var chain = Promise.resolve();
  var lastBlocked = null;

  var CSS = [
    "#enav-syncguard{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font-family:system-ui,-apple-system,'Segoe UI','Microsoft YaHei',sans-serif}",
    "#enav-syncguard .esg-box{width:480px;max-width:100%;background:#111419;border:1px solid #2a303a;border-radius:14px;padding:22px 24px 18px;color:#e6e8ec;box-shadow:0 24px 70px rgba(0,0,0,.65);box-sizing:border-box}",
    "#enav-syncguard .esg-title{font-size:16px;font-weight:600;margin:0 0 12px;display:flex;align-items:center;gap:8px}",
    "#enav-syncguard .esg-dot{width:9px;height:9px;border-radius:50%;background:#f0a020;box-shadow:0 0 0 4px rgba(240,160,32,.18);flex:none}",
    "#enav-syncguard .esg-desc{font-size:13px;line-height:1.7;color:#c3c9d2;margin:0 0 10px}",
    "#enav-syncguard .esg-num{color:#fff;font-weight:600}",
    "#enav-syncguard .esg-red{color:#ff8f8f;font-weight:600}",
    "#enav-syncguard .esg-tip{font-size:12px;line-height:1.6;color:#8d95a1;margin:0 0 18px}",
    "#enav-syncguard .esg-actions{display:flex;justify-content:flex-end;gap:10px}",
    "#enav-syncguard button{cursor:pointer;height:36px;padding:0 16px;border-radius:9px;font-size:13px;border:1px solid transparent;transition:background-color .15s}",
    "#enav-syncguard .esg-cancel{background:#1f2530;border-color:#303847;color:#e6e8ec}",
    "#enav-syncguard .esg-cancel:hover{background:#2a3240}",
    "#enav-syncguard .esg-ok{background:#3a1f22;border-color:#6b3439;color:#ffb9b9}",
    "#enav-syncguard .esg-ok:hover{background:#4a262a}"
  ].join("\n");

  function injectStyle() {
    if (document.getElementById("enav-syncguard-style")) return;
    var st = document.createElement("style");
    st.id = "enav-syncguard-style";
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function confirmUpload(cloudCount, localCount, removed, pct) {
    injectStyle();
    return new Promise(function (resolve) {
      var old = document.getElementById("enav-syncguard");
      if (old) old.remove();
      var wrap = document.createElement("div");
      wrap.id = "enav-syncguard";
      wrap.setAttribute("role", "alertdialog");
      wrap.setAttribute("aria-modal", "true");
      wrap.innerHTML =
        '<div class="esg-box">' +
        '<div class="esg-title"><span class="esg-dot"></span>同步保护：书签数量突然减少</div>' +
        '<p class="esg-desc">云端当前有 <span class="esg-num">' + cloudCount + '</span> 个书签，本次准备上传 <span class="esg-num">' + localCount + '</span> 个，' +
        '<span class="esg-red">减少 ' + removed + ' 个（约 ' + pct + '%）</span>。已暂停上传，云端数据暂未改动。</p>' +
        '<p class="esg-tip">可能是误删了分组/书签、本地数据被重置，或另一台旧设备的快照。确认这是你想要的结果再继续覆盖云端。</p>' +
        '<div class="esg-actions">' +
        '<button type="button" class="esg-cancel" id="enav-sg-cancel">取消上传（推荐）</button>' +
        '<button type="button" class="esg-ok" id="enav-sg-confirm">仍要上传覆盖云端</button>' +
        '</div></div>';
      document.body.appendChild(wrap);

      function cleanup(result) {
        document.removeEventListener("keydown", onKey, true);
        wrap.remove();
        resolve(result);
      }
      function onKey(e) {
        if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cleanup(false); }
      }
      document.addEventListener("keydown", onKey, true);
      wrap.querySelector("#enav-sg-cancel").addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation(); cleanup(false);
      });
      wrap.querySelector("#enav-sg-confirm").addEventListener("click", function (e) {
        e.preventDefault(); e.stopPropagation(); cleanup(true);
      });
      wrap.querySelector("#enav-sg-cancel").focus();
    });
  }

  function countShortcuts(payload) {
    if (!payload || !Array.isArray(payload.shortcutData)) return null;
    var n = 0, g = 0;
    for (var i = 0; i < payload.shortcutData.length; i++) {
      var grp = payload.shortcutData[i];
      if (grp && Array.isArray(grp.shortcuts)) { n += grp.shortcuts.length; g++; }
    }
    return { items: n, groups: g };
  }

  async function getCloudPayload(url, token) {
    var r = await origFetch(url, {
      method: "GET",
      headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" },
      cache: "no-store"
    });
    if (!r.ok) return null;
    var j = await r.json();
    var f = j && j.files && j.files["enavigation.json"];
    if (!f || typeof f.content !== "string") return null;
    return JSON.parse(f.content);
  }

  function blockResponse(msg) {
    return new Response(JSON.stringify({ message: msg }), {
      status: 409,
      headers: { "Content-Type": "application/json" }
    });
  }

  async function inspectAndDecide(url, init, input) {
    try {
      var headers = new Headers((init && init.headers) || (input && input.headers) || {});
      var auth = headers.get("Authorization") || "";
      var token = auth.replace(/^(Bearer|token)\s+/i, "").trim();
      if (!token) return { pass: true };
      var bodyText = init && init.body;
      if (typeof bodyText !== "string") return { pass: true };
      var body = JSON.parse(bodyText);
      var file = body && body.files && body.files["enavigation.json"];
      if (!file || typeof file.content !== "string") return { pass: true };
      var payload = JSON.parse(file.content);
      var local = countShortcuts(payload);
      if (!local) return { pass: true };

      var cloud = null;
      try { cloud = await getCloudPayload(url, token); } catch (e) { cloud = null; }
      var remote = countShortcuts(cloud);
      if (!remote || remote.items <= 0) return { pass: true };

      var removed = remote.items - local.items;
      var suspicious = false;
      if (local.items === 0) suspicious = true;
      else if (local.items < remote.items * 0.5 && removed >= 5) suspicious = true;
      if (!suspicious) return { pass: true };

      var sig = url + "|" + local.groups + "|" + local.items;
      if (lastBlocked === sig) {
        return { pass: false, response: blockResponse("已取消上传：书签数量从 " + remote.items + " 个骤减到 " + local.items + " 个（此次已拦截，云端保持不变）") };
      }

      var pct = Math.round((removed / remote.items) * 100);
      var ok = await confirmUpload(remote.items, local.items, removed, pct);
      if (ok) {
        lastBlocked = null;
        return { pass: true };
      }
      lastBlocked = sig;
      return { pass: false, response: blockResponse("已取消上传：书签数量从 " + remote.items + " 个骤减到 " + local.items + " 个，云端保持不变") };
    } catch (e) {
      return { pass: true };
    }
  }

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";
    var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    if (method === "PATCH" && /^https:\/\/api\.github\.com\/gists\//.test(url)) {
      var run = chain.then(function () {
        return inspectAndDecide(url, init, input);
      }).then(function (res) {
        if (res.pass) return origFetch(input, init);
        return res.response;
      });
      chain = run.then(function () {}, function () {});
      return run;
    }
    return origFetch(input, init);
  };
})();
