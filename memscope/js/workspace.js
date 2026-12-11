/* Workspace controller: connects the player to the editor, the
   visualization sections, the output, the debugger and the controls. */
(function (MS) {
  var $ = MS.dom.$, h = MS.dom.h;
  var P = MS.player;
  var ready = false;
  var el = {};

  function buildSections() {
    MS.renderers.list.forEach(function (r) {
      var meta = h("span", { class: "sec-meta" });
      var body = h("div", { class: "sec-body" });
      var sec = h("section", { class: "viz-sec", "data-r": r.id }, h("header", { class: "sec-head" }, h("span", { text: r.title }), meta), body);
      (r.slot === "side" ? el.side : el.main).appendChild(sec);
      r.section = sec;
      r.mount({ body: body, meta: meta });
    });
  }

  function loadExample(id) {
    if (!P.load(id)) return;
    MS.editor.setCode(P.example.code);
    el.select.value = id;
    MS.store.set("ms-last", id);
    updateEdited();
  }

  function updateEdited() {
    var edited = P.example && MS.editor.getCode() !== P.example.code;
    el.editedChip.hidden = !edited;
    el.restore.hidden = !edited;
  }

  function setExplain(s) {
    var line = el.explainLine;
    if (s.error) { line.textContent = "Error · line " + s.error.line; line.className = "explain-line is-error"; }
    else if (s.line) { line.textContent = "Line " + s.line; line.className = "explain-line"; }
    else { line.textContent = "Ready"; line.className = "explain-line is-idle"; }
    MS.anim.swapText(el.explainText, s.explain);
  }

  function render() {
    var s = P.current, prev = P.previous;
    if (!s) return;

    setExplain(s);

    MS.editor.setCurrentLine(s.error ? 0 : s.line);
    MS.editor.setErrorLine(s.error ? s.error.line : 0);
    MS.editor.setRelatedLine(s.error && s.error.relatedLine ? s.error.relatedLine : 0);
    MS.editor.scrollToLine(s.error ? s.error.line : s.line);

    MS.renderers.list.forEach(function (r) {
      var visible = r.update(s, prev);
      r.section.hidden = !visible;
    });

    MS.panels.output.update(s, P.example);
    MS.panels.debugger.update(s);

    el.ws.classList.toggle("has-error", !!s.error);
    el.vizMeta.textContent = P.example ? P.example.title : "";

    // controls
    el.prev.disabled = P.index === 0;
    el.step.disabled = P.index >= P.last;
    el.reset.disabled = P.index === 0;
    el.timeline.max = P.last;
    el.timeline.value = P.index;
    el.timeline.style.setProperty("--pct", (P.last ? (P.index / P.last) * 100 : 0) + "%");
    el.count.textContent = P.index + " / " + P.last;
    renderRun();
  }

  function renderRun() {
    var label, icon;
    if (P.playing) { label = "Pause"; icon = "pause"; }
    else if (P.index >= P.last && P.last > 0) { label = "Replay"; icon = "rotate-ccw"; }
    else { label = "Run"; icon = "play"; }
    el.run.querySelector("span").textContent = label;
    var i = el.run.querySelector("[data-icon]");
    i.dataset.icon = icon;
    MS.icons.hydrate(el.run);
  }

  function renderTimelineMark() {
    var last = P.snaps[P.last];
    if (last && last.error && P.last > 0) {
      el.mark.hidden = false;
      el.mark.style.left = "calc(7px + (100% - 14px) * 1)";
    } else {
      el.mark.hidden = true;
    }
  }

  function bind() {
    el.run.addEventListener("click", function () { P.toggle(); });
    el.step.addEventListener("click", function () { P.step(); });
    el.prev.addEventListener("click", function () { P.prev(); });
    el.reset.addEventListener("click", function () { P.reset(); });
    el.timeline.addEventListener("input", function () { P.seek(Number(el.timeline.value)); });
    el.speed.addEventListener("change", function () { P.setSpeed(Number(el.speed.value)); });
    el.select.addEventListener("change", function () { loadExample(el.select.value); });
    el.restore.addEventListener("click", function () { MS.editor.setCode(P.example.code); updateEdited(); render(); });

    MS.editor.onChange(updateEdited);

    P.on("change", render);
    P.on("playstate", renderRun);
    P.on("load", renderTimelineMark);

    document.addEventListener("keydown", function (e) {
      if (!$("#view-workspace").classList.contains("active")) return;
      var t = e.target;
      if (t && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.tagName === "INPUT" || t.tagName === "BUTTON")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); P.step(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); P.prev(); }
      else if (e.key === " ") { e.preventDefault(); P.toggle(); }
      else if (e.key === "r" || e.key === "R") { P.reset(); }
    });
  }

  function init() {
    el = {
      ws: $("#ws"), select: $("#example-select"),
      prev: $("#btn-prev"), step: $("#btn-step"), run: $("#btn-run"), reset: $("#btn-reset"),
      timeline: $("#timeline"), mark: $("#tl-mark"), count: $("#step-count"), speed: $("#speed"),
      side: $("#col-side"), main: $("#col-main"),
      explainLine: $("#explain-line"), explainText: $("#explain-text"), vizMeta: $("#viz-meta"),
      editedChip: $("#edited-chip"), restore: $("#btn-restore")
    };

    MS.examples.forEach(function (ex) { el.select.appendChild(h("option", { value: ex.id, text: ex.title })); });

    MS.editor.init($("#editor"));
    buildSections();
    MS.panels.output.init();
    MS.panels.debugger.init(function () {
      var s = P.current;
      if (s && s.error) MS.editor.scrollToLine(s.error.line);
      var line = document.querySelector('#editor .cl[data-l="' + (s && s.error ? s.error.line : 0) + '"]');
      if (line) MS.anim.pulse(line);
    });
    MS.splitter.init(el.ws);
    bind();
    ready = true;
  }

  /* Called by the router every time the workspace view opens. */
  function enter(params) {
    if (!ready) init();
    var wanted = params && params.get("ex");
    var id = wanted || (P.example && P.example.id) || MS.store.get("ms-last") || MS.examples[0].id;
    if (!MS.examples.some(function (e) { return e.id === id; })) id = MS.examples[0].id;
    if (!P.example || P.example.id !== id) loadExample(id);
    else render();
  }

  MS.workspace = { enter: enter };
})(window.MS);
