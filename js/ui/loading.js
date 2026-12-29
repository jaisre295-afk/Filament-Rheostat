(function () {
  window.FilamentApp = window.FilamentApp || {};

  const PHASES = [
    { at: 0, text: "EVACUATING GLASS ENVELOPE" },
    { at: 22, text: "HEATING TUNGSTEN CATHODES" },
    { at: 48, text: "CALIBRATING RHEOSTAT COILS" },
    { at: 74, text: "INDEXING 10 TEST CHAMBERS" },
    { at: 92, text: "CHAMBER BUS ONLINE" },
  ];

  function getElements() {
    return {
      screen: document.getElementById("loadingScreen"),
      bar: document.getElementById("loadingBar"),
      needle: document.getElementById("loadingNeedle"),
      status: document.getElementById("loadingStatus"),
      pct: document.getElementById("loadingPercent"),
      tubes: Array.from(document.querySelectorAll(".mini-tube")),
    };
  }

  function applyVisuals(els, progress, statusText) {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    if (els.bar) els.bar.style.width = `${clamped}%`;
    if (els.needle) els.needle.style.left = `${clamped}%`;
    if (els.pct) els.pct.textContent = `${clamped}%`;

    const activeTubes =
      clamped >= 100
        ? els.tubes.length
        : Math.floor((clamped / 100) * els.tubes.length + 0.15);
    els.tubes.forEach((tube, idx) => {
      tube.classList.toggle("is-warm", idx < activeTubes);
    });

    if (els.status) {
      if (statusText) {
        els.status.textContent = statusText;
      } else {
        const currentPhase = [...PHASES].reverse().find((p) => clamped >= p.at);
        if (currentPhase) els.status.textContent = currentPhase.text;
      }
    }
  }

  function setError(message) {
    const els = getElements();
    if (els.screen) els.screen.classList.add("is-active");
    if (els.status) {
      els.status.textContent = `INIT ERROR: ${message}`;
      els.status.style.color = "#ff857a";
    }
  }

  function startLoadingSequence(onReady, options = {}) {
    const els = getElements();
    const duration = typeof options.duration === "number" ? options.duration : 1850;
    const holdAtFullMs = typeof options.holdAtFullMs === "number" ? options.holdAtFullMs : 320;
    const checks = Array.isArray(options.checks) ? options.checks : [];
    const start = performance.now();

    let finished = false;
    let rafId = null;
    let fallbackTimer = null;

    function stopTimers() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (fallbackTimer !== null) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    }

    function complete() {
      if (finished) return;
      finished = true;
      stopTimers();

      // Explicitly guarantee 100% visual state before revealing main menu
      applyVisuals(els, 100, "CHAMBER BUS ONLINE");

      setTimeout(() => {
        if (els.screen) els.screen.classList.remove("is-active");
        if (typeof onReady === "function") onReady();
      }, holdAtFullMs);
    }

    function step(timestamp) {
      if (finished) return;
      const now = typeof timestamp === "number" ? timestamp : performance.now();
      const elapsed = Math.max(0, now - start);
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 2.3);
      const visualProgress = Math.round(eased * 100);

      // Show verification checkpoint label when available
      let checkLabel = null;
      if (checks.length > 0) {
        const idx = Math.min(checks.length - 1, Math.floor(t * checks.length));
        const check = checks[idx];
        if (check && check.label) {
          checkLabel = check.label;
        }
      }

      applyVisuals(els, visualProgress, t >= 1 ? "CHAMBER BUS ONLINE" : checkLabel);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
        fallbackTimer = setTimeout(() => step(performance.now()), 80);
      } else {
        complete();
      }
    }

    // Start cleanly from 0%
    applyVisuals(els, 0, PHASES[0].text);
    rafId = requestAnimationFrame(step);
    fallbackTimer = setTimeout(() => step(performance.now()), 80);
  }

  window.FilamentApp.loadingUI = {
    start: startLoadingSequence,
    setError,
  };
})();
