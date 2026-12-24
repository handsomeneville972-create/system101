/**
 * Android release details. Keep in step with public/downloads/version.json and
 * android/app/build.gradle (versionName, versionCode).
 */
export const ANDROID_RELEASE = {
  version: "1.0.0",
  apkPath: "/downloads/app-release.apk",
  versionUrl: "/downloads/version.json",
  /** Shown until the real Content-Length is read from the server. */
  fallbackSize: "3.7 MB",
} as const;
