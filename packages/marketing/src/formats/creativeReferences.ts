/** Actual Dec2ET benchmark receipt; refresh public playback for each new creative pass. */
const evidence = {
  "references": [
    {
      "url": "https://www.tiktok.com/@chikn.nuggit/video/7706959799144942861",
      "publishedUtc": "2026-11-11T17:00:01+00:00",
      "observedUtc": "2026-12-03T02:53:01.880006+00:00",
      "statsObserved": {
        "diggCount": 16700,
        "shareCount": 643,
        "commentCount": 198,
        "playCount": 96800,
        "collectCount": "2517"
      },
      "durationSeconds": 18,
      "isAdFlag": false,
      "kind": "character-comedy",
      "historicalReference": false,
      "sourceMetadataFile": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/7706959799144942861-source.json",
      "sourceMetadataSha256": "3730ba0f6941bac783f3eaea431f67a87ad9a58c98993e27230681b58b801ece"
    },
    {
      "url": "https://www.tiktok.com/@gisellecooks_/video/7686212146052549902",
      "publishedUtc": "2026-09-16T19:08:59+00:00",
      "observedUtc": "2026-12-03T02:55:11.258559+00:00",
      "statsObserved": {
        "diggCount": 1800000,
        "shareCount": 448200,
        "commentCount": 5209,
        "playCount": 18300000,
        "collectCount": "597713"
      },
      "durationSeconds": 60,
      "isAdFlag": false,
      "kind": "food-action",
      "historicalReference": false,
      "sourceMetadataFile": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/giselle-source.json",
      "sourceMetadataSha256": "8592426ec739b2bbaf32bafe300c4995c6dea15d530eb8059506fc43499dcdd3"
    },
    {
      "url": "https://www.tiktok.com/@scrubdaddy/video/7704057116859944222",
      "publishedUtc": "2026-11-03T21:16:33+00:00",
      "observedUtc": "2026-12-03T02:53:01.961590+00:00",
      "statsObserved": {
        "diggCount": 297000,
        "shareCount": 3183,
        "commentCount": 618,
        "playCount": 3900000,
        "collectCount": "3961"
      },
      "durationSeconds": 24,
      "isAdFlag": true,
      "kind": "product-setup-payoff",
      "historicalReference": false,
      "sourceMetadataFile": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/7704057116859944222-source.json",
      "sourceMetadataSha256": "c07d35c6ad9ed021099012445f3d52787f5787ad0b769bece7fa7e70dcda75d3"
    },
    {
      "url": "https://www.tiktok.com/@minuteearth/video/6966780367189642502",
      "publishedUtc": "2021-05-27T01:46:01+00:00",
      "observedUtc": "2026-12-03T02:53:01.843511+00:00",
      "statsObserved": {
        "diggCount": 31300,
        "shareCount": 302,
        "commentCount": 103,
        "playCount": 587700,
        "collectCount": "2468"
      },
      "durationSeconds": 57,
      "isAdFlag": false,
      "kind": "science-explainer-archive",
      "historicalReference": true,
      "sourceMetadataFile": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/6966780367189642502-source.json",
      "sourceMetadataSha256": "7833ceddf08fd10033a54c147ec9aab706528e65ae3ae735d4209b8941e5156e"
    }
  ],
  "metricsProvenance": "Read-only primary TikTok embedded metadata observed at the recorded UTC times; counts are snapshots, isAd:false is not proof of organic distribution, no causal or viral prediction.",
  "playbackEvidence": {
    "method": "Actual primary TikTok player playback and six timestamped samples per reference; audio was not listened to.",
    "directory": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203",
    "samplesSha256": "b6e51f7dc806ab6a36b83a25dca8a84312c24bc10d2fa079dbe4650935b1ed35",
    "metadataSha256": "6fcdc1d0c315e8f30e282573865185b3860690e0fdc36d7f9c4a0f605a68fa73",
    "borrowedMedia": false,
    "contactSheets": [
      {
        "file": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/chikn-contact.jpg",
        "sha256": "f7e0c950119c23891be8eece87de17cdb11166e5edf6f427110618098e9d1d05"
      },
      {
        "file": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/food-contact.jpg",
        "sha256": "c1e9649ee71eaa00aea6b2226037ed09fee41115a816f62cbf6a3b3462c65e07"
      },
      {
        "file": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/scrub-contact.jpg",
        "sha256": "5534ace5143792af62bc14196b751c74ba0fa207b9b5079806ba56081d791710"
      },
      {
        "file": "/Volumes/T9/Developer/Builds/halyard-tiktok-bench-20261203/science-contact.jpg",
        "sha256": "f6b3ab7ca9d74a48f1927679c16348920858802e57a00aff1db3ea02ba1cc556"
      }
    ]
  },
  "comparisonScope": "Actual benchmark samples compared against our rendered contacts, preserved intro full and earlier egg/cheese clips. Final current full motion, audio and human creative approval remain open."
} as const;

const critiques = {
  "egg": {
    "changes": "Opening knife entry and egg dodge within one second; delayed half-egg note; same knife parked by the whole egg in the closing reaction. Licensed whisking cutaway serves the practical answer. These are rendered candidates, not comedy approval.",
    "hook": "Chikn opens on a large expressive face and concrete cookie prop; our half-egg problem is relatable but narration still explains much of the joke.",
    "pacing": "Chikn changes shot scale, prop state and reaction across the sampled 0/2/5/9/13/17 seconds. Our per-beat framing improves silhouettes; test whether panic and dodge land in actual playback.",
    "joke": "The shell-surgery literal misunderstanding has a clear visual premise. A licensed technique cutaway serves the answer; it does not make the original character acting automatically funny.",
    "payoff": "Whisk the whole egg and use half by weight is useful. The relief line needs listening review and a readable visual reaction.",
    "hold": "No comedy score or viral claim; full current playback/audio and owner judgement required."
  },
  "garlic": {
    "changes": "Shared original kitchen environment and named establishing/reaction/workbench/detail direction. Cart arrival establishes geography; the close hand target causes clove extraction and skin removal; final cart/bulb exit is the callback.",
    "hook": "The oversized bulb/cart makes the literal one-clove misunderstanding visible before explanation.",
    "pacing": "Saved Chikn0/2/5/9/13/17-second samples show face/prop, room geography, changed partner/tool scale and physical consequence. Apply shot purpose and changed prop state, not copied artwork or its character design.",
    "payoff": "One peeled clove stays while the bulb leaves; distinguish useful factual instruction from original comic fiction.",
    "hold": "Sampled frames establish only composition and contact readability. Full-speed viewing, human listening, factual/creative judgement and owner publication approval remain required. Fresh primary web access was unavailable December4."
  },
  "cheese": {
    "changes": "Question plus genuine experimental week7 X-ray in the first beat, then a discrete labelled weeks2–7 reveal. Final week held longer for the experimental context and crack legend. No interpolated scientific data.",
    "hook": "Our original opening states a familiar fact before the mystery. The actual X-ray evidence is more interesting than the schematic scanning effect.",
    "pacing": "MinuteEarth is an explicitly historical 2021 reference, not a current trend. It combines real examples and causal diagrams; our recurring centered title/diagram can still feel instructional.",
    "reveal": "Discrete genuine weeks2–7 X-rays now show the experimental result; preserve PEEK, arrow/ROI/crack context and author/source credit. No interpolated data.",
    "payoff": "Gas plus microscopic starting points and ripening is a causal answer, not a RecipeFix promotion. Check whether the 65–90-second explanation earns its duration.",
    "hold": "No factual/creative/audio owner approval from technical QA or a still; current full playback remains required."
  },
  "intro": {
    "changes": "Brief real recipe-example photo, crowded tray to two trays by1.67seconds, then the genuine second-rack method proof as the second scene. Ingredient change is clearly labelled editorial typography from hashed recorded data, not recreated UI. The qualifier stays with the instruction in a measured two-line caption.",
    "hook": "Giselle presents the finished food and hands-on action immediately. Our labelled complete recipe-example photo and physical crowded-tray problem are more concrete than an empty title card.",
    "pacing": "The actual source/rewrite evidence must stay readable without turning the middle into a slow document tour. Each proof shot needs one clear takeaway.",
    "payoff": "The two-rack reveal answers the six-serving space problem; the photograph is a catalog example, not photographed evidence of an adapted result.",
    "referenceLimit": "Scrub Daddy has a physical setup, anticipation and product reveal, but its primary metadata flags isAd:true; it does not establish organic success for this approach.",
    "hold": "The original native screenshot retains contrast/safe-margin holds. Its public-cut replacement is a separately verified editorial ingredient quote; current full exported-film/audio/creative approval remains open. No product effectiveness or viral claim beyond the recorded example."
  }
} as const;

export function socialCreativeReview(format: keyof typeof critiques) {
  return { ...evidence, selfCritique: critiques[format], approval: "owner_review_required" };
}
