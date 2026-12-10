(function (FR) {
  /**
   * Contextual beginner tutorial system for early chambers (CH-01 & CH-02).
   * Tracks player actions and spatial proximity to display one concise,
   * relevant instruction at a time without cluttering the screen.
   */
  class TutorialSystem {
    constructor(chamberId = 1) {
      this.enabled = chamberId <= 2;
      this.dismissed = false;

      this._hasMoved = false;
      this._hasJumped = false;
      this._hasAdjustedRheostat = false;
      this._activeTipId = null;
      this._activeTipText = '';
    }

    dismiss() {
      this.dismissed = true;
      this._activeTipId = null;
      this._activeTipText = '';
    }

    markRheostatAdjusted() {
      this._hasAdjustedRheostat = true;
    }

    reset() {
      this._activeTipId = null;
      this._activeTipText = '';
    }

    update(player, input, sceneCompleted) {
      if (!this.enabled || this.dismissed || sceneCompleted) {
        this._activeTipId = null;
        this._activeTipText = '';
        return null;
      }

      if (input.isDown('KeyA') || input.isDown('KeyD') || input.isDown('ArrowLeft') || input.isDown('ArrowRight')) {
        this._hasMoved = true;
      }
      if (input.isDown('Space') || input.isDown('KeyW') || input.isDown('ArrowUp')) {
        this._hasJumped = true;
      }

      const px = player.x + player.width * 0.5;
      const py = player.y + player.height * 0.5;

      let nextId = null;
      let nextText = '';

      if (!this._hasMoved || !this._hasJumped) {
        nextId = 'move_jump';
        nextText = 'Use A / D (or ◀ / ▶) to move and SPACE / W to jump.';
      } else if (!this._hasAdjustedRheostat && px < 500 && py > 400) {
        nextId = 'rheostat';
        nextText = 'Click a Rheostat and use − / + to adjust its Conveyor speed.';
      } else if (py < 400) {
        nextId = 'exit_node_b';
        nextText = 'Adjust Node B (Cyan) to ride the upper conveyor into the EXIT airlock.';
      } else if (px >= 865 || (py > 540 && px >= 540)) {
        nextId = 'anode_hazard';
        nextText = 'Glass Anodes overheat and glow red — wait for them to cool or jump over.';
      } else if (px >= 450) {
        nextId = 'laser_barriers';
        nextText = 'Laser Barriers cycle Cyan (Open) → Amber (Warn) → Red (Locked). Time your crossing!';
      } else {
        nextId = 'rheostat_climb';
        nextText = 'Ride the Amber Lift and adjust Node A (− / +) to control Conveyor A speed.';
      }

      this._activeTipId = nextId;
      this._activeTipText = nextText;

      return {
        id: nextId,
        text: nextText,
      };
    }

    getCurrentTip() {
      if (!this.enabled || this.dismissed || !this._activeTipText) return null;
      return {
        id: this._activeTipId,
        text: this._activeTipText,
      };
    }
  }

  FR.TutorialSystem = TutorialSystem;
})(window.FR = window.FR || {});
