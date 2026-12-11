/* App bootstrap: theme, branding, hash router. */
(function (MS) {
  var $ = MS.dom.$, $$ = MS.dom.$$;
  var VIEWS = ["home", "workspace", "learn", "examples", "about"];

  /* ------------------------------------------------------------- theme */
  function applyThemeIcon() {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var btn = $("#theme-toggle");
    btn.innerHTML = MS.icons.svg(dark ? "sun" : "moon");
    btn.title = dark ? "Switch to light theme" : "Switch to dark theme";
  }
  function toggleTheme() {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    MS.store.set("ms-theme", next);
    applyThemeIcon();
  }

  /* ------------------------------------------------------------ router */
  function parse() {
    var raw = location.hash.replace(/^#\/?/, "");
    var parts = raw.split("?");
    var name = parts[0] || "home";
    return { name: VIEWS.indexOf(name) === -1 ? "home" : name, params: new URLSearchParams(parts[1] || "") };
  }

  function route() {
    var r = parse();
    VIEWS.forEach(function (v) { $("#view-" + v).classList.toggle("active", v === r.name); });
    $$(".nav a").forEach(function (a) { a.classList.toggle("active", a.dataset.route === r.name); });
    if (r.name === "workspace") MS.workspace.enter(r.params);
    else MS.player.pause();
    $("#view-" + r.name).scrollTop = 0;
  }

  /* -------------------------------------------------------------- boot */
  function boot() {
    $$("[data-brand]").forEach(function (el) { el.textContent = MS.config.name; });
    document.title = MS.config.name + " · see how C code runs";

    MS.icons.hydrate();
    applyThemeIcon();
    $("#theme-toggle").addEventListener("click", toggleTheme);

    MS.pages.init();
    MS.icons.hydrate();

    window.addEventListener("hashchange", route);
    route();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window.MS);
