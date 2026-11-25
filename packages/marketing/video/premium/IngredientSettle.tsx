/**
 * A short physics beat: the recipe's ingredient lines drop and settle into a
 * list tray, the replaced ones arriving already struck in the pen. Built on
 * <IngredientDrop> (Matter.js stepped per frame, deterministic).
 *
 * Use it as a social interstitial or end-card lead-in; it is decoration around
 * real lines from a real result, never a stand-in for the app's UI.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FilmCaption, FontFaces } from './Cards.js';
import { IngredientDrop, type DropItem } from './Physics.js';
import { Paper } from './Stage.js';

export interface IngredientSettleProps {
  width: number;
  height: number;
  title: string;
  kicker?: string;
  lines: Array<{ text: string; struck?: boolean }>;
  seed?: number;
}

export const IngredientSettle: React.FC<IngredientSettleProps> = ({ width, height, title, kicker, lines, seed = 11 }) => {
  const tall = height > width;
  const tray = tall ? { x: width * 0.08, y: height * 0.36, w: width * 0.84, h: height * 0.56 } : { x: width * 0.5, y: height * 0.12, w: width * 0.44, h: height * 0.8 };
  const font = tall ? Math.round(width * 0.03) : 26;
  const items: DropItem[] = lines.map((l, i) => {
    const w = Math.min(tray.w * 0.92, l.text.length * font * 0.56 + font * 1.6);
    const lane = ((i * 37) % 100) / 100; // spread release points without randomness
    return { label: l.text, w, h: font * 2.1, at: 6 + i * 5, x: tray.x + w / 2 + lane * Math.max(1, tray.w - w), struck: l.struck };
  });
  return (
    <AbsoluteFill>
      <FontFaces />
      <Paper />
      <div style={{ position: 'absolute', left: tray.x - 6, top: tray.y + tray.h, width: tray.w + 12, height: 6, borderRadius: 3, background: 'rgba(31,26,23,0.18)' }} />
      <IngredientDrop items={items} tray={tray} seed={seed} font={font} />
      <FilmCaption text={title} kicker={kicker} at={4} x={tall ? width * 0.08 : width * 0.06} y={tall ? height * 0.1 : height * 0.32} width={tall ? width * 0.84 : width * 0.38} size={tall ? Math.round(width * 0.075) : 72} />
    </AbsoluteFill>
  );
};
