import { Game } from './core/Game.js';
import { UIManager } from './ui/UIManager.js';

async function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  const game = new Game(canvas);
  const ui = new UIManager(game);

  await game.boot((progress, label) => {
    ui.updateLoadProgress(progress, label);
  });

  ui.showMainMenu();
}

bootstrap().catch((err) => {
  console.error('Failed to initialize Filament Rheostat:', err);
});
