#!/usr/bin/env node

import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const API_ENDPOINT = "https://api.brightdata.com/request";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillRoot = path.resolve(__dirname, "..");

function printUsage() {
  console.log(`Bright Data Web Unlocker fetch helper

Usage:
  node scripts/fetch-unlocked-page.mjs <url> [options]

Options:
  --zone <name>            Bright Data zone (or BRIGHTDATA_WEB_UNLOCKER_ZONE)
  --api-key <token>        Bright Data API key (or BRIGHTDATA_API_KEY)
  --country <CC>           Country code, e.g. JP
  --method <verb>          Target request method (default: GET)
  --format <raw|json>      Unlocker API format (default: raw)
  --data-format <name>     Extra transform, e.g. markdown
  --header <key:value>     Extra target header (repeatable)
  --body <text>            Request body
  --body-file <path>       Request body from file
  --output <path>          Output file path
  --open                   Open saved file locally
  --print-body             Print body to stdout
  --help                   Show this message
`);
}

function fail(message) {
  console.error(message);
  process.exit(1);
}

function stripWrappingQuotes(value) {
  if (
    (value.startsWith("\"") && value.endsWith("\"")) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function loadLocalEnvFile() {
  const envPath = path.join(skillRoot, ".env.local");
  if (!existsSync(envPath)) {
    return null;
  }

  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }

    const separatorIndex = line.indexOf("=");
    if (separatorIndex <= 0) {
      continue;
    }

    const key = line.slice(0, separatorIndex).trim();
    const value = stripWrappingQuotes(line.slice(separatorIndex + 1).trim());

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }

  return envPath;
}

function parseArgs(argv) {
  const args = {
    headers: [],
  };
  const positionals = [];

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }

    if (token === "--open" || token === "--print-body" || token === "--help") {
      args[token.slice(2).replace(/-([a-z])/g, (_, char) => char.toUpperCase())] = true;
      continue;
    }

    const next = argv[index + 1];
    if (typeof next !== "string" || next.startsWith("--")) {
      fail(`Missing value for ${token}`);
    }

    index += 1;
    switch (token) {
      case "--zone":
        args.zone = next;
        break;
      case "--api-key":
        args.apiKey = next;
        break;
      case "--country":
        args.country = next.toUpperCase();
        break;
      case "--method":
        args.method = next.toUpperCase();
        break;
      case "--format":
        args.format = next;
        break;
      case "--data-format":
        args.dataFormat = next;
        break;
      case "--header":
        args.headers.push(next);
        break;
      case "--body":
        args.body = next;
        break;
      case "--body-file":
        args.bodyFile = next;
        break;
      case "--output":
        args.output = next;
        break;
      default:
        fail(`Unknown option: ${token}`);
    }
  }

  args.url = positionals[0];
  return args;
}

function parseHeaders(headerArgs) {
  const headers = {};

  for (const rawHeader of headerArgs) {
    const separatorIndex = rawHeader.indexOf(":");
    if (separatorIndex <= 0) {
      fail(`Invalid header format: ${rawHeader}. Expected key:value`);
    }

    const key = rawHeader.slice(0, separatorIndex).trim();
    const value = rawHeader.slice(separatorIndex + 1).trim();

    if (!key || !value) {
      fail(`Invalid header format: ${rawHeader}. Expected key:value`);
    }

    headers[key] = value;
  }

  return headers;
}

function sanitizeSegment(value) {
  return value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

function getExtension({ format, dataFormat }) {
  if (dataFormat === "markdown") {
    return ".md";
  }
  if (format === "json") {
    return ".json";
  }
  return ".html";
}

function buildDefaultOutputPath(targetUrl, extension) {
  const url = new URL(targetUrl);
  const hostname = sanitizeSegment(url.hostname || "page");
  const pathname = sanitizeSegment(url.pathname || "index") || "index";
  const timestamp = new Date().toISOString().replaceAll(":", "-");
  return path.join(skillRoot, "artifacts", `${timestamp}-${hostname}-${pathname}${extension}`);
}

async function ensureParentDirectory(filePath) {
  await mkdir(path.dirname(filePath), { recursive: true });
}

async function readBodyArg(args) {
  if (args.body && args.bodyFile) {
    fail("Use either --body or --body-file, not both");
  }

  if (args.bodyFile) {
    return readFile(args.bodyFile, "utf8");
  }

  return args.body;
}

async function openFile(filePath) {
  const platformCommands = {
    darwin: ["open"],
    linux: ["xdg-open"],
    win32: ["cmd", "/c", "start", "", filePath],
  };

  const command = platformCommands[process.platform];
  if (!command) {
    fail(`--open is not supported on platform: ${process.platform}`);
  }

  const [bin, ...rest] = command;
  const args = process.platform === "win32" ? rest : [...rest, filePath];

  await new Promise((resolve, reject) => {
    const child = spawn(bin, args, {
      stdio: "ignore",
      detached: false,
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`Open command exited with code ${code}`));
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (args.help || !args.url) {
    printUsage();
    process.exit(args.help ? 0 : 1);
  }

  const localEnvPath = loadLocalEnvFile();
  const apiKey = args.apiKey ?? process.env.BRIGHTDATA_API_KEY;
  const zone = args.zone ?? process.env.BRIGHTDATA_WEB_UNLOCKER_ZONE;

  if (!apiKey) {
    fail("Missing Bright Data API key. Set BRIGHTDATA_API_KEY or pass --api-key.");
  }

  if (!zone) {
    fail("Missing Bright Data zone. Set BRIGHTDATA_WEB_UNLOCKER_ZONE or pass --zone.");
  }

  const format = args.format ?? "raw";
  if (!["raw", "json"].includes(format)) {
    fail(`Unsupported format: ${format}`);
  }

  if (args.dataFormat && args.dataFormat !== "markdown") {
    fail(`Unsupported data format: ${args.dataFormat}`);
  }

  const method = args.method ?? "GET";
  const body = await readBodyArg(args);
  const requestHeaders = parseHeaders(args.headers);

  const payload = {
    zone,
    url: args.url,
    format,
    method,
  };

  if (args.country) {
    payload.country = args.country;
  }

  if (args.dataFormat) {
    payload.data_format = args.dataFormat;
  }

  if (Object.keys(requestHeaders).length > 0) {
    payload.headers = requestHeaders;
  }

  if (typeof body === "string") {
    payload.body = body;
  }

  const response = await fetch(API_ENDPOINT, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    const errorDetails = parsed ? JSON.stringify(parsed, null, 2) : rawText.slice(0, 1000);
    fail(`Bright Data API request failed. HTTP ${response.status}\n${errorDetails}`);
  }

  const isEnvelope = typeof parsed === "object" && parsed !== null && ("body" in parsed || "status_code" in parsed);
  const bodyContent = isEnvelope
    ? (typeof parsed.body === "string" ? parsed.body : JSON.stringify(parsed.body ?? null, null, 2))
    : rawText;

  const extension = getExtension({ format, dataFormat: args.dataFormat });
  const outputPath = path.resolve(args.output ?? buildDefaultOutputPath(args.url, extension));
  const outputDir = path.dirname(outputPath);
  const outputBase = path.basename(outputPath, path.extname(outputPath));
  const metadataPath = path.join(outputDir, `${outputBase}.meta.json`);

  await ensureParentDirectory(outputPath);
  await writeFile(outputPath, bodyContent, "utf8");

  const metadata = {
    request: {
      url: args.url,
      method,
      format,
      dataFormat: args.dataFormat ?? null,
      country: args.country ?? null,
      headers: requestHeaders,
      credentialSource: localEnvPath ? ".env.local or process env" : "process env / args",
    },
    response: {
      statusCode: isEnvelope ? (parsed.status_code ?? response.status) : response.status,
      headers: isEnvelope ? (parsed.headers ?? Object.fromEntries(response.headers.entries())) : Object.fromEntries(response.headers.entries()),
      bodyLength: bodyContent.length,
    },
    files: {
      outputPath,
      metadataPath,
    },
  };

  await writeFile(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`, "utf8");

  if (args.printBody) {
    process.stdout.write(bodyContent);
    if (!bodyContent.endsWith("\n")) {
      process.stdout.write("\n");
    }
  }

  if (args.open) {
    await openFile(outputPath);
  }

  process.stdout.write(`${JSON.stringify(metadata, null, 2)}\n`);
}

main().catch((error) => {
  fail(error instanceof Error ? error.message : String(error));
});
