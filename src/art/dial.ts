const PAPER = '#ffffff', INK = '#1f3fee', PALE = '#dfe7ff', WASH = '#bccbff';

/** Prints the paper dial that the project plates sit on. inner and outer are fractions of the size. */
export function drawDial(canvas: HTMLCanvasElement, size: number, inner: number, outer: number) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = canvas.height = Math.round(size * dpr);
  canvas.style.width = canvas.style.height = `${size}px`;
  const c = canvas.getContext('2d')!;
  c.scale(dpr, dpr);
  c.translate(size / 2, size / 2);
  const a = inner * size, b = outer * size, R = size / 2 - 2;
  const floor = a - Math.max(7, a * 0.035);
  const ring = (r0: number, r1: number, fill: string) => { c.beginPath(); c.arc(0, 0, r1, 0, Math.PI * 2); c.arc(0, 0, r0, 0, Math.PI * 2, true); c.fillStyle = fill; c.fill(); };
  const circle = (r: number, w: number) => { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.lineWidth = w; c.stroke(); };
  c.strokeStyle = INK;
  ring(floor, R, PAPER);
  // Border of leaves and beads between the plates and the rim.
  const m = (b + R) / 2 + 1, t = R - b;
  ring(b + t * 0.18, R - t * 0.3, PALE);
  const n = 80;
  for (let i = 0; i < n; i++) {
    c.save();
    c.rotate((i / n) * Math.PI * 2);
    c.translate(0, -m + t * 0.06);
    c.fillStyle = i % 2 ? INK : PAPER;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-t * 0.3, 0);
    c.quadraticCurveTo(0, -t * 0.32, t * 0.36, 0);
    c.quadraticCurveTo(0, t * 0.32, -t * 0.3, 0);
    c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-t * 0.22, 0); c.lineTo(t * 0.22, 0); c.strokeStyle = i % 2 ? WASH : INK; c.stroke();
    c.restore();
  }
  c.strokeStyle = INK;
  // Degrees around the rim.
  for (let i = 0; i < 360; i += 2) {
    c.save(); c.rotate((i * Math.PI) / 180);
    c.beginPath(); c.moveTo(0, -R + 1); c.lineTo(0, -R + t * (i % 18 === 0 ? 0.3 : i % 6 === 0 ? 0.22 : 0.13)); c.lineWidth = i % 18 === 0 ? 2 : 1; c.stroke();
    c.restore();
  }
  // Ladder on the inside, so the wheel visibly turns under the crane's feet.
  for (let i = 0; i < 240; i++) {
    c.save(); c.rotate((i / 240) * Math.PI * 2);
    c.beginPath(); c.moveTo(0, -floor - 1); c.lineTo(0, -a + 1); c.lineWidth = i % 12 === 0 ? 4 : 1.1; c.stroke();
    c.restore();
  }
  circle(R, 2.4); circle(R - t * 0.32, 1); circle(b + t * 0.16, 1.2); circle(a, 1.2); circle(floor, 2.4);
}
