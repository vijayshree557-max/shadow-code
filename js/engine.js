// Basic 2D Canvas Game Engine with HiDPI scaling and requestAnimationFrame loop
window.ShadowEngine = class ShadowEngine {
  constructor(canvas, updateFn, renderFn) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.updateFn = updateFn;
    this.renderFn = renderFn;

    this.logicalWidth = canvas.width;
    this.logicalHeight = canvas.height;
    this.running = false;
    this.lastTime = 0;
    this.elapsed = 0;
    this.rafId = null;

    this.configureHiDPI();
  }

  configureHiDPI() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.logicalWidth * dpr;
    this.canvas.height = this.logicalHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      this.elapsed += dt;

      this.updateFn(dt, this.elapsed);
      this.renderFn(this.ctx, this.logicalWidth, this.logicalHeight, this.elapsed);

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  static lerp(a, b, t) {
    return a + (b - a) * Math.min(1, Math.max(0, t));
  }
};
