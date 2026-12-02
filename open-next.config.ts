import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Public pages render on request (always fresh after an admin edit), so no
// incremental-cache bindings (R2/KV/D1) are needed.
const config = defineCloudflareConfig();

// `npm run build` runs the OpenNext build (so Cloudflare's default build
// command produces .open-next/). OpenNext itself runs the plain Next.js build
// through `build:next`, which avoids calling `npm run build` recursively.
config.buildCommand = "npm run build:next";

export default config;
