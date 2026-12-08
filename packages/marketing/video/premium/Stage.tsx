/**
 * Real screen footage on a stage, with an eased camera.
 *
 * Everything inside <ScreenStage> is laid out in the FOOTAGE's own pixel
 * space (a 1320×2868 capture is 1320×2868 units), so a red-pen mark placed on
 * "the flour line at y=1960" stays on that line however the camera moves.
 *
 * Camera model, per key: `focus` is a point in footage pixels, `zoom` a
 * multiplier on the base fit, `anchor` where on the canvas the focus lands
 * (default: where it already sits at zoom 1, i.e. zoom in place). Keys are
 * eased with EASE.camera; between keys the camera holds.
 *
 * Honesty rules this component keeps:
 * - the video plays at 1× from `trimBefore`; there is no time remapping here
 *   (a shortened wait is a cut between two shots, marked with <TrimMark>);
 * - nothing is drawn INSIDE the screen except annotation strokes that read as
 *   annotation (pen marks), never imitation UI.
 */
import React, { createContext, useContext } from 'react';
import { AbsoluteFill, OffthreadVideo, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, ease } from './motion.js';

export interface CameraKey {
  /** Frame (relative to the enclosing Sequence) at which the camera ARRIVES here. */
  at: number;
  /** Frames the move takes to arrive (default 24). */
  dur?: number;
  /** Footage-pixel point to look at. */
  focus: [number, number];
  /** Multiplier on the base fit (1 = the layout's resting size). */
  zoom: number;
  /** Canvas point the focus lands on; default = its resting position (zoom in place). */
  anchor?: [number, number];
}

export interface StageLayout {
  /** Canvas position of the footage's top-left at rest. */
  x: number;
  y: number;
  /** Canvas pixels per footage pixel at rest. */
  scale: number;
}

interface CamState {
  focus: [number, number];
  zoom: number;
  anchor: [number, number];
}

export function cameraAt(frame: number, keys: CameraKey[], base: StageLayout): CamState {
  const rest = (f: [number, number]): [number, number] => [base.x + f[0] * base.scale, base.y + f[1] * base.scale];
  const resolved = keys.map((k) => ({ ...k, anchor: k.anchor ?? rest(k.focus), dur: k.dur ?? 24 }));
  if (!resolved.length) return { focus: [0, 0], zoom: 1, anchor: [base.x, base.y] };
  let cur: CamState = { focus: resolved[0]!.focus, zoom: resolved[0]!.zoom, anchor: resolved[0]!.anchor };
  for (const k of resolved.slice(1)) {
    const start = k.at - k.dur;
    if (frame <= start) break;
    const t = ease(frame, [start, k.at], [0, 1], EASE.camera);
    cur = {
      focus: [cur.focus[0] + (k.focus[0] - cur.focus[0]) * t, cur.focus[1] + (k.focus[1] - cur.focus[1]) * t],
      zoom: cur.zoom * Math.pow(k.zoom / cur.zoom, t), // geometric: zoom speed feels constant
      anchor: [cur.anchor[0] + (k.anchor[0] - cur.anchor[0]) * t, cur.anchor[1] + (k.anchor[1] - cur.anchor[1]) * t],
    };
    if (t < 1) break;
  }
  return cur;
}

/** Maps a footage point to the canvas at the current frame (for margin notes and arrows). */
export type ToCanvas = (p: [number, number]) => [number, number];
const StageCtx = createContext<{ toCanvas: ToCanvas; scale: number }>({ toCanvas: (p) => p, scale: 1 });
export const useStage = () => useContext(StageCtx);

export interface ScreenStageProps {
  /** Footage file in public/. */
  src: string;
  /** Footage pixel size. */
  size: [number, number];
  /** Seconds into the footage where this shot starts. */
  trimBefore: number;
  layout: StageLayout;
  camera: CameraKey[];
  /** 'device': a generic phone bezel; 'screen': rounded screen only (App Store preview). */
  frame?: 'device' | 'screen';
  /** Footage-space overlay (pen marks). */
  children?: React.ReactNode;
  /** Canvas-space overlay that needs toCanvas (margin notes, arrows). */
  margin?: React.ReactNode;
  /** Optional still instead of video (a poster or a hold). */
  still?: string;
  /**
   * Keep the screen at its resting rectangle and move the camera INSIDE it
   * (App Store cut: the screen never grows over the caption band). Pens are
   * clipped with it; margin notes are not.
   */
  clip?: boolean;
}

/** Corner radius of a modern iPhone screen as a share of its width (measured on 1320-wide captures). */
const SCREEN_RADIUS = 0.142;

export const ScreenStage: React.FC<ScreenStageProps> = ({ src, size, trimBefore, layout, camera, frame = 'screen', children, margin, still, clip = false }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = cameraAt(f, camera, layout);
  const s = layout.scale * cam.zoom;
  const tx = cam.anchor[0] - cam.focus[0] * s;
  const ty = cam.anchor[1] - cam.focus[1] * s;
  const toCanvas: ToCanvas = (p) => [tx + p[0] * s, ty + p[1] * s];
  const [w, h] = size;
  const r = w * SCREEN_RADIUS;
  const bezel = frame === 'device' ? w * 0.045 : 0;
  return (
    <StageCtx.Provider value={{ toCanvas, scale: s }}>
      <AbsoluteFill>
        {clip ? (
          <div style={{ position: 'absolute', left: layout.x, top: layout.y, width: w * layout.scale, height: h * layout.scale, transformOrigin: '0 0' }}>
            <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '0 0', transform: `scale(${layout.scale})` }}>
              {frame === 'device' ? <DeviceBezel w={w} h={h} bezel={bezel} radius={r} /> : <ScreenShadow w={w} h={h} radius={r} />}
            </div>
          </div>
        ) : null}
        <div
          style={
            clip
              ? { position: 'absolute', left: layout.x, top: layout.y, width: w * layout.scale, height: h * layout.scale, overflow: 'hidden', borderRadius: r * layout.scale, isolation: 'isolate' }
              : { position: 'absolute', inset: 0 }
          }
        >
        <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '0 0', transform: `translate(${clip ? tx - layout.x : tx}px, ${clip ? ty - layout.y : ty}px) scale(${s})` }}>
          {clip ? null : frame === 'device' ? <DeviceBezel w={w} h={h} bezel={bezel} radius={r} /> : <ScreenShadow w={w} h={h} radius={r} />}
          <div style={{ position: 'absolute', inset: 0, borderRadius: clip ? 0 : r, overflow: 'hidden', background: '#F7F4ED' }}>
            {still ? (
              <Img src={staticFile(still)} style={{ width: w, height: h, display: 'block' }} />
            ) : (
              <OffthreadVideo src={staticFile(src)} trimBefore={Math.round(trimBefore * fps)} muted style={{ width: w, height: h, display: 'block' }} />
            )}
          </div>
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
            {children}
          </svg>
        </div>
        </div>
        {margin}
      </AbsoluteFill>
    </StageCtx.Provider>
  );
};

/**
 * A generic phone: dark rim, a thin lighter edge, soft contact shadow. Drawn,
 * not a photo of Apple hardware; the capture itself carries the status bar
 * and island, so the bezel is only the rim.
 */
const DeviceBezel: React.FC<{ w: number; h: number; bezel: number; radius: number }> = ({ w, h, bezel, radius }) => (
  <>
    <div
      style={{
        position: 'absolute',
        left: -bezel,
        top: -bezel,
        width: w + bezel * 2,
        height: h + bezel * 2,
        borderRadius: radius + bezel,
        background: 'linear-gradient(145deg, #3a3633 0%, #191614 38%, #0d0b0a 62%, #2b2724 100%)',
        boxShadow: `0 ${bezel * 2.2}px ${bezel * 5}px rgba(60,35,20,0.28), 0 ${bezel * 0.6}px ${bezel * 1.2}px rgba(40,25,15,0.30)`,
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: -bezel + 6,
        top: -bezel + 6,
        width: w + bezel * 2 - 12,
        height: h + bezel * 2 - 12,
        borderRadius: radius + bezel - 6,
        boxShadow: 'inset 0 0 0 4px rgba(255,255,255,0.10)',
      }}
    />
  </>
);

const ScreenShadow: React.FC<{ w: number; h: number; radius: number }> = ({ w, h, radius }) => (
  <div style={{ position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: radius, boxShadow: `0 ${w * 0.03}px ${w * 0.09}px rgba(70,40,20,0.22), 0 0 0 2px rgba(31,26,23,0.08)` }} />
);

/** The paper ground every RecipeFix film sits on: warm cream with a soft vignette. */
export const Paper: React.FC<{ tone?: 'paper' | 'ink' }> = ({ tone = 'paper' }) => (
  <AbsoluteFill
    style={
      tone === 'paper'
        ? { background: 'radial-gradient(120% 90% at 50% 35%, #FBF8F2 0%, #F5EFE6 60%, #EFE6DA 100%)' }
        : { background: 'radial-gradient(120% 90% at 50% 35%, #2A2320 0%, #1F1A17 70%, #171310 100%)' }
    }
  />
);
