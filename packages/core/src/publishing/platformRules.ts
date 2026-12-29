/**
 * What each platform accepts from a scheduler, for checks before posting.
 *
 * These are the accept/refuse bounds, not the creative bands (`creative/length.ts` owns those).
 * Sources, read 2026-12-29: Blotato's media and platform pages (help.blotato.com), Meta's Reels
 * container reference, and the bounds already recorded in `adapters/preflight.ts`.
 */
import { IG_IMAGE_RATIO_MAX, IG_IMAGE_RATIO_MIN, IG_REEL_MAX_SECONDS, IG_REEL_MIN_SECONDS, IG_VIDEO_MAX_BYTES } from '../adapters/preflight.js';

export interface PlatformRules {
  captionMax: number; hashtagsMax: number; mediaRequired: boolean; mediaMax: number;
  requiredSettings: string[];
  /** The setting that turns on the platform's AI label, where the provider offers one. */
  aiSetting: string | null;
  vertical: boolean;
  video: { minS: number; maxS: number; maxBytes: number; codecs: string[] };
  imageRatio: { min: number; max: number } | null;
}
const MB = 1024 * 1024;
export const PLATFORM_RULES: Record<string, PlatformRules> = {
  tiktok: {
    captionMax: 2200, hashtagsMax: 100, mediaRequired: true, mediaMax: 35, aiSetting: 'isAiGenerated', vertical: true,
    requiredSettings: ['privacyLevel', 'disabledComments', 'disabledDuet', 'disabledStitch', 'isBrandedContent', 'isYourBrand', 'isAiGenerated'],
    video: { minS: 3, maxS: 600, maxBytes: 400 * MB, codecs: ['h264', 'hevc'] }, imageRatio: null,
  },
  instagram: {
    captionMax: 2200, hashtagsMax: 30, mediaRequired: true, mediaMax: 10, aiSetting: 'isAiGenerated', vertical: true, requiredSettings: [],
    video: { minS: IG_REEL_MIN_SECONDS, maxS: IG_REEL_MAX_SECONDS, maxBytes: IG_VIDEO_MAX_BYTES, codecs: ['h264', 'hevc'] },
    imageRatio: { min: IG_IMAGE_RATIO_MIN, max: IG_IMAGE_RATIO_MAX },
  },
  youtube: {
    // Over three minutes a film is accepted but is no longer a Short.
    captionMax: 5000, hashtagsMax: 60, mediaRequired: true, mediaMax: 1, aiSetting: 'containsSyntheticMedia', vertical: true,
    requiredSettings: ['title', 'privacyStatus', 'shouldNotifySubscribers'],
    video: { minS: 1, maxS: 180, maxBytes: 400 * MB, codecs: ['h264', 'hevc', 'vp9', 'av1'] }, imageRatio: null,
  },
  x: {
    captionMax: 280, hashtagsMax: 50, mediaRequired: false, mediaMax: 4, aiSetting: null, vertical: false, requiredSettings: [],
    video: { minS: 0.5, maxS: 140, maxBytes: 400 * MB, codecs: ['h264'] }, imageRatio: null,
  },
};
