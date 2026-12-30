/* The Good Men Games — main.js
   Small progressive enhancements only. The page works with JS off. */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  // Footer year
  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  // Mobile menu
  var toggle = document.querySelector(".nav__toggle");
  var links = document.getElementById("nav-links");
  function setMenu(open) {
    if (!toggle || !links) return;
    links.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setMenu(false);
    });
  }

  // Hero stage: one slide per game, built from the game blocks
  var stage = document.querySelector(".stage");
  var track = stage && stage.querySelector(".stage__track");
  if (stage && track) {
    document.querySelectorAll(".game").forEach(function (game) {
      var art = game.querySelector(".game__art svg, .game__art img, .game__art video");
      var title = game.querySelector("h3");
      if (!art || !title) return;

      var slide = document.createElement("div");
      slide.className = "slide";
      slide.style.setProperty("--c", game.style.getPropertyValue("--c"));
      var picture;
      if (game.getAttribute("data-slide")) {
        picture = document.createElement("img");
        picture.src = game.getAttribute("data-slide");
        picture.alt = "";
        picture.loading = "lazy";
      } else {
        picture = art.cloneNode(true);
      }
      picture.setAttribute("aria-hidden", "true");
      slide.appendChild(picture);

      var copy = document.createElement("div");
      copy.className = "slide__copy";
      var kicker = document.createElement("p");
      kicker.className = "slide__kicker";
      kicker.textContent = game.getAttribute("data-kicker") || "";
      var heading = document.createElement("h2");
      heading.className = "slide__title";
      heading.textContent = title.textContent;
      var pair = document.createElement("div");
      pair.className = "pair";
      var more = document.createElement("a");
      more.className = "btn";
      more.href = "#" + game.id;
      more.textContent = "View game";
      pair.appendChild(more);
      copy.appendChild(kicker);
      copy.appendChild(heading);
      copy.appendChild(pair);
      slide.appendChild(copy);
      track.appendChild(slide);
    });

    var slides = track.children;
    var dots = stage.querySelector(".stage__dots");
    var current = 0;

    function go(n) {
      current = (n + slides.length) % slides.length;
      track.style.transform = "translateX(" + -100 * current + "%)";
      Array.prototype.forEach.call(slides, function (s, i) {
        var active = i === current;
        s.setAttribute("aria-hidden", active ? "false" : "true");
        s.querySelectorAll("a, button").forEach(function (el) {
          el.tabIndex = active ? 0 : -1;
        });
      });
      if (dots) {
        Array.prototype.forEach.call(dots.children, function (d, i) {
          d.setAttribute("aria-selected", i === current ? "true" : "false");
        });
      }
    }

    if (dots) {
      Array.prototype.forEach.call(slides, function (_, i) {
        var dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-label", "Slide " + (i + 1));
        dot.addEventListener("click", function () { go(i); });
        dots.appendChild(dot);
      });
    }
    stage.querySelector(".stage__arrow--prev").addEventListener("click", function () { go(current - 1); });
    stage.querySelector(".stage__arrow--next").addEventListener("click", function () { go(current + 1); });
    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") go(current - 1);
      if (e.key === "ArrowRight") go(current + 1);
    });

    // Swipe
    var startX = null;
    stage.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) go(current + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });

    go(0);

    // Auto-advance every 5 seconds and loop; pauses while hovered, focused or in a background tab
    var AUTO_MS = 5000;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var timer = null;
    var held = false;
    function stopAuto() { if (timer) { clearInterval(timer); timer = null; } }
    function startAuto() {
      stopAuto();
      if (reduceMotion || held || document.hidden || slides.length < 2) return;
      timer = setInterval(function () { go(current + 1); }, AUTO_MS);
    }
    stage.addEventListener("mouseenter", function () { held = true; stopAuto(); });
    stage.addEventListener("mouseleave", function () { held = false; startAuto(); });
    stage.addEventListener("focusin", function () { held = true; stopAuto(); });
    stage.addEventListener("focusout", function () { held = false; startAuto(); });
    stage.addEventListener("click", startAuto);
    stage.addEventListener("touchend", startAuto, { passive: true });
    document.addEventListener("visibilitychange", startAuto);
    startAuto();
  }

  // Looping videos: give controls instead of autoplay when motion is reduced
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelectorAll("video[autoplay]").forEach(function (v) {
      v.removeAttribute("autoplay");
      v.pause();
      v.controls = true;
    });
  }

  // Screenshot lightbox
  var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
  if (shots.length) {
    var box = document.createElement("div");
    box.className = "lightbox";
    box.hidden = true;
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Screenshot");
    var big = document.createElement("img");
    var clip = document.createElement("video");
    clip.controls = true;
    clip.loop = true;
    clip.muted = true;
    clip.playsInline = true;
    clip.hidden = true;
    var bar = document.createElement("div");
    bar.className = "lightbox__bar";
    var shown = 0;
    var opener = null;
    function show(i) {
      shown = (i + shots.length) % shots.length;
      var isVideo = shots[shown].hasAttribute("data-video");
      clip.pause();
      clip.hidden = !isVideo;
      big.hidden = isVideo;
      if (isVideo) {
        clip.src = shots[shown].href;
        var playing = clip.play();
        if (playing && playing.catch) playing.catch(function () {});
      } else {
        big.src = shots[shown].href;
        big.alt = shots[shown].querySelector("img").alt;
      }
    }
    function closeBox() {
      box.hidden = true;
      clip.pause();
      clip.removeAttribute("src");
      big.removeAttribute("src");
      if (opener) opener.focus();
    }
    [["Prev", function () { show(shown - 1); }], ["Close", closeBox], ["Next", function () { show(shown + 1); }]].forEach(function (def) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "btn";
      b.textContent = def[0];
      b.addEventListener("click", function (e) { e.stopPropagation(); def[1](); });
      bar.appendChild(b);
    });
    box.appendChild(big);
    box.appendChild(clip);
    box.appendChild(bar);
    box.addEventListener("click", function (e) { if (e.target !== big && e.target !== clip) closeBox(); });
    document.body.appendChild(box);
    document.addEventListener("keydown", function (e) {
      if (box.hidden) return;
      if (e.key === "Escape") closeBox();
      if (e.key === "ArrowLeft") show(shown - 1);
      if (e.key === "ArrowRight") show(shown + 1);
    });
    shots.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        opener = a;
        show(i);
        box.hidden = false;
        bar.children[1].focus();
      });
    });
  }

  // Copy email address
  var status = document.querySelector(".copy-status");
  var statusTimer;
  function say(msg) {
    if (!status) return;
    status.textContent = msg;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(function () { status.textContent = ""; }, 3000);
  }
  document.querySelectorAll("[data-copy]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var text = btn.getAttribute("data-copy");
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          function () { say("Copied " + text); },
          function () { say(text); }
        );
      } else {
        say(text);
      }
    });
  });

  // Reveal on scroll, and highlight the current section in the nav
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(function (el) { revealObserver.observe(el); });

    var navLinks = document.querySelectorAll('.nav__links a[href^="#"]');
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) {
          a.classList.toggle("is-active", a.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    document.querySelectorAll("main section[id]").forEach(function (s) {
      sectionObserver.observe(s);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }
})();
