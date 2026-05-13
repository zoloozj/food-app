# Chef AI — Privacy Manifest Guide

iOS 17+ requires every app to declare a **PrivacyInfo.xcprivacy** manifest describing
which Required Reason APIs it uses and what data it collects. In a managed Expo project
this is configured via `app.json → expo.ios.privacyManifests` and Expo generates the
native file automatically during `prebuild` / EAS Build.

---

## Required Reason APIs (`NSPrivacyAccessedAPITypes`)

| API Category | Reason Code | Why this app uses it |
|---|---|---|
| `NSPrivacyAccessedAPICategoryUserDefaults` | `CA92.1` | `expo-secure-store` reads/writes the app's own keychain metadata via `NSUserDefaults`. Reason CA92.1 = "access only the app's own user defaults." |
| `NSPrivacyAccessedAPICategorySystemBootTime` | `35F9.1` | `react-native-reanimated` calls `mach_absolute_time()` to drive frame-accurate animations. Reason 35F9.1 = "measure elapsed time for app functionality." |
| `NSPrivacyAccessedAPICategoryFileTimestamp` | `C617.1` | React Native's module bundler reads file modification timestamps to resolve JS assets. Reason C617.1 = "third-party SDK access to file timestamps." |

> Note: `expo-secure-store`, `react-native`, and `react-native-reanimated` each
> bundle their own `PrivacyInfo.xcprivacy` starting with Expo SDK 50 / RN 0.73.
> The app-level manifest above acts as a top-level umbrella required by App Store Connect.

---

## Data Collected (`NSPrivacyCollectedDataTypes`)

All data below is **linked to the user's identity** (stored in Supabase against the
user's UUID) and is **never used for tracking**.

| Data Type | Apple Identifier | Collected | Linked | Tracking | Purpose |
|---|---|---|---|---|---|
| Email address | `NSPrivacyCollectedDataTypeEmailAddress` | Yes | Yes | No | Account login via Supabase Auth |
| User ID | `NSPrivacyCollectedDataTypeUserID` | Yes | Yes | No | Supabase UUID that links profile & preferences |
| Health data | `NSPrivacyCollectedDataTypeHealth` | Yes | Yes | No | Weight, height, medical conditions, allergies — used to personalise meal recommendations |
| Fitness data | `NSPrivacyCollectedDataTypeFitness` | Yes | Yes | No | Fitness goal, activity level — used to personalise caloric and macro recommendations |

### Data not collected

- Location
- Browsing history
- Purchase history
- Payment information
- Device identifiers for advertising
- Any data shared with third parties for advertising or analytics

---

## Third-Party SDKs — Privacy Manifest Status

| SDK | Bundled manifest? | Notes |
|---|---|---|
| `expo-secure-store` ≥ 14 | Yes | Uses iOS Keychain; declares `UserDefaults` / `CA92.1` internally |
| `expo-local-authentication` ≥ 14 | Yes | Uses `LocalAuthentication` framework; no Required Reason APIs |
| `react-native` ≥ 0.73 | Yes | Declares `FileTimestamp` and `SystemBootTime` |
| `react-native-reanimated` ≥ 3.6 | Yes | Declares `SystemBootTime` / `35F9.1` |
| `@supabase/supabase-js` | No native code | Pure JS; no Required Reason APIs |
| `axios` | No native code | Pure JS |
| `@tanstack/react-query` | No native code | Pure JS |

---

## App Store Connect — Privacy Details

When submitting to App Store Connect you must fill in the **Privacy → App Privacy**
section to match this manifest. The relevant selections are:

**Data Used to Track You** → *No*

**Data Linked to You:**
- Contact Info → Email Address
- Identifiers → User ID
- Health & Fitness → Health, Fitness

**Data Not Linked to You:** *(none)*

---

## Verifying the Generated Native Manifest

After any change to `app.json`, regenerate native code and verify:

```bash
cd apps/mobile

# Managed workflow (generates ios/ and android/ folders locally)
npx expo prebuild --clean

# Then inspect the generated manifest:
cat ios/chefai/PrivacyInfo.xcprivacy
```

The output should be an XML plist containing `NSPrivacyAccessedAPITypes`,
`NSPrivacyTracking: false`, and `NSPrivacyCollectedDataTypes`.

For EAS Build (cloud) the manifest is generated automatically — no local
`prebuild` is needed before submitting.

---

## Updating This Manifest

If you add a new SDK or new data collection, update **both**:
1. `apps/mobile/app.json → expo.ios.privacyManifests`
2. The tables in this document

Run `npx expo prebuild --clean` locally to confirm the plist is generated correctly
before triggering an EAS Build.
