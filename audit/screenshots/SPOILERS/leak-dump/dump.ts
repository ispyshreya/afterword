import { writeFileSync } from "node:fs";
import { content, visibleContent } from "../../../../src/content";
const apps = [...new Set(content.map((c) => c.app))];
let prev = new Set<string>();
for (let ch = 0; ch <= 7; ch++) {
  const flags = ch >= 4 ? ["showHidden"] : [];
  const vis = apps.flatMap((a) => visibleContent(a, ch, flags, false, null));
  const fresh = vis.filter((v) => !prev.has(v.id));
  prev = new Set(vis.map((v) => v.id));
  writeFileSync(
    `audit/screenshots/SPOILERS/leak-dump/ch${ch}.txt`,
    fresh.map((v) => `### ${v.id} | ${v.app} | ${v.folder} | ${v.title} | ${v.date}\n${v.body}\n${v.meta ? JSON.stringify(v.meta) : ""}`).join("\n\n"),
  );
  console.log(ch, vis.length, fresh.length);
}
