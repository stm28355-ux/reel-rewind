# 今の状況（次の会話は、ここから続ける）

- 今どこ：1.0.0（12/23）。海5・主15・魚と力24・潮どき10・波の高さ0〜4・きょうの海・送れる海。
- 次にやること：
  1. GitHub に公開のリポジトリ `reel-rewind` を作って main を送り、Pages（main の /）を有効にして、公開の URL で遊べるか確かめる（12/23 の時点で、まだ送っていない）。
  2. まだしていない「下請けの確かめ」をするか、人に聞く。
  3. `docs/retrospective.md` の「手順書に入れるとよいこと」を、手順書に入れる。
  4. 人の感想を待つ。
- 分かっている弱い所：単調さの測りで「ずっと続く作業」が 54%（目当ては 50% より下）。こおりの海は、ふつうの人のボットで 36% しか3匹目に届かない（ほかの海は 50〜64%）。音は実際に耳で聞いていない。
- 毎回の決まり：game-build の手順書に従う。試しの物は scratchpad に。
- 確かめ方：`npm test`（約15秒）、`npm run check`（約15秒）、`node tools/shots.mjs <scratchpad>/shots`（約30秒）、`npm run bot -- --n 12`。文を足したら `tools/font.py` で書体を作り直す（元の書体は google/fonts の ofl/pottaone・ofl/delagothicone・ofl/mplusrounded1c から落とす）。
