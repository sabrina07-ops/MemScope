/* Lightweight C code editor (no dependencies):
   a transparent <textarea> on top of a syntax-highlighted layer.
   Line numbers, current-line / error-line highlighting, Tab and auto-indent.
   Later this can be swapped for CodeMirror 6 behind the same small API:
   init, setCode, getCode, onChange, setCurrentLine, setErrorLine, scrollToLine. */
(function (MS) {
  var KW = new Set("auto break case const continue default do else enum extern for goto if inline register return sizeof static struct switch typedef union volatile while".split(" "));
  var TY = new Set("int char float double void long short unsigned signed size_t FILE bool".split(" "));

  var RX = /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(#\s*include\s*<[^>\n]*>|#\s*\w+)|(\b0[xX][0-9a-fA-F]+\b|\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[fFlLuU]*\b)|([A-Za-z_]\w*)/g;

  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* A token that spans lines must be wrapped per line. */
  function wrap(cls, text) {
    return text.split("\n").map(function (p) { return '<span class="' + cls + '">' + esc(p) + "</span>"; }).join("\n");
  }

  function highlight(code) {
    var out = "", last = 0, m;
    RX.lastIndex = 0;
    while ((m = RX.exec(code))) {
      if (m.index > last) out += esc(code.slice(last, m.index));
      var t = m[0], cls = null;
      if (m[1]) cls = "cm";
      else if (m[2]) cls = "st";
      else if (m[3]) cls = "pp";
      else if (m[4]) cls = "nu";
      else if (KW.has(t)) cls = "kw";
      else if (TY.has(t)) cls = "ty";
      else if (/^\s*\(/.test(code.slice(RX.lastIndex, RX.lastIndex + 40))) cls = "fn";
      out += cls ? wrap(cls, t) : esc(t);
      last = RX.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  var root, ta, hl, gut, scroller;
  var changeCb = function () {};
  var marks = { current: 0, error: 0, related: 0 };
  var LINE_H = 21, PAD = 10;

  function render() {
    var lines = highlight(ta.value).split("\n");
    var codeHtml = "", gutHtml = "";
    for (var i = 0; i < lines.length; i++) {
      codeHtml += '<div class="cl" data-l="' + (i + 1) + '">' + (lines[i] || "&#8203;") + "</div>";
      gutHtml += '<div class="gl" data-l="' + (i + 1) + '">' + (i + 1) + "</div>";
    }
    hl.innerHTML = codeHtml;
    gut.innerHTML = gutHtml;
    applyMarks();
  }

  function applyMarks() {
    ["current", "error", "related"].forEach(function (k) {
      var cls = "is-" + k;
      root.querySelectorAll("." + cls).forEach(function (el) { el.classList.remove(cls); });
      var n = marks[k];
      if (!n) return;
      var a = hl.querySelector('[data-l="' + n + '"]');
      var b = gut.querySelector('[data-l="' + n + '"]');
      if (a) a.classList.add(cls);
      if (b) b.classList.add(cls);
    });
  }

  function indentOfCurrentLine() {
    var pos = ta.selectionStart;
    var start = ta.value.lastIndexOf("\n", pos - 1) + 1;
    var line = ta.value.slice(start, pos);
    var indent = /^[ \t]*/.exec(line)[0];
    if (/\{\s*$/.test(line)) indent += "    ";
    return indent;
  }

  function insert(text) {
    ta.focus();
    if (!document.execCommand || !document.execCommand("insertText", false, text)) {
      var s = ta.selectionStart, e = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + text + ta.value.slice(e);
      ta.selectionStart = ta.selectionEnd = s + text.length;
      render(); changeCb();
    }
  }

  var editor = {
    init: function (el) {
      el.innerHTML =
        '<div class="code-scroll">' +
        '<div class="gutter" aria-hidden="true"></div>' +
        '<div class="code-inner"><pre class="hl" aria-hidden="true"></pre>' +
        '<textarea spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" aria-label="C source code"></textarea></div>' +
        "</div>";
      root = el;
      scroller = el.querySelector(".code-scroll");
      gut = el.querySelector(".gutter");
      hl = el.querySelector(".hl");
      ta = el.querySelector("textarea");

      ta.addEventListener("input", function () { render(); changeCb(); });
      ta.addEventListener("keydown", function (e) {
        if (e.key === "Tab" && !e.ctrlKey && !e.metaKey) { e.preventDefault(); insert("    "); }
        else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); insert("\n" + indentOfCurrentLine()); }
      });
      // Clicking the empty space below the code focuses the editor.
      scroller.addEventListener("mousedown", function (e) { if (e.target === scroller) { e.preventDefault(); ta.focus(); } });
    },

    setCode: function (code) {
      ta.value = code;
      marks.current = marks.error = marks.related = 0;
      render();
      scroller.scrollTop = 0;
      scroller.scrollLeft = 0;
    },

    getCode: function () { return ta.value; },
    onChange: function (fn) { changeCb = fn; },

    setCurrentLine: function (n) { marks.current = n || 0; applyMarks(); },
    setErrorLine: function (n) { marks.error = n || 0; applyMarks(); },
    setRelatedLine: function (n) { marks.related = n || 0; applyMarks(); },

    /* Keep a line visible without jumping around when it already is. */
    scrollToLine: function (n) {
      if (!n) return;
      var top = PAD + (n - 1) * LINE_H;
      var view = scroller.clientHeight;
      if (top < scroller.scrollTop + LINE_H * 2) scroller.scrollTop = Math.max(0, top - LINE_H * 3);
      else if (top + LINE_H > scroller.scrollTop + view - LINE_H * 2) scroller.scrollTop = top + LINE_H - view + LINE_H * 3;
    }
  };

  MS.editor = editor;
})(window.MS);
