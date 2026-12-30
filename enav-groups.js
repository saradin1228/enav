(function () {
  "use strict";
  var KEY = "enavCollapsedGroups";
  var collapsed = {};
  var scheduled = false;

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (Array.isArray(saved)) {
      saved.forEach(function (n) {
        collapsed[String(n)] = true;
      });
    }
  } catch (e) {}

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(Object.keys(collapsed)));
    } catch (e) {}
  }

  function groupName(group) {
    var el = group.querySelector(":scope > .group-header .group-meta strong");
    return el ? el.textContent.trim() : "";
  }

  function applyGroup(group, name, btn) {
    var isCollapsed = !!collapsed[name];
    group.classList.toggle("enav-collapsed", isCollapsed);
    if (btn) {
      btn.setAttribute("aria-expanded", isCollapsed ? "false" : "true");
      btn.title = isCollapsed ? "展开分组" : "收起分组";
      btn.setAttribute("aria-label", (isCollapsed ? "展开分组 " : "收起分组 ") + name);
    }
  }

  function toggle(name, group, btn) {
    if (collapsed[name]) delete collapsed[name];
    else collapsed[name] = true;
    save();
    applyGroup(group, name, btn);
    updateAllLabel();
  }

  function isPinnedGroup(group) {
    var sec = group.closest ? group.closest(".shortcut-section") : null;
    if (!sec) return true;
    var t = sec.querySelector(".section-title");
    var text = t ? t.textContent : "";
    return /置顶|置頂|pinned/i.test(text || "");
  }

  function allNames() {
    var names = [];
    var groups = document.querySelectorAll("#main .shortcut-group");
    for (var i = 0; i < groups.length; i++) {
      if (!isPinnedGroup(groups[i])) continue;
      var n = groupName(groups[i]);
      if (n && names.indexOf(n) < 0) names.push(n);
    }
    return names;
  }

  function updateAllLabel() {
    var btn = document.querySelector(".enav-collapse-all");
    if (!btn) return;
    var names = allNames();
    var allCollapsed = names.length > 0 && names.every(function (n) { return !!collapsed[n]; });
    btn.textContent = allCollapsed ? "全部展开" : "全部收起";
  }

  function ensureToolbarButton() {
    var toolbar = document.querySelector("#main .shortcut-toolbar");
    if (!toolbar) return;
    var existing = toolbar.querySelector(".enav-collapse-all");
    if (allNames().length === 0) {
      if (existing) existing.remove();
      return;
    }
    if (existing) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "enav-collapse-all";
    btn.textContent = "全部收起";
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var names = allNames();
      var allCollapsed = names.length > 0 && names.every(function (n) { return !!collapsed[n]; });
      names.forEach(function (n) {
        if (allCollapsed) delete collapsed[n];
        else collapsed[n] = true;
      });
      save();
      ensureButtons();
    });
    toolbar.insertBefore(btn, toolbar.firstChild);
  }

  function ensureButtons() {
    scheduled = false;
    ensureToolbarButton();
    var groups = document.querySelectorAll("#main .shortcut-group");
    for (var i = 0; i < groups.length; i++) {
      var group = groups[i];
      if (!isPinnedGroup(group)) continue;
      var name = groupName(group);
      if (!name) continue;
      var header = group.querySelector(":scope > .group-header");
      if (!header || header.querySelector(".enav-collapse-btn")) {
        applyGroup(group, name, header ? header.querySelector(".enav-collapse-btn") : null);
        continue;
      }
      var actions = header.querySelector(".group-actions");
      if (!actions) continue;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "enav-collapse-btn";
      btn.draggable = false;
      btn.innerHTML = '<span class="enav-chev" aria-hidden="true"></span>';
      btn.addEventListener("mousedown", function (e) {
        e.stopPropagation();
      });
      btn.addEventListener("pointerdown", function (e) {
        e.stopPropagation();
      });
      btn.addEventListener("dragstart", function (e) {
        e.preventDefault();
        e.stopPropagation();
      });
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var g = this.closest(".shortcut-group");
        if (!g) return;
        var n = groupName(g);
        if (n) toggle(n, g, this);
      });
      actions.insertBefore(btn, actions.firstChild);
      applyGroup(group, name, btn);
    }
    updateAllLabel();
  }

  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(ensureButtons, 80);
  }

  function start() {
    var main = document.getElementById("main");
    if (!main) {
      setTimeout(start, 400);
      return;
    }
    ensureButtons();
    var obs = new MutationObserver(schedule);
    obs.observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    window.__enavCollapseGroups = { refresh: ensureButtons };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      setTimeout(start, 300);
    });
  } else {
    setTimeout(start, 300);
  }
})();
