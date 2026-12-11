/* ==========================================================================
   VISUALIZATION RENDERERS

   Each renderer draws one kind of thing from a snapshot. The workspace
   builds a section for every registered renderer and calls update() on each
   step. To support a new structure (queue, linked list...) write a new
   renderer and register it. Nothing else has to change.

   Renderer shape:
     id, title, slot ("side" | "main")
     mount(parts)          parts = { body, meta }  (DOM nodes of its section)
     update(snap, prev)    returns true if the section should be visible
   ========================================================================== */
(function (MS) {
  var h = MS.dom.h, sync = MS.dom.sync, fmt = MS.dom.fmt;
  var list = [];

  function topFrame(s) { return s.frames[s.frames.length - 1] || null; }
  function has(arr, i) { return arr.indexOf(i) !== -1; }
  function hasCell(arr, r, c) { return arr.some(function (p) { return p[0] === r && p[1] === c; }); }

  /* Show a value inside an element, animating only when it really changed. */
  function showValue(el, valueEl, text, isNew) {
    if (el._val === undefined || isNew) {
      MS.anim.setText(valueEl, text);
    } else if (el._val !== text) {
      MS.anim.swapText(valueEl, text);
      MS.anim.pulse(el);
    }
    el._val = text;
  }

  /* ---------------------------------------------------------- Call stack */
  list.push({
    id: "callstack", title: "Call stack", slot: "side",
    mount: function (p) {
      this.meta = p.meta;
      this.ret = h("div", { class: "ret-badge", hidden: true });
      this.stack = h("div", { class: "stack" });
      this.foot = h("div", { class: "stack-foot", text: "bottom of stack" });
      this.empty = h("p", { class: "sec-empty" });
      p.body.append(this.ret, this.stack, this.foot, this.empty);
    },
    update: function (s) {
      var n = s.frames.length;
      this.meta.textContent = n ? "depth " + n : "empty";
      var err = s.error && s.error.target && s.error.target.kind === "stack";

      sync(this.stack, s.frames.map(function (f, i) { return { f: f, i: i }; }), {
        key: function (x) { return x.i + ":" + x.f.fn; },
        create: function () {
          var el = h("div", { class: "frame" },
            h("div", { class: "frame-head" }, h("span", { class: "frame-fn" }), h("span", { class: "frame-args" }), h("span", { class: "frame-line" })),
            h("div", { class: "frame-vars" }));
          el._r = { fn: el.querySelector(".frame-fn"), args: el.querySelector(".frame-args"), line: el.querySelector(".frame-line"), vars: el.querySelector(".frame-vars") };
          return el;
        },
        update: function (el, x) {
          var f = x.f, r = el._r, top = x.i === n - 1;
          r.fn.textContent = f.fn;
          r.args.textContent = "(" + f.args + ")";
          r.line.textContent = f.line ? "line " + f.line : "";
          el.classList.toggle("is-top", top);
          el.classList.toggle("is-error", top && !!err);
          var sig = JSON.stringify(f.vars);
          if (el._sig !== sig) {
            el._sig = sig;
            r.vars.textContent = "";
            f.vars.forEach(function (v) {
              r.vars.appendChild(h("span", { class: "fvar" + (v.state === "changed" ? " is-changed" : ""), text: v.name + " = " + fmt(v.type, v.value) }));
            });
          }
        }
      });

      this.foot.hidden = n === 0;
      this.empty.hidden = n !== 0;
      this.empty.textContent = s.step === 0 ? "No function is running yet." : "The program has finished. The stack is empty.";

      if (s.returned) {
        this.ret.hidden = false;
        this.ret.innerHTML = MS.icons.svg("corner-down-left");
        this.ret.appendChild(document.createTextNode(s.returned.fn + "(" + s.returned.args + ") returned " + s.returned.value));
        MS.anim.pulse(this.ret);
      } else {
        this.ret.hidden = true;
      }
      return true;
    }
  });

  /* ----------------------------------------------------------- Variables */
  list.push({
    id: "variables", title: "Variables", slot: "main",
    mount: function (p) {
      this.meta = p.meta;
      this.grid = h("div", { class: "var-grid" });
      this.empty = h("p", { class: "sec-empty" });
      p.body.append(this.grid, this.empty);
    },
    update: function (s, prev) {
      var top = topFrame(s);
      var depth = s.frames.length - 1;
      var vars = top ? top.vars : [];
      this.meta.textContent = top ? "in " + top.fn + "()" : "";
      var errVar = s.error && s.error.target && s.error.target.kind === "var" ? s.error.target.name : null;

      sync(this.grid, vars, {
        key: function (v) { return depth + ":" + v.name; },
        create: function () {
          var el = h("div", { class: "cell" },
            h("div", { class: "cell-head" }, h("span", { class: "cell-name" }), h("span", { class: "type-chip" })),
            h("div", { class: "cell-value" }, h("span", { class: "v" })),
            h("div", { class: "cell-prev" }));
          el._r = { name: el.querySelector(".cell-name"), type: el.querySelector(".type-chip"), v: el.querySelector(".v"), prev: el.querySelector(".cell-prev") };
          return el;
        },
        update: function (el, v, isNew) {
          var r = el._r;
          r.name.textContent = v.name;
          r.type.textContent = v.type;
          showValue(el, r.v, fmt(v.type, v.value), isNew);
          el.classList.toggle("is-new", v.state === "new");
          el.classList.toggle("is-changed", v.state === "changed");
          el.classList.toggle("is-uninit", v.value === null);
          el.classList.toggle("is-error", errVar === v.name);

          var was = "";
          if (v.state === "changed" && prev && prev.frames[depth]) {
            var pv = prev.frames[depth].vars.filter(function (x) { return x.name === v.name; })[0];
            if (pv) was = "was " + fmt(pv.type, pv.value);
          }
          r.prev.textContent = was;
        }
      });

      this.empty.hidden = vars.length > 0;
      this.empty.textContent = s.step === 0 ? "Press Step to run the first instruction." : (top ? "No variables in this function yet." : "The program has finished, so nothing is left in memory.");
      return true;
    }
  });

  /* -------------------------------------------------------------- Arrays */
  list.push({
    id: "arrays", title: "Arrays", slot: "main",
    mount: function (p) { this.meta = p.meta; this.root = p.body; },
    update: function (s) {
      var arrays = s.arrays;
      this.meta.textContent = arrays.length ? arrays.length + (arrays.length === 1 ? " array" : " arrays") : "";
      var target = s.error && s.error.target && s.error.target.kind === "array" ? s.error.target : null;

      sync(this.root, arrays, {
        key: function (a) { return a.name; },
        create: function () {
          var cells = h("div", { class: "array-cells" });
          var el = h("div", { class: "ds" }, h("div", { class: "ds-head" }, h("span", { class: "ds-name" }), h("span", { class: "type-chip" })), cells);
          el._r = { name: el.querySelector(".ds-name"), type: el.querySelector(".type-chip"), cells: cells };
          return el;
        },
        update: function (el, a) {
          el._r.name.textContent = a.name;
          el._r.type.textContent = a.type + "[" + a.values.length + "]";
          var items = a.values.map(function (val, i) { return { i: i, val: val }; });
          var oob = target && target.name === a.name && target.index >= a.values.length ? target.index : null;
          if (oob !== null) items.push({ i: oob, val: "!", oob: true });

          sync(el._r.cells, items, {
            key: function (x) { return x.oob ? "oob" : "i" + x.i; },
            create: function () {
              var el2 = h("div", { class: "acell" }, h("span", { class: "aidx" }), h("span", { class: "aval" }, h("span", { class: "v" })));
              el2._r = { idx: el2.querySelector(".aidx"), v: el2.querySelector(".v") };
              return el2;
            },
            update: function (c, x, isNew) {
              c._r.idx.textContent = x.i;
              showValue(c, c._r.v, x.oob ? "!" : fmt(a.type, x.val), isNew);
              c.classList.toggle("is-active", !x.oob && has(a.active, x.i));
              c.classList.toggle("is-changed", !x.oob && has(a.changed, x.i));
              c.classList.toggle("is-uninit", !x.oob && x.val === null);
              c.classList.toggle("is-oob", !!x.oob);
              c.classList.toggle("is-error", !!target && target.name === a.name && target.index === x.i && !x.oob);
            }
          });
        }
      });
      return arrays.length > 0;
    }
  });

  /* ------------------------------------------------------------ Matrices */
  list.push({
    id: "matrices", title: "Matrices", slot: "main",
    mount: function (p) { this.meta = p.meta; this.root = p.body; },
    update: function (s) {
      var mats = s.matrices;
      this.meta.textContent = mats.length ? mats.length + (mats.length === 1 ? " matrix" : " matrices") : "";

      sync(this.root, mats, {
        key: function (m) { return m.name; },
        create: function () {
          var grid = h("div", { class: "matrix-grid" });
          var el = h("div", { class: "ds" },
            h("div", { class: "ds-head" }, h("span", { class: "ds-name" }), h("span", { class: "type-chip" })),
            h("div", { class: "matrix-wrap" }, grid));
          el._r = { name: el.querySelector(".ds-name"), type: el.querySelector(".type-chip"), grid: grid };
          return el;
        },
        update: function (el, m) {
          var rows = m.values.length, cols = m.values[0].length;
          el._r.name.textContent = m.name;
          el._r.type.textContent = m.type + "[" + rows + "][" + cols + "]";
          el._r.grid.style.gridTemplateColumns = "auto repeat(" + cols + ", minmax(48px, 1fr))";

          var items = [{ k: "corner", kind: "head" }];
          for (var c = 0; c < cols; c++) items.push({ k: "ch" + c, kind: "head", text: c });
          for (var r = 0; r < rows; r++) {
            items.push({ k: "rh" + r, kind: "head", row: true, text: r });
            for (c = 0; c < cols; c++) items.push({ k: "c" + r + "-" + c, kind: "cell", r: r, c: c, val: m.values[r][c] });
          }

          sync(el._r.grid, items, {
            key: function (x) { return x.k; },
            create: function (x) {
              if (x.kind === "head") return h("div", { class: "mh" + (x.row ? " row" : "") });
              var e = h("div", { class: "mv" }, h("span", { class: "v" }));
              e._v = e.querySelector(".v");
              return e;
            },
            update: function (e, x, isNew) {
              if (x.kind === "head") { e.textContent = x.text === undefined ? "" : x.text; return; }
              showValue(e, e._v, fmt(m.type, x.val), isNew);
              e.classList.toggle("is-active", hasCell(m.active, x.r, x.c));
              e.classList.toggle("is-changed", hasCell(m.changed, x.r, x.c));
              e.classList.toggle("is-uninit", x.val === null);
            }
          });
        }
      });
      return mats.length > 0;
    }
  });

  MS.renderers = { list: list, register: function (r) { list.push(r); } };
})(window.MS);
