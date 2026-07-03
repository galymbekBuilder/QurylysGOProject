const fs = require("fs");
const path = require("path");

const root = "c:/projectsMain/daryn/imported-photos";
const outFile = "c:/projectsMain/daryn/stroymarket/lib/user-archive-images.ts";

const files = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walk(full);
    else files.push(full);
  }
}
walk(root);

const getMime = (file) => {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
};

const byName = [...files].sort((a, b) =>
  path.basename(a).localeCompare(path.basename(b))
);

const asData = (file) =>
  `data:${getMime(file)};base64,${fs.readFileSync(file).toString("base64")}`;

const named = {
  screwdriver: byName.find((f) => /metabo|powermaxx|mg-020|tsk-48dw/i.test(path.basename(f))),
  paint: byName.find((f) => /colors|spark/i.test(path.basename(f))),
};

const pool = byName.map(asData);

const content = `export const USER_ARCHIVE_IMAGES = {
  screwdriver: ${named.screwdriver ? `"${asData(named.screwdriver)}"` : "undefined"},
  paint: ${named.paint ? `"${asData(named.paint)}"` : "undefined"},
} as const;

export const USER_ARCHIVE_IMAGE_POOL = [
${pool.map((p) => `  "${p}",`).join("\n")}
] as const;
`;

fs.writeFileSync(outFile, content, "utf8");
console.log("Wrote", outFile);
console.log("Pool size:", pool.length);
console.log("Named screwdriver:", named.screwdriver || "none");
console.log("Named paint:", named.paint || "none");
