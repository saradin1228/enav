(function () {
  "use strict";
  var panel = null;
  var items = [];
  var activeIndex = -1;
  var bound = false;

  function readData() {
    try {
      var d = JSON.parse(localStorage.getItem("siteData") || "{}");
      return Array.isArray(d.shortcutData) ? d.shortcutData : [];
    } catch (e) {
      return [];
    }
  }

  function buildIndex() {
    var list = [];
    readData().forEach(function (g) {
      (g.shortcuts || []).forEach(function (s) {
        list.push({ name: String(s.name || ""), url: String(s.url || ""), group: String(g.name || "") });
      });
    });
    return list;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement("div");
    panel.id = "enav-qres";
    panel.setAttribute("role", "listbox");
    document.body.appendChild(panel);
    panel.addEventListener("mousedown", function (e) {
      e.preventDefault();
    });
    panel.addEventListener("click", function (e) {
      var row = e.target && e.target.closest ? e.target.closest(".enav-qrow") : null;
      if (row) openItem(parseInt(row.getAttribute("data-idx"), 10));
      e.stopPropagation();
    });
    return panel;
  }

  function hide() {
    if (panel) panel.classList.remove("show");
    document.body.classList.remove("enav-qs-open");
    activeIndex = -1;
  }

  function mark() {
    if (!panel) return;
    var rows = panel.querySelectorAll(".enav-qrow");
    for (var i = 0; i < rows.length; i++) {
      rows[i].classList.toggle("active", i === activeIndex);
    }
  }

  function openItem(i) {
    var it = items[i];
    if (!it) return;
    hide();
    var tiles = document.querySelectorAll("#main .shortcut-item");
    for (var k = 0; k < tiles.length; k++) {
      var nm = tiles[k].querySelector(".name");
      if (nm && nm.textContent.trim() === it.name) {
        tiles[k].click();
        return;
      }
    }
    window.open(it.url, "_blank", "noopener");
  }

  function update() {
    var input = document.getElementById("main-input");
    if (!input) return;
    var q = input.value.trim().toLowerCase();
    if (!q) {
      hide();
      return;
    }
    var all = buildIndex();
    var hits = [];
    for (var i = 0; i < all.length; i++) {
      var it = all[i];
      var n = it.name.toLowerCase();
      var u = it.url.toLowerCase();
      var g = it.group.toLowerCase();
      var score = -1;
      if (n === q) score = 0;
      else if (n.indexOf(q) === 0) score = 1;
      else if (n.indexOf(q) > 0) score = 2;
      else if (g.indexOf(q) > -1) score = 3;
      else if (u.indexOf(q) > -1) score = 4;
      if (score >= 0) hits.push({ it: it, score: score });
    }
    hits.sort(function (a, b) {
      return a.score - b.score || a.it.name.length - b.it.name.length;
    });
    items = hits.slice(0, 24).map(function (h) {
      return h.it;
    });
    if (!items.length) {
      hide();
      return;
    }
    var p = ensurePanel();
    var base = document.querySelector("#main .search-input .all");
    if (base) {
      var r = base.getBoundingClientRect();
      p.style.top = Math.round(r.bottom + 8) + "px";
      p.style.left = Math.round(r.left) + "px";
      p.style.width = Math.round(r.width) + "px";
    }
    var html = '<div class="enav-qhead">书签匹配 ' + hits.length + ' 个 · ↑↓ 选择 · Enter 打开</div>';
    for (var j = 0; j < items.length; j++) {
      var item = items[j];
      var host = "";
      try {
        host = new URL(item.url).hostname.replace(/^www\./, "");
      } catch (e) {}
      html +=
        '<div class="enav-qrow" data-idx="' +
        j +
        '"><span class="enav-qname">' +
        esc(item.name) +
        '</span><span class="enav-qgroup">' +
        esc(item.group) +
        '</span><span class="enav-qhost">' +
        esc(host) +
        "</span></div>";
    }
    p.innerHTML = html;
    p.classList.add("show");
    document.body.classList.add("enav-qs-open");
    if (activeIndex < 0 || activeIndex >= items.length) activeIndex = 0;
    mark();
  }

  function onKey(e) {
    if (!panel || !panel.classList.contains("show")) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      e.stopImmediatePropagation();
      activeIndex = (activeIndex + 1) % items.length;
      mark();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      e.stopImmediatePropagation();
      activeIndex = (activeIndex - 1 + items.length) % items.length;
      mark();
    } else if (e.key === "Enter") {
      e.preventDefault();
      e.stopImmediatePropagation();
      openItem(activeIndex);
    } else if (e.key === "Escape") {
      e.stopImmediatePropagation();
      hide();
    }
  }

  function onInput(e) {
    if (e.target && e.target.id === "main-input") {
      activeIndex = -1;
      update();
    }
  }

  function bind() {
    if (bound) return true;
    var input = document.getElementById("main-input");
    if (!input) return false;
    bound = true;
    input.addEventListener("input", onInput);
    input.addEventListener("keydown", onKey, true);
    document.addEventListener(
      "mousedown",
      function (e) {
        if (!panel || !panel.classList.contains("show")) return;
        if (!panel.contains(e.target) && e.target !== input) hide();
      },
      true
    );
    window.addEventListener("resize", function () {
      if (panel && panel.classList.contains("show")) update();
    });
    return true;
  }

  var tries = 0;
  var timer = setInterval(function () {
    if (bind() || ++tries > 60) clearInterval(timer);
  }, 500);

  window.__enavQuickSearch = { update: update, hide: hide, rebind: bind };
})();
