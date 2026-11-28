import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page reads D1 per request (dynamic rendering + CSP nonces), so no
// incremental cache is configured.
export default defineCloudflareConfig({});
