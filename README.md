# Harbor Rampage

Jawk’s landscape arcade brawler for browsers and Android. Kit returns to Anchor Bay, follows stolen cargo through ten districts and confronts the Iron Admiral. The original cast replaces the reference character.

## Run

Use Node 24 and npm. Run `npm ci` followed by `npm run dev`. Use `npm run build` to check strict types and generate the web app in dist. Serve dist at the root of an HTTPS origin. Once the service worker finishes installing, the campaign works offline. Android embeds the assets directly.

Move with WASD, arrows or the left stick. Hold J to punch, K to kick, L to jump and I to guard. Guard while moving sideways to dodge. U uses 50 energy. Jump and activate U after district one for an uppercut. After district four, activating at 100 triggers Final Stand. Clear ten groups and follow the arrow right after each one to face the district commander. Each transition advances the road by 960 logical pixels and saves the next encounter. Esc pauses.

Checkpoints save between encounters in localStorage under `harbor`. Completing a district unlocks the next and adds a replay star. The shop exchanges earned coins for permanent upgrades and automatic medical kits. Clearing site or app data removes progress.

## Test

Run `npx playwright install chromium` once or set CHROMIUM to your installed Chromium executable. Stop the dev server before running `npm test`. Playwright starts development and preview servers on 5198 and 4198. The simulation uses normal difficulty and keyboard events in an isolated context. The second test checks touch interaction, pause and settings after offline reload. A third test checks that the parallax layers in every district remain stable at rest. Use `npm run play` to rebuild the relative-path RawGitHack target.

## Android

Install Android Studio, JDK 21, SDK 37.0, build tools and platform tools. Set JAVA_HOME and ANDROID_HOME. Run `npm run android`, then from android run `./gradlew :app:assembleDebug :app:bundleRelease`. Outputs are under app/build/outputs/apk/debug and app/build/outputs/bundle/release. Only the debug APK is signed for testing. Use Android Studio’s Generate Signed Bundle flow with your private upload key for distribution. Keep keys outside Git.

Package games.jawk.harbor is provisional. Coordinate any rename across capacitor.config.json, Gradle, Java namespace and Android resources. Review versionCode and versionName before uploading.

## Advertising and privacy

Android uses Google's sample application ID in AndroidManifest.xml and test placements in src/ads.ts. Web has no ads. A rewarded video can restore health once per attempt. Rewarded interstitials offer bonus coins. Standard interstitials are requested after every third district with a three-minute cooldown. The plugin checks consent status before loading. No publisher IDs or signing credentials are included.

Before publishing, configure the publisher’s UMP messages and privacy options, policy and Play Data safety disclosures. Verify test devices, dismissal, network failures, reward callbacks, consent changes, app backgrounding and frequency. Only then switch all IDs and testing flags in a private release configuration.

See [art provenance](ASSETS.md) and [remaining work](CHECKLIST.md).
