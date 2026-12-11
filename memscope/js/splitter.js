/* Draggable panel dividers (mouse, touch, and arrow keys).
   Sizes are saved so the layout is the same next visit. */
(function (MS) {
  var KEY = "ms-layout";

  function load() { try { return JSON.parse(MS.store.get(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { MS.store.set(KEY, JSON.stringify(o)); }

  function init(ws) {
    var saved = load();
    Object.keys(saved).forEach(function (k) { ws.style.setProperty("--" + k, saved[k] + "px"); });

    ws.querySelectorAll(".splitter").forEach(function (sp) {
      var name = sp.dataset.split;
      var target = ws.querySelector(sp.dataset.target);
      var horizontal = sp.classList.contains("splitter-h");
      var invert = sp.hasAttribute("data-invert");
      var start, startSize;

      function size() { var r = target.getBoundingClientRect(); return horizontal ? r.height : r.width; }
      function limits() {
        var pr = target.parentNode.getBoundingClientRect();
        var total = horizontal ? ws.querySelector(".ws-body").getBoundingClientRect().height : pr.width;
        return horizontal ? [90, total - 190] : [name === "editor-w" ? 260 : 240, total - (name === "editor-w" ? 320 : 220)];
      }
      function apply(px) {
        var lim = limits();
        px = Math.round(Math.max(lim[0], Math.min(lim[1], px)));
        ws.style.setProperty("--" + name, px + "px");
        saved[name] = px;
      }

      sp.addEventListener("pointerdown", function (e) {
        e.preventDefault();
        sp.setPointerCapture(e.pointerId);
        start = horizontal ? e.clientY : e.clientX;
        startSize = size();
        sp.classList.add("dragging");
        document.body.classList.add("is-resizing", horizontal ? "row" : "col");
      });
      sp.addEventListener("pointermove", function (e) {
        if (!sp.classList.contains("dragging")) return;
        var d = (horizontal ? e.clientY : e.clientX) - start;
        apply(startSize + (invert ? -d : d));
      });
      function end() {
        if (!sp.classList.contains("dragging")) return;
        sp.classList.remove("dragging");
        document.body.classList.remove("is-resizing", "row", "col");
        save(saved);
      }
      sp.addEventListener("pointerup", end);
      sp.addEventListener("pointercancel", end);

      sp.addEventListener("keydown", function (e) {
        var step = e.shiftKey ? 60 : 20;
        var grow = horizontal ? "ArrowUp" : "ArrowRight";
        var shrink = horizontal ? "ArrowDown" : "ArrowLeft";
        if (e.key !== grow && e.key !== shrink) return;
        e.preventDefault();
        var dir = e.key === grow ? 1 : -1;
        // For normal splitters growing the panel means moving right/down; invert flips that.
        var delta = horizontal ? (invert ? dir : -dir) : (invert ? -dir : dir);
        apply(size() + delta * step);
        save(saved);
      });

      sp.addEventListener("dblclick", function () {
        ws.style.removeProperty("--" + name);
        delete saved[name];
        save(saved);
      });
    });
  }

  MS.splitter = { init: init };
})(window.MS);
