/** Existing primary food sources shared by film authoring and typed source review. */
export const CHEESE_SOURCES = {
  study2015: { name: 'Agroscope — Mechanism and control of the eye formation in cheese (2015)', url: 'https://doi.org/10.1016/j.idairyj.2015.03.001', quote: 'trace amounts of hay powder in microfiltrated milk induce eye formation' },
  conference2016: { name: 'Agroscope — IDF Cheese Science & Technology, Dublin (2016)', url: 'https://ira.agroscope.ch/de-CH/Page/Einzelpublikation/Download?einzelpublikationId=36047', quote: 'CO2 PRODUCING CULTURE' },
  study2026: { name: 'Agroscope — Nuclei carrying entrapped air are the most likely starting points for eye formation (2026)', url: 'https://doi.org/10.1016/j.idairyj.2026.106573', quote: 'Nuclei carrying entrapped air are the most likely starting points for eye formation' },
};
export const EGG_SOURCE = 'https://www.kingarthurbaking.com/blog/2020/11/23/how-to-reduce-a-recipe';
export const CULINARY_SOURCE_EVIDENCE = [
  {id:'garlicClove',url:'https://extension.usu.edu/nutrition/research/garlic',scope:'cooking_reference' as const},
  ...Object.entries(CHEESE_SOURCES).map(([id,source])=>({id,url:source.url,scope:'primary_research' as const})),
  {id:'halfEgg',url:EGG_SOURCE,scope:'cooking_reference' as const},
];
