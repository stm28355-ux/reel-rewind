# 今の状況（次の会話は、ここから続ける）

- 今どこ：1.0.1（12/23）、公開ずみ。https://github.com/stm28355-ux/reel-rewind ／ https://stm28355-ux.github.io/reel-rewind/ （Pages は main の /）。海5・主15・魚と力24・潮どき10・波の高さ0〜4・きょうの海・送れる海。
- 次にやること：
  1. 「下請けの確かめ」（AI に遊ばせて点を付けてもらう。まだしていない）をするか、人の答えを待つ。
  2. 人の感想を待つ。来たら成績表の表2・予想と答え、手順書の「人の好み」とジャンルの在庫へ。
- 済んだこと：GitHub と Pages（12/23）、「手順書に入れるとよいこと」4つ、企画の在庫、成績表、顔の一覧。
- 分かっている弱い所：単調さの測りで「ずっと続く作業」が 52%（1.0.0 で測り直し。作っている途中は 54%）（目当ては 50% より下）。こおりの海は、ふつうの人のボットで 36% しか3匹目に届かない（ほかの海は 50〜64%）。音は実際に耳で聞いていない。
- 毎回の決まり：game-build の手順書に従う。試しの物は scratchpad に。
- 確かめ方：`npm test`（約15秒）、`npm run check`（約15秒）、`node tools/shots.mjs <scratchpad>/shots`（約30秒）、`npm run bot -- --n 12`。文を足したら `tools/font.py` で書体を作り直す（元の書体は google/fonts の ofl/pottaone・ofl/delagothicone・ofl/mplusrounded1c から落とす）。
