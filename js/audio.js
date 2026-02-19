/* ============================
   AGI heartbeat audio engine
   ============================ */

(function () {
  class HeartbeatEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      this.nextBeatAt = 0;
      this.currentBpm = 54;
    }

    async enable() {
      if (!this.ctx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return false;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      this.enabled = true;
      this.nextBeatAt = this.ctx.currentTime + 0.04;
      return true;
    }

    disable() {
      this.enabled = false;
    }

    isEnabled() {
      return this.enabled;
    }

    async toggle() {
      if (this.enabled) {
        this.disable();
        return false;
      }
      return this.enable();
    }

    updateCountdown(remainingMs, totalMs) {
      if (!this.enabled || !this.ctx) return;

      const progress = Math.min(1, Math.max(0, 1 - (remainingMs / Math.max(1, totalMs))));
      const eased = Math.pow(progress, 1.75);
      this.currentBpm = 54 + (96 * eased);

      const interval = 60 / this.currentBpm;
      const now = this.ctx.currentTime;

      while (this.nextBeatAt < now + 0.12) {
        this.triggerBeat(this.nextBeatAt, progress);
        this.nextBeatAt += interval;
      }
    }

    triggerBeat(startAt, progress) {
      if (!this.ctx) return;

      const peak = 0.15 + (0.22 * progress);

      this.pulse(startAt, 90, 52, 0.13, peak);
      this.pulse(startAt + 0.14, 74, 44, 0.1, peak * 0.72);
    }

    pulse(startAt, fromHz, toHz, duration, peak) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(fromHz, startAt);
      osc.frequency.exponentialRampToValueAtTime(toHz, startAt + (duration * 0.92));

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startAt);
      osc.stop(startAt + duration + 0.02);
    }
  }

  const engine = new HeartbeatEngine();

  window.AGI_CLOCK_AUDIO = {
    enable: () => engine.enable(),
    disable: () => engine.disable(),
    toggle: () => engine.toggle(),
    isEnabled: () => engine.isEnabled(),
    updateCountdown: (remainingMs, totalMs) => engine.updateCountdown(remainingMs, totalMs)
  };
})();
