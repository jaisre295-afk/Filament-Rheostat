(function (FR) {
  /**
   * Runs deterministic warm-up tasks for laboratory shaders, fonts, and chamber manifest.
   */
  class AssetLoader {
  async loadAll(onProgress) {
    const stages = [
      { label: 'CALIBRATING VACUUM PRESSURE...', weight: 0.2 },
      { label: 'PREHEATING TUNGSTEN CATHODES...', weight: 0.25 },
      { label: 'INDEXING 10 TEST CHAMBERS...', weight: 0.25 },
      { label: 'SYNCHRONIZING RHEOSTAT COILS...', weight: 0.3 },
    ];

    let accumulated = 0;

    // Wait for web fonts if supported, bounded so offline environments never stall.
    const fontReady = document.fonts
      ? Promise.race([document.fonts.ready, this._delay(600)])
      : Promise.resolve();

    await fontReady;

    for (const stage of stages) {
      onProgress(accumulated, stage.label);
      await this._delay(210);
      accumulated = Math.min(1, accumulated + stage.weight);
      onProgress(accumulated, stage.label);
    }

    onProgress(1, 'THERMIONIC BENCH READY');
    await this._delay(180);
  }

  _delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

  FR.AssetLoader = AssetLoader;
})(window.FR = window.FR || {});
