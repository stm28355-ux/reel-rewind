# 今の状況（次の会話は、ここから続ける）

- 今どこ：1.0.2（12/23）、公開ずみ。https://github.com/stm28355-ux/reel-rewind ／ https://stm28355-ux.github.io/reel-rewind/ （Pages は main の /）。海5・主15・魚と力24・潮どき10・波の高さ0〜4・きょうの海・送れる海。
- 次にやること：
  1. なし。12/23 夜に人が遊んで、面白さ 2・修正不要。ここで終わり（感想・記録の読み・直すとしたらの案は `docs/retrospective.md` の「人の感想」）。
- 済んだこと：GitHub と Pages（12/23）、下請けの確かめ1回（12/23。面白さ74・分かりやすさ60・見た目87。直した物・直さない物は decisions）、「手順書に入れるとよいこと」4つ、企画の在庫、成績表、顔の一覧。
- 分かっている弱い所：単調さの測りで「ずっと続く作業」が 52%（1.0.0 で測り直し。作っている途中は 54%）（目当ては 50% より下）。こおりの海は、ふつうの人のボットで 36% しか3匹目に届かない（ほかの海は 50〜64%）。音は実際に耳で聞いていない。
- 毎回の決まり：game-build の手順書に従う。試しの物は scratchpad に。
- 確かめ方：`npm test`（約15秒）、`npm run check`（約15秒）、`node tools/shots.mjs <scratchpad>/shots`（約30秒）、`npm run bot -- --n 12`。文を足したら `node tools/glyphs.mjs` で、書体に無い字が出ないかを見る（テストにも入っている）。あったら言いかえるか、`tools/font.py`（Python が要る。このパソコンには無い）で書体を作り直す（元の書体は google/fonts の ofl/pottaone・ofl/delagothicone・ofl/mplusrounded1c から落とす）。
