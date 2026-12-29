(function () {
  window.FilamentApp = window.FilamentApp || {};

  const SKINS = [
    {
      id: "classic",
      name: "Lab Classic",
      unlockText: "Default",
      req: { type: "always" },
      coat: "#e8dfd0", coatStroke: "#5c4a39", helmet: "#f2eadc", helmetStroke: "#7a5e3b",
      belt: "#c79447", lapel: "#b56439", leg: "#3a322d", boot: "#b58540",
      glow: "#ffbe5c", antenna: "#a4faf3",
    },
    {
      id: "amber_cathode",
      name: "Amber Cathode",
      unlockText: "Clear 1 Chamber",
      req: { type: "clears", value: 1 },
      coat: "#f2dec0", coatStroke: "#7a5328", helmet: "#f7e7cc", helmetStroke: "#9c6b32",
      belt: "#d99b43", lapel: "#d96b27", leg: "#423225", boot: "#cc8e3b",
      glow: "#ff9d2e", antenna: "#ffd875",
    },
    {
      id: "cyan_scope",
      name: "Cyan Oscilloscope",
      unlockText: "Clear 3 Chambers",
      req: { type: "clears", value: 3 },
      coat: "#d4e6eb", coatStroke: "#3b5d66", helmet: "#e2f0f4", helmetStroke: "#4d7882",
      belt: "#5ab8b0", lapel: "#2e8b85", leg: "#28363a", boot: "#4d9e98",
      glow: "#4de0d6", antenna: "#a4faf3",
    },
    {
      id: "obsidian_vac",
      name: "Vacuum Obsidian",
      unlockText: "Clear 5 Chambers",
      req: { type: "clears", value: 5 },
      coat: "#26252a", coatStroke: "#6e5c3e", helmet: "#323036", helmetStroke: "#c99a4e",
      belt: "#d9a95e", lapel: "#f08d2e", leg: "#1b1a1f", boot: "#b58540",
      glow: "#ffd47e", antenna: "#ffbe5c",
    },
    {
      id: "copper_coil",
      name: "Copper Coil",
      unlockText: "Clear 10 Chambers",
      req: { type: "clears", value: 10 },
      coat: "#c97e52", coatStroke: "#5e331b", helmet: "#d98f64", helmetStroke: "#733e20",
      belt: "#f0c878", lapel: "#73390e", leg: "#3b2316", boot: "#b8663b",
      glow: "#ffae42", antenna: "#fff0bf",
    },
    {
      id: "cryo_env",
      name: "Cryo Envelope",
      unlockText: "Collect 5 Cells",
      req: { type: "cells", value: 5 },
      coat: "#dcebf7", coatStroke: "#486b8a", helmet: "#eaf4fc", helmetStroke: "#6893b8",
      belt: "#6cb8ff", lapel: "#357ab8", leg: "#293947", boot: "#5998cf",
      glow: "#7cc8ff", antenna: "#d6eeff",
    },
    {
      id: "jacobs_crimson",
      name: "Jacob's Crimson",
      unlockText: "Collect 12 Cells",
      req: { type: "cells", value: 12 },
      coat: "#4a2325", coatStroke: "#a8443e", helmet: "#5e2a2d", helmetStroke: "#c9534b",
      belt: "#d9a95e", lapel: "#e05348", leg: "#241315", boot: "#9c403a",
      glow: "#ff6b5e", antenna: "#ffbe5c",
    },
    {
      id: "phosphor_mint",
      name: "Phosphor Mint",
      unlockText: "Clear 15 Chambers",
      req: { type: "clears", value: 15 },
      coat: "#d3ebe2", coatStroke: "#3b6e5c", helmet: "#e2f5ee", helmetStroke: "#4d8c75",
      belt: "#5ce0b2", lapel: "#2e9c76", leg: "#223830", boot: "#48b08b",
      glow: "#5ce0b2", antenna: "#c7ffe9",
    },
    {
      id: "pentode_ti",
      name: "Pentode Titanium",
      unlockText: "Clear 25 Chambers",
      req: { type: "clears", value: 25 },
      coat: "#b8bec4", coatStroke: "#4d555e", helmet: "#cfd5db", helmetStroke: "#6d7782",
      belt: "#d9a95e", lapel: "#6e7a85", leg: "#363c42", boot: "#8c96a1",
      glow: "#fff1c9", antenna: "#4de0d6",
    },
    {
      id: "arc_reactor",
      name: "Arc Reactor",
      unlockText: "Collect 25 Cells",
      req: { type: "cells", value: 25 },
      coat: "#1f2e42", coatStroke: "#5899d6", helmet: "#2a3d57", helmetStroke: "#74b9f7",
      belt: "#a4faf3", lapel: "#3c85c9", leg: "#16202e", boot: "#4e92cf",
      glow: "#64d8ff", antenna: "#ffffff",
    },
    {
      id: "walnut_bakelite",
      name: "Walnut Bakelite",
      unlockText: "Clear 40 Chambers",
      req: { type: "clears", value: 40 },
      coat: "#543828", coatStroke: "#9c7238", helmet: "#6b4733", helmetStroke: "#d9a95e",
      belt: "#f4d38d", lapel: "#b8663b", leg: "#2e1e15", boot: "#b58540",
      glow: "#ffbe5c", antenna: "#ffd875",
    },
    {
      id: "crown_triode",
      name: "Crown Triode",
      unlockText: "Clear 60 Chambers",
      req: { type: "clears", value: 60 },
      coat: "#f5ebd1", coatStroke: "#b88a34", helmet: "#fcf5e3", helmetStroke: "#d9a845",
      belt: "#f4d38d", lapel: "#d99b26", leg: "#47371b", boot: "#d9a845",
      glow: "#ffe494", antenna: "#ffffff",
    },
    {
      id: "solar_filament",
      name: "Solar Filament",
      unlockText: "Collect 50 Cells",
      req: { type: "cells", value: 50 },
      coat: "#ffdfa8", coatStroke: "#b86b18", helmet: "#ffedd0", helmetStroke: "#d9822b",
      belt: "#ffae42", lapel: "#e06d1b", leg: "#523214", boot: "#d97a26",
      glow: "#fff2b2", antenna: "#ffbe5c",
    },
    {
      id: "grand_fr100",
      name: "Grand Master FR-100",
      unlockText: "Clear 100 Chambers",
      req: { type: "clears", value: 100 },
      coat: "#f7f3eb", coatStroke: "#4de0d6", helmet: "#1f2026", helmetStroke: "#f4d38d",
      belt: "#4de0d6", lapel: "#f4d38d", leg: "#1b1c22", boot: "#4de0d6",
      glow: "#a4faf3", antenna: "#ffbe5c",
    },
  ];

  function getTotalCells(saveData) {
    if (!saveData || !saveData.bestCells) return 0;
    return Object.values(saveData.bestCells).reduce((sum, n) => sum + (Number(n) || 0), 0);
  }

  function isSkinUnlocked(skin, saveData) {
    if (!skin || !skin.req || skin.req.type === "always") return true;
    const clears = saveData && saveData.cleared ? Object.keys(saveData.cleared).length : 0;
    const cells = getTotalCells(saveData);
    if (skin.req.type === "clears") return clears >= skin.req.value;
    if (skin.req.type === "cells") return cells >= skin.req.value;
    return false;
  }

  function getSkinById(id) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  const RARITY_COLORS = {
    COMMON: "#b9a78e",
    RARE: "#4de0d6",
    EPIC: "#ffbe5c",
    LEGENDARY: "#ffd47e",
  };

  function getSkinRarity(skin) {
    if (!skin || !skin.req || skin.req.type === "always") return "COMMON";
    if (skin.req.value >= 50) return "LEGENDARY";
    if (skin.req.value >= 15) return "EPIC";
    if (skin.req.value >= 5) return "RARE";
    return "COMMON";
  }

  window.FilamentApp.SKINS = SKINS;
  window.FilamentApp.skins = {
    isSkinUnlocked,
    getSkinById,
    getTotalCells,
    getSkinRarity,
    RARITY_COLORS,
  };
})();
