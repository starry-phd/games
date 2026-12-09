import type { GameEvent } from '@/game/engine';

export type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 1 when born, 0 when gone. */
  life: number;
  color: number;
};

export type Ripple = { x: number; y: number; life: number };

const PARTICLES_PER_BRICK = 8;
const MAX_PARTICLES = 240;
const PARTICLE_SECONDS = 0.5;
const RIPPLE_SECONDS = 0.35;
const GRAVITY = 260;

/** Purely visual feedback (brick debris, tap ripples). Has no effect on the game. */
export class Effects {
  particles: Particle[] = [];
  ripples: Ripple[] = [];

  update(dt: number, events: GameEvent[]): void {
    for (const event of events) {
      if (event.type === 'destroyed') this.burst(event.x, event.y, event.color);
      else if (event.type === 'tap') this.ripples.push({ x: event.x, y: event.y, life: 1 });
    }

    let kept = 0;
    for (const particle of this.particles) {
      particle.life -= dt / PARTICLE_SECONDS;
      if (particle.life <= 0) continue;
      particle.vy += GRAVITY * dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      this.particles[kept++] = particle;
    }
    this.particles.length = kept;

    kept = 0;
    for (const ripple of this.ripples) {
      ripple.life -= dt / RIPPLE_SECONDS;
      if (ripple.life > 0) this.ripples[kept++] = ripple;
    }
    this.ripples.length = kept;
  }

  private burst(x: number, y: number, color: number): void {
    for (let i = 0; i < PARTICLES_PER_BRICK && this.particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 90;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        life: 1,
        color,
      });
    }
  }
}
