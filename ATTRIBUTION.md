# 出典とライセンス / Attribution

## 3Dモデル(`public/*.glb`、`docs/` の画像)

**CC BY-SA 4.0**(全文: [LICENSES/CC-BY-SA-4.0.txt](LICENSES/CC-BY-SA-4.0.txt))。利用・改変・再配布するときは、次の出典を表示し、改変したモデルも同じライセンスで配布してください。

- **BodyParts3D**, © The Database Center for Life Science licensed under CC Attribution 4.0 International. https://dbarchive.biosciencedbc.jp/en/bodyparts3d/
- **Z-Anatomy**, Gauthier Kervyn, Kousaku Okubo, CC BY-SA 4.0. https://www.z-anatomy.com/

次の加工済みデータを経由して利用しています。

- **Écorché**(Charleeh), CC BY-SA 4.0. https://github.com/Charleeh/ecorche — 骨格と筋肉
- **Human Atlas**(ashemag), データは BodyParts3D の CC BY 4.0. https://github.com/ashemag/human-atlas — 内臓など
- **Live Anatomy Atlas**(musi27), Z-Anatomy 由来の部分のみ、CC BY-SA 4.0. https://github.com/musi27/live-anatomy-atlas — 耳下腺、甲状腺、肺、肝臓、盲腸、S状結腸と、位置合わせの基準

### 変更点

部位の選択と日本語名の付与、位置合わせ、面数の削減、腹直筋を覆う腱膜の切り抜き、色と陰影の付け直し、座標の量子化。手順は `tools/build.mjs` にあります。

## 同梱ソフトウェア

- **three.js**(`public/vendor/`), MIT License. [public/vendor/THREE-LICENSE.txt](public/vendor/THREE-LICENSE.txt)

## 免責

学習用です。診断や治療には使えません。解説文は専門家の監修を受けていません。上記の各プロジェクトが、このアプリを推奨しているわけではありません。
