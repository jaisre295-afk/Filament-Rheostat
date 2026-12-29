(function () {
  window.FilamentApp = window.FilamentApp || {};

  const { PLAYER } = window.FilamentApp.CONSTANTS;

  function createPlayer(spawn, startVoltage) {
    return {
      x: spawn.x,
      y: spawn.y,
      w: PLAYER.WIDTH,
      h: PLAYER.HEIGHT,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      groundedOnBelt: false,
      walkPhase: 0,
      coyoteTimer: 0,
      voltage: startVoltage ?? PLAYER.BASE_VOLTAGE,
      savedVoltage: startVoltage ?? PLAYER.BASE_VOLTAGE,
      voltageB: 45,
      savedVoltageB: 45,
      selectedRheostatId: "A",
      scaleX: 1,
      scaleY: 1,
      trail: [],
      dead: false,
      respawnTimer: 0,
    };
  }

  function spawnBurst(particles, x, y, color, count = 14, speed = 190) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.35 + Math.random() * 0.85);
      const maxLife = 0.28 + Math.random() * 0.34;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 40,
        size: 1.8 + Math.random() * 2.8,
        color,
        life: maxLife,
        maxLife,
      });
    }
  }

  function updateParticles(particles, dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 420 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  window.FilamentApp.entities = {
    createPlayer,
    spawnBurst,
    updateParticles,
  };
})();
