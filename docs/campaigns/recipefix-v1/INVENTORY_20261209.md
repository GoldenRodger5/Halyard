# RecipeFix campaign v1: inventory (2026-12-09)

Hashes are computed from disk; scores and findings are from `/Volumes/T9/Halyard-media/critique-ledger/ledger.jsonl`. No original was changed; no derivative was needed (technical QC found no defect). Regenerate with `tools/build_inventory.py` and `tools/video_qc.py`.

| Type | Folder | Current file(s) | sha256 | Last score | Earlier scores | Review on current bytes | Open findings | Technical QC |
|---|---|---|---|---|---|---|---|---|
| video | claude-20261208-pip-half-egg | pip-half-an-egg-v5.mp4 | `4b63eeddec444bc363872e7191d1eb89c696459f7ebefcc32f9912ed7df0aaf9` | 9.5 | 9 | no (scored pip-half-an-egg-v3.mp4) | {'minor': 1, 'major': 1} | PASS (1080x1920, 30 fps, 30.7 s, -14.8 LUFS) |
| carousel | claude-20261208-recipefix-carousel-adapted | 7 files | `eb8847b800f5665e72baf5e46e5bbe7f11e3e3a6bfcabe030c4a57b23d0d568d (first)` | 9 | 6 | n/a (set review) | {'minor': 2} | PASS (dims, order, JPEG derivation hashes) |
| text | claude-20261208-recipefix-x-posts-v2 | 1 files | `0ce63d3a91106ec3d98efd30becda92ab2671678d6745ccfc0c6b7943b624388 (first)` | 9 | 8.5 | n/a (set review) | {'minor': 2} | 280/500 limits PASS |
| video | claude-20261208-recipefix-intro | recipefix-product-intro-v3.mp4 | `6e614972e2950a3a3d0acc21befab0f8c81fc235731d1e4b23abe616e8558edc` | 8.5 | 7 | yes | {'major': 2, 'minor': 2} | PASS (1080x1920, 30 fps, 33.7 s, -14.5 LUFS) |
| video | claude-20261207-trivia-berry | which-isnt-a-berry-v5.mp4 | `5f38d2b155b84dbc5f2eb42758618c4aa7efc72aaffd4e2b3ffd7e9c3b5d4ae6` | 8.5 | 8 | no (scored which-isnt-a-berry-v2.mp4) | {'major': 1} | PASS (1080x1920, 30 fps, 30.4 s, -14.5 LUFS) |
| image | claude-20261208-recipefix-image-1 | 2 files | `0b98fe6f993abf5b58cd539e448588de73155ab71ab6d0560de5cb5bb6f44a3b (first)` | 9.5 | - | n/a (set review) | {'minor': 1} | PASS (dims, order, JPEG derivation hashes) |
| video | claude-20261207-pip-rest | pip-three-minute-rest-v4.mp4 | `c1be33c38b412f4a817c71c121707505ce8710de93d810c1730664221ca66fcc` | 8.5 | 8.5 | no (scored pip-three-minute-rest-v2.mp4) | {'major': 1} | PASS (1080x1920, 30 fps, 28.7 s, -14.2 LUFS) |
| carousel | claude-20261208-recipefix-carousel-halve | 7 files | `ccbffe79df5e8867be139b0ffdb3b2bfb9330ca46c942649ecbb7e45e48d7596 (first)` | 9 | - | n/a (set review) | {'minor': 1} | PASS (dims, order, JPEG derivation hashes) |
| video | claude-20261208-recipefix-before-after | recipefix-before-after-v3.mp4 | `a7b9a9e4c8f497a974ac82c10be7edb3fa425c26243738d62db671bfc8710c4b` | 9 | 8.5 | yes | {'minor': 2, 'major': 1} | PASS (1080x1920, 30 fps, 25.3 s, -14.2 LUFS) |
| video | claude-20261208-tomato-court | the-tomato-that-went-to-court-v4.mp4 | `9fb5f8e4859642942f26d79729fdcadb71617bf495c45eb2ca9c9f9235b06be6` | 9 | 8.5 | no (scored the-tomato-that-went-to-court-v2.mp4) | {'major': 1} | PASS (1080x1920, 30 fps, 39.8 s, -14.8 LUFS) |
| image | claude-20261208-recipefix-image-2 | 2 files | `832f80764eb960f5b71d1840343653378e6a6d49191d99f610e951440fbe35d5 (first)` | 8.5 | - | n/a (set review) | {'minor': 1} | PASS (dims, order, JPEG derivation hashes) |
| video | claude-20261208-pip-board | pip-the-board-that-would-not-stay.mp4 | `f25e0a4c9ce0c1048377ba6431fdf277b38224ad7b2919fe2c2edc210518dd2f` | 8.5 | - | yes | {'minor': 3, 'major': 1} | PASS (1080x1920, 30 fps, 30.9 s, -14.7 LUFS) |
| carousel | claude-20261208-recipefix-carousel-grocery | 6 files | `79be3d056abe2a59171681110eb00912ea574899dbb042038dfe8422473b904b (first)` | 8.5 | 6, 8 | n/a (set review) | {'minor': 2} | PASS (dims, order, JPEG derivation hashes) |
| video | claude-20261208-recipefix-week | recipefix-plan-your-dinners-v3.mp4 | `1a58b9da38dbe0a3504aecc02363528ac56b51f659a40f2f229eae99f400fa0b` | 8.5 | 6, 7, 6.5, 8 | yes | {'major': 2, 'minor': 2} | PASS (1080x1920, 30 fps, 22.3 s, -14.2 LUFS) |
| video | claude-20261208-nut-puzzle | which-is-a-true-nut-v2.mp4 | `2055eed71c93a18b2b3b19fda188cba85212f968857da303720eac2636ebcb58` | 9 | 8.5 | yes | {'minor': 1, 'major': 2} | PASS (1080x1920, 30 fps, 37.3 s, -14.4 LUFS) |
| image | claude-20261208-recipefix-image-3 | 2 files | `486d9eebeb0c7dc6044e1d08fa95634c815577a51a0e13117411230f6f2c3d62 (first)` | 9 | 8.5 | n/a (set review) | {'minor': 1} | PASS (dims, order, JPEG derivation hashes) |
| video | claude-20261208-popsicle-story | the-popsicle-and-the-patent-v2.mp4 | `2b7543cae5611a348b165f4e78d32b0b4456c78d4b9b7ec1f86d7fdefad9658c` | 8.5 | 8 | yes | {'minor': 2, 'major': 2} | PASS (1080x1920, 30 fps, 39.8 s, -14.5 LUFS) |
| carousel | claude-20261208-recipefix-carousel-cook-with-ai | 6 files | `d95b7170bead78f13adb94ddc0286b7f8d795b5a79411fb631a1c334a91f6b12 (first)` | 9 | - | n/a (set review) | {'minor': 2} | PASS (dims, order, JPEG derivation hashes) |
| video | claude-20261208-recipefix-cook-with-ai | recipefix-cook-with-ai-v7.mp4 | `192fff874b6ae75a07db26246cc127072c5d74dba99ce4c95af424aeb150b19e` | 8.5 | 7, 7.5, 8.5, 7.5 | yes | {'minor': 5, 'major': 2} | PASS (1080x1920, 30 fps, 38.7 s, -14.4 LUFS) |
| video | claude-20261208-recipefix-reel | recipefix-reel-v3.mp4 | `8840be032caf5b60c03bc8e540c4c4347fd89f410b6d9db6d63552972743788d` | 9 | 6 | yes | {'major': 2} | PASS (1080x1920, 30 fps, 18.2 s, -14.6 LUFS) |
| video | claude-20261208-pip-reads-the-recipe | pip-reads-the-whole-recipe-v4.mp4 | `3da223a1a0ce7c17dadb400db53dd4122307b065e7bef59bcfde8efaa6ce51c0` | 8.5 | 7.5, 8, 8 | yes | {'minor': 4, 'major': 2} | PASS (1080x1920, 30 fps, 69.1 s, -14.3 LUFS) |
| image | claude-20261208-recipefix-image-4 | 2 files | `d1a1687c5512c21bfc73c205865c98ccbb7776fb64b158fddc690a1be4ca9a6e (first)` | 9 | 8.5 | n/a (set review) | {'minor': 1} | PASS (dims, order, JPEG derivation hashes) |
| optional carousel | claude-20261208-premium-pilot/carousel-pan-areas | 6 slides (v2) | `59664fb9e1e5b7b9e718fa09b6a7aa9d3e78d9457e849c5411664775b148af03` (first) | 8.75 | 8.75 | n/a | {'minor': 3} | dims PASS |
| optional carousel | claude-20261208-premium-pilot/carousel-know-your-number | 6 slides (v4) | `cff2356b02bc902f0a56b76757de65054aa73d7362f19e311f4f13ed3d3c578e` (first) | 8.75 | 8, 8, 8 | n/a | {} | dims PASS |

Counts: 13 videos, 4 carousels, 4 images, 12 text posts (one folder), 2 optional carousels; 22 asset folders plus 2 optional. Pass 13/13 videos technical QC, 8/8 image sets, 12/12 texts within limits. Fixes: none required. Holds: audio never heard (13 of 13 films); 4 of 13 films (half egg, berry, three-minute rest, tomato) were scored on an earlier file than the current one (automated checks and stills cover the later fixes).

## Text posts (second independent review, 2026-12-09; the ledger set review of x-posts-v2 was 9.0)

| Post | Score | Note |
|---|---|---|
| x01 | 8.5 | original kept |
| x02 | 9.0 | original kept |
| x03 | 8.5 | original kept |
| x04 | 8.0 | original kept |
| x05 | 9.0 | REWRITTEN from 7.5 (original: Adapt a recipe for your diet, servings and substitutions. The result m...) |
| x06 | 7.5 | original kept |
| x07 | 8.5 | original kept |
| x08 | 6.5 | original kept |
| x09 | 8.0 | original kept |
| x10 | 8.5 | original kept |
| x11 | 9.5 | REWRITTEN from 5.5 (original: Cook Mode, step by step. Open a recipe and cook it one step at a time....) |
| x12 | 8.5 | REWRITTEN from 6.5 (original: What is free and what is Plus. Free to start: adapt a recipe, a shoppi...) |

The pilot posts x01 to x08 (set `x-posts-pilot`, 8.25 FAIL) were re-read: P-x01, P-x03 and P-x05 scored 8.5, 9.5, 8.5 and became the basis of the three rewrites; P-x02, P-x04, P-x06, P-x07, P-x08 scored 7.5, 7.0, 7.0, 7.0, 6.5 and are not used. P-x04 made an absolute privacy claim ("RecipeFix never saves them") that omits provider retention in the current Privacy page; a scoped rewrite scored 7.0 and was not adopted.