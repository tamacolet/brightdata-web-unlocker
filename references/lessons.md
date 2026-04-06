# Lessons

改善のたびに短く追記する。

- Issue: Bright Data APIで得たcookieを手元ブラウザへ注入しても、AliExpressのスライダーCAPTCHAは消えなかった
- Why: ブロック条件がcookieだけでなく、閲覧元IPやセッション評価に依存していた
- Fix: 既定フローを「server-sideでHTML取得 → ローカル保存 → file:// で確認」にする

- Issue: ローカルHTTPサーバーで保存HTMLを開こうとして `Bad Port` に当たった
- Why: ブラウザのポート制限やローカル競合が混ざると、確認手順自体が不安定になる
- Fix: 商品確認用途では `--open` による保存ファイルの直接表示を標準にする
