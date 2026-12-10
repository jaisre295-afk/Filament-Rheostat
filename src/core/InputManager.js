(function (FR) {
  /**
   * Tracks keyboard state and high-level action bindings for platformer controls.
   */
  class InputManager {
    constructor() {
      this._down = new Set();
      this._pressed = new Set();

      this.pointerClientX = 0;
      this.pointerClientY = 0;
      this.isPointerDown = false;
      this._pointerPressed = false;

      this._onKeyDown = this._handleKeyDown.bind(this);
      this._onKeyUp = this._handleKeyUp.bind(this);
      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerDown = this._handlePointerDown.bind(this);
      this._onPointerUp = this._handlePointerUp.bind(this);
      this._onBlur = this._handleBlur.bind(this);
    }

    attach() {
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('pointermove', this._onPointerMove);
      window.addEventListener('pointerdown', this._onPointerDown);
      window.addEventListener('pointerup', this._onPointerUp);
      window.addEventListener('blur', this._onBlur);
    }

    detach() {
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('pointermove', this._onPointerMove);
      window.removeEventListener('pointerdown', this._onPointerDown);
      window.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('blur', this._onBlur);
    }

    _handleKeyDown(event) {
      const code = event.code;
      if (!this._down.has(code)) {
        this._pressed.add(code);
      }
      this._down.add(code);
    }

    _handleKeyUp(event) {
      this._down.delete(event.code);
    }

    _handlePointerMove(event) {
      this.pointerClientX = event.clientX;
      this.pointerClientY = event.clientY;
    }

    _handlePointerDown(event) {
      if (event.button !== 0) return;
      if (event.target && event.target.id !== 'game-canvas') return;
      this.pointerClientX = event.clientX;
      this.pointerClientY = event.clientY;
      this.isPointerDown = true;
      this._pointerPressed = true;
    }

    _handlePointerUp(event) {
      if (event.button !== 0) return;
      this.isPointerDown = false;
    }

    _handleBlur() {
      this.resetState();
    }

    resetState() {
      this._down.clear();
      this._pressed.clear();
      this.isPointerDown = false;
      this._pointerPressed = false;
    }

    isDown(code) {
      return this._down.has(code);
    }

    wasPressed(code) {
      return this._pressed.has(code);
    }

    wasPointerPressed() {
      return this._pointerPressed;
    }

    endFrame() {
      this._pressed.clear();
      this._pointerPressed = false;
    }
  }

  FR.InputManager = InputManager;
})(window.FR = window.FR || {});
