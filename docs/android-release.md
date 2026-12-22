# Android APK release

The web app is a server-rendered Next.js app, so the Android build is a
Capacitor WebView that loads `https://system101.network`. The APK is a thin
native shell, not an offline copy of the site.

## Files

| Path                                   | Purpose                                    |
| -------------------------------------- | ------------------------------------------ |
| `capacitor.config.ts`                  | App ID, name, live server URL              |
| `capacitor-web/`                       | Fallback page shown when the device is offline |
| `android/`                             | Native Android project (Capacitor)         |
| `android/keystore.properties`          | Signing passwords (git-ignored)            |
| `android/app/release.keystore`         | Release key (git-ignored)                  |
| `public/downloads/app-release.apk`     | The file the website serves                |
| `public/downloads/version.json`        | Update manifest read by the app            |

## Build a new APK

1. Bump `versionCode` and `versionName` in `android/app/build.gradle`.
2. Run `npm run android:sync`.
3. Run `npm run android:apk`.
4. Copy `android/app/build/outputs/apk/release/app-release.apk` to
   `public/downloads/app-release.apk`.
5. Update `public/downloads/version.json` and `src/lib/release.ts`.
6. Commit and push. Vercel serves the file with the APK content type and an
   attachment disposition (see `vercel.json`).

## Signing

`keystore.properties` points at the keystore:

```properties
storeFile=release.keystore
storePassword=…
keyAlias=desystem
keyPassword=…
```

Keep the keystore and its passwords safe. Android only accepts an update when
it is signed with the same key. Losing the key means users must uninstall the
old app before they can install the new one.
