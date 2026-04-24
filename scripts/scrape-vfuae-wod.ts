/**
 * Scrape WODs from vfuae.com/wod/ or a local HTML file. Uses shared lib with the app.
 *
 *   npx tsx scripts/scrape-vfuae-wod.ts --file source.html
 *   npx tsx scripts/scrape-vfuae-wod.ts --file source.html --program Metcon --location "Yas Marina" --date 09/04/2026
 */

import * as fs from "node:fs/promises";
import * as path from "node:path";
import { filterVfuaeEntries, getDistinctVfuaeValues, parseVfuaeWodHtml } from "../src/lib/vfuae/parse-wod-page";

type Args = { file?: string; url: string; program?: string; location?: string; date?: string; help: boolean; list: boolean };

function parseArgs(argv: string[]): Args {
  const out: Args = { url: "https://vfuae.com/wod/", help: false, list: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--help" || a === "-h") {
      out.help = true;
    } else if (a === "--file" && argv[i + 1]) {
      out.file = argv[++i];
    } else if (a === "--url" && argv[i + 1]) {
      out.url = argv[++i];
    } else if (a === "--program" && argv[i + 1]) {
      out.program = argv[++i];
    } else if (a === "--location" && argv[i + 1]) {
      out.location = argv[++i];
    } else if (a === "--date" && argv[i + 1]) {
      out.date = argv[++i];
    } else if (a === "--list" || a === "--list-values") {
      out.list = true;
    }
  }
  return out;
}

function help() {
  return `scrape-vfuae-wod — CLI for VFUAE HTML
  --file <path>  --url <url>  --program  --location  --date <dd/mm/yyyy>
  --list  -h
`;
}

async function loadHtml(file: string | undefined, url: string) {
  if (file) {
    return fs.readFile(path.isAbsolute(file) ? file : path.join(process.cwd(), file), "utf-8");
  }
  const res = await fetch(url, { headers: { "user-agent": "WOD Metrics" } });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return res.text();
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    console.log(help());
    return;
  }
  const html = await loadHtml(args.file, args.url);
  const all = parseVfuaeWodHtml(html);
  if (args.list) {
    console.error(JSON.stringify(getDistinctVfuaeValues(all), null, 2));
  }
  const entries = filterVfuaeEntries(all, {
    program: args.program,
    location: args.location,
    date: args.date
  });
  console.log(
    JSON.stringify(
      {
        source: args.file ? `file:${args.file}` : args.url,
        totalBlocks: all.length,
        afterFilter: entries.length,
        entries
      },
      null,
      2
    )
  );
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
