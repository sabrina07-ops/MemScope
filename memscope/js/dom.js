/* Small DOM helpers shared by every module. */
(function (MS) {
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* h("div", {class: "x", text: "hi"}, child, child) */
  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v == null || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else if (k === "html") el.innerHTML = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? "" : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var kids = [].concat(arguments[i]);
      for (var j = 0; j < kids.length; j++) {
        var c = kids[j];
        if (c == null || c === false) continue;
        el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      }
    }
    return el;
  }

  /* How a value is shown in a memory cell. null = never assigned. */
  function fmt(type, v) {
    if (v === null || v === undefined) return "?";
    if (type === "char") return "'" + v + "'";
    if ((type === "float" || type === "double") && typeof v === "number" && Number.isInteger(v)) return v.toFixed(1);
    return String(v);
  }

  /* Keyed list reconciliation: keeps DOM nodes alive between steps so
     we can animate the *difference* (enter / exit / value change).
       opts.key(item, i)            -> unique key
       opts.create(item, i)         -> new element
       opts.update(el, item, isNew) -> sync element with item            */
  function sync(container, items, opts) {
    var map = container._map || (container._map = new Map());
    var seen = new Set();
    var prevEl = null;

    items.forEach(function (item, i) {
      var k = opts.key(item, i);
      seen.add(k);
      var el = map.get(k);
      var isNew = false;
      if (!el) {
        el = opts.create(item, i);
        map.set(k, el);
        isNew = true;
      } else if (el._leaving) {
        MS.anim.cancel(el);
        el._leaving = false;
        isNew = true;
      }
      opts.update(el, item, isNew, i);

      var ref = prevEl ? prevEl.nextSibling : container.firstChild;
      if (el !== ref) container.insertBefore(el, ref);
      if (isNew) MS.anim.enter(el);
      prevEl = el;
    });

    map.forEach(function (el, k) {
      if (seen.has(k) || el._leaving) return;
      el._leaving = true;
      MS.anim.exit(el, function () {
        if (el._leaving) { el.remove(); map.delete(k); }
      });
    });
  }

  /* localStorage that never throws (private windows, blocked storage). */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  MS.dom = { $: $, $$: $$, h: h, fmt: fmt, sync: sync };
  MS.store = store;
})(window.MS);
