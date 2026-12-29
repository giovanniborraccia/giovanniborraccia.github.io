/* ---------------------------------------------------------------------
   Giovanni Borraccia — site behaviour
   1. Dark-mode toggle (remembers choice, respects OS preference)
   2. Current year in the footer
   3. Gentle reveal-on-scroll for sections
   4. Guard against clicking unfinished "#" placeholder links
   5. Margin chart drawn as the page scrolls
   ------------------------------------------------------------------- */

(function () {
  "use strict";

  /* ---------- 1. Theme ---------- */
  var root = document.documentElement;
  var toggle = document.getElementById("theme-toggle");

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
  }

  // Start from a saved choice, otherwise follow the operating system.
  var saved = localStorage.getItem("theme");
  if (saved) {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    applyTheme("dark");
  } else {
    applyTheme("light");
  }

  toggle.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("theme", next);
  });

  /* ---------- 2. Footer year ---------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 3. Reveal on scroll ---------- */
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduced && "IntersectionObserver" in window) {
    var targets = document.querySelectorAll(".section");
    targets.forEach(function (el) { el.classList.add("reveal"); });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 3b. Section-index rail scroll-spy ---------- */
  var railLinks = Array.prototype.slice.call(document.querySelectorAll(".rail a"));
  if (railLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    railLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          railLinks.forEach(function (a) { a.classList.remove("is-active"); });
          var active = byId[entry.target.id];
          if (active) active.classList.add("is-active");
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });

    document.querySelectorAll("main section[id]").forEach(function (s) { spy.observe(s); });
  }

  /* ---------- 4. Placeholder-link guard ---------- */
  // Any link still pointing at "#" (a data-todo you haven't filled in)
  // gets a small nudge instead of jumping to the top of the page.
  document.querySelectorAll('a[href="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var what = a.getAttribute("data-todo") || "this link";
      console.warn("Placeholder link not set yet: " + what);
    });
  });

  /* ---------- 5. Margin chart drawn with scroll ---------- */
  // The chart's time axis runs top to bottom. The line is redrawn up to the
  // month that matches how far the page has been scrolled (0 at the top,
  // 1 at the bottom), so it grows as you scroll down and shrinks as you go up;
  // a faint copy of the full series stays underneath.
  var chart = document.querySelector(".mchart");
  if (chart) {
    var line = chart.querySelector(".mchart__line");
    // A faint copy of the full series stays underneath, so the chart is never empty.
    var track = line.cloneNode(false);
    track.setAttribute("class", "mchart__track");
    line.parentNode.insertBefore(track, line);
    var svg  = chart.querySelector("svg");
    var tip  = chart.querySelector(".mchart__tip");      // dot + year label at the pen tip
    var now  = chart.querySelector(".mchart__now");
    var startYear = parseInt(chart.getAttribute("data-start"), 10);   // series starts in January

    // The path's points ("x,y" in the SVG's 100 x 1000 box), one per month.
    var tokens = line.getAttribute("d").replace(/[ML]/g, " ").trim().split(/\s+/);
    var pts = tokens.map(function (s) {
      var xy = s.split(",");
      return [parseFloat(xy[0]), parseFloat(xy[1])];
    });

    var ticking = false, shown = -1;
    function draw() {
      ticking = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = reduced || max <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / max));
      var i = Math.round(p * (pts.length - 1));                    // newest month drawn
      if (i !== shown) {                                           // redraw the path only when the month changes
        line.setAttribute("d", "M" + tokens[0] + (i > 0 ? " L" + tokens.slice(1, i + 1).join(" ") : ""));
        shown = i;
      }
      var box = svg.getBoundingClientRect();
      var x = pts[i][0] / 100 * box.width;
      var y = pts[i][1] / 1000 * box.height;
      tip.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
      now.textContent = startYear + Math.floor(i / 12);
      tip.classList.toggle("is-start", i < 12);
      tip.classList.toggle("is-right", pts[i][0] > 60);         // keep the year label inside the window
    }
    function request() {
      if (!ticking) { ticking = true; window.requestAnimationFrame(draw); }
    }

    chart.classList.add("is-live");   // CSS: show the pen tip, hide the static end label
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    draw();
  }
})();
