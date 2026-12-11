/* Ready-made examples. Each one = C source + a prepared trace (MOCK).
   To add an example: write the code, author the steps with the Trace API,
   and push it to MS.examples. Line numbers in step() refer to the code. */
(function (MS) {
  var Trace = MS.Trace;
  function src(s) { return s.replace(/^\n/, "").replace(/\s+$/, "") + "\n"; }

  var list = [];

  /* ------------------------------------------------------------------ 1 */
  (function () {
    var code = src(String.raw`
#include <stdio.h>

int main(void) {
    int a = 5;
    int b = 3;
    int sum;
    float avg;

    sum = a + b;
    avg = sum / 2.0;
    a = a * 2;
    printf("sum = %d\n", sum);
    printf("avg = %.1f\n", avg);
    return 0;
}
`);
    var t = new Trace().start();
    t.step(3, "Execution begins in main(). A frame for it is pushed on the call stack.", function () { t.enter("main", 3); });
    t.step(4, "Declares an int named a and stores 5 in it.", function () { t.decl("a", "int", 5); });
    t.step(5, "Declares another int, b, holding 3.", function () { t.decl("b", "int", 3); });
    t.step(6, "Declares sum but gives it no value. Until it is assigned it holds leftover garbage, shown as ?.", function () { t.decl("sum", "int", null); });
    t.step(7, "Declares a float named avg. It is also uninitialised for now.", function () { t.decl("avg", "float", null); });
    t.step(9, "a + b is 5 + 3 = 8, and 8 is stored in sum.", function () { t.set("sum", 8); });
    t.step(10, "sum / 2.0 is 8 / 2.0 = 4.0. Because 2.0 is a decimal, the division keeps the fraction.", function () { t.set("avg", 4); });
    t.step(11, "a * 2 is 10. The new value replaces the old one, which is lost.", function () { t.set("a", 10); });
    t.step(12, "printf writes the value of sum to the output.", function () { t.print("sum = 8\n"); });
    t.step(13, "printf writes avg with one decimal place.", function () { t.print("avg = 4.0\n"); });
    t.step(14, "return 0 ends main. Its frame and every variable in it are removed.", function () { t.leave(0); });

    list.push({
      id: "variables", title: "Variables and arithmetic", concept: "Variables", level: "Beginner",
      description: "Declare variables, see uninitialised memory, and watch assignments replace values.",
      code: code, snapshots: t.snaps
    });
  })();

  /* ------------------------------------------------------------------ 2 */
  (function () {
    var code = src(String.raw`
#include <stdio.h>

int main(void) {
    int nums[5] = {4, 7, 1, 9, 3};
    int total = 0;

    for (int i = 0; i < 5; i++) {
        total = total + nums[i];
    }

    printf("total = %d\n", total);
    return 0;
}
`);
    var nums = [4, 7, 1, 9, 3];
    var t = new Trace().start();
    t.step(3, "Execution begins in main().", function () { t.enter("main", 3); });
    t.step(4, "Creates an array of 5 ints in one block of memory. Its elements are numbered 0 to 4.", function () { t.arr("nums", "int", nums); });
    t.step(5, "total starts at 0. It will collect the sum.", function () { t.decl("total", "int", 0); });
    t.step(7, "The loop starts: i is created and set to 0. Since 0 < 5 is true, the body will run.", function () { t.decl("i", "int", 0); });
    var total = 0;
    nums.forEach(function (n, i) {
      var old = total; total += n;
      t.step(8, "Reads nums[" + i + "] (" + n + ") and adds it to total: " + old + " + " + n + " = " + total + ".", function () { t.aread("nums", i); t.set("total", total); });
      var ni = i + 1;
      t.step(7, ni < 5 ? "i++ makes i = " + ni + ". " + ni + " < 5 is true, so the loop runs again." : "i++ makes i = 5. 5 < 5 is false, so the loop stops.", function () { t.set("i", ni); });
    });
    t.step(9, "The loop is over, so i goes out of scope and disappears from memory.", function () { t.drop("i"); });
    t.step(11, "Prints the final total.", function () { t.print("total = " + total + "\n"); });
    t.step(12, "main returns 0 and its frame is removed.", function () { t.leave(0); });

    list.push({
      id: "array-sum", title: "Summing an array with a loop", concept: "Arrays", level: "Beginner",
      description: "A for loop walks through an array. Follow the index i and the running total.",
      code: code, snapshots: t.snaps
    });
  })();

  /* ------------------------------------------------------------------ 3 */
  (function () {
    var code = src(String.raw`
#include <stdio.h>

int factorial(int n) {
    if (n <= 1) {
        return 1;
    }
    return n * factorial(n - 1);
}

int main(void) {
    int result = factorial(3);
    printf("3! = %d\n", result);
    return 0;
}
`);
    var t = new Trace().start();
    t.step(10, "Execution begins in main().", function () { t.enter("main", 10); });
    t.step(11, "main creates result (no value yet) and calls factorial(3). A new frame goes on top of the call stack.", function () {
      t.decl("result", "int", null); t.enter("factorial", 3, "3"); t.decl("n", "int", 3);
    });
    t.step(4, "Is n <= 1? 3 <= 1 is false, so the function keeps going.");
    t.step(7, "It needs factorial(2) first, so it calls it. Another frame is pushed, and factorial(3) waits underneath.", function () {
      t.enter("factorial", 3, "2"); t.decl("n", "int", 2);
    });
    t.step(4, "2 <= 1 is false, so this call also needs a smaller one.");
    t.step(7, "Calls factorial(1). The stack is now three frames deep above main.", function () {
      t.enter("factorial", 3, "1"); t.decl("n", "int", 1);
    });
    t.step(4, "1 <= 1 is true: this is the base case. The recursion stops here.");
    t.step(5, "return 1. This frame is removed and 1 goes back to the caller.", function () { t.leave(1); });
    t.step(7, "factorial(2) now knows factorial(1) = 1, so it computes 2 * 1 = 2 and returns it.", function () { t.leave(2); });
    t.step(7, "factorial(3) computes 3 * 2 = 6 and returns it to main.", function () { t.leave(6); });
    t.step(11, "Back in main, the returned 6 is stored in result.", function () { t.set("result", 6); });
    t.step(12, "Prints the result.", function () { t.print("3! = 6\n"); });
    t.step(13, "main returns 0. The call stack is empty and the program ends.", function () { t.leave(0); });

    list.push({
      id: "factorial", title: "Recursion and the call stack", concept: "Functions", level: "Intermediate",
      description: "factorial(3) calls itself. Watch frames pile up, hit the base case, then unwind.",
      code: code, snapshots: t.snaps
    });
  })();

  /* ------------------------------------------------------------------ 4 */
  (function () {
    var code = src(String.raw`
#include <stdio.h>

int main(void) {
    int grid[3][3];

    for (int r = 0; r < 3; r++) {
        for (int c = 0; c < 3; c++) {
            grid[r][c] = (r + 1) * (c + 1);
        }
    }

    printf("grid[2][2] = %d\n", grid[2][2]);
    return 0;
}
`);
    var t = new Trace().start();
    t.step(3, "Execution begins in main().", function () { t.enter("main", 3); });
    t.step(4, "Creates a 3 by 3 matrix: 3 rows and 3 columns, 9 ints in total. No cell has a value yet, so they show ?.", function () { t.mat("grid", "int", 3, 3); });
    for (var r = 0; r < 3; r++) {
      (function (r) {
        if (r === 0) t.step(6, "Outer loop: r = 0 selects the first row. 0 < 3 is true.", function () { t.decl("r", "int", 0); });
        else t.step(6, "r++ makes r = " + r + ". " + r + " < 3 is true, so the next row is filled.", function () { t.set("r", r); });
        t.step(7, "Inner loop: c starts at 0 and will walk along row " + r + ".", function () { t.decl("c", "int", 0); });
        for (var c = 0; c < 3; c++) {
          (function (c) {
            var v = (r + 1) * (c + 1);
            t.step(8, "grid[" + r + "][" + c + "] = (" + r + " + 1) * (" + c + " + 1) = " + v + ".", function () { t.mset("grid", r, c, v); });
            var nc = c + 1;
            t.step(7, nc < 3 ? "c++ makes c = " + nc + ". " + nc + " < 3 is true: next cell in row " + r + "." : "c++ makes c = 3. 3 < 3 is false, so this row is complete.", function () { t.set("c", nc); });
          })(c);
        }
        t.step(9, "The inner loop is over, so c goes out of scope.", function () { t.drop("c"); });
      })(r);
    }
    t.step(6, "r++ makes r = 3. 3 < 3 is false, so the outer loop stops.", function () { t.set("r", 3); });
    t.step(10, "The outer loop is over, so r goes out of scope.", function () { t.drop("r"); });
    t.step(12, "Reads grid[2][2], the last row and last column, and prints it.", function () { t.mread("grid", 2, 2); t.print("grid[2][2] = 9\n"); });
    t.step(13, "main returns 0 and the matrix is freed with its frame.", function () { t.leave(0); });

    list.push({
      id: "matrix", title: "Filling a 3×3 matrix", concept: "Matrices", level: "Beginner",
      description: "Nested loops fill a multiplication table cell by cell, row after row.",
      code: code, snapshots: t.snaps
    });
  })();

  /* ------------------------------------------------------------------ 5 */
  (function () {
    var code = src(String.raw`
#include <stdio.h>

int main(void) {
    int scores[4] = {80, 65, 90, 72};
    int sum = 0;

    for (int i = 0; i <= 4; i++) {
        sum = sum + scores[i];
    }

    printf("sum = %d\n", sum);
    return 0;
}
`);
    var scores = [80, 65, 90, 72];
    var t = new Trace().start();
    t.step(3, "Execution begins in main().", function () { t.enter("main", 3); });
    t.step(4, "Creates an array of 4 ints. Valid indexes are 0, 1, 2 and 3.", function () { t.arr("scores", "int", scores); });
    t.step(5, "sum starts at 0.", function () { t.decl("sum", "int", 0); });
    t.step(7, "The loop starts with i = 0. Look closely at the condition: i <= 4.", function () { t.decl("i", "int", 0); });
    var sum = 0;
    scores.forEach(function (n, i) {
      var old = sum; sum += n;
      t.step(8, "Reads scores[" + i + "] (" + n + ") and adds it: " + old + " + " + n + " = " + sum + ".", function () { t.aread("scores", i); t.set("sum", sum); });
      var ni = i + 1;
      t.step(7, ni < 4 ? "i++ makes i = " + ni + ". " + ni + " <= 4 is true, so the loop continues." : "i++ makes i = 4. 4 <= 4 is true, so the loop runs once more. This is where the bug starts.", function () { t.set("i", ni); });
    });
    t.step(8, "Tries to read scores[4], but the array has no element 4.", function () {
      t.fail({
        type: "Invalid Array Index",
        title: "scores[4] is out of bounds",
        message: "Index 4 is outside the array \"scores\". It has 4 elements, so the valid indexes are 0 to 3.",
        cause: "The loop condition <code>i &lt;= 4</code> lets i reach 4. Arrays start at index 0, so an array of 4 elements ends at index 3.",
        fix: "Change the condition to <code>i &lt; 4</code>. A safer habit is <code>i &lt; sizeof(scores) / sizeof(scores[0])</code>.",
        note: "In real C this is undefined behaviour: the program might print a wrong number, crash, or seem to work. The simulator stops here so you can see the problem.",
        line: 8, relatedLine: 7,
        target: { kind: "array", name: "scores", index: 4 }
      });
    });

    list.push({
      id: "out-of-bounds", title: "Bug: array index out of bounds", concept: "Debugging", level: "Beginner",
      description: "A loop runs one step too far. The debugger shows exactly which cell does not exist.",
      code: code, snapshots: t.snaps
    });
  })();

  /* ------------------------------------------------------------------ 6 */
  (function () {
    var LIMIT = 8;
    var code = src(String.raw`
#include <stdio.h>

int countdown(int n) {
    printf("n = %d\n", n);
    return countdown(n + 1);
}

int main(void) {
    countdown(1);
    return 0;
}
`);
    var t = new Trace().start();
    t.step(8, "Execution begins in main().", function () { t.enter("main", 8); });
    t.step(9, "main calls countdown(1). A frame is pushed for it.", function () { t.enter("countdown", 3, "1"); t.decl("n", "int", 1); });
    for (var k = 1; k <= LIMIT; k++) {
      (function (k) {
        t.step(4, "Prints n = " + k + ".", function () { t.print("n = " + k + "\n"); });
        if (k < LIMIT) {
          t.step(5, "countdown(n + 1) calls itself with " + (k + 1) + ". Nothing tells it to stop, so yet another frame is pushed.", function () {
            t.enter("countdown", 3, String(k + 1)); t.decl("n", "int", k + 1);
          });
        } else {
          t.step(5, "The next call would need one more frame, but the stack is full.", function () {
            t.fail({
              type: "Stack Overflow",
              title: "The call stack ran out of space",
              message: "countdown() called itself " + LIMIT + " times and never returned. Every call needs a frame on the stack, and the stack has a limited size.",
              cause: "The function has no <strong>base case</strong>: no condition ever stops the recursion, so frames keep piling up.",
              fix: "Add a condition that returns without calling countdown again, for example <code>if (n &gt;= 3) { return 0; }</code> before the recursive call.",
              note: "To keep the picture readable, the simulator stops after " + LIMIT + " frames. A real program goes on for thousands of calls before the operating system stops it with a crash.",
              line: 5, relatedLine: null,
              target: { kind: "stack" }
            });
          });
        }
      })(k);
    }

    list.push({
      id: "stack-overflow", title: "Bug: infinite recursion", concept: "Debugging", level: "Intermediate",
      description: "A recursive function with no base case. Watch the call stack fill up until it overflows.",
      code: code, snapshots: t.snaps
    });
  })();

  MS.examples = list;
})(window.MS);
