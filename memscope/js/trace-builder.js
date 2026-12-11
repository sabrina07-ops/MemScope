/* ==========================================================================
   TRACE BUILDER  (MOCK ONLY)

   The real C engine will output one SNAPSHOT per executed instruction.
   Until it exists, this helper lets us author those snapshots by hand
   with a tiny API, so the interface is built against the real data
   format from day one.

   Snapshot contract (what the interface reads):
   {
     step: 3,                      // index in the trace (0 = before start)
     line: 8,                      // source line just executed (null at step 0)
     explain: "text",              // one-sentence explanation of this step
     frames: [                     // call stack, bottom -> top
       { fn: "main", args: "", line: 8,
         vars: [{ name, type, value, state: "new"|"changed"|"same" }] }
     ],
     arrays:   [{ name, type, values: [], active: [], changed: [], isNew }],
     matrices: [{ name, type, values: [[]], active: [[r,c]], changed: [[r,c]], isNew }],
     returned: null | { fn, args, value },  // function that returned this step
     output: "text printed so far",
     error: null | { type, title, message, cause, fix, note, line,
                     relatedLine, target: { kind: "array"|"stack"|"var", ... } }
   }
   A value of null means "declared but never assigned" (shown as ?).
   ========================================================================== */
(function (MS) {
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function Trace() {
    this.frames = [];
    this.arrays = [];
    this.matrices = [];
    this.out = "";
    this.snaps = [];
    this.returned = null;
    this.error = null;
    this.curLine = null;
  }

  var P = Trace.prototype;

  P._top = function () { return this.frames[this.frames.length - 1]; };

  P._clearFlags = function () {
    this.frames.forEach(function (f) {
      f.keep = false;
      f.vars.forEach(function (v) { v.state = "same"; });
    });
    this.arrays.forEach(function (a) { a.active = []; a.changed = []; a.isNew = false; });
    this.matrices.forEach(function (m) { m.active = []; m.changed = []; m.isNew = false; });
    this.returned = null;
  };

  P._push = function (line, explain) {
    this.snaps.push(clone({
      step: this.snaps.length,
      line: line,
      explain: explain,
      frames: this.frames.map(function (f) { return { fn: f.fn, args: f.args, line: f.line, vars: f.vars }; }),
      arrays: this.arrays,
      matrices: this.matrices,
      returned: this.returned,
      output: this.out,
      error: this.error
    }));
  };

  /* Snapshot 0: nothing has run yet. */
  P.start = function () {
    this._push(null, "Ready. Press Step to run the first instruction, or Run to play the whole program.");
    return this;
  };

  /* One executed instruction. `fn` mutates the memory model. */
  P.step = function (line, explain, fn) {
    this._clearFlags();
    this.curLine = line;
    if (fn) fn.call(this);
    var top = this._top();
    if (top && !top.keep) top.line = line;
    this._push(line, explain);
    return this;
  };

  /* ---- functions ---- */
  P.enter = function (fn, entryLine, args) {
    var caller = this._top();
    if (caller) caller.line = this.curLine;
    this.frames.push({ fn: fn, args: args || "", line: entryLine, keep: true, vars: [] });
  };

  P.leave = function (value) {
    var f = this.frames.pop();
    this.returned = { fn: f.fn, args: f.args, value: value };
    var depth = this.frames.length;
    this.arrays = this.arrays.filter(function (a) { return a.owner < depth; });
    this.matrices = this.matrices.filter(function (m) { return m.owner < depth; });
    var top = this._top();
    if (top) top.keep = true;
  };

  /* ---- variables ---- */
  P.decl = function (name, type, value) {
    this._top().vars.push({ name: name, type: type, value: value, state: "new" });
  };
  P.set = function (name, value) {
    var v = this._top().vars.filter(function (x) { return x.name === name; })[0];
    v.value = value;
    v.state = "changed";
  };
  P.drop = function (name) {
    var top = this._top();
    top.vars = top.vars.filter(function (x) { return x.name !== name; });
  };

  /* ---- arrays ---- */
  P.arr = function (name, type, values) {
    this.arrays.push({ name: name, type: type, values: values.slice(), active: [], changed: [], isNew: true, owner: this.frames.length - 1 });
  };
  P._arr = function (name) { return this.arrays.filter(function (a) { return a.name === name; })[0]; };
  P.aread = function (name, i) { this._arr(name).active = [i]; };
  P.aset = function (name, i, v) { var a = this._arr(name); a.values[i] = v; a.changed = [i]; };

  /* ---- matrices (null values = uninitialised) ---- */
  P.mat = function (name, type, rows, cols) {
    var values = [];
    for (var r = 0; r < rows; r++) { values.push([]); for (var c = 0; c < cols; c++) values[r].push(null); }
    this.matrices.push({ name: name, type: type, values: values, active: [], changed: [], isNew: true, owner: this.frames.length - 1 });
  };
  P._mat = function (name) { return this.matrices.filter(function (m) { return m.name === name; })[0]; };
  P.mread = function (name, r, c) { this._mat(name).active = [[r, c]]; };
  P.mset = function (name, r, c, v) { var m = this._mat(name); m.values[r][c] = v; m.changed = [[r, c]]; };

  /* ---- output + errors ---- */
  P.print = function (text) { this.out += text; };
  P.fail = function (err) { this.error = err; };

  MS.Trace = Trace;
})(window.MS);
