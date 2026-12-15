import { AdMob } from "@capacitor-community/admob";
import { Capacitor } from "@capacitor/core";
export const native = Capacitor.getPlatform() === "android";
let busy = false,
  last = 0;
export async function ad(kind: "revive" | "double" | "break") {
  if (
    !native ||
    busy ||
    !navigator.onLine ||
    (kind === "break" && Date.now() - last < 180000)
  )
    return false;
  busy = true;
  try {
    await AdMob.initialize();
    let consent = await AdMob.requestConsentInfo();
    if (!consent.canRequestAds && consent.isConsentFormAvailable)
      consent = await AdMob.showConsentForm();
    if (!consent.canRequestAds) return false;
    const options = {
      adId:
        "ca-app-pub-3940256099942544/" +
        { revive: "5224354917", double: "5354046379", break: "1033173712" }[
          kind
        ],
      isTesting: true,
    };
    if (kind === "break") {
      await AdMob.prepareInterstitial(options);
      await AdMob.showInterstitial();
      last = Date.now();
      return false;
    }
    if (kind === "double") {
      await AdMob.prepareRewardInterstitialAd(options);
      return (await AdMob.showRewardInterstitialAd()).amount > 0;
    }
    await AdMob.prepareRewardVideoAd(options);
    return (await AdMob.showRewardVideoAd()).amount > 0;
  } catch {
    return false;
  } finally {
    busy = false;
  }
}
