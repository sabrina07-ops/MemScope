/* Playback controller.
   Because every step is a full snapshot, "Previous" is just index - 1:
   no undo logic, no replay. This is the heart of the Run / Step / Pause /
   Previous / Reset controls.
   Events: "load" (new example), "change" (index moved), "playstate". */
(function (MS) {
  var subs = {};

  var P = {
    example: null,
    snaps: [],
    index: 0,
    playing: false,
    speed: 1,
    _t: null,

    get last() { return this.snaps.length - 1; },
    get current() { return this.snaps[this.index]; },
    get previous() { return this.snaps[this.index - 1] || null; },

    on: function (evt, fn) { (subs[evt] = subs[evt] || []).push(fn); },
    emit: function (evt) { (subs[evt] || []).forEach(function (fn) { fn(P); }); },

    load: function (id) {
      var ex = MS.examples.filter(function (e) { return e.id === id; })[0];
      if (!ex) return false;
      this._stop();
      this.example = ex;
      this.snaps = ex.snapshots;
      this.index = 0;
      this.emit("load");
      this.emit("change");
      this.emit("playstate");
      return true;
    },

    _stop: function () {
      clearTimeout(this._t);
      this._t = null;
      var was = this.playing;
      this.playing = false;
      return was;
    },

    _advance: function () {
      if (this.index < this.last) { this.index++; this.emit("change"); return true; }
      return false;
    },

    pause: function () { if (this._stop()) this.emit("playstate"); },

    step: function () { this.pause(); this._advance(); },

    prev: function () {
      this.pause();
      if (this.index > 0) { this.index--; this.emit("change"); }
    },

    reset: function () { this.pause(); this.index = 0; this.emit("change"); },

    seek: function (i) {
      this.pause();
      this.index = Math.max(0, Math.min(this.last, i));
      this.emit("change");
    },

    play: function () {
      if (this.playing) return;
      if (this.index >= this.last) { this.index = 0; this.emit("change"); }
      this.playing = true;
      this.emit("playstate");
      this._schedule();
    },

    toggle: function () { if (this.playing) this.pause(); else this.play(); },

    setSpeed: function (x) { this.speed = x; },

    _schedule: function () {
      var self = this;
      this._t = setTimeout(function () {
        if (!self.playing) return;
        var moved = self._advance();
        var done = !moved || self.index >= self.last || self.current.error;
        if (done) { self.playing = false; self._t = null; self.emit("playstate"); }
        else self._schedule();
      }, 950 / this.speed);
    }
  };

  MS.player = P;
})(window.MS);
