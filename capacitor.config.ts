import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The web app is a server-rendered Next.js app (Supabase auth, server actions),
 * so it cannot be exported to static files. The Android shell is a native
 * WebView that loads the live site from production.
 */
const config: CapacitorConfig = {
  appId: "network.system101.app",
  appName: "De`System",
  webDir: "capacitor-web",
  server: {
    url: "https://system101.network",
    androidScheme: "https",
    hostname: "system101.network",
    allowNavigation: ["system101.network", "*.system101.network", "*.supabase.co", "accounts.google.com"],
  },
  android: {
    backgroundColor: "#000000",
    allowMixedContent: false,
  },
};

export default config;
