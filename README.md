# brightdata-web-unlocker

Bright Data Web Unlocker API を使って、CAPTCHA や IP ベースブロックに止められるページの HTML / Markdown を取得して保存する小さな Skill / CLI です。

## What it does

- `scripts/fetch-unlocked-page.mjs` で `https://api.brightdata.com/request` を呼ぶ
- 取得した本文をローカルファイルへ保存する
- メタデータを `*.meta.json` で残す
- AliExpress のように cookie 注入では抜けない IP ベース challenge に向く

## Quick start

```bash
git clone https://github.com/<your-account>/brightdata-web-unlocker.git
cd brightdata-web-unlocker

cat > .env.local <<'EOF'
BRIGHTDATA_API_KEY="your-api-key"
BRIGHTDATA_WEB_UNLOCKER_ZONE="your-zone"
EOF

node scripts/fetch-unlocked-page.mjs "https://geo.brdtest.com/welcome.txt"
```

## Repo safety

- `.env.local` は `.gitignore` 済み
- API キーはコードに直書きしない
- 出力物は `artifacts/` へ寄せて、これも `.gitignore` 済み

## Files

- `SKILL.md` - Skill 本体
- `references/usage.md` - CLI と運用方法
- `references/aliexpress.md` - AliExpress 向けメモ
- `scripts/fetch-unlocked-page.mjs` - 実行スクリプト
