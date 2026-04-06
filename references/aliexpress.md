# AliExpress workflow

## What this skill assumes

- ブラウザでAliExpress商品ページに入ると、スライダーCAPTCHAや `unusual traffic` に止められる。
- Cookieだけを手元ブラウザへ移しても、IP reputation が原因なら突破できない。
- Bright Data Web Unlocker API はサーバー側でchallengeを処理できる。

## Recommended flow

1. ブラウザでchallenge発生を確認する。
2. `fetch-unlocked-page.mjs` で対象商品URLのHTMLを取得する。
3. 取得したHTMLをローカルファイルとして保存する。
4. `--open` でそのファイルを開き、商品画像・価格・セール文言・レビュー数を確認する。
5. 構造化価格が必要なら `ali-price-api` 側の `mtop` / Affiliate API を使う。

## Why not cookie injection

今回の検証では、Bright Data APIで得たcookieをブラウザへ注入しても、AliExpressのchallengeは解消しなかった。
これはページの閲覧許可がcookie単独ではなく、閲覧元IPやセッション評価に依存しているため。

## Why local file preview is preferred

- `file://` なら手元ブラウザがAliExpressへ再接続しない。
- ローカルHTTPサーバーで `Bad Port` やポート競合が出ても影響されない。
- スクリーンショットよりHTMLのまま残せるので、後から再確認しやすい。

## What to verify on the saved page

- 商品名
- セール名 / バナー文言
- 元価格
- セール価格
- 割引額
- 追加クーポン
- 評価 / レビュー数
- 販売数
- バリエーション（色・プラグ種別など）
- 販売者
