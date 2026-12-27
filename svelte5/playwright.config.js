export default {
  use: { channel: "chrome", baseURL: "http://127.0.0.1:4391" },
  webServer: {
    command: "npm run dev -- --host 127.0.0.1 --port 4391 --strictPort",
    url: "http://127.0.0.1:4391",
  },
  testDir: "tests",
};
