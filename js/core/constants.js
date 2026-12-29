(function () {
  window.FilamentApp = window.FilamentApp || {};

  window.FilamentApp.CONSTANTS = {
    WIDTH: 1280,
    HEIGHT: 720,
    FIXED_DT: 1 / 60,
    MAX_FRAME_DT: 0.05,
    STORAGE_KEY: "filament_rheostat_save_v1",

    PHYSICS: {
      GRAVITY: 1480,
      FALL_GRAVITY_MULT: 1.38,
      APEX_HANG_THRESHOLD: 85,
      APEX_GRAVITY_MULT: 0.78,
      MAX_FALL_SPEED: 880,
      MOVE_ACCEL: 3100,
      MOVE_DECEL: 3200,
      AIR_ACCEL: 2450,
      AIR_DECEL: 1100,
      MAX_SPEED: 345,
      JUMP_VELOCITY: 650,
      JUMP_CUT_MULTIPLIER: 0.45,
      COYOTE_TIME: 0.13,
      JUMP_BUFFER: 0.14,
    },

    PLAYER: {
      WIDTH: 28,
      HEIGHT: 40,
      BASE_VOLTAGE: 60,
      MIN_VOLTAGE: 0,
      MAX_VOLTAGE: 100,
      DIAL_RATE: 68, // per second when holding Q/E
      LOW_SNAP: 25,
      MID_SNAP: 60,
      HIGH_SNAP: 100,
      OVERDRIVE_THRESHOLD: 85,
      COOL_THRESHOLD: 45,
    },

    COLORS: {
      BG_TOP: "#090b10",
      BG_BOTTOM: "#14100d",
      BRASS_DARK: "#4a351b",
      BRASS_MID: "#9b7238",
      BRASS_LIGHT: "#e0b366",
      COPPER: "#b56439",
      AMBER_DIM: "#6e3610",
      AMBER: "#f08d2e",
      AMBER_BRIGHT: "#ffbe5c",
      TUNGSTEN: "#fff6de",
      CYAN: "#4de0d6",
      CYAN_BRIGHT: "#a4faf3",
      CRIMSON: "#e05348",
      COOL_BLUE: "#6cb8ff",
    },

    SCENES: {
      LOADING: "loading",
      MENU: "menu",
      PLAYING: "playing",
      PAUSED: "paused",
      COMPLETE: "complete",
    },
  };
})();
