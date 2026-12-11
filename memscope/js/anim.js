/* Animation helpers. GSAP when available, CSS keyframes otherwise.
   Every animation here explains something: a thing appears (created),
   disappears (scope ended) or changes value. Nothing is decorative. */
(function (MS) {
  var reduce = window.matchMedia ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  function hasGsap() { return typeof window.gsap !== "undefined"; }
  function animated() { return !reduce.matches; }

  function restartClass(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
  }

  var anim = {
    enter: function (el) {
      if (!animated()) return;
      if (hasGsap()) {
        gsap.killTweensOf(el);
        gsap.fromTo(el, { opacity: 0, y: 10, scale: 0.96 },
          { opacity: 1, y: 0, scale: 1, duration: 0.35, ease: "power2.out", clearProps: "opacity,transform" });
      } else {
        restartClass(el, "anim-enter");
      }
    },

    exit: function (el, done) {
      if (!animated()) { done(); return; }
      if (hasGsap()) {
        gsap.killTweensOf(el);
        gsap.to(el, { opacity: 0, scale: 0.92, duration: 0.2, ease: "power1.in", onComplete: done });
      } else {
        el.style.opacity = "0";
        setTimeout(done, 150);
      }
    },

    cancel: function (el) {
      if (hasGsap()) { gsap.killTweensOf(el); gsap.set(el, { clearProps: "opacity,transform" }); }
      el.style.opacity = "";
      el.classList.remove("anim-enter");
    },

    /* a value just changed */
    pulse: function (el) {
      if (!animated()) return;
      if (hasGsap()) {
        gsap.killTweensOf(el);
        gsap.fromTo(el, { scale: 1.1 }, { scale: 1, duration: 0.5, ease: "back.out(2.5)", clearProps: "transform" });
      } else {
        restartClass(el, "anim-pulse");
      }
    },

    /* old text slides out, new text slides in */
    swapText: function (el, text) {
      if (el._pending === text) return;
      el._pending = text;
      if (!animated() || !hasGsap()) { el.textContent = text; return; }
      gsap.killTweensOf(el);
      var tl = gsap.timeline();
      tl.to(el, { yPercent: -70, opacity: 0, duration: 0.13, ease: "power1.in" })
        .add(function () { el.textContent = el._pending; })
        .fromTo(el, { yPercent: 70, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 0.22, ease: "power2.out", clearProps: "transform,opacity" });
    },

    /* set text with no animation, cancelling any swap in flight */
    setText: function (el, text) {
      el._pending = text;
      if (hasGsap()) { gsap.killTweensOf(el); gsap.set(el, { clearProps: "transform,opacity" }); }
      el.textContent = text;
    }
  };

  MS.anim = anim;
})(window.MS);
