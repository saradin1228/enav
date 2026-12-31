(function () {
  if (window.__enavFoldersInstalled) return;
  window.__enavFoldersInstalled = true;

  var ORDER_KEY = "enavFolderOrder";
  var FOLDER_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true">' +
    '<path d="M3 6.8A2.8 2.8 0 0 1 5.8 4h3.4c.75 0 1.46.3 1.98.83L12.4 6H18.2A2.8 2.8 0 0 1 21 8.8v8.4A2.8 2.8 0 0 1 18.2 20H5.8A2.8 2.8 0 0 1 3 17.2V6.8Z"/>' +
    '<path class="ef-front" d="M3 9.4h18v7.8A2.8 2.8 0 0 1 18.2 20H5.8A2.8 2.8 0 0 1 3 17.2V9.4Z"/>' +
    '</svg>';

  var modal = null;
  var currentTiles = [];
  var isDraggingFolder = false;
  var movedActions = null;
  var folderCurrentName = "";
  var dragShortcutInfo = null;
  var folderSig = "";
  var folderMenuSource = "";

  function getOrder() {
    try {
      var v = JSON.parse(localStorage.getItem(ORDER_KEY) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveOrder(order) {
    try { localStorage.setItem(ORDER_KEY, JSON.stringify(order)); } catch (e) {}
  }

  /* ---------- 置顶 / 取消置顶（直接更新应用状态仓库，自动持久化并触发云同步） ---------- */

  function getSiteStore() {
    try {
      var app = document.getElementById("app").__vue_app__;
      var gp = app && app.config && app.config.globalProperties;
      var pinia = gp && gp.$pinia;
      return pinia ? pinia._s.get("siteData") : null;
    } catch (e) { return null; }
  }

  function setPinned(name, pinned) {
    var store = getSiteStore();
    if (!store || !Array.isArray(store.shortcutData)) return false;
    var arr = store.shortcutData.slice();
    var idx = -1;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] && arr[i].name === name) { idx = i; break; }
    }
    if (idx < 0) return false;
    if (!!arr[idx].pinned === !!pinned) return true;
    var g = Object.assign({}, arr[idx], { pinned: !!pinned });
    var rest = arr.filter(function (_, i) { return i !== idx; });
    if (pinned) {
      var pinCount = 0;
      for (var j = 0; j < rest.length; j++) if (rest[j].pinned) pinCount++;
      rest.splice(pinCount, 0, g);
    } else {
      rest.push(g);
    }
    store.shortcutData = rest;
    return true;
  }

  function notifyMoved(toName) {
    try {
      if (window.$message && typeof window.$message.success === "function") {
        window.$message.success("已移动到「" + toName + "」");
      }
    } catch (e) {}
  }

  function moveShortcut(fromName, sc, toName) {
    if (!fromName || !toName || fromName === toName || !sc) return false;
    var store = getSiteStore();
    if (!store || !Array.isArray(store.shortcutData)) return false;
    var arr = store.shortcutData.map(function (g) {
      return Object.assign({}, g, { shortcuts: Array.isArray(g.shortcuts) ? g.shortcuts.slice() : [] });
    });
    var src = null, dst = null;
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].name === fromName) src = arr[i];
      if (arr[i].name === toName) dst = arr[i];
    }
    if (!src || !dst || src === dst) return false;
    var idx = -1;
    if (sc.id !== null && sc.id !== undefined) {
      for (var j = 0; j < src.shortcuts.length; j++) {
        if (src.shortcuts[j].id === sc.id) { idx = j; break; }
      }
    }
    if (idx < 0) {
      for (var k = 0; k < src.shortcuts.length; k++) {
        if (src.shortcuts[k].name === sc.name) { idx = k; break; }
      }
    }
    if (idx < 0 && typeof sc.idx === "number" && sc.idx >= 0 && sc.idx < src.shortcuts.length) idx = sc.idx;
    if (idx < 0) return false;
    var moved = src.shortcuts.splice(idx, 1)[0];
    if (!moved) return false;
    dst.shortcuts.push(moved);
    store.shortcutData = arr;
    return true;
  }

  function ensurePinZone() {
    var zone = document.getElementById("enav-pin-dropzone");
    if (!zone) {
      zone = document.createElement("div");
      zone.id = "enav-pin-dropzone";
      zone.innerHTML = '<div class="enav-pin-drop-inner"><span class="enav-pin-mark">置顶</span><span>拖到这里置顶分组（可放多个）</span></div>';
      document.body.appendChild(zone);
    }
    return zone;
  }

  function clearOverlays() {
    var els = document.querySelectorAll(".enav-pin-over, .enav-unpin-over, .enav-drop-over, .enav-shortcut-over");
    for (var i = 0; i < els.length; i++) els[i].classList.remove("enav-pin-over", "enav-unpin-over", "enav-drop-over", "enav-shortcut-over");
    var chips = document.querySelectorAll(".efv-target.over");
    for (var j = 0; j < chips.length; j++) chips[j].classList.remove("over");
  }

  function bindGlobalDrag() {
    if (window.__enavPinDragBound) return;
    window.__enavPinDragBound = true;
    document.addEventListener("dragover", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (isDraggingFolder) {
        var zone = t.closest("#enav-pin-dropzone");
        var pinSec = t.closest(".shortcut-section");
        if (pinSec && !isPinnedSection(pinSec)) pinSec = null;
        if (zone || pinSec) {
          e.preventDefault();
          try { e.dataTransfer.dropEffect = "move"; } catch (err) {}
          if (zone) zone.classList.add("enav-drop-over");
          if (pinSec) pinSec.classList.add("enav-pin-over");
        }
      } else {
        var draggingGroup = document.querySelector("#main .shortcut-group.dragging");
        if (draggingGroup) {
          var sec = draggingGroup.closest(".shortcut-section");
          if (sec && isPinnedSection(sec)) {
            var shelf = t.closest(".enav-folders");
            if (shelf) {
              e.preventDefault();
              try { e.dataTransfer.dropEffect = "move"; } catch (err) {}
              shelf.classList.add("enav-unpin-over");
            }
          }
          return;
        }
        var draggingShortcut = document.querySelector("#main .shortcut-item.dragging");
        if (draggingShortcut) {
          var card = t.closest(".enav-folder");
          if (card) {
            e.preventDefault();
            try { e.dataTransfer.dropEffect = "move"; } catch (err) {}
            card.classList.add("enav-shortcut-over");
          }
        }
      }
    }, true);
    document.addEventListener("dragleave", function (e) {
      var t = e.target;
      if (!t || !t.classList) return;
      if (t.id === "enav-pin-dropzone") t.classList.remove("enav-drop-over");
      if (t.classList.contains("shortcut-section")) t.classList.remove("enav-pin-over");
      if (t.classList.contains("enav-folders")) t.classList.remove("enav-unpin-over");
      if (t.classList.contains("enav-folder")) t.classList.remove("enav-shortcut-over");
    }, true);
    document.addEventListener("drop", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (isDraggingFolder) {
        var zone = t.closest("#enav-pin-dropzone");
        var pinSec = t.closest(".shortcut-section");
        if (pinSec && !isPinnedSection(pinSec)) pinSec = null;
        if (zone || pinSec) {
          e.preventDefault();
          e.stopPropagation();
          var card = document.querySelector("#main .enav-folder.dragging");
          var name = card ? card.getAttribute("data-name") : null;
          if (name) setPinned(name, true);
          clearOverlays();
        }
      } else {
        var draggingGroup = document.querySelector("#main .shortcut-group.dragging");
        if (draggingGroup) {
          var sec = draggingGroup.closest(".shortcut-section");
          var shelf = t.closest(".enav-folders");
          if (shelf && sec && isPinnedSection(sec)) {
            e.preventDefault();
            e.stopPropagation();
            var strong = draggingGroup.querySelector(".group-meta strong");
            var nm = strong ? strong.textContent.trim() : null;
            if (nm) setPinned(nm, false);
            clearOverlays();
          }
          return;
        }
        var draggingShortcut = document.querySelector("#main .shortcut-item.dragging");
        if (draggingShortcut) {
          var fcard = t.closest(".enav-folder");
          if (fcard) {
            e.preventDefault();
            e.stopPropagation();
            var fromGrp = draggingShortcut.closest(".shortcut-group");
            var fromStrong = fromGrp ? fromGrp.querySelector(".group-meta strong") : null;
            var fromName = fromStrong ? fromStrong.textContent.trim() : "";
            var nmEl = draggingShortcut.querySelector(".name");
            var scName = nmEl ? nmEl.textContent.trim() : "";
            var toName = fcard.getAttribute("data-name");
            if (moveShortcut(fromName, { name: scName, idx: -1 }, toName)) {
              notifyMoved(toName);
            }
            clearOverlays();
          }
        }
      }
    }, true);
    document.addEventListener("dragend", function () {
      document.body.classList.remove("enav-folder-dragging");
      clearOverlays();
    }, true);
  }

  function isPinnedSection(sec) {
    var t = sec.querySelector(".section-title");
    var text = t ? t.textContent : sec.textContent;
    return /置顶|置頂|pinned/i.test(text || "");
  }

  function getSectionTitle(sec) {
    var t = sec.querySelector(".section-title");
    return t ? t.textContent.trim() : "";
  }

  function getGroupName(group) {
    var n = group.querySelector(".group-meta strong");
    return n ? n.textContent.trim() : "";
  }

  function getGroupCount(group) {
    var tiles = group.querySelectorAll(".shortcut-item:not(.add-card)");
    return tiles.length;
  }

  function findDomGroup(name) {
    var gs = document.querySelectorAll("#main .shortcut-group");
    for (var i = 0; i < gs.length; i++) {
      if (getGroupName(gs[i]) === name) return gs[i];
    }
    return null;
  }

  /* ---------- 文件夹视图 ---------- */

  function ensureModal() {
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "enav-folder-view";
    modal.innerHTML =
      '<div class="efv-box" role="dialog" aria-modal="true">' +
      '<div class="efv-head">' +
      '<button type="button" class="efv-back" id="efv-back">← 返回</button>' +
      '<span class="efv-title"></span>' +
      '<span class="efv-count"></span>' +
      '<button type="button" class="efv-close" id="efv-close" title="关闭 (Esc)">×</button>' +
      '</div>' +
      '<div class="efv-dropbar">' +
      '<span class="efv-drop-hint">拖到目标分组：</span>' +
      '<div class="efv-targets"></div>' +
      '</div>' +
      '<div class="efv-grid"></div>' +
      '</div>';
    document.body.appendChild(modal);

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeFolder();
    });
    modal.querySelector("#efv-back").addEventListener("click", function (e) {
      e.stopPropagation(); closeFolder();
    });
    modal.querySelector("#efv-close").addEventListener("click", function (e) {
      e.stopPropagation(); closeFolder();
    });
    modal.querySelector(".efv-grid").addEventListener("click", function (e) {
      var item = e.target.closest ? e.target.closest(".efv-item") : null;
      if (!item || !item.hasAttribute("data-idx")) return;
      var idx = parseInt(item.getAttribute("data-idx"), 10);
      var tile = currentTiles[idx];
      if (tile) tile.click();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal && modal.classList.contains("show")) {
        e.stopPropagation();
        closeFolder();
      }
    }, true);
    // 在文件夹弹层里点了原分组菜单（编辑/置顶/删除）或加号后，收起弹层让应用弹窗显示
    document.addEventListener("click", function (e) {
      if (!modal || !modal.classList.contains("show")) return;
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest(".efv-group-actions")) {
        folderMenuSource = "group";
      }
      if (t.closest(".n-dropdown-option")) {
        // 捷径右键菜单里的「删除」：保留文件夹弹层，确认删除后原地刷新内容
        var opt = t.closest(".n-dropdown-option");
        var optTxt = (opt.textContent || "").trim();
        var keepFolder = folderMenuSource === "shortcut" && /删除|刪除|delete/i.test(optTxt);
        if (keepFolder) {
          folderMenuSource = "";
        } else {
          setTimeout(closeFolder, 120);
        }
      } else if (t.closest("#enav-folder-view .efv-group-actions .group-action-btn:not(.more)")) {
        setTimeout(closeFolder, 80);
      }
    }, true);
    return modal;
  }

  function buildDropTargets(fromName) {
    var wrap = modal.querySelector(".efv-targets");
    if (!wrap) return;
    wrap.innerHTML = "";
    var names = [];
    var pinned = {};
    var store = getSiteStore();
    if (store && Array.isArray(store.shortcutData)) {
      store.shortcutData.forEach(function (g) {
        if (g && g.name && g.name !== fromName) {
          names.push(g.name);
          if (g.pinned) pinned[g.name] = true;
        }
      });
    } else {
      var gs = document.querySelectorAll("#main .shortcut-group");
      for (var i = 0; i < gs.length; i++) {
        var n = getGroupName(gs[i]);
        if (n && n !== fromName && names.indexOf(n) < 0) names.push(n);
      }
    }
    names.forEach(function (tn) {
      var chip = document.createElement("div");
      chip.className = "efv-target" + (pinned[tn] ? " pinned" : "");
      chip.setAttribute("data-name", tn);
      chip.textContent = tn;
      chip.title = "拖到这里移动到「" + tn + "」";
      chip.addEventListener("dragover", function (e) {
        e.preventDefault();
        e.stopPropagation();
        try { e.dataTransfer.dropEffect = "move"; } catch (err) {}
        chip.classList.add("over");
      });
      chip.addEventListener("dragleave", function () { chip.classList.remove("over"); });
      chip.addEventListener("drop", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!dragShortcutInfo) return;
        var info = dragShortcutInfo;
        dragShortcutInfo = null;
        var ok = moveShortcut(info.from, info, tn);
        modal.classList.remove("dragging-item");
        clearOverlays();
        if (ok) {
          closeFolder();
          notifyMoved(tn);
        }
      });
      wrap.appendChild(chip);
    });
  }

  function openFolder(group, name) {
    ensureModal();
    if (movedActions) closeFolder();
    folderCurrentName = name;
    folderMenuSource = "";
    dragShortcutInfo = null;
    modal.classList.remove("dragging-item");
    // 把原分组标题栏的操作按钮（⋯ 编辑/置顶/删除分组）临时移到弹层标题栏，保留原有事件
    var actions = group.querySelector(":scope > .group-header > .group-actions");
    if (actions) {
      movedActions = { el: actions, parent: actions.parentElement, next: actions.nextElementSibling };
      actions.classList.add("efv-group-actions");
      modal.querySelector(".efv-head").insertBefore(actions, modal.querySelector("#efv-close"));
    }
    var titleEl = modal.querySelector(".efv-title");
    titleEl.innerHTML = "";
    var ico = document.createElement("span");
    ico.className = "efv-folder-ico";
    ico.innerHTML = FOLDER_SVG;
    titleEl.appendChild(ico);
    var txt = document.createElement("span");
    txt.textContent = name;
    titleEl.appendChild(txt);

    renderFolderContent(group, name);
    modal.classList.add("show");
  }

  function folderSigOf(group) {
    var tiles = group ? group.querySelectorAll(".shortcut-item:not(.add-card)") : [];
    var parts = [];
    for (var i = 0; i < tiles.length; i++) {
      var nm = tiles[i].querySelector(".name");
      parts.push((nm ? nm.textContent.trim() : "") + "\u0001" + i);
    }
    return parts.join("\u0002") + "|" + (group && group.querySelector(".shortcut-item.add-card") ? "1" : "0");
  }

  function renderFolderContent(group, name) {
    var tiles = Array.prototype.slice.call(group.querySelectorAll(".shortcut-item:not(.add-card)"));
    currentTiles = tiles;
    folderSig = folderSigOf(group);
    modal.querySelector(".efv-count").textContent = tiles.length + " 个捷径";

    var grid = modal.querySelector(".efv-grid");
    grid.innerHTML = "";
    if (!tiles.length) {
      var empty = document.createElement("div");
      empty.className = "efv-empty";
      empty.textContent = "这个文件夹还是空的";
      grid.appendChild(empty);
    }
    tiles.forEach(function (tile, idx) {
      var item = document.createElement("div");
      item.className = "efv-item";
      item.setAttribute("data-idx", idx);
      item.setAttribute("draggable", "true");
      item.title = (tile.querySelector(".name") ? tile.querySelector(".name").textContent.trim() : "") + "（点击打开 · 拖动到其他分组 · 右键编辑/删除）";
      // 右键转发给原隐藏捷径，复用应用原生的“编辑 / 删除”菜单与确认弹窗
      item.addEventListener("contextmenu", function (e) {
        e.preventDefault();
        e.stopPropagation();
        folderMenuSource = "shortcut";
        try {
          tile.dispatchEvent(new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: e.clientX,
            clientY: e.clientY
          }));
        } catch (err) {}
      });
      item.addEventListener("dragstart", function (e) {
        var scName = tile.querySelector(".name") ? tile.querySelector(".name").textContent.trim() : "";
        var sc = null;
        var store = getSiteStore();
        if (store && Array.isArray(store.shortcutData)) {
          for (var gi = 0; gi < store.shortcutData.length; gi++) {
            if (store.shortcutData[gi] && store.shortcutData[gi].name === name) {
              var list = store.shortcutData[gi].shortcuts || [];
              sc = list[idx] || null;
              break;
            }
          }
        }
        dragShortcutInfo = { from: name, id: sc ? sc.id : null, name: sc ? sc.name : scName, idx: idx };
        modal.classList.add("dragging-item");
        item.classList.add("dragging");
        buildDropTargets(name);
        try {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", scName);
        } catch (err) {}
      });
      item.addEventListener("dragend", function () {
        item.classList.remove("dragging");
        modal.classList.remove("dragging-item");
        dragShortcutInfo = null;
        clearOverlays();
      });
      var iconWrap = document.createElement("span");
      iconWrap.className = "efv-icon";
      var srcIcon = tile.querySelector(".shortcut-icon");
      if (srcIcon) iconWrap.appendChild(srcIcon.cloneNode(true));
      var nameSpan = document.createElement("span");
      nameSpan.className = "efv-name";
      var n = tile.querySelector(".name");
      nameSpan.textContent = n ? n.textContent.trim() : "";
      item.appendChild(iconWrap);
      item.appendChild(nameSpan);
      grid.appendChild(item);
    });

    var addTile = group.querySelector(".shortcut-item.add-card");
    if (addTile) {
      var addItem = document.createElement("div");
      addItem.className = "efv-item efv-add";
      addItem.title = "添加捷径到「" + name + "」";
      var plus = document.createElement("span");
      plus.className = "efv-add-plus";
      plus.textContent = "+";
      var addText = document.createElement("span");
      addText.className = "efv-name";
      addText.textContent = "添加捷径";
      addItem.appendChild(plus);
      addItem.appendChild(addText);
      addItem.addEventListener("click", function (e) {
        e.stopPropagation();
        closeFolder();
        setTimeout(function () { addTile.click(); }, 60);
      });
      grid.appendChild(addItem);
    }
  }

  // 弹层打开期间，分组里的捷径发生增删改（如右键删除确认后）时原地刷新列表与数量
  function refreshFolderView() {
    if (!modal || !modal.classList.contains("show")) return;
    var name = folderCurrentName;
    if (!name) return;
    var group = findDomGroup(name);
    if (!group) {
      closeFolder();
      return;
    }
    if (folderSigOf(group) === folderSig) return;
    renderFolderContent(group, name);
  }

  function closeFolder() {
    if (movedActions) {
      var m = movedActions;
      movedActions = null;
      m.el.classList.remove("efv-group-actions");
      if (m.parent) {
        if (m.next && m.next.parentElement === m.parent) m.parent.insertBefore(m.el, m.next);
        else m.parent.appendChild(m.el);
      }
    }
    dragShortcutInfo = null;
    folderCurrentName = "";
    folderMenuSource = "";
    folderSig = "";
    if (modal) {
      modal.classList.remove("show");
      modal.classList.remove("dragging-item");
    }
  }

  /* ---------- 文件夹架 ---------- */

  function buildCards(container, groups) {
    var order = getOrder();
    var byName = {};
    var names = [];
    groups.forEach(function (g) {
      var n = getGroupName(g);
      if (!n) return;
      if (!byName[n]) { byName[n] = g; names.push(n); }
    });
    var ordered = [];
    order.forEach(function (n) { if (byName[n] && ordered.indexOf(n) < 0) ordered.push(n); });
    names.forEach(function (n) { if (ordered.indexOf(n) < 0) ordered.push(n); });

    var frag = document.createDocumentFragment();
    ordered.forEach(function (name) {
      var group = byName[name];
      var card = document.createElement("div");
      card.className = "enav-folder";
      card.setAttribute("draggable", "true");
      card.setAttribute("data-name", name);
      card.setAttribute("tabindex", "0");
      card.setAttribute("role", "button");
      card.title = name + "（点击打开，拖动排序）";

      var ico = document.createElement("span");
      ico.className = "enav-folder-ico";
      ico.innerHTML = FOLDER_SVG;
      var meta = document.createElement("span");
      meta.className = "enav-folder-meta";
      var nm = document.createElement("span");
      nm.className = "enav-folder-name";
      nm.textContent = name;
      var cnt = document.createElement("span");
      cnt.className = "enav-folder-count";
      cnt.textContent = getGroupCount(group) + " 个捷径";
      meta.appendChild(nm);
      meta.appendChild(cnt);
      var grip = document.createElement("span");
      grip.className = "enav-folder-grip";
      grip.textContent = "⋮⋮";
      card.appendChild(ico);
      card.appendChild(meta);
      card.appendChild(grip);

      card.addEventListener("click", function (e) {
        e.stopPropagation();
        if (isDraggingFolder) return;
        openFolder(findDomGroup(name) || group, name);
      });
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFolder(findDomGroup(name) || group, name); }
      });
      card.addEventListener("dragstart", function (e) {
        isDraggingFolder = true;
        card.classList.add("dragging");
        document.body.classList.add("enav-folder-dragging");
        ensurePinZone();
        try {
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", name);
        } catch (err) {}
      });
      card.addEventListener("dragend", function () {
        card.classList.remove("dragging");
        document.body.classList.remove("enav-folder-dragging");
        clearOverlays();
        setTimeout(function () { isDraggingFolder = false; }, 50);
        persistOrder(container);
      });
      frag.appendChild(card);
    });

    container.innerHTML = "";
    container.appendChild(frag);
  }

  function persistOrder(container) {
    var names = Array.prototype.map.call(container.querySelectorAll(".enav-folder"), function (c) {
      return c.getAttribute("data-name");
    });
    // 以当前显示顺序为准；把不在本分区（如置顶分组/已删除）的旧记录保留到尾部
    var result = names.slice();
    var old = getOrder();
    old.forEach(function (n) { if (result.indexOf(n) < 0) result.push(n); });
    saveOrder(result);
  }

  function bindContainerDnD(container) {
    container.addEventListener("dragover", function (e) {
      if (!isDraggingFolder) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = "move"; } catch (err) {}
      var dragging = container.querySelector(".enav-folder.dragging");
      if (!dragging) return;
      var target = e.target.closest ? e.target.closest(".enav-folder") : null;
      if (!target || target === dragging) return;
      var r = target.getBoundingClientRect();
      var before = e.clientX < r.left + r.width / 2;
      if (before) {
        if (target.previousElementSibling !== dragging) container.insertBefore(dragging, target);
      } else {
        if (target.nextElementSibling !== dragging) container.insertBefore(dragging, target.nextElementSibling);
      }
    });
    container.addEventListener("drop", function (e) {
      if (!isDraggingFolder) return;
      e.preventDefault();
      persistOrder(container);
    });
  }

  function syncRegularSections() {
    if (isDraggingFolder) return;
    var sections = document.querySelectorAll("#main .shortcut-section");
    for (var i = 0; i < sections.length; i++) {
      var sec = sections[i];
      if (isPinnedSection(sec)) continue;
      var groupList = sec.querySelector(".group-list");
      if (!groupList) continue;
      sec.classList.add("enav-regular-section");
      var groups = Array.prototype.slice.call(groupList.querySelectorAll(":scope > .shortcut-group"));
      var names = [];
      var countMap = {};
      var sigParts = [];
      groups.forEach(function (g) {
        var n = getGroupName(g);
        if (!n) return;
        names.push(n);
        countMap[n] = getGroupCount(g);
        sigParts.push(n + ":" + countMap[n]);
      });
      var sig = sigParts.join("|");
      var existing = sec.querySelector(".enav-folders");
      if (existing) {
        var cards = Array.prototype.slice.call(existing.querySelectorAll(".enav-folder"));
        var cardNames = cards.map(function (c) { return c.getAttribute("data-name"); });
        var sameSet = cardNames.length === names.length && names.every(function (n) { return cardNames.indexOf(n) >= 0; });
        if (sameSet) {
          // 只有捷径数量变化（如移动捷径）：原地更新数量，绝不重建或打乱文件夹顺序
          cards.forEach(function (card) {
            var n = card.getAttribute("data-name");
            var cnt = card.querySelector(".enav-folder-count");
            var txt = countMap[n] + " 个捷径";
            if (cnt && cnt.textContent !== txt) cnt.textContent = txt;
          });
          if (existing.getAttribute("data-sig") !== sig) existing.setAttribute("data-sig", sig);
          continue;
        }
      }
      if (!existing) {
        existing = document.createElement("div");
        existing.className = "enav-folders";
        bindContainerDnD(existing);
        sec.appendChild(existing);
      }
      buildCards(existing, groups);
      existing.setAttribute("data-sig", sig);
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    setTimeout(function () {
      scheduled = false;
      try { syncRegularSections(); } catch (e) {}
      try { refreshFolderView(); } catch (e) {}
    }, 120);
  }

  function start() {
    var main = document.getElementById("main");
    if (!main) { setTimeout(start, 400); return; }
    ensurePinZone();
    bindGlobalDrag();
    syncRegularSections();
    var obs = new MutationObserver(schedule);
    obs.observe(main, { childList: true, subtree: true });
    window.__enavFolders = { sync: syncRegularSections, open: openFolder, close: closeFolder };
  }

  start();
})();
