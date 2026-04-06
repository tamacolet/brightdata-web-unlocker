# Usage

## Required environment variables

```bash
export BRIGHTDATA_API_KEY="your-api-key"
export BRIGHTDATA_WEB_UNLOCKER_ZONE="your-zone"
```

`--api-key` と `--zone` でも渡せるが、普段は環境変数を推奨する。

または リポジトリ直下の `.env.local` に以下を書けば、
`fetch-unlocked-page.mjs` が自動で読む。

```bash
BRIGHTDATA_API_KEY="your-api-key"
BRIGHTDATA_WEB_UNLOCKER_ZONE="your-zone"
```

## Main command

```bash
cd brightdata-web-unlocker
node scripts/fetch-unlocked-page.mjs "<target-url>" [options]
```

## Common examples

### 1. HTMLを保存してブラウザで開く

```bash
node scripts/fetch-unlocked-page.mjs "https://ja.aliexpress.com/item/1005000000000000.html" \
  --country JP \
  --open
```

### 2. 保存先を固定する

```bash
node scripts/fetch-unlocked-page.mjs "https://example.com/protected-page" \
  --output /tmp/protected-page.html
```

### 3. Markdownとして保存する

```bash
node scripts/fetch-unlocked-page.mjs "https://example.com/protected-page" \
  --data-format markdown \
  --output /tmp/protected-page.md
```

## Options

| Option | Description |
|---|---|
| `--zone <name>` | Bright Data Web Unlocker zone。未指定時は `BRIGHTDATA_WEB_UNLOCKER_ZONE` |
| `--api-key <token>` | Bright Data API key。未指定時は `BRIGHTDATA_API_KEY` |
| `--country <CC>` | 2文字の国コード。例: `JP`, `US` |
| `--method <verb>` | ターゲットへのHTTPメソッド。既定値 `GET` |
| `--format <raw\|json>` | Unlocker API の `format`。既定値 `raw` |
| `--data-format <markdown>` | 追加変換。現状は `markdown` を想定 |
| `--header <key:value>` | ターゲットへ送る追加ヘッダー。複数回指定可 |
| `--body <text>` | ターゲットへ送る本文 |
| `--body-file <path>` | ターゲットへ送る本文ファイル |
| `--output <path>` | 保存先ファイル |
| `--open` | 保存後にローカルファイルを既定アプリで開く |
| `--print-body` | 本文を標準出力にも出す |
| `--help` | 使い方を表示 |

## Outputs

デフォルトでは以下を `artifacts/` に作る。

- 本文ファイル: `*.html` または `*.md`
- メタデータ: `*.meta.json`

メタデータには、要求URL、HTTPメソッド、Bright Data側の `status_code`、応答ヘッダー、本文サイズを入れる。

## Operational rule

保護ページの確認が目的なら、保存後は元URLへ戻らず、保存済みファイルを見る。
AliExpressのようにIPベースでchallengeされるサイトでは、この運用が最も安定する。
