/* Dashboard, Examples, Learn and About pages. */
(function (MS) {
  var $ = MS.dom.$, $$ = MS.dom.$$, h = MS.dom.h;

  /* ------------------------------------------------------ example cards */
  function exampleCard(ex) {
    var isBug = ex.concept === "Debugging";
    return h("a", { class: "ex-card", href: "#/workspace?ex=" + ex.id, "data-concept": ex.concept },
      h("div", { class: "ex-top" }, h("span", { class: "tag" + (isBug ? " tag-error" : ""), text: ex.concept.toUpperCase() }), h("span", { class: "lvl", text: ex.level })),
      h("h3", { text: ex.title }),
      h("p", { text: ex.description }),
      h("div", { class: "ex-foot" },
        h("span", { class: "mono", text: (ex.snapshots.length - 1) + " steps" }),
        h("span", { class: "ex-open" }, "Open", h("span", { html: MS.icons.svg("arrow-right") }))));
  }

  /* ---------------------------------------------------------- dashboard */
  function initHome() {
    var last = MS.store.get("ms-last");
    var ordered = MS.examples.slice();
    var lastEx = ordered.filter(function (e) { return e.id === last; })[0];
    if (lastEx) {
      $("#resume-title").textContent = "Continue where you left off";
      ordered = [lastEx].concat(ordered.filter(function (e) { return e !== lastEx; }));
    }
    var box = $("#home-examples");
    ordered.slice(0, 3).forEach(function (ex) { box.appendChild(exampleCard(ex)); });
    heroDemo();
  }

  /* Tiny looping demo in the hero: a line lights up, a cell changes. */
  function heroDemo() {
    var root = $("#hero-demo");
    if (!root) return;
    var lines = $$(".hd-line", root);
    var cells = {};
    $$(".hd-cell", root).forEach(function (c) { cells[c.dataset.v] = c; });
    var caption = $("#hd-caption");
    var script = [
      { l: 0, v: "a", val: 5, was: "", cls: "fresh", say: "Line 1 creates a and stores 5." },
      { l: 1, v: "b", val: 3, was: "", cls: "fresh", say: "Line 2 creates b and stores 3." },
      { l: 2, v: "sum", val: 8, was: "", cls: "fresh", say: "Line 3 computes 5 + 3 and stores 8 in sum." },
      { l: 3, v: "a", val: 10, was: "was 5", cls: "changed", say: "Line 4 replaces the value of a. The old 5 is gone." }
    ];
    var i = -1;

    function reset() {
      lines.forEach(function (l) { l.classList.remove("on"); });
      Object.keys(cells).forEach(function (k) {
        cells[k].classList.remove("fresh", "changed");
        cells[k].querySelector(".hd-val").textContent = "·";
        cells[k].querySelector(".hd-was").textContent = "";
      });
      caption.textContent = "Each line of code changes memory in a specific way.";
    }

    function tick() {
      if (!$("#view-home").classList.contains("active")) return;
      i++;
      if (i >= script.length + 1) { i = -1; reset(); return; }
      if (i === script.length) return; // hold the last frame for one extra beat
      var s = script[i];
      lines.forEach(function (l, n) { l.classList.toggle("on", n === s.l); });
      Object.keys(cells).forEach(function (k) { cells[k].classList.remove("fresh", "changed"); });
      var c = cells[s.v];
      c.classList.add(s.cls);
      c.querySelector(".hd-val").textContent = s.val;
      c.querySelector(".hd-was").textContent = s.was;
      MS.anim.pulse(c);
      caption.textContent = s.say;
    }

    reset();
    if (!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) setInterval(tick, 1700);
    else { i = script.length - 1; tick(); }
  }

  /* ------------------------------------------------------------ examples */
  function initExamples() {
    var concepts = ["All"];
    MS.examples.forEach(function (e) { if (concepts.indexOf(e.concept) === -1) concepts.push(e.concept); });
    var bar = $("#ex-filters"), box = $("#ex-list");

    function show(filter) {
      box.textContent = "";
      MS.examples.filter(function (e) { return filter === "All" || e.concept === filter; })
        .forEach(function (e) { box.appendChild(exampleCard(e)); });
      $$(".filter", bar).forEach(function (b) { b.classList.toggle("active", b.textContent === filter); });
    }
    concepts.forEach(function (c) {
      bar.appendChild(h("button", { class: "filter", type: "button", text: c, onclick: function () { show(c); } }));
    });
    show("All");
  }

  /* --------------------------------------------------------------- learn */
  var LESSONS = [
    {
      title: "Variables and data types", level: "Beginner", example: "variables",
      intro: "A variable is a named place in memory that holds a value. Its <em>type</em> decides how much space it uses and how the stored bits are read.",
      points: [
        "<code>int</code> stores whole numbers. <code>float</code> and <code>double</code> store numbers with decimals. <code>char</code> stores one character.",
        "A variable declared without a value is <strong>uninitialised</strong>: it holds whatever was in memory before.",
        "The assignment <code>=</code> replaces the old value. The old value is lost.",
        "Dividing two <code>int</code> values drops the fraction: <code>7 / 2</code> is <code>3</code>."
      ],
      snippet: "int a = 5;\nfloat avg = 4.5;\nchar grade = 'A';\na = a * 2;   // a is now 10"
    },
    {
      title: "Conditions and loops", level: "Beginner", example: "array-sum",
      intro: "Conditions choose which code runs. Loops repeat code. Both depend on a test that is either true or false.",
      points: [
        "<code>if (test) { ... } else { ... }</code> runs one of two branches.",
        "<code>for (init; test; update)</code> runs init once, then repeats: check the test, run the body, run the update.",
        "<code>while (test)</code> repeats as long as the test is true. Something inside must eventually make it false.",
        "A variable declared in a <code>for</code> header lives only inside that loop."
      ],
      snippet: "int total = 0;\nfor (int i = 0; i < 5; i++) {\n    total = total + i;\n}"
    },
    {
      title: "Arrays", level: "Beginner", example: "array-sum",
      intro: "An array is a fixed number of values of the same type, stored one after another in memory. Each element has an index that starts at 0.",
      points: [
        "An array with <em>n</em> elements has valid indexes <code>0</code> to <code>n - 1</code>.",
        "C does not check the index. Reading outside the array is undefined behaviour.",
        "The size is fixed when the array is declared.",
        "Loops and arrays go together: the loop variable is usually the index."
      ],
      snippet: "int nums[5] = {4, 7, 1, 9, 3};\nnums[2] = 10;    // changes the third element\nint x = nums[4]; // last element",
      extra: { label: "See the classic bug", example: "out-of-bounds" }
    },
    {
      title: "Matrices (2D arrays)", level: "Beginner", example: "matrix",
      intro: "A matrix is an array of arrays: a grid with rows and columns. A cell is found with two indexes, row first, then column.",
      points: [
        "<code>grid[r][c]</code> is the cell in row <code>r</code> and column <code>c</code>.",
        "Both indexes start at 0 and each has its own valid range.",
        "Memory is still one long strip: C stores the matrix row after row.",
        "Nested loops are the natural way to visit every cell: outer loop for rows, inner loop for columns."
      ],
      snippet: "int grid[3][3];\ngrid[1][2] = 7;   // row 1, column 2"
    },
    {
      title: "Functions and the call stack", level: "Intermediate", example: "factorial",
      intro: "Each time a function is called, C creates a <em>frame</em> holding its parameters and local variables. Frames are stacked: the newest call is on top.",
      points: [
        "A call pushes a new frame. A <code>return</code> pops it and its variables disappear.",
        "The caller waits, paused on the line of the call, until the callee returns.",
        "A recursive function calls itself and needs a <strong>base case</strong> that stops the recursion.",
        "Without a base case the frames never stop piling up and the stack overflows."
      ],
      snippet: "int factorial(int n) {\n    if (n <= 1) return 1;   // base case\n    return n * factorial(n - 1);\n}",
      extra: { label: "See a stack overflow", example: "stack-overflow" }
    },
    {
      title: "Stacks and queues", level: "Intermediate", planned: true,
      intro: "A stack is last-in, first-out. A queue is first-in, first-out. In C they are usually built from an array plus one or two index variables.",
      points: [
        "Stack: <code>push</code> stores a value at <code>top</code> and increases it, <code>pop</code> does the opposite.",
        "Queue: <code>enqueue</code> adds at the <code>rear</code>, <code>dequeue</code> removes from the <code>front</code>.",
        "Dedicated visualizers for both are planned. For now you can follow them as arrays with index variables."
      ],
      snippet: "int stack[10];\nint top = -1;\nstack[++top] = 42;   // push 42"
    }
  ];

  function initLearn() {
    var nav = $("#lesson-nav"), box = $("#lesson");

    function show(i) {
      var l = LESSONS[i];
      $$(".lesson-btn", nav).forEach(function (b, n) { b.classList.toggle("active", n === i); });
      box.textContent = "";
      var actions = h("div", { class: "lesson-actions" });
      if (l.example) actions.appendChild(h("a", { class: "btn btn-primary", href: "#/workspace?ex=" + l.example }, h("span", { html: MS.icons.svg("terminal") }), "Try it in the workspace"));
      if (l.extra) actions.appendChild(h("a", { class: "btn", href: "#/workspace?ex=" + l.extra.example }, l.extra.label));
      if (l.planned) actions.appendChild(h("span", { class: "chip", text: "Visualizer planned for a later version" }));

      box.appendChild(h("span", { class: "eyebrow", text: "Lesson " + (i + 1) + " · " + l.level }));
      box.appendChild(h("h2", { text: l.title }));
      box.appendChild(h("p", { class: "intro", html: l.intro }));
      box.appendChild(h("h3", { text: "Key points" }));
      box.appendChild(h("ul", { html: l.points.map(function (p) { return "<li>" + p + "</li>"; }).join("") }));
      box.appendChild(h("h3", { text: "In code" }));
      box.appendChild(h("pre", { class: "snippet mono", text: l.snippet }));
      box.appendChild(actions);
      MS.anim.enter(box);
    }

    LESSONS.forEach(function (l, i) {
      nav.appendChild(h("button", { class: "lesson-btn", type: "button", onclick: function () { show(i); } },
        h("span", null, h("span", { class: "n", text: String(i + 1).padStart(2, "0") }), l.title),
        l.planned ? h("span", { class: "state next", text: "soon" }) : null));
    });
    show(0);
  }

  MS.pages = { init: function () { initHome(); initExamples(); initLearn(); } };
})(window.MS);
