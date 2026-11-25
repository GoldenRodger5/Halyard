/**
 * Matter.js inside Remotion, deterministically.
 *
 * Remotion renders frames out of order and in several browser tabs at once,
 * so a physics world cannot be "advanced" by the render loop. Instead each
 * frame's state is a pure function of the frame number: build the world from
 * the same inputs, step it with a FIXED timestep from frame 0 to the frame
 * asked for, and read body positions. Snapshots are memoised per tab, so a
 * sequential render steps each frame once.
 *
 * Matter's own randomness (Common.random) is seeded by Common._seed, which we
 * reset per build; nothing here reads Date or Math.random.
 */
import React from 'react';
import Matter from 'matter-js';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { seeded } from './motion.js';

export interface DropItem {
  label: string;
  /** Canvas-pixel size of the chip. */
  w: number;
  h: number;
  /** Frame the item is released. */
  at: number;
  /** Starting x (canvas px); y starts above the frame. */
  x: number;
  /** Initial tilt in radians. */
  angle?: number;
  struck?: boolean;
}

export interface Tray {
  /** Inner box the items settle into (canvas px). */
  x: number;
  y: number;
  w: number;
  h: number;
}

type Snap = Array<{ x: number; y: number; angle: number; live: boolean }>;
const cache = new Map<string, Snap[]>();

function simulate(key: string, items: DropItem[], tray: Tray, frames: number, fps: number, seed: number): Snap[] {
  const hit = cache.get(key);
  if (hit && hit.length > frames) return hit;
  // Seed Matter's PRNG and its id counter: pair order in the solver follows body ids.
  (Matter.Common as unknown as { _seed: number; _nextId: number })._seed = seed;
  (Matter.Common as unknown as { _nextId: number })._nextId = 0;
  const engine = Matter.Engine.create({ gravity: { x: 0, y: 1, scale: 0.0016 }, positionIterations: 10, velocityIterations: 8 });
  const wall = 400;
  const statics = [
    Matter.Bodies.rectangle(tray.x + tray.w / 2, tray.y + tray.h + wall / 2, tray.w + wall * 2, wall, { isStatic: true, friction: 0.9 }),
    Matter.Bodies.rectangle(tray.x - wall / 2, tray.y + tray.h / 2 - 600, wall, tray.h + 1200, { isStatic: true }),
    Matter.Bodies.rectangle(tray.x + tray.w + wall / 2, tray.y + tray.h / 2 - 600, wall, tray.h + 1200, { isStatic: true }),
  ];
  Matter.Composite.add(engine.world, statics);
  const r = seeded(seed);
  const bodies = items.map((it) =>
    Matter.Bodies.rectangle(it.x, tray.y - 260 - it.h, it.w, it.h, {
      angle: it.angle ?? (r() - 0.5) * 0.5,
      chamfer: { radius: Math.min(it.h / 2, 18) },
      restitution: 0.18,
      friction: 0.6,
      frictionAir: 0.012,
      density: 0.0015,
    }),
  );
  const live = items.map(() => false);
  const snaps: Snap[] = [];
  const dt = 1000 / fps;
  for (let fr = 0; fr <= frames; fr++) {
    items.forEach((it, i) => {
      if (!live[i] && fr >= it.at) {
        live[i] = true;
        Matter.Composite.add(engine.world, bodies[i]!);
      }
    });
    snaps.push(bodies.map((b, i) => ({ x: b.position.x, y: b.position.y, angle: b.angle, live: live[i]! })));
    // Two substeps per frame: stable stacking without tunnelling.
    Matter.Engine.update(engine, dt / 2);
    Matter.Engine.update(engine, dt / 2);
  }
  cache.set(key, snaps);
  return snaps;
}

/**
 * Ingredient chips that drop and settle into a tray. Struck items carry the
 * pen's strike; everything else reads as an ordinary list line.
 */
export const IngredientDrop: React.FC<{ items: DropItem[]; tray: Tray; seed?: number; font?: number; chip?: (it: DropItem) => React.CSSProperties }> = ({ items, tray, seed = 11, font = 30, chip }) => {
  const f = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const key = JSON.stringify({ items, tray, seed, fps });
  const snaps = simulate(key, items, tray, durationInFrames, fps, seed);
  const s = snaps[Math.min(f, snaps.length - 1)]!;
  return (
    <>
      {items.map((it, i) => {
        const b = s[i]!;
        if (!b.live) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: b.x - it.w / 2,
              top: b.y - it.h / 2,
              width: it.w,
              height: it.h,
              transform: `rotate(${b.angle}rad)`,
              borderRadius: Math.min(it.h / 2, 18),
              background: '#FFFDF8',
              boxShadow: '0 6px 16px rgba(60,35,20,0.14), 0 0 0 1.5px rgba(31,26,23,0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'Inter',
              fontSize: font,
              color: '#1F1A17',
              textDecoration: it.struck ? 'line-through' : undefined,
              textDecorationColor: '#A3492A',
              textDecorationThickness: 3,
              whiteSpace: 'nowrap',
              ...(chip?.(it) ?? {}),
            }}
          >
            {it.label}
          </div>
        );
      })}
    </>
  );
};

/** Exposed for tests: the same inputs give byte-identical trajectories. */
export const __simulate = simulate;
export const __clearPhysicsCache = () => cache.clear();
