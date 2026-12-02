// Regenerates src/app/og-fonts.ts from @fontsource/cormorant-garamond.
import fs from "node:fs";
const d = "node_modules/@fontsource/cormorant-garamond/files/";
const a = fs.readFileSync(d + "cormorant-garamond-latin-500-normal.woff").toString("base64");
const b = fs.readFileSync(d + "cormorant-garamond-latin-400-italic.woff").toString("base64");
fs.writeFileSync(
  "src/app/og-fonts.ts",
  `// Generated from @fontsource/cormorant-garamond (SIL Open Font License 1.1).\n// Embedded so the social-preview image renders on Cloudflare Workers, which\n// have no file system. Regenerate with: npm run gen:og-fonts\nexport const cormorantRegular = "${a}";\nexport const cormorantItalic = "${b}";\n`,
);
