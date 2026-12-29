(function () {
  window.FilamentApp = window.FilamentApp || {};

  const PHASES = [
    { at: 0, text: "EVACUATING GLASS ENVELOPE" },
    { at: 22, text: "HEATING TUNGSTEN CATHODES" },
    { at: 48, text: "CALIBRATING RHEOSTAT COILS" },
    { at: 74, text: "INDEXING 10 TEST CHAMBERS" },
    { at: 92, text: "CHAMBER BUS ONLINE" },
  ];

  function startLoadingSequence(onReady) {
    const screen = document.getElementById("loadingScreen");
    const bar = document.getElementById("loadingBar");
    const needle = document.getElementById("loadingNeedle");
    const status = document.getElementById("loadingStatus");
    const pct = document.getElementById("loadingPercent");
    const tubes = Array.from(document.querySelectorAll(".mini-tube"));

    let progress = 0;
    const duration = 1850;
    const start = performance.now();

    function tick(now) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Smooth warm-up easing
      progress = Math.round((1 - Math.pow(1 - t, 2.3)) * 100);

      if (bar) bar.style.width = `${progress}%`;
      if (needle) needle.style.left = `${progress}%`;
      if (pct) pct.textContent = `${progress}%`;

      // Sequentially warm up the 5 vacuum tubes
      const activeTubes = Math.floor((progress / 100) * tubes.length + 0.15);
      tubes.forEach((tube, idx) => {
        tube.classList.toggle("is-warm", idx < activeTubes);
      });

      const currentPhase = [...PHASES].reverse().find((p) => progress >= p.at);
      if (status && currentPhase) {
        status.textContent = currentPhase.text;
      }

      if (t < 1) {
        requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          if (screen) screen.classList.remove("is-active");
          onReady();
        }, 280);
      }
    }

    requestAnimationFrame(tick);
  }

  window.FilamentApp.loadingUI = {
    start: startLoadingSequence,
  };
})();
