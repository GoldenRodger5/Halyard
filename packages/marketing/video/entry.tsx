import React from 'react';
import { PanCapacityStudy } from './PanCapacityStudy.js';
import { Composition, registerRoot } from 'remotion';
import { MethodShort, type MethodShortProps } from './MethodShort.js';
import { ScreenShort } from './ScreenShort.js';
import { QuizShort } from './QuizShort.js';
import { RecipeShort } from './RecipeShort.js';
import { AppShort } from './AppShort.js';
import { ListShort } from './ListShort.js';
import { FactCard, QuizDeck, SwapDeck } from './Slides.js';
import { TransformShort } from './TransformShort.js';
import { HistoryShort } from './HistoryShort.js';
import { VersusShort } from './VersusShort.js';
import { RecipeFixFilm } from './premium/RecipeFixFilm.js';
import { IngredientSettle } from './premium/IngredientSettle.js';
import { LeadFilm } from './lead/LeadFilm.js';
import type { LeadProps } from './lead/types.js';
import type { FilmProps } from './premium/types.js';
import { FoodPuzzle, type FoodPuzzleProps } from './FoodPuzzle.js';
import { PipRest, type PipRestProps } from './PipRest.js';
import { PipEgg, type HalfEggProps } from './PipEgg.js';
import { PipBoard, type PipBoardProps } from './PipBoard.js';
import { PipPour, type PipPourProps } from './PipPour.js';
import { PipPourEditorial, type PipPourEditorialProps } from './PipPourEditorial.js';
import { NutPuzzle, type NutPuzzleProps } from './NutPuzzle.js';
import { PopStory, type PopStoryProps } from './PopStory.js';
import { TomatoCourt, type TomatoCourtProps } from './TomatoCourt.js';
import { PipPilot, type PilotProps } from './PipPilot.js';
import { GarlicComedy, type GarlicComedyProps } from './GarlicComedy.js';
import { EggComedy, type EggComedyProps } from './EggComedy.js';
import { CheeseMystery, type CheeseMysteryProps } from './CheeseMystery.js';
import { RfProduct, RfCarousel, type RfProductProps, type RfCarouselProps } from './RfProduct.js';
import { RfDeck, RfImage, type RfDeckProps, type RfImageProps } from './RfStills.js';
import { ProductIntro, type ProductIntroProps } from './ProductIntro.js';
import { OnionMissingStep, type OnionProps } from './OnionMissingStep.js';
import { ShadowPlay, type ShadowPlayProps } from './ShadowPlay.js';
import { OnionCut, type OnionCutProps } from './OnionCut.js';
import { ShadowFair, type ShadowFairProps } from './ShadowFair.js';
import { RfMethodChange, type RfMethodChangeProps } from './RfMethodChange.js';
import { RfPanDeck, type RfPanDeckProps } from './RfPanDeck.js';
import { RfNumberDeck, type RfNumberDeckProps } from './RfNumberDeck.js';
import { RfNumberDeckV4, type RfNumberDeckV4Props } from './RfNumberDeckV4.js';
import { RfWideImage, type RfWideImageProps } from './RfWideImage.js';

import { PipLightsOutOverlay, type PipLightsOutOverlayProps } from './PipLightsOutOverlay.js';
import { HybridFilm, type HybridFilmProps } from './HybridFilm.js';

import { AppSlides } from './app/AppSlides.js';
import { AppFilm, type AppFilmProps } from './app/AppFilm.js';
import { AppDemo, type AppDemoProps } from './app/AppDemo.js';
import { AppPlay, type AppPlayProps } from './app/AppPlay.js';

const Root: React.FC = () => (
  <>
  <Composition id="HybridFilm" component={HybridFilm as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={678} defaultProps={{ layers: [], end: { from: 20, title: '', subtitle: '', lines: [] }, audio: null } satisfies HybridFilmProps}/>
  <Composition id="PipLightsOutOverlay" component={PipLightsOutOverlay as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={975} defaultProps={{ video: '', audio: null, captions: [], endFrom: 31 } satisfies PipLightsOutOverlayProps}/>
  <Composition id="PanCapacityStudy" component={PanCapacityStudy} width={1080} height={1920} fps={30} durationInFrames={150} defaultProps={{}}/>
  <Composition id="FoodPuzzle" component={FoodPuzzle as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*32} defaultProps={{beats:[],frames:30*32,audio:null,captions:[]} satisfies FoodPuzzleProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as FoodPuzzleProps).frames))})}/>
  <Composition id="PipRest" component={PipRest as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*28} defaultProps={{beats:[],frames:30*28,audio:null,captions:[]} satisfies PipRestProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as PipRestProps).frames))})}/>
  <Composition id="PipPour" component={PipPour as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={288} defaultProps={{ audio: null } satisfies PipPourProps} />
  <Composition id="PipPourEditorial" component={PipPourEditorial as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={288} defaultProps={{ audio: null } satisfies PipPourEditorialProps} />
  <Composition id="PipBoard" component={PipBoard as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*30} defaultProps={{beats:[],frames:30*30,audio:null,captions:[]} satisfies PipBoardProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as PipBoardProps).frames))})}/>
  <Composition id="NutPuzzle" component={NutPuzzle as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*32} defaultProps={{beats:[],frames:30*32,audio:null,captions:[]} satisfies NutPuzzleProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as NutPuzzleProps).frames))})}/>
  <Composition id="PopStory" component={PopStory as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*35} defaultProps={{beats:[],frames:30*35,audio:null,captions:[]} satisfies PopStoryProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as PopStoryProps).frames))})}/>
  <Composition id="PipEgg" component={PipEgg as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*30} defaultProps={{beats:[],frames:30*30,audio:null,captions:[]} satisfies HalfEggProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as HalfEggProps).frames))})}/>
  <Composition id="TomatoCourt" component={TomatoCourt as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*38} defaultProps={{beats:[],frames:30*38,audio:null,captions:[]} satisfies TomatoCourtProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as TomatoCourtProps).frames))})}/>
  <Composition id="PipPilot" component={PipPilot as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*78} defaultProps={{beats:[],frames:30*78,audio:null,captions:[]} satisfies PilotProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as PilotProps).frames))})}/>
  <Composition id="GarlicClove" component={GarlicComedy as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30*25} defaultProps={{beats:[],frames:30*25,audio:null,captions:[]} satisfies GarlicComedyProps} calculateMetadata={({props})=>({durationInFrames:Math.max(1,Number((props as unknown as GarlicComedyProps).frames))})}/>
  <Composition id="EggComedy" component={EggComedy as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 30} defaultProps={{ beats: [], frames: 30 * 30, audio: null } satisfies EggComedyProps} calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as EggComedyProps).frames)) })}/>
  <Composition id="CheeseMystery" component={CheeseMystery as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 75} defaultProps={{ beats: [], frames: 30 * 75, audio: null } satisfies CheeseMysteryProps} calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as CheeseMysteryProps).frames)) })}/>
  <Composition id="RfProduct" component={RfProduct as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 40} defaultProps={{ beats: [], frames: 30 * 40, audio: null, captions: [], scenes: [] } satisfies RfProductProps}/>
  <Composition id="RfCarousel" component={RfCarousel as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={8} defaultProps={{ slides: [], total: 0 } satisfies RfCarouselProps}/>
  <Composition id="RfDeck" component={RfDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={8} defaultProps={{ slides: [], total: 0 } satisfies RfDeckProps}/>
  <Composition id="RfImage" component={RfImage as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={1} defaultProps={{ spec: { kind: 'pair', kicker: '', old: '', next: '', why: '', context: '', band: [] }, wide: false } satisfies RfImageProps}/>
  <Composition id="RfImageWide" component={RfImage as unknown as React.FC<Record<string, unknown>>} width={1600} height={900} fps={30} durationInFrames={1} defaultProps={{ spec: { kind: 'pair', kicker: '', old: '', next: '', why: '', context: '', band: [] }, wide: true } satisfies RfImageProps}/>
  <Composition id="ProductIntro" component={ProductIntro as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 20} defaultProps={{ beats: [], frames: 30 * 20, audio: null, ingredient: '', originalMethod: '', rewrittenMethod: '' } satisfies ProductIntroProps} calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as ProductIntroProps).frames)) })}/>
  <Composition
    id="ScreenShort"
    component={ScreenShort as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30 * 47}
    defaultProps={{ shots: [], heads: [], hook: { kicker: '', text: '' }, close: { kicker: '', text: '' }, captions: [], audio: null, photo: '', photoLabel: '', screenLabel: '', data: { from: 4, to: 6 } }}
  />
  <Composition
    id="MethodShort"
    component={MethodShort as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30 * 38}
    defaultProps={{ beats: [], captions: [], audio: null, clips: [], photo: null, photoLabel: '', provenance: '', data: { from: 4, to: 6, amountBefore: '', amountAfter: '', amountLabel: '', broil: '', checkAt: '' } } satisfies MethodShortProps}
  />
  <Composition id="QuizShort" component={QuizShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 20} defaultProps={{ label: '', questions: [], close: { start: 0, headline: '', product: '', audio: null, photo: '' }, sfx: null }} />
  <Composition id="RecipeShort" component={RecipeShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 30} defaultProps={{}} />
  <Composition id="ListShort" component={ListShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 25} defaultProps={{}} />
  <Composition id="HistoryShort" component={HistoryShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 35} defaultProps={{}} />
  <Composition id="VersusShort" component={VersusShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 35} defaultProps={{}} />
  <Composition id="AppShort" component={AppShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 20} defaultProps={{}} />
  {/* Still formats (mk slides / mk image): frame n = slide n. */}
  <Composition id="QuizDeckFeed" component={QuizDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={30} defaultProps={{ canvas: 'feed', slides: [] }} />
  <Composition id="QuizDeckTall" component={QuizDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={{ canvas: 'tall', slides: [] }} />
  <Composition id="SwapDeckFeed" component={SwapDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={30} defaultProps={{ canvas: 'feed', slides: [], footer: '' }} />
  <Composition id="SwapDeckTall" component={SwapDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30} defaultProps={{ canvas: 'tall', slides: [], footer: '' }} />
  <Composition id="FactCard" component={FactCard as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={1} defaultProps={{ kicker: '', question: '', options: [], myth: false, photo: '', color: '#C1714F', foot: '' }} />
  <Composition id="TransformShort" component={TransformShort as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 30} defaultProps={{}} />
  {/* Premium product films (mk film): width/height come from the props, so one component serves every cut. */}
  <Composition
    id="RecipeFixFilm"
    component={RecipeFixFilm as unknown as React.FC<Record<string, unknown>>}
    width={886}
    height={1920}
    fps={30}
    durationInFrames={30 * 25}
    defaultProps={{ cut: 'appstore', width: 886, height: 1920, footage: { src: '', size: [1320, 2868] }, layout: { x: 0, y: 0, scale: 1 }, frame: 'screen', clip: true, captionBox: { x: 0, y: 0, width: 800, size: 72, align: 'left' }, shots: [], outro: { frames: 60, line: '' } } satisfies FilmProps}
    calculateMetadata={({ props }) => ({ width: (props as unknown as FilmProps).width, height: (props as unknown as FilmProps).height })}
  />
  <Composition
    id="IngredientSettle"
    component={IngredientSettle as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30 * 4}
    defaultProps={{ width: 1080, height: 1920, title: '', lines: [] }}
    calculateMetadata={({ props }) => ({ width: Number(props.width), height: Number(props.height) })}
  />
  {/* H2 lead films (mk lead): one component, scenes + captions + audio come from the props. */}
  <Composition
    id="LeadFilm"
    component={LeadFilm as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30 * 40}
    defaultProps={{ scenes: [], captions: [], audio: null, frames: 30 * 40 } satisfies LeadProps}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as LeadProps).frames)) })}
  />
  <Composition id="OnionMissingStep" component={OnionMissingStep as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 66} defaultProps={{ audio: null } satisfies OnionProps} />
  <Composition id="OnionCut" component={OnionCut as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 36} defaultProps={{ audio: null } satisfies OnionCutProps} />
  <Composition id="ShadowFair" component={ShadowFair as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 38} defaultProps={{ audio: null } satisfies ShadowFairProps} />
  <Composition id="ShadowPlay" component={ShadowPlay as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={30 * 33} defaultProps={{ audio: null } satisfies ShadowPlayProps} />
  <Composition id="RfMethodChange" component={RfMethodChange as unknown as React.FC<Record<string, unknown>>} width={1080} height={1920} fps={30} durationInFrames={1200} defaultProps={{ audio: null } satisfies RfMethodChangeProps} />
  {/* Pilot decks: one composition frame per slide, 1080x1350 (frame index = slide index). */}
  <Composition id="RfPanDeck" component={RfPanDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={7} defaultProps={{} satisfies RfPanDeckProps} />
  <Composition id="RfNumberDeck" component={RfNumberDeck as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={7} defaultProps={{} satisfies RfNumberDeckProps} />
  <Composition id="RfNumberDeckV4" component={RfNumberDeckV4 as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={6} defaultProps={{} satisfies RfNumberDeckV4Props} />
  <Composition id="RfWideImage" component={RfWideImage as unknown as React.FC<Record<string, unknown>>} width={1600} height={900} fps={30} durationInFrames={1} defaultProps={{} satisfies RfWideImageProps} />

  <Composition
    id="AppDemo"
    component={AppDemo as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{}}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as AppDemoProps).frames) || 1) })}
  />
  <Composition
    id="AppPlay"
    component={AppPlay as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{}}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as AppPlayProps).frames) || 1) })}
  />
  <Composition
    id="AppFilm"
    component={AppFilm as unknown as React.FC<Record<string, unknown>>}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={30}
    defaultProps={{}}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Number((props as unknown as AppFilmProps).frames) || 1) })}
  />
  <Composition id="AppSlides" component={AppSlides as unknown as React.FC<Record<string, unknown>>} width={1080} height={1350} fps={30} durationInFrames={30} defaultProps={{ slides: [] }} />
  </>
);

registerRoot(Root);
