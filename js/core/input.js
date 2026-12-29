(function () {
  window.FilamentApp = window.FilamentApp || {};

  class InputManager {
    constructor() {
      this.keys = new Set();
      this.justPressed = new Set();
      this.touch = {
        left: false,
        right: false,
        jump: false,
        dialUp: false,
        dialDown: false,
      };
      this.wheelDelta = 0;
      this.pointer = { x: 0.5, y: 0.5 };
      this.jumpBufferTimer = 0;

      this.onKeyDown = this.onKeyDown.bind(this);
      this.onKeyUp = this.onKeyUp.bind(this);
      this.onWheel = this.onWheel.bind(this);
      this.onPointerMove = this.onPointerMove.bind(this);
    }

    attach(viewportEl) {
      window.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("keyup", this.onKeyUp);
      window.addEventListener("wheel", this.onWheel, { passive: true });
      if (viewportEl) {
        viewportEl.addEventListener("pointermove", this.onPointerMove);
      }
      this.bindTouchButtons();
    }

    bindTouchButtons() {
      const buttons = document.querySelectorAll("[data-control]");
      buttons.forEach((btn) => {
        const key = btn.getAttribute("data-control");
        const setActive = (active) => {
          if (key === "jump" && active && !this.touch.jump) {
            this.jumpBufferTimer = window.FilamentApp.CONSTANTS.PHYSICS.JUMP_BUFFER;
          }
          this.touch[key] = active;
        };
        btn.addEventListener("pointerdown", (e) => {
          e.preventDefault();
          window.FilamentApp.audio.unlock();
          setActive(true);
        });
        btn.addEventListener("pointerup", () => setActive(false));
        btn.addEventListener("pointercancel", () => setActive(false));
        btn.addEventListener("pointerleave", () => setActive(false));
      });
    }

    onKeyDown(e) {
      const code = e.code;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        this.justPressed.add(code);
        if (code === "Space" || code === "KeyW" || code === "ArrowUp") {
          this.jumpBufferTimer = window.FilamentApp.CONSTANTS.PHYSICS.JUMP_BUFFER;
        }
      }
      this.keys.add(code);
      window.FilamentApp.audio.unlock();
    }

    onKeyUp(e) {
      this.keys.delete(e.code);
    }

    onWheel(e) {
      this.wheelDelta += Math.sign(e.deltaY) * -6;
    }

    onPointerMove(e) {
      const rect = e.currentTarget.getBoundingClientRect();
      this.pointer.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      this.pointer.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    }

    isDown(code) {
      return this.keys.has(code);
    }

    consumePress(code) {
      if (this.justPressed.has(code)) {
        this.justPressed.delete(code);
        return true;
      }
      return false;
    }

    consumeWheel() {
      const d = this.wheelDelta;
      this.wheelDelta = 0;
      return d;
    }

    getHorizontal() {
      let dir = 0;
      if (this.isDown("KeyA") || this.isDown("ArrowLeft") || this.touch.left) dir -= 1;
      if (this.isDown("KeyD") || this.isDown("ArrowRight") || this.touch.right) dir += 1;
      return dir;
    }

    isJumpHeld() {
      return this.isDown("Space") || this.isDown("KeyW") || this.isDown("ArrowUp") || this.touch.jump;
    }

    getDialDelta() {
      let dir = 0;
      if (this.isDown("KeyQ") || this.touch.dialDown) dir -= 1;
      if (this.isDown("KeyE") || this.touch.dialUp) dir += 1;
      return dir;
    }

    getDialDeltaB() {
      let dir = 0;
      if (this.isDown("KeyZ")) dir -= 1;
      if (this.isDown("KeyC")) dir += 1;
      return dir;
    }

    isOverdriveHeld() {
      return this.isDown("ShiftLeft") || this.isDown("ShiftRight");
    }

    update(dt) {
      if (this.jumpBufferTimer > 0) {
        this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
      }
    }

    clearFrame() {
      this.justPressed.clear();
    }
  }

  window.FilamentApp.input = new InputManager();
})();
