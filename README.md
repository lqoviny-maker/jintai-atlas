# 人体さわる図鑑

![画面の例](docs/preview.png)

3Dの人体に触れて、筋肉・骨・内臓を調べる日本語のWebアプリ。`public/` を静的サーバーで配信するだけで動きます(`npx serve public`)。

- `content/*.txt` … 解説文。`|` 区切りで、1行が1部位。編集後にモデルを再ビルドすると反映
- `content/ruby.txt` … 用語の読み。`node tools/ruby.mjs` で `public/ruby.json` を作り、ルビの抜けも検査する
- `tools/build.mjs` … 元データを統合・軽量化して `public/*.glb` と `public/data.json` を作る
- `public/` … 配信するアプリ本体。最初に骨(目・耳を含む)と筋肉を読み、`organs.glb` は内臓を開いたときだけ読む
- `public/icon.svg` … アイコンの元。`icon-*.png` はここから書き出したもの(`icon-mask.png` は丸く切り抜く機種用)

## 再ビルド
次の3つを同じフォルダーに clone し、`npm i && SRC=<フォルダー> npm run build:models`

- https://github.com/Charleeh/ecorche
- https://github.com/ashemag/human-atlas
- https://github.com/musi27/live-anatomy-atlas

## ライセンス
3Dモデルは BodyParts3D © DBCLS (CC BY 4.0) と Z-Anatomy (CC BY-SA 4.0) の派生物で、加工後の `public/*.glb` は CC BY-SA 4.0。three.js は MIT。詳しくは [ATTRIBUTION.md](ATTRIBUTION.md)。アプリのコードと解説文のライセンスは未設定。

解説文は一般的な解剖学の知識をもとに書いたもので、専門家の監修は受けていません。

## 見た目(イラスト調+透視)

- 筋肉・骨・内臓はなめらかな陰影と細い輪郭線の医学イラスト調。隣り合う筋肉は少し違う赤で塗り分ける(実物の色ではない)。
- 「透かす」スライダーで筋肉がX線のように透け、骨が見える。
- `public/app.js` の `render()` が、しっかり描く層と透ける層を別々に描き、最後に重ねて輪郭線を引く。
- 面が粗い部位は `round()` が読み込み時に分割し、輪郭の角ばりを減らす。

## 動き・悩み・伸ばし方・クイズ

- `public/moves.js` … 動きのデータ(関節の角度、足が着く位置、筋肉が働く時期、場面の解説)。`public/rig.js` … 関節で人体を変形する計算と、足の固定(逆運動学)
- `content/goals.txt` … 悩み・目的。`content/stretches.txt` … 伸ばし方。編集後に `node tools/more.mjs` で `public/more.json` を作る(存在しないIDは失敗になる)
- 筋肉が働く時期と強さは、一般に知られる傾向を単純にした目安で、測定値ではない

## スマートフォン(片手操作)

- 幅860px以下では、メニュー・戻る・検索・拡大を画面の下側に置く(`app.css` の `@media(max-width:860px)`、`app.js` の `dock()` と `setSnap()`)。持つ手の設定は端末に保存される

- 横向きのスマートフォン(高さ500px以下)では、左に体、右に解説を並べる

ビルドの道具はWindowsの改行と、空白や日本語を含むフォルダー名でも動く。Windowsの `SRC` 指定は、PowerShellなら `$env:SRC="C:\\..."; npm run build:models`

## 元データの版

- ecorche: 320805e06aee51e2e6f6b22533eb2a59d43f2d4d
- human-atlas: 1c38bf35c254a891200d3cedecfd57abebe83d8d
- live-anatomy-atlas: 001896752db378b1a68a33a08ebb7c404a2e356b

## 公開(GitHub Pages)

リポジトリの Settings → Pages → Source を「GitHub Actions」にすると、`main` へ push するたびに `public/` が公開される
