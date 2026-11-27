// Bovenaanzicht van een robotmaaier, getekend op een 2D-canvas.
// Lokale eenheden: lengte 1 (x = -0.5 … 0.5, rijrichting +x), breedte ±0.39.

function bodyPath(ctx, k = 1) {
  ctx.beginPath();
  ctx.moveTo(-0.46 * k, 0);
  ctx.bezierCurveTo(-0.5 * k, -0.2 * k, -0.48 * k, -0.37 * k, -0.34 * k, -0.385 * k);
  ctx.lineTo(0.12 * k, -0.375 * k);
  ctx.bezierCurveTo(0.4 * k, -0.36 * k, 0.52 * k, -0.22 * k, 0.52 * k, 0);
  ctx.bezierCurveTo(0.52 * k, 0.22 * k, 0.4 * k, 0.36 * k, 0.12 * k, 0.375 * k);
  ctx.lineTo(-0.34 * k, 0.385 * k);
  ctx.bezierCurveTo(-0.48 * k, 0.37 * k, -0.5 * k, 0.2 * k, -0.46 * k, 0);
  ctx.closePath();
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x   middelpunt (px)
 * @param {number} y
 * @param {number} angle  rijrichting (rad)
 * @param {number} size   lengte van de maaier (px)
 * @param {object} [o]   { wheel: wielrotatie-fase, led: 0..1, accent: kleur }
 */
export function drawMower(ctx, x, y, angle, size, o = {}) {
  const accent = o.accent || '#ff6a13';
  const phase = o.wheel || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(size, size);
  ctx.lineJoin = 'round';

  // Schaduw
  ctx.save();
  ctx.translate(-0.03, 0.06);
  const sh = ctx.createRadialGradient(0, 0, 0.1, 0, 0, 0.62);
  sh.addColorStop(0, 'rgba(0,0,0,0.45)');
  sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.scale(1, 0.85);
  ctx.beginPath();
  ctx.arc(0, 0, 0.62, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Achterwielen (steken iets buiten de kap uit)
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(-0.24, s * 0.4);
    ctx.fillStyle = '#121314';
    roundRect(ctx, -0.15, -0.055, 0.3, 0.11, 0.03);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.13)';
    ctx.lineWidth = 0.012;
    for (let i = 0; i < 7; i++) {
      const t = ((i / 7 + phase) % 1) * 0.3 - 0.15;
      ctx.beginPath();
      ctx.moveTo(t, -0.05);
      ctx.lineTo(t + 0.02, 0.05);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Oranje rand (chassis)
  ctx.fillStyle = accent;
  bodyPath(ctx, 1.045);
  ctx.fill();

  // Kap
  const g = ctx.createLinearGradient(-0.4, -0.4, 0.35, 0.4);
  g.addColorStop(0, '#4a4f57');
  g.addColorStop(0.5, '#2b2f35');
  g.addColorStop(1, '#17191c');
  ctx.fillStyle = g;
  bodyPath(ctx, 1);
  ctx.fill();

  // Bovenpaneel
  ctx.save();
  ctx.translate(-0.04, 0);
  const g2 = ctx.createLinearGradient(-0.3, -0.3, 0.3, 0.3);
  g2.addColorStop(0, '#5b616a');
  g2.addColorStop(1, '#2f3339');
  ctx.fillStyle = g2;
  bodyPath(ctx, 0.72);
  ctx.fill();
  ctx.restore();

  // Glanslicht
  ctx.save();
  ctx.globalAlpha = 0.35;
  const hl = ctx.createLinearGradient(0, -0.35, 0, 0.1);
  hl.addColorStop(0, 'rgba(255,255,255,0.9)');
  hl.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hl;
  ctx.beginPath();
  ctx.ellipse(0.02, -0.17, 0.32, 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Display-klep
  ctx.fillStyle = '#0d0e10';
  roundRect(ctx, -0.3, -0.13, 0.2, 0.26, 0.04);
  ctx.fill();
  ctx.fillStyle = 'rgba(120,220,140,0.7)';
  roundRect(ctx, -0.27, -0.07, 0.06, 0.14, 0.015);
  ctx.fill();

  // STOP-knop
  ctx.fillStyle = '#d4221a';
  ctx.beginPath();
  ctx.arc(-0.04, 0, 0.058, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(-0.055, -0.015, 0.02, 0, Math.PI * 2);
  ctx.fill();

  // Satelliet-antenne (dome)
  const dg = ctx.createRadialGradient(0.17, -0.02, 0.005, 0.18, 0, 0.065);
  dg.addColorStop(0, '#8a9099');
  dg.addColorStop(1, '#1b1d21');
  ctx.fillStyle = dg;
  ctx.beginPath();
  ctx.arc(0.18, 0, 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Koplampen
  const led = o.led == null ? 1 : o.led;
  ctx.fillStyle = `rgba(235,250,255,${0.5 + 0.5 * led})`;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(0.47, s * 0.13);
    ctx.rotate(s * 0.35);
    roundRect(ctx, -0.012, -0.05, 0.024, 0.1, 0.012);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
