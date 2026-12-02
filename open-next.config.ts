import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Public pages render on request (always fresh after an admin edit), so no
// incremental-cache bindings (R2/KV/D1) are needed.
export default defineCloudflareConfig();
