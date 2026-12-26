import { defineConfig } from "@playwright/test";

// The practice version is always tested. The version with a server is tested where a temporary Supabase is running,
// after `npm run build -- --outDir dist-server` with its address.
const withServer = Boolean(process.env.API_URL);

// Vite otherwise refuses to run two previews of one project, which is what this needs.
const preview = (folder: string, port: number) => ({
  command: `npx vite preview --host 127.0.0.1 --port ${port} --outDir ${folder} --bypass-lock`,
  url: `http://127.0.0.1:${port}`,
});

export default defineConfig({
  testDir: "tests",
  workers: 1,
  use: { viewport: { width: 1280, height: 860 } },
  projects: [
    { name: "practice", testMatch: "practice.spec.ts", use: { baseURL: "http://127.0.0.1:4173" } },
    ...(withServer ? [{ name: "server", testMatch: "server.spec.ts", use: { baseURL: "http://127.0.0.1:4174" } }] : []),
  ],
  webServer: [preview("dist", 4173), ...(withServer ? [preview("dist-server", 4174)] : [])],
});
