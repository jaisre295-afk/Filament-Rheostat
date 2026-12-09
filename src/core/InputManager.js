(function (FR) {
  /**
   * Tracks keyboard state and high-level action bindings for platformer controls.
   */
  class InputManager {
  constructor() {
    this._down = new Set();
    this._pressed = new Set();
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onBlur = this._handleBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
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

  _handleBlur() {
    this._down.clear();
    this._pressed.clear();
  }

  isDown(code) {
    return this._down.has(code);
  }

  wasPressed(code) {
    return this._pressed.has(code);
  }

  endFrame() {
    this._pressed.clear();
  }
}

  FR.InputManager = InputManager;
})(window.FR = window.FR || {});
