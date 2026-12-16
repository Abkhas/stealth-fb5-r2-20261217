// Frame composition: dawn backdrop, top banner, playfield, HUD and title screen.
import { VIEW } from '../config.js';
import { drawBackdrop, drawTopBanner } from './background.js';
import { drawPlayfield } from './playfield.js';
import { drawHud, drawTitleScreen } from './hud.js';

export function renderFrame(ctx, options) {
  const { mode, world, demoWorld, ui, save } = options;
  const time = ui.time || 0;
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackdrop(ctx, time);
  drawTopBanner(ctx, time);

  if (mode === 'title') {
    const showcase = demoWorld || world;
    if (showcase) drawPlayfield(ctx, showcase, { mouseActive: false, hoverKey: null, hoverToolId: null });
    drawTitleScreen(ctx, ui, save);
  } else if (world) {
    drawPlayfield(ctx, world, ui);
    drawHud(ctx, world, ui);
  }
  ctx.restore();
}
