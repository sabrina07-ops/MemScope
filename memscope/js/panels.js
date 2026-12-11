/* Output console and debugger panel. */
(function (MS) {
  var h = MS.dom.h;

  /* ------------------------------------------------------------- Output */
  var output = {
    init: function () {
      this.el = document.getElementById("out-body");
      this.chip = document.getElementById("out-chip");
    },
    update: function (s, example) {
      var finished = s.step > 0 && s.frames.length === 0 && !s.error;
      var html = '<span class="out-prompt">$ ./program</span>\n';
      html += esc(s.output);
      if (s.error) html += '<span class="out-status is-error">[stopped by the debugger: ' + esc(s.error.type) + "]</span>";
      else if (finished) html += '<span class="out-status">[program exited with code 0]</span>';
      else html += '<span class="out-cursor"></span>';
      this.el.innerHTML = html;
      this.chip.textContent = s.error ? "error" : finished ? "exited" : s.step === 0 ? "ready" : "running";
      this.chip.className = "chip" + (s.error ? " chip-error" : "");
      var body = this.el.parentNode;
      body.scrollTop = body.scrollHeight;
    }
  };

  function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ----------------------------------------------------------- Debugger */
  var debuggerPanel = {
    init: function (onShowLine) {
      this.body = document.getElementById("dbg-body");
      this.chip = document.getElementById("dbg-chip");
      this.panel = document.getElementById("panel-debug");
      this.onShowLine = onShowLine;
      this.lastKey = null;
    },
    update: function (s) {
      var e = s.error;
      var key = e ? e.type + e.line : "ok";
      this.panel.classList.toggle("is-error", !!e);
      this.chip.textContent = e ? "1 error" : "No issues";
      this.chip.className = "chip " + (e ? "chip-error" : "chip-ok");
      if (key === this.lastKey) return;
      this.lastKey = key;

      this.body.textContent = "";
      if (!e) {
        this.body.appendChild(h("div", { class: "dbg-ok" },
          h("span", { html: MS.icons.svg("check-circle") }),
          h("div", null,
            h("strong", { text: "No problems detected at this step" }),
            h("span", { text: "If something goes wrong, the line, the affected element and the reason will appear here." }),
            h("div", { class: "dbg-watch" },
              h("span", { class: "chip", text: "array bounds" }),
              h("span", { class: "chip", text: "stack depth" }),
              h("span", { class: "chip", text: "undefined variables" })))));
        return;
      }

      var target = e.target || {};
      var where = target.kind === "array" ? target.name + "[" + target.index + "]" : target.kind === "stack" ? "call stack" : target.name || "";
      var card = h("div", { class: "dbg-card" },
        h("div", { class: "dbg-top" },
          h("span", { class: "chip chip-error", text: e.type }),
          h("span", { class: "chip", text: "line " + e.line }),
          where ? h("span", { class: "chip", text: "affects " + where }) : null),
        h("h3", { class: "dbg-title", text: e.title }),
        h("p", { class: "dbg-msg", text: e.message }),
        h("div", { class: "dbg-sec" }, h("h4", { text: "Why it happened" }), h("p", { html: e.cause })),
        h("div", { class: "dbg-sec" }, h("h4", { text: "How to fix it" }), h("p", { html: e.fix })),
        e.note ? h("p", { class: "dbg-note", text: e.note }) : null,
        h("div", { class: "dbg-actions" },
          h("button", { class: "btn btn-sm", type: "button", onclick: this.onShowLine },
            h("span", { html: MS.icons.svg("crosshair") }), "Show line " + e.line)));
      this.body.appendChild(card);
      MS.anim.enter(card);
    }
  };

  MS.panels = { output: output, debugger: debuggerPanel };
})(window.MS);
