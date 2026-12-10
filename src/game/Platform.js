(function (FR) {
  /**
   * Solid industrial platform in the 1280x720 logical laboratory stage.
   */
  class Platform {
  constructor({ x, y, width, height, label = '' }) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.label = label;
    this.surfaceVx = 0;
    this.deltaX = 0;
    this.deltaY = 0;
  }

  get left() {
    return this.x;
  }

  get right() {
    return this.x + this.width;
  }

  get top() {
    return this.y;
  }

  get bottom() {
    return this.y + this.height;
  }

  getSurfaceVxAt() {
    return 0;
  }

  render(ctx) {
    ctx.save();

    // Brushed steel body
    const bodyGrad = ctx.createLinearGradient(this.x, this.y, this.x, this.bottom);
    bodyGrad.addColorStop(0, '#2a313c');
    bodyGrad.addColorStop(0.2, '#1c2128');
    bodyGrad.addColorStop(1, '#101318');
    ctx.fillStyle = bodyGrad;
    ctx.fillRect(this.x, this.y, this.width, this.height);

    // Top oxidized brass / copper contact rail
    ctx.fillStyle = '#9c7a44';
    ctx.fillRect(this.x, this.y, this.width, 4);

    // Subtle specular edge
    ctx.fillStyle = 'rgba(255, 243, 209, 0.14)';
    ctx.fillRect(this.x, this.y, this.width, 1);

    // Border
    ctx.strokeStyle = '#3b4350';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(this.x + 0.5, this.y + 0.5, this.width - 1, this.height - 1);

    // Brass rivets along the beam
    ctx.fillStyle = '#b89150';
    const rivetY = this.y + Math.min(14, this.height * 0.5);
    for (let rx = this.x + 18; rx < this.right - 12; rx += 64) {
      ctx.beginPath();
      ctx.arc(rx, rivetY, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.label) {
      ctx.fillStyle = 'rgba(236, 231, 222, 0.5)';
      ctx.font = '600 10px "JetBrains Mono", monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.label, this.x + 12, this.y + 4 + (this.height - 4) * 0.5);
    }

    ctx.restore();
  }
}

  FR.Platform = Platform;
})(window.FR = window.FR || {});
