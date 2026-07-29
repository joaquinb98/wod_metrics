import { load } from "cheerio";

export type VfuaeWodEntry = {
  listId: string;
  date: string;
  location: string;
  program: string;
  body: string;
};

export function parseVfuaeWodHtml(html: string): VfuaeWodEntry[] {
  const $ = load(html);
  const entries: VfuaeWodEntry[] = [];

  $(".gv-list-view").each((_, el) => {
    const $el = $(el);
    const listId = $el.attr("id")?.trim() ?? "";
    const $subtitle = $el.find(".gv-list-view-subtitle").first();
    const h4s = $subtitle.find("h4");
    if (h4s.length < 3) {
      return;
    }
    const date = h4s.eq(0).text().trim();
    const location = h4s.eq(1).text().trim();
    const program = h4s.eq(2).text().trim();
    const $bodyField = $el.find(".gv-list-view-content-description .gv-field-30-4").first();
    const lines: string[] = [];
    $bodyField.find("p").each((_, p) => {
      const t = $(p).text().replace(/\s+/g, " ").trim();
      if (t) {
        lines.push(t);
      }
    });
    const body = lines.length > 0 ? lines.join("\n\n") : $bodyField.text().replace(/\s+/g, " ").trim();

    entries.push({ listId, date, location, program, body });
  });

  return entries;
}

export function filterVfuaeEntries(
  entries: VfuaeWodEntry[],
  options: { program?: string; location?: string; date?: string }
): VfuaeWodEntry[] {
  let result = entries;
  if (options.date) {
    const d = options.date.trim();
    result = result.filter((e) => e.date === d);
  }
  if (options.location) {
    const q = options.location.toLowerCase();
    result = result.filter((e) => e.location.toLowerCase().includes(q));
  }
  if (options.program) {
    const q = options.program.toLowerCase();
    result = result.filter((e) => e.program.toLowerCase().includes(q));
  }
  return result;
}

function compareDdMmYyyy(a: string, b: string) {
  const pa = a.split("/").map(Number);
  const pb = b.split("/").map(Number);
  if (pa.length !== 3 || pb.length !== 3) {
    return a.localeCompare(b);
  }
  const [da, ma, ya] = pa;
  const [db, mb, yb] = pb;
  if (ya !== yb) {
    return ya - yb;
  }
  if (ma !== mb) {
    return ma - mb;
  }
  return da - db;
}

export function getDistinctVfuaeValues(entries: VfuaeWodEntry[]) {
  const programs = new Set<string>();
  const dates = new Set<string>();
  const locations = new Set<string>();
  for (const e of entries) {
    programs.add(e.program);
    dates.add(e.date);
    locations.add(e.location);
  }
  return {
    programs: [...programs].sort((a, b) => a.localeCompare(b)),
    dates: [...dates].sort(compareDdMmYyyy),
    locations: [...locations].sort((a, b) => a.localeCompare(b))
  };
}
