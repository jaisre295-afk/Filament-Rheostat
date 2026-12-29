(function () {
  window.FilamentApp = window.FilamentApp || {};

  /**
   * Architecture for 10 Playable Vacuum-Tube Laboratory Chambers.
   * Logical coordinate space: 1280 x 720 (16:9).
   *
   * Chamber schema:
   * - id (1..10), code, name, tag, difficulty (1..5), hint
   * - spawn: { x, y }
   * - startVoltage: initial rheostat setting (0..100)
   * - exit: { x, y } (bottom-center of valve)
   * - platforms: [{ x, y, w, h }]
   * - bridges: [{ x, y, w, h, minVoltage }]
   * - coils: [{ x, y, w, h, basePower }]
   * - coolGates: [{ x, y, w, h, maxVoltage }]
   * - hazards: [{ x, y, w, h, period, offset, duty, alwaysOn }]
   * - lasers: [{ x, y, w, h, openTime, warnTime, lockTime, offset }]
   * - anodes: [{ x, y, w, h, safeTime, warnTime, overheatTime, coolTime, offset }]
   * - relays: [{ x, y, minVoltage }]
   * - cells: [{ x, y }]
   */

  const ROOM_SHELL = [
    { x: 0, y: 0, w: 1280, h: 24 },
    { x: 0, y: 0, w: 24, h: 720 },
    { x: 1256, y: 0, w: 24, h: 720 },
  ];

  const CHAMBERS = [
    {
      id: 1,
      code: "CHAMBER 01",
      name: "Cold Cathode",
      tag: "Scientist · Rheostat · Belt",
      difficulty: 1,
      startVoltage: 60,
      hint: "NODE A (Amber): Q/E · NODE B (Cyan): Z/C · Each rheostat drives only its own conveyor belt.",
      spawn: { x: 85, y: 580 },
      exit: { x: 1140, y: 420 },
      rheostats: [
        { id: "A", label: "NODE A", color: "amber", x: 195, y: 636, w: 116, h: 62 },
        { id: "B", label: "NODE B", color: "cyan", x: 960, y: 420, w: 116, h: 62 },
      ],
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 636, w: 320, h: 84 },
        { x: 890, y: 420, w: 366, h: 300 },
        { x: 690, y: 492, w: 160, h: 28 },
      ],
      conveyors: [
        {
          nodeId: "A",
          x: 360,
          y: 562,
          w: 285,
          h: 30,
          direction: 1,
          maxSpeed: 230,
          zones: [
            { x0: 0, x1: 0.34, mult: 0.6, label: "0.6×" },
            { x0: 0.34, x1: 0.68, mult: 1.0, label: "1.0×" },
            { x0: 0.68, x1: 1.0, mult: 1.6, label: "1.6×" },
          ],
        },
        {
          nodeId: "B",
          x: 660,
          y: 390,
          w: 210,
          h: 26,
          direction: 1,
          maxSpeed: 240,
          zones: [
            { x0: 0, x1: 0.5, mult: 0.8, label: "0.8×" },
            { x0: 0.5, x1: 1.0, mult: 1.5, label: "1.5×" },
          ],
        },
      ],
      movers: [
        {
          kind: "lift",
          nodeId: "A",
          x: 560,
          y: 510,
          w: 84,
          h: 18,
          minY: 420,
          maxY: 540,
          baseSpeed: 95,
          phase: 0,
        },
        {
          kind: "shuttle",
          nodeId: "B",
          x: 780,
          y: 310,
          w: 92,
          h: 18,
          minX: 700,
          maxX: 900,
          baseSpeed: 120,
          phase: 0.8,
        },
      ],
      lasers: [
        { x: 960, y: 24, w: 18, h: 396, openTime: 3.4, warnTime: 1.4, lockTime: 1.0, offset: 0 },
      ],
      anodes: [
        { x: 750, y: 404, w: 50, h: 88, safeTime: 3.2, warnTime: 1.8, overheatTime: 1.0, coolTime: 2.0, offset: 0.4 },
      ],
      checkpoints: [
        { x: 720, y: 492 },
      ],
      bridges: [],
      coils: [],
      coolGates: [],
      hazards: [],
      relays: [],
      cells: [
        { x: 540, y: 510 },
        { x: 775, y: 440 },
        { x: 1020, y: 370 },
      ],
    },

    {
      id: 2,
      code: "CHAMBER 02",
      name: "Incandescent Span",
      tag: "Filament Bridges",
      difficulty: 1,
      startVoltage: 40,
      hint: "Hold E (or press 3) to raise voltage and solidify Filament Bridges.",
      spawn: { x: 100, y: 550 },
      exit: { x: 1135, y: 370 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 630, w: 250, h: 90 },
        { x: 490, y: 555, w: 180, h: 28 },
        { x: 890, y: 465, w: 110, h: 28 },
        { x: 1045, y: 370, w: 211, h: 350 },
      ],
      bridges: [
        { x: 290, y: 590, w: 185, h: 18, minVoltage: 55 },
        { x: 690, y: 510, w: 185, h: 18, minVoltage: 75 },
      ],
      coils: [],
      coolGates: [],
      hazards: [],
      relays: [],
      cells: [
        { x: 382, y: 540 },
        { x: 580, y: 505 },
        { x: 782, y: 455 },
      ],
    },

    {
      id: 3,
      code: "CHAMBER 03",
      name: "Surge Coil Bench",
      tag: "Voltage Launch",
      difficulty: 2,
      startVoltage: 60,
      hint: "Higher voltage increases Surge Coil launch height. Try 100% (press 3 or hold Shift).",
      spawn: { x: 105, y: 560 },
      exit: { x: 1130, y: 240 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 636, w: 360, h: 84 },
        { x: 384, y: 440, w: 290, h: 280 },
        { x: 674, y: 600, w: 210, h: 120 },
        { x: 960, y: 240, w: 296, h: 480 },
      ],
      bridges: [],
      coils: [
        { x: 295, y: 616, w: 56, h: 20, basePower: 0.95 },
        { x: 755, y: 580, w: 60, h: 20, basePower: 1.08 },
      ],
      coolGates: [],
      hazards: [],
      relays: [],
      cells: [
        { x: 325, y: 420 },
        { x: 530, y: 390 },
        { x: 785, y: 235 },
      ],
    },

    {
      id: 4,
      code: "CHAMBER 04",
      name: "Cool Envelope",
      tag: "Cool Gates",
      difficulty: 2,
      startVoltage: 80,
      hint: "Blue Cool Gates spark above their voltage limit. Hold Q (or press 1) to cool down.",
      spawn: { x: 95, y: 550 },
      exit: { x: 1135, y: 550 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 620, w: 1232, h: 100 },
        { x: 370, y: 24, w: 46, h: 480 },
        { x: 790, y: 24, w: 46, h: 480 },
        { x: 560, y: 535, w: 110, h: 20 },
      ],
      bridges: [
        { x: 430, y: 510, w: 110, h: 16, minVoltage: 70 },
      ],
      coils: [],
      coolGates: [
        { x: 380, y: 504, w: 26, h: 116, maxVoltage: 45 },
        { x: 800, y: 504, w: 26, h: 116, maxVoltage: 35 },
      ],
      hazards: [],
      relays: [],
      cells: [
        { x: 485, y: 455 },
        { x: 615, y: 485 },
        { x: 960, y: 560 },
      ],
    },

    {
      id: 5,
      code: "CHAMBER 05",
      name: "Relay Interlock",
      tag: "Relay Nodes",
      difficulty: 2,
      startVoltage: 60,
      hint: "Touch each Relay Node while carrying at least its required voltage to unlock the Exit Valve.",
      spawn: { x: 105, y: 550 },
      exit: { x: 1135, y: 550 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 620, w: 1232, h: 100 },
        { x: 210, y: 495, w: 180, h: 24 },
        { x: 530, y: 400, w: 220, h: 24 },
        { x: 890, y: 495, w: 180, h: 24 },
      ],
      bridges: [],
      coils: [
        { x: 430, y: 600, w: 54, h: 20, basePower: 0.9 },
      ],
      coolGates: [],
      hazards: [],
      relays: [
        { x: 300, y: 473, minVoltage: 50 },
        { x: 640, y: 378, minVoltage: 85 },
      ],
      cells: [
        { x: 150, y: 440 },
        { x: 640, y: 320 },
        { x: 980, y: 440 },
      ],
    },

    {
      id: 6,
      code: "CHAMBER 06",
      name: "Jacob's Arcway",
      tag: "Arc Timing",
      difficulty: 3,
      startVoltage: 60,
      hint: "Time your crossings between pulsing crimson Arc Hazards.",
      spawn: { x: 95, y: 540 },
      exit: { x: 1135, y: 360 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 620, w: 260, h: 100 },
        { x: 340, y: 575, w: 200, h: 26 },
        { x: 605, y: 505, w: 200, h: 26 },
        { x: 870, y: 430, w: 140, h: 26 },
        { x: 1030, y: 360, w: 226, h: 360 },
      ],
      bridges: [],
      coils: [],
      coolGates: [],
      hazards: [
        { x: 425, y: 400, w: 24, h: 175, period: 2.2, offset: 0, duty: 0.48 },
        { x: 690, y: 330, w: 24, h: 175, period: 2.2, offset: 1.0, duty: 0.48 },
        { x: 925, y: 260, w: 24, h: 170, period: 2.0, offset: 0.5, duty: 0.45 },
      ],
      relays: [
        { x: 505, y: 553, minVoltage: 60 },
      ],
      cells: [
        { x: 380, y: 520 },
        { x: 650, y: 450 },
        { x: 980, y: 375 },
      ],
    },

    {
      id: 7,
      code: "CHAMBER 07",
      name: "Thermal Oscillations",
      tag: "Hot / Cool Switch",
      difficulty: 3,
      startVoltage: 30,
      hint: "Alternate quickly between High Voltage (bridges) and Low Voltage (cool gates).",
      spawn: { x: 95, y: 540 },
      exit: { x: 1135, y: 540 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 620, w: 180, h: 100 },
        { x: 410, y: 560, w: 120, h: 160 },
        { x: 750, y: 560, w: 120, h: 160 },
        { x: 1060, y: 620, w: 196, h: 100 },
        { x: 445, y: 24, w: 50, h: 420 },
        { x: 785, y: 24, w: 50, h: 420 },
      ],
      bridges: [
        { x: 215, y: 590, w: 185, h: 18, minVoltage: 70 },
        { x: 545, y: 560, w: 195, h: 18, minVoltage: 75 },
        { x: 880, y: 590, w: 170, h: 18, minVoltage: 80 },
      ],
      coolGates: [
        { x: 458, y: 444, w: 24, h: 116, maxVoltage: 40 },
        { x: 798, y: 444, w: 24, h: 116, maxVoltage: 35 },
      ],
      coils: [],
      hazards: [],
      relays: [],
      cells: [
        { x: 305, y: 540 },
        { x: 640, y: 510 },
        { x: 965, y: 535 },
      ],
    },

    {
      id: 8,
      code: "CHAMBER 08",
      name: "Vertical Pentode",
      tag: "Coil Ascent",
      difficulty: 4,
      startVoltage: 75,
      hint: "Chain Surge Coils and Filament Bridges up the pentode shaft.",
      spawn: { x: 110, y: 575 },
      exit: { x: 1125, y: 175 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 650, w: 1232, h: 70 },
        { x: 300, y: 500, w: 170, h: 24 },
        { x: 600, y: 390, w: 160, h: 24 },
        { x: 230, y: 270, w: 170, h: 24 },
        { x: 950, y: 175, w: 306, h: 28 },
      ],
      bridges: [
        { x: 490, y: 240, w: 210, h: 18, minVoltage: 85 },
        { x: 740, y: 205, w: 190, h: 18, minVoltage: 90 },
      ],
      coils: [
        { x: 195, y: 630, w: 54, h: 20, basePower: 0.92 },
        { x: 495, y: 630, w: 54, h: 20, basePower: 1.02 },
        { x: 325, y: 480, w: 54, h: 20, basePower: 0.96 },
      ],
      coolGates: [],
      hazards: [
        { x: 670, y: 258, w: 22, h: 132, period: 2.3, offset: 0.2, duty: 0.45 },
      ],
      relays: [
        { x: 315, y: 248, minVoltage: 80 },
      ],
      cells: [
        { x: 385, y: 455 },
        { x: 680, y: 340 },
        { x: 835, y: 155 },
      ],
    },

    {
      id: 9,
      code: "CHAMBER 09",
      name: "Feedback Busbar",
      tag: "Dual Relays",
      difficulty: 4,
      startVoltage: 60,
      hint: "Both upper relays require different voltage tactics. Stay agile on the dial.",
      spawn: { x: 640, y: 560 },
      exit: { x: 640, y: 190 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 636, w: 1232, h: 84 },
        { x: 120, y: 480, w: 190, h: 24 },
        { x: 970, y: 480, w: 190, h: 24 },
        { x: 140, y: 290, w: 210, h: 24 },
        { x: 930, y: 290, w: 210, h: 24 },
        { x: 520, y: 190, w: 240, h: 26 },
      ],
      bridges: [
        { x: 360, y: 240, w: 150, h: 18, minVoltage: 85 },
        { x: 770, y: 240, w: 150, h: 18, minVoltage: 85 },
      ],
      coils: [
        { x: 210, y: 616, w: 54, h: 20, basePower: 0.92 },
        { x: 1016, y: 616, w: 54, h: 20, basePower: 0.92 },
        { x: 190, y: 460, w: 54, h: 20, basePower: 0.92 },
        { x: 1036, y: 460, w: 54, h: 20, basePower: 0.92 },
      ],
      coolGates: [
        { x: 420, y: 520, w: 24, h: 116, maxVoltage: 40 },
        { x: 836, y: 520, w: 24, h: 116, maxVoltage: 40 },
      ],
      hazards: [],
      relays: [
        { x: 245, y: 268, minVoltage: 90 },
        { x: 1035, y: 268, minVoltage: 90 },
      ],
      cells: [
        { x: 120, y: 430 },
        { x: 1160, y: 430 },
        { x: 640, y: 310 },
      ],
    },

    {
      id: 10,
      code: "CHAMBER 10",
      name: "Crown Triode",
      tag: "Final Calibration",
      difficulty: 5,
      startVoltage: 40,
      hint: "Full laboratory test: Bridges, Coils, Cool Gates, Arcs, and Relays converge here.",
      spawn: { x: 95, y: 560 },
      exit: { x: 1140, y: 210 },
      platforms: [
        ...ROOM_SHELL,
        { x: 24, y: 636, w: 220, h: 84 },
        { x: 420, y: 550, w: 150, h: 170 },
        { x: 760, y: 460, w: 150, h: 260 },
        { x: 440, y: 24, w: 46, h: 410 },
        { x: 1010, y: 210, w: 246, h: 510 },
      ],
      bridges: [
        { x: 255, y: 590, w: 155, h: 18, minVoltage: 70 },
        { x: 585, y: 510, w: 165, h: 18, minVoltage: 85 },
      ],
      coils: [
        { x: 810, y: 440, w: 56, h: 20, basePower: 1.05 },
      ],
      coolGates: [
        { x: 451, y: 434, w: 24, h: 116, maxVoltage: 38 },
      ],
      hazards: [
        { x: 660, y: 310, w: 22, h: 180, period: 2.1, offset: 0.3, duty: 0.44 },
        { x: 940, y: 120, w: 22, h: 180, period: 2.0, offset: 0.9, duty: 0.42 },
      ],
      relays: [
        { x: 530, y: 528, minVoltage: 35 },
        { x: 880, y: 438, minVoltage: 95 },
      ],
      cells: [
        { x: 332, y: 530 },
        { x: 665, y: 455 },
        { x: 950, y: 260 },
      ],
    },
  ];

  // Deterministic seeded PRNG for 90 unique procedural chambers (11..100)
  function createRng(seed) {
    let t = seed >>> 0;
    return function () {
      t += 0x6d2b79f5;
      let r = Math.imul(t ^ (t >>> 15), 1 | t);
      r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SECTOR_PREFIXES = [
    "Cathode", "Tungsten", "Pentode", "Triode", "Busbar",
    "Anode", "Filament", "Capacitor", "Vacuum", "Thermal",
  ];
  const SECTOR_SUFFIXES = [
    "Bridge", "Gallery", "Conduit", "Manifold", "Vault",
    "Span", "Arcway", "Chamber", "Relay", "Core",
  ];

  // Expand CHAMBERS array from 10 hand-crafted chambers to 100 total chambers
  for (let id = 11; id <= 100; id++) {
    const rng = createRng(id * 2654435761);
    const tier = Math.min(5, 1 + Math.floor((id - 1) / 20)); // 1..5 difficulty ramp
    const prefix = SECTOR_PREFIXES[(id - 1) % SECTOR_PREFIXES.length];
    const suffix = SECTOR_SUFFIXES[Math.floor((id - 1) / 10) % SECTOR_SUFFIXES.length];
    const name = `${prefix} ${suffix} ${String(id).padStart(2, "0")}`;

    const platforms = [...ROOM_SHELL];
    const conveyors = [];
    const movers = [];
    const bridges = [];
    const coils = [];
    const coolGates = [];
    const hazards = [];
    const lasers = [];
    const anodes = [];
    const relays = [];
    const cells = [];

    // Guaranteed reachable start platform
    const startY = 580 + Math.round((rng() - 0.5) * 40);
    platforms.push({ x: 24, y: startY, w: 210, h: 720 - startY });
    const spawn = { x: 88, y: startY - 50 };

    const rheostats = [
      { id: "A", label: "NODE A", color: "amber", x: 105, y: startY, w: 104, h: 58 },
    ];
    if (id % 2 === 0 || tier >= 3) {
      rheostats.push({ id: "B", label: "NODE B", color: "cyan", x: 1010, y: 420, w: 104, h: 58 });
    }

    // Chain segments left -> right with safe jump gaps & heights
    let curX = 234;
    let curY = startY;
    const segments = 3 + Math.min(2, Math.floor((id - 1) / 30));

    for (let s = 0; s < segments; s++) {
      const gap = 58 + Math.round(rng() * (34 + tier * 6)); // strictly <= 122px
      const deltaY = Math.round((rng() - 0.52) * (60 + tier * 10)); // strictly reachable
      curX += gap;
      curY = Math.max(250, Math.min(600, curY + deltaY));
      const segW = Math.max(110, Math.min(210, Math.round((980 - curX) / (segments - s) - 40)));

      const useConveyor = s % 2 === 0 || rng() < 0.45;
      if (useConveyor) {
        const nodeId = rheostats.length > 1 && s % 2 === 1 ? "B" : "A";
        conveyors.push({
          nodeId,
          x: curX,
          y: curY,
          w: segW,
          h: 28,
          direction: rng() < 0.25 && s > 0 ? -1 : 1,
          maxSpeed: 190 + tier * 18,
          zones: [
            { x0: 0, x1: 0.5, mult: 0.7, label: "0.7×" },
            { x0: 0.5, x1: 1.0, mult: 1.4, label: "1.4×" },
          ],
        });
      } else {
        platforms.push({ x: curX, y: curY, w: segW, h: 26 });
      }

      // Place capacitor cell above each segment
      if (cells.length < 3) {
        cells.push({ x: Math.round(curX + segW / 2), y: curY - 46 });
      }

      // Place optional tri-phase laser or glowing glass anode hazard
      if (s === 1 && rng() < 0.65) {
        lasers.push({
          x: Math.round(curX + segW / 2 - 9),
          y: Math.max(24, curY - 220),
          w: 18,
          h: Math.min(220, curY - 24),
          openTime: Math.max(1.5, 2.6 - tier * 0.16),
          warnTime: 1.0,
          lockTime: 1.2 + tier * 0.12,
          offset: rng() * 2,
        });
      } else if (s === 0 && tier >= 2 && rng() < 0.55) {
        anodes.push({
          x: Math.round(curX + segW * 0.65 - 24),
          y: curY - 82,
          w: 48,
          h: 82,
          safeTime: Math.max(1.4, 2.2 - tier * 0.12),
          warnTime: 1.2,
          overheatTime: 1.3 + tier * 0.1,
          coolTime: 1.5,
          offset: rng() * 2.5,
        });
      }

      curX += segW;
    }

    // Optional mover (lift or shuttle) linking toward the exit
    if (tier >= 2 && rng() < 0.5) {
      movers.push({
        kind: rng() < 0.5 ? "lift" : "shuttle",
        nodeId: rheostats.length > 1 ? "B" : "A",
        x: Math.min(920, curX + 20),
        y: Math.max(260, Math.min(500, curY - 20)),
        w: 82,
        h: 18,
        minY: Math.max(220, curY - 90),
        maxY: Math.min(560, curY + 40),
        minX: Math.max(400, curX - 30),
        maxX: Math.min(960, curX + 90),
        baseSpeed: 90 + tier * 10,
        phase: rng() * 2,
      });
    }

    // Guaranteed reachable exit platform
    const exitY = Math.max(280, Math.min(540, curY - 20));
    platforms.push({ x: 990, y: exitY, w: 266, h: 720 - exitY });
    if (rheostats[1]) {
      rheostats[1].y = exitY;
    }

    CHAMBERS.push({
      id,
      code: `CHAMBER ${String(id).padStart(2, "0")}`,
      name,
      tag: `Sector ${Math.ceil(id / 10)} · Tier ${tier}`,
      difficulty: tier,
      startVoltage: 50 + (id % 4) * 10,
      hint: `Traverse ${name}: tune Node A/B rheostats, watch laser/anode cycles, and reach EXIT OPEN.`,
      spawn,
      exit: { x: 1150, y: exitY },
      rheostats,
      platforms,
      conveyors,
      movers,
      bridges,
      coils,
      coolGates,
      hazards,
      lasers,
      anodes,
      relays,
      cells,
    });
  }

  const CHAMBER_THEMES = {
    1: { bgTop: "#090b10", bgMid: "#12100f", bgBot: "#1b1410", halo: "240,141,46", accent: "#f0a03a", grid: "217,169,94", deco: "triode" },
    2: { bgTop: "#0b0a0e", bgMid: "#161111", bgBot: "#24160e", halo: "255,158,64", accent: "#ffbe5c", grid: "235,175,105", deco: "filament" },
    3: { bgTop: "#070c10", bgMid: "#0e1518", bgBot: "#161c1d", halo: "77,224,214", accent: "#4de0d6", grid: "100,210,200", deco: "coil" },
    4: { bgTop: "#060b12", bgMid: "#0d1620", bgBot: "#131d26", halo: "96,178,245", accent: "#6cb8ff", grid: "120,185,235", deco: "cryo" },
    5: { bgTop: "#0b0c0f", bgMid: "#151411", bgBot: "#1f1b14", halo: "217,188,94", accent: "#e8c86a", grid: "217,188,94", deco: "relay" },
    6: { bgTop: "#0d080a", bgMid: "#1a1012", bgBot: "#241315", halo: "230,90,72", accent: "#e05348", grid: "225,115,100", deco: "arc" },
    7: { bgTop: "#080b10", bgMid: "#141316", bgBot: "#1f1812", halo: "240,141,46", accent: "#74c7ff", grid: "175,180,210", deco: "dual" },
    8: { bgTop: "#0a0a0c", bgMid: "#141418", bgBot: "#1c1714", halo: "255,190,92", accent: "#d9a95e", grid: "200,170,120", deco: "pentode" },
    9: { bgTop: "#080e0d", bgMid: "#101a18", bgBot: "#151f1a", halo: "92,224,178", accent: "#5ce0b2", grid: "105,210,175", deco: "busbar" },
    10: { bgTop: "#0d0908", bgMid: "#1a1210", bgBot: "#281912", halo: "255,204,110", accent: "#ffd47e", grid: "240,195,120", deco: "crown" },
  };

  const CHAMBER_BRIEFINGS = {
    1: "MISSION 01: Tune Node A (Q/E) & Node B (Z/C) or click them for -/+ resistance. Cross speed zones, wait for CYAN laser, avoid OVERHEAT anode, reach EXIT OPEN.",
    2: "MISSION 02: Energize Filament Bridges by raising Node A voltage (E or 3). Cross the incandescent span to stabilize the exit.",
    3: "MISSION 03: Boost current on Surge Coils to launch higher into the upper gallery. Collect all capacitor cells along the arc.",
    4: "MISSION 04: Cool your current with Q or 1 before passing blue Cool Gates (≤45% / ≤35%). High voltage will overload them.",
    5: "MISSION 05: Activate both Relay Nodes at their required voltage thresholds to unlock the vacuum-tube Exit Valve.",
    6: "MISSION 06: Time your dashes between pulsing crimson Jacob's Arcs. Stay calm, watch the cycle, and power the relay.",
    7: "MISSION 07: Rapidly alternate between High Voltage (bridges) and Low Voltage (cool gates) to traverse the thermal manifold.",
    8: "MISSION 08: Chain Surge Coils and high-voltage bridges up the vertical pentode shaft. Watch the mid-shaft arc emitter.",
    9: "MISSION 09: Conquer both upper relays on opposite wings of the busbar. Use Node A/B balance and cool-gate timing.",
    10: "MISSION 10: Final calibration across the Crown Triode. Combine bridges, coils, cool gates, arcs, and dual relays to complete the lab.",
  };

  function cloneChamber(id) {
    const template = CHAMBERS.find((c) => c.id === id) || CHAMBERS[0];
    const themeKey = ((template.id - 1) % 10) + 1;
    const defaultBrief =
      CHAMBER_BRIEFINGS[template.id] ||
      `MISSION ${String(template.id).padStart(2, "0")}: Navigate ${template.name}. Tune Node A/B rheostats, cross speed zones, time laser & anode hazards, and reach EXIT OPEN.`;
    return {
      ...template,
      briefing: defaultBrief,
      theme: CHAMBER_THEMES[themeKey] || CHAMBER_THEMES[1],
      rheostat: template.rheostat ? { ...template.rheostat } : null,
      rheostats: (template.rheostats || []).map((r) => ({ ...r })),
      platforms: template.platforms.map((p) => ({ ...p })),
      conveyors: (template.conveyors || []).map((c) => ({
        ...c,
        offset: 0,
        speed: 0,
        zones: c.zones ? c.zones.map((z) => ({ ...z })) : null,
      })),
      movers: (template.movers || []).map((m) => ({
        ...m,
        dx: 0,
        dy: 0,
        dir: 1,
      })),
      bridges: template.bridges.map((b) => ({ ...b })),
      coils: template.coils.map((c) => ({ ...c, bounceAnim: 0 })),
      coolGates: template.coolGates.map((g) => ({ ...g })),
      hazards: template.hazards.map((h) => ({ ...h })),
      lasers: (template.lasers || []).map((l) => ({ ...l })),
      anodes: (template.anodes || []).map((a) => ({ ...a })),
      checkpoints: (template.checkpoints || []).map((cp) => ({ ...cp, activated: false })),
      relays: template.relays.map((r) => ({ ...r, activated: false })),
      cells: template.cells.map((c) => ({ ...c, collected: false })),
    };
  }

  window.FilamentApp.CHAMBERS = CHAMBERS;
  window.FilamentApp.cloneChamber = cloneChamber;
})();
