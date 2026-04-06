# brightdata-web-unlocker scripts

## Working directory

```bash
cd brightdata-web-unlocker
```

## Main script

- `fetch-unlocked-page.mjs` - Bright Data Web Unlocker APIでページ本文を取得して保存する

## Examples

```bash
# HTMLを保存して開く
node scripts/fetch-unlocked-page.mjs "https://ja.aliexpress.com/item/1005000000000000.html" \
  --country JP \
  --open

# 保存先を固定
node scripts/fetch-unlocked-page.mjs "https://example.com/protected-page" \
  --output /tmp/protected-page.html

# Markdown化
node scripts/fetch-unlocked-page.mjs "https://example.com/protected-page" \
  --data-format markdown \
  --output /tmp/protected-page.md
```

## Output contract

- 本文ファイルを1つ作成する
- 同じベース名で `*.meta.json` を作成する
- 成功時はJSON summaryを標準出力へ出す

```json
{
  "request": {
    "url": "https://example.com/protected-page",
    "method": "GET",
    "format": "raw",
    "dataFormat": null
  },
  "response": {
    "statusCode": 200,
    "bodyLength": 12345
  },
  "files": {
    "outputPath": "/path/to/file.html",
    "metadataPath": "/path/to/file.meta.json"
  }
}
```
