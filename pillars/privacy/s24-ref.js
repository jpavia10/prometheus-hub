/* 50 Samsung Galaxy S24 Ultra security & privacy hardening settings (Drive _kept). */
(function () {
  if (!window.PK_REFS) return;
  var ROWS = [
 {
  "n": 1,
  "setting": "Screen lock type (Strong Password or 6+ digit PIN)",
  "where": "Settings > Lock screen and AOD > Screen lock type",
  "does": "Requires a password, PIN, or pattern to unlock the device and encrypts access to local data.",
  "default": "not stated",
  "safest": "Unique alphanumeric Password or 6+ digit PIN",
  "cost": "Slightly slower manual unlocking compared to Swipe, None, or short PINs.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001343/",
  "quote": "To ensure your Galaxy device's security, you can set up a screen lock to use a password, PIN, or pattern. That way, even if someone gets their hands on your device, they won't be able to access it."
 },
 {
  "n": 2,
  "setting": "Knox Vault hardware-backed credentials & StrongBox Keymaster",
  "where": "Settings > Security and privacy > Biometrics (and Screen lock type)",
  "does": "Stores lock screen credentials, biometric keys, and Android Keystore keys in a physically isolated, tamper-proof processor and non-volatile storage with exponential brute-force back-off.",
  "default": "not stated",
  "safest": "Use a strong screen lock and hardware-backed passkeys/biometrics protected by Knox Vault",
  "cost": "Increasing lockout timeouts after repeated failed unlock attempts; hardware wipe if physical tampering is detected.",
  "url": "https://docs.samsungknox.com/admin/fundamentals/whitepaper/samsung-knox-mobile-security/system-security/knox-vault/",
  "quote": "As a core component of the Knox security platform, Knox Vault is an isolated, tamper-proof, secure subsystem with its own processor and memory. It also includes an interface to dedicated, non-volatile secure storage, which provides a secure location for protecting sensitive data"
 },
 {
  "n": 3,
  "setting": "Auto Blocker",
  "where": "Settings > Security and privacy > Auto Blocker",
  "does": "Blocks app installs from unauthorized sources, blocks USB cable commands and unauthorized USB software updates, and enables Samsung Message Guard against malware images.",
  "default": "Enabled by default (on One UI 6.0 / Android 14 or later)",
  "safest": "On",
  "cost": "Cannot sideload APKs from outside Galaxy Store/Play Store, update sideloaded apps, or run ADB/USB commands without temporarily turning it off.",
  "url": "https://docs.samsungknox.com/admin/fundamentals/whitepaper/samsung-knox-mobile-security/system-security/samsung-auto-blocker/",
  "quote": "Auto Blocker is only available on Galaxy devices running One UI 6.0 (Android 14) or later, and is enabled by default."
 },
 {
  "n": 4,
  "setting": "Maximum restrictions (Auto Blocker)",
  "where": "Settings > Security and privacy > Auto Blocker > Maximum restrictions",
  "does": "Activates App protection, blocks device admin apps and work profiles, blocks 2G networks, blocks auto-reconnection to non-secure Wi-Fi, blocks message hyperlinks/previews and auto-downloaded attachments, blocks shared Gallery albums, and strips location data from shared photos.",
  "default": "Disabled by default",
  "safest": "On",
  "cost": "Disables 2G cellular fallback, enterprise/BYOD work profiles, clickable links and previews in Messages, auto-downloaded attachments, and shared Gallery albums.",
  "url": "https://www.samsung.com/latin_en/support/mobile-devices/protect-your-galaxy-device-with-the-new-auto-blocker-feature/",
  "quote": "Blocks 2G networks: Prevents your device from connecting to older 2G networks, helping reduce the risk of network interception and personal data theft.",
  "corrected": "Second read (Muse, 2026-11-25): the Knox page cited before does not list 2G or Wi-Fi blocking. Gemini (PRI-GEM-16, 2026-12-02) found Samsung's own support page that lists all seven, including 2G and non-secure Wi-Fi."
 },
 {
  "n": 5,
  "setting": "Enhanced data protection (Samsung Cloud E2EE)",
  "where": "Settings > Security and privacy > More security settings > Enhanced data protection",
  "does": "Applies end-to-end encryption to Samsung Cloud backup data and synced data (call logs, messages, clock, settings, apps) using a 28-character recovery code that Samsung does not store.",
  "default": "not stated",
  "safest": "On (enable both Encrypt backup data and Encrypt synced data)",
  "cost": "Permanent data loss if both your trusted device and 28-character recovery code are lost; older unencrypted backups cannot be restored.",
  "url": "https://www.samsung.com/us/support/answer/ANS10003637/",
  "quote": "The Enhanced data protection feature protects and encrypts your personal information when it's stored in Samsung Cloud. When using Enhanced data protection, a recovery code will be generated. This code can be used to back up and restore your data."
 },
 {
  "n": 6,
  "setting": "Secure Folder",
  "where": "Settings > Security and privacy > More security settings > Secure Folder",
  "does": "Creates a separate, passcode-protected Knox container for sensitive apps, banking apps, photos, and private files that cannot be accessed from the web or a computer.",
  "default": "not stated",
  "safest": "Enabled with a strong separate password/PIN and Reset with Samsung account turned off",
  "cost": "Requires separate authentication to open isolated apps/files; cloud backup is not supported for Secure Folder.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001401/",
  "quote": "With Secure Folder, you can hide your personal data using a special passcode. That way, no one will see anything you don't want them to see."
 },
 {
  "n": 7,
  "setting": "Process data only on device (Galaxy AI)",
  "where": "Settings > Galaxy AI > Process data only on device",
  "does": "Acts as a master switch to disable all cloud-based processing for Galaxy AI features, restricting AI processing strictly to on-device execution.",
  "default": "not stated",
  "safest": "On",
  "cost": "Cloud-dependent Galaxy AI features (such as auto formatting, auto summarizing, auto corrections, and Generative edit image editing) will not work.",
  "url": "https://www.samsung.com/us/support/answer/ANS10000753/",
  "quote": "There is also a \"master switch\" to disable all cloud-based processing for the Galaxy AI features. To find this, navigate to Settings, then tap Galaxy AI, and then tap the switch by Process data only on device."
 },
 {
  "n": 8,
  "setting": "Permission manager",
  "where": "Settings > Security and privacy > Privacy > Permission manager",
  "does": "Audits and restricts which apps can access sensitive data types including Location, Camera, Microphone, Contacts, Call logs, SMS, Files, Calendar, and Health/Body Sensors.",
  "default": "not stated",
  "safest": "Set non-essential apps to Don't allow, Ask every time, or Allow only while using the app",
  "cost": "Apps denied background or sensor permissions will prompt repeatedly or lose features that depend on those permissions.",
  "url": "https://support.google.com/android/answer/9431959?hl=en",
  "quote": "You can check which apps have the same permission setting. For example, you can check which apps have permission to check your calendar."
 },
 {
  "n": 9,
  "setting": "Web & App Activity (Google Account)",
  "where": "Settings > Google > Manage your Google Account > Data & privacy > Web & App Activity",
  "does": "Controls whether Google saves your searches, Maps/app activity, Chrome browsing history, and voice/audio recordings to your Google Account.",
  "default": "not stated",
  "safest": "Off (and uncheck Chrome history and voice and audio activity)",
  "cost": "Less personalized Google Search results, app suggestions, and Assistant recommendations.",
  "url": "https://support.google.com/accounts/answer/54068?hl=en&co=GENIE.Platform%3DAndroid",
  "quote": "Web & App Activity saves your searches and activity from other Google services in your Google Account. You may get more personalized experiences"
 },
 {
  "n": 10,
  "setting": "Timeline (Google Account)",
  "where": "Settings > Google > Manage your Google Account > Data & privacy > Timeline",
  "does": "Automatically saves your precise visits and routes to a map on each signed-in device even when Google apps are not in use.",
  "default": "Off by default",
  "safest": "Off (and disable encrypted cloud backup of Timeline)",
  "cost": "No automatic personal travel history or past-visit log in Google Maps.",
  "url": "https://support.google.com/accounts/answer/14200149?hl=en",
  "quote": "When Timeline is on, even when Google apps aren't in use, your precise device location is regularly saved to your device. Timeline is off by default."
 },
 {
  "n": 11,
  "setting": "Customization Service",
  "where": "Settings > Samsung account > Privacy > Customization Service",
  "does": "Collects and analyzes device info, app usage, contacts, call/text history, calendar, browsing history, and precise geolocation to personalize Samsung services and ads.",
  "default": "not stated",
  "safest": "Off (and delete previously collected data via Samsung Account Privacy Settings)",
  "cost": "Samsung apps and voice services will not provide personalized suggestions or context-aware reminders.",
  "url": "https://www.samsung.com/us/account/customization-service/",
  "quote": "The Customization Service is designed to help understand your interests, preferences, and location, and collects and analyzes information about you in various ways"
 },
 {
  "n": 12,
  "setting": "Private DNS",
  "where": "Settings > Connections > More connection settings > Private DNS",
  "does": "Encrypts DNS queries (DNS-over-TLS) so local network operators and ISPs cannot passively observe or tamper with domain name lookups.",
  "default": "Automatic (uses Private DNS with compatible networks by default)",
  "safest": "Private DNS provider hostname (trusted encrypted DNS resolver) or Automatic",
  "cost": "Captive portals on some public Wi-Fi networks or corporate intranets may fail to resolve until temporarily switched to Automatic or Off.",
  "url": "https://support.google.com/android/answer/9654714?hl=en",
  "quote": "Important: By default, your device uses Private DNS with all networks that can use Private DNS. We recommend keeping Private DNS turned on."
 },
 {
  "n": 13,
  "setting": "Use precise location (per-app Precise vs. Approximate location)",
  "where": "Settings > Location > App location permissions > [App] > Use precise location",
  "does": "Limits an app with location access to your approximate area (~3 square kilometers) instead of exact GPS coordinates.",
  "default": "not stated",
  "safest": "Off for all apps that do not strictly need turn-by-turn navigation or exact coordinates",
  "cost": "Weather, local delivery, or ride-hailing apps may require manual address entry or show less exact local results.",
  "url": "https://support.google.com/android/answer/6179507?hl=en",
  "quote": "Approximate location: The app can tell that your device is in an area about 3 square kilometers. Precise location: The app can tell your device's exact location."
 },
 {
  "n": 14,
  "setting": "Camera access & Microphone access (Privacy controls)",
  "where": "Settings > Security and privacy > Privacy > Privacy controls",
  "does": "Provides system-wide kill switches that immediately block all apps from accessing the camera or microphone.",
  "default": "not stated",
  "safest": "Off when camera or microphone is not actively needed",
  "cost": "Camera, voice calls, video calls, and voice recording will not work until toggled back on.",
  "url": "https://support.google.com/android/answer/9431959?hl=en",
  "quote": "On your device, open the Settings app. Tap Security & privacy and then Privacy and then Privacy controls. Turn off Camera access or Microphone access."
 },
 {
  "n": 15,
  "setting": "Identity Check (Theft protection)",
  "where": "Settings > Google > All services > Theft protection > Identity Check",
  "does": "Strictly enforces biometric authentication (no PIN/password fallback) outside trusted places for sensitive actions like viewing saved passwords, changing screen lock/biometrics, disabling Find Hub, factory reset, or accessing Developer options.",
  "default": "not stated",
  "safest": "On (with trusted places configured)",
  "cost": "You cannot fall back to a PIN or password for protected settings or Google Password Manager autofill when away from trusted places.",
  "url": "https://support.google.com/android/answer/15146908?hl=en",
  "quote": "When you're outside your designated trusted places, any app that asks to \"Verify it's you\" will strictly enforce biometric authentication like fingerprint or face and you can't use a PIN, pattern, or password."
 },
 {
  "n": 16,
  "setting": "Encrypt content in Secure Folder",
  "where": "Settings > Security and privacy > More security settings > Secure Folder > More options > Encrypt",
  "does": "Turns on enhanced encryption for Secure Folder data, stopping all apps and notifications inside Secure Folder until manually decrypted.",
  "default": "not stated",
  "safest": "Encrypt when not actively using Secure Folder apps",
  "cost": "All apps inside Secure Folder stop running and cannot send notifications until you open Secure Folder and tap Decrypt.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001401/",
  "quote": "For added security, you can turn on enhanced encryption in Secure Folder to help keep your data safe from advanced cybersecurity threats."
 },
 {
  "n": 17,
  "setting": "Samsung account Two-step verification (Authenticator app)",
  "where": "Settings > Samsung account > Security and privacy > Two-step verification",
  "does": "Protects Samsung account sign-ins (controlling Samsung Cloud, Samsung Find, and Secure Folder recovery) with an authenticator app and single-use backup codes instead of SMS alone.",
  "default": "Required for Samsung accounts",
  "safest": "Use Authenticator app plus stored single-use Backup codes",
  "cost": "Requires an extra verification step on new sign-ins and careful storage of backup codes.",
  "url": "https://www.samsung.com/us/support/troubleshoot/TSG10001565/",
  "quote": "Samsung accounts now require two-step verification, which adds extra security steps when signing in. This helps make your account more secure, but it does make signing in a little more complicated."
 },
 {
  "n": 18,
  "setting": "Lockdown mode (Show Lockdown option)",
  "where": "Settings > Lock screen and AOD > Secure lock settings > Show Lockdown option",
  "does": "Adds a Power menu button that immediately disables biometric unlocking, hides lock screen notifications, and blocks USB connections until unlocked with PIN/password/pattern.",
  "default": "Enabled by default on One UI 8.5+; must be enabled first on One UI 8.0 and lower",
  "safest": "On (and trigger via Power menu in high-risk situations)",
  "cost": "Biometrics, lock screen notifications, and USB connections remain disabled until you manually enter your PIN, password, or pattern.",
  "url": "https://www.samsung.com/us/support/answer/ANS10013057/",
  "quote": "Lockdown mode is a security feature on Galaxy phones that enhances protection by disabling biometric unlocking, blocking notifications, and preventing USB connections."
 },
 {
  "n": 19,
  "setting": "Lock network and security",
  "where": "Settings > Lock screen and AOD > Secure lock settings > Lock network and security",
  "does": "Prevents anyone from turning off Wi-Fi, mobile data, or security functions from the lock screen while the phone is locked.",
  "default": "not stated",
  "safest": "On",
  "cost": "You must unlock the phone before toggling Airplane mode, Wi-Fi, or mobile data from Quick Settings.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001343/",
  "quote": "Lock network and security: Keep network and mobile data functions locked while your device is locked, making it easier to locate and protect if it's lost or stolen."
 },
 {
  "n": 20,
  "setting": "Google Play Protect (Scan apps with Play Protect)",
  "where": "Settings > Security and privacy > App security > Google Play Protect",
  "does": "Scans apps from Google Play and other sources for malware, warns about unwanted software, sends privacy alerts, and can block unverified apps requesting sensitive permissions.",
  "default": "On by default",
  "safest": "On (consider turning off 'Improve harmful app detection' if you do not want unknown APKs uploaded to Google)",
  "cost": "Google receives metadata about installed apps and network connections for malware checks.",
  "url": "https://support.google.com/android/answer/2812853?hl=en",
  "quote": "Important: Google Play Protect is on by default, but you can turn it off. For security, we recommend that you always keep Google Play Protect on."
 },
 {
  "n": 21,
  "setting": "Install unknown apps",
  "where": "Settings > Security and privacy > More security settings > Install unknown apps",
  "does": "Controls which individual apps (browsers, file managers, messaging apps) are allowed to install APK packages from outside official stores.",
  "default": "not stated",
  "safest": "Off for all apps",
  "cost": "Cannot install third-party APK files downloaded outside the Google Play Store or Galaxy Store.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002544/",
  "quote": "Install unknown apps: This menu lets you install unknown apps if desired. Keep in mind that installing apps from this menu may put your device and data at risk. It is recommended to install apps from the Play Store and Galaxy Store."
 },
 {
  "n": 22,
  "setting": "Developer options",
  "where": "Settings > Developer options",
  "does": "Exposes advanced system debugging tools (such as USB debugging and bootloader/system overrides) intended only for Android app developers.",
  "default": "Hidden / Off by default",
  "safest": "Off (keep hidden)",
  "cost": "No access to ADB debugging, mock locations, or developer-only system tweaks.",
  "url": "https://www.samsung.com/us/support/answer/ANS10003430/",
  "quote": "Because they are advanced settings that most customers don't normally need or use, the Developer options are hidden by default."
 },
 {
  "n": 23,
  "setting": "USB Connection mode (Charge phone only)",
  "where": "Settings > Connections / USB notification > Charging phone only",
  "does": "Restricts a connected USB cable to power delivery only without exposing file transfer, image transfer, MIDI, or USB tethering interfaces.",
  "default": "not stated",
  "safest": "Charging phone only whenever plugged into untrusted ports or computers",
  "cost": "Cannot transfer files/photos or use Android Auto over USB until you manually switch modes.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002546/",
  "quote": "Use this option to charge your phone without turning on any other USB functions."
 },
 {
  "n": 24,
  "setting": "Hide notification content on Lock screen",
  "where": "Settings > Security and privacy > More security settings > Notifications on lock screen",
  "does": "Prevents sensitive notification details (such as 2FA codes, messages, and emails) from appearing on the lock screen to unauthorized viewers.",
  "default": "not stated",
  "safest": "Hide sensitive content or Don't show notifications on lock screen",
  "cost": "You must unlock the phone to read message previews or verification codes.",
  "url": "https://support.google.com/android/answer/15146908?hl=en",
  "quote": "Information from notifications in the lock screen can give unauthorized individuals information they can use to access your data. To prevent this, you can control what notification content is shown on the lock screen."
 },
 {
  "n": 25,
  "setting": "Protect your SIM with a PIN (SIM Lock)",
  "where": "Settings > Security and privacy > More security settings > SIM Lock",
  "does": "Requires a SIM PIN whenever the phone restarts or the SIM card is moved to another device, preventing SIM-swap hijacking of your phone number and SMS 2FA codes.",
  "default": "not stated",
  "safest": "On with a custom non-default SIM PIN",
  "cost": "You must enter the SIM PIN after every reboot; entering the wrong PIN too many times locks the SIM until you enter your carrier PUK code.",
  "url": "https://support.google.com/android/answer/15146908?hl=en",
  "quote": "If your device is lost or stolen, an unauthorized individual can use your SIM card within your device to control your phone number. To prevent your SIM from being used without your authorization, protect your device SIM with a PIN."
 },
 {
  "n": 26,
  "setting": "Secure Wi-Fi & Enhanced privacy protection",
  "where": "Settings > Security and privacy > More security settings > Secure Wi-Fi",
  "does": "Encrypts internet traffic on public/unsecured Wi-Fi networks, blocks tracking apps, and optionally routes traffic through two separate relays so no one can access your IP address.",
  "default": "not stated",
  "safest": "On (enable Auto protect Wi-Fi and Enhanced privacy protection, or use a trusted third-party VPN)",
  "cost": "Requires a Samsung account; free tier is capped (250 MB/month default, or 1024 MB promo) and some apps/websites may block relayed connections.",
  "url": "https://www.samsung.com/us/support/answer/ANS10003645/",
  "quote": "Enhanced privacy protection: Route your internet traffic through two separate relays so no one can access your IP address."
 },
 {
  "n": 27,
  "setting": "Face unlock (Face recognition)",
  "where": "Settings > Security and privacy > Biometrics > Face recognition > Face unlock",
  "does": "Uses the front camera for 2D facial recognition to unlock the device, which Samsung notes is less secure than PIN, Pattern, or Fingerprint.",
  "default": "not stated",
  "safest": "Off (use Fingerprint + strong Password/PIN; if kept on, enable Require open eyes)",
  "cost": "Lose hands-free glance unlocking; must use fingerprint sensor or PIN/password.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002519/",
  "quote": "Face recognition is less secure than Pattern, PIN, Iris, or Fingerprint. Keep in mind your device can be unlocked by someone that looks similar to you (such as a twin)."
 },
 {
  "n": 28,
  "setting": "Theft Detection Lock",
  "where": "Settings > Google > All services > Theft protection > Theft Detection Lock",
  "does": "Uses on-device AI, motion sensors, Wi-Fi, and Bluetooth to detect snatch-and-run theft while the phone is unlocked and immediately locks the screen.",
  "default": "not stated",
  "safest": "On",
  "cost": "Occasional false-positive screen locks during sudden movement, requiring you to re-unlock.",
  "url": "https://support.google.com/android/answer/15146908?hl=en",
  "quote": "If Theft Detection Lock detects your device is taken from you, it automatically locks your device's screen to protect its content."
 },
 {
  "n": 29,
  "setting": "Offline Device Lock",
  "where": "Settings > Google > All services > Theft protection > Offline Device Lock",
  "does": "Automatically locks an unlocked phone shortly after it loses internet connectivity, thwarting thieves who disable data/Wi-Fi to block remote tracking or wiping.",
  "default": "not stated",
  "safest": "On",
  "cost": "Screen may automatically lock if you intentionally use the phone unlocked without internet access (up to twice per 24 hours).",
  "url": "https://support.google.com/android/answer/15146908?hl=en",
  "quote": "After your device goes offline, Offline Device Lock automatically locks your device screen. For example, if someone steals your phone and turns off the internet, it prevents you from finding it with Find Hub."
 },
 {
  "n": 30,
  "setting": "Auto factory reset",
  "where": "Settings > Lock screen and AOD > Secure lock settings > Auto factory reset",
  "does": "Automatically wipes all data, files, and downloaded apps by performing a factory reset after 20 incorrect screen-unlock attempts.",
  "default": "not stated",
  "safest": "On (provided you maintain encrypted backups)",
  "cost": "Risk of accidental data wipe if a child or pocket presses trigger 20 failed unlock attempts.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001343/",
  "quote": "Auto factory reset: After 20 incorrect attempts to unlock your device, it will be reset to factory default settings, and all data will be erased, including files and downloaded apps."
 },
 {
  "n": 31,
  "setting": "Extend Unlock (On-body detection, Trusted places, Trusted devices)",
  "where": "Settings > Lock screen and AOD > Extend Unlock",
  "does": "Keeps your phone unlocked for up to 4 hours while in motion, near a trusted location, or connected to a trusted Bluetooth device.",
  "default": "not stated",
  "safest": "Off (disable On-body detection, Trusted places, and Trusted devices)",
  "cost": "You must authenticate every time you wake your phone, even at home or while connected to your watch/car.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001343/",
  "quote": "The Extend Unlock feature keeps your device unlocked by recognizing different signals, such as your home's wireless router, your car's Bluetooth system, or your Galaxy watch. This way, you won't need to enter your PIN, password, or other credentials."
 },
 {
  "n": 32,
  "setting": "Google Location Accuracy (Improve Location Accuracy)",
  "where": "Settings > Location > Location services > Location Accuracy",
  "does": "Uses Wi-Fi access points, cell towers, GPS, and sensors to estimate location and periodically collects nearby wireless signal/sensor data for Google's crowdsourced location database.",
  "default": "not stated",
  "safest": "Off (uses GPS and device sensors only)",
  "cost": "Slower GPS lock and reduced indoor location accuracy for Maps and finding a lost device.",
  "url": "https://support.google.com/android/answer/3467281?hl=en",
  "quote": "When Location Accuracy is on, Google periodically collects information about sensors and wireless signals near you to contribute to crowdsourced wireless signal locations"
 },
 {
  "n": 33,
  "setting": "Wi-Fi scanning (Location services)",
  "where": "Settings > Location > Location services > Wi-Fi scanning",
  "does": "Lets apps and services scan for nearby Wi-Fi networks at any time to refine device location.",
  "default": "not stated",
  "safest": "Off",
  "cost": "Indoor location estimates rely on GPS/cellular only and may be less precise.",
  "url": "https://support.google.com/android/answer/3467281?hl=en",
  "quote": "To help apps get better location info, you can let your device scan for nearby Wi-Fi access points or Bluetooth devices."
 },
 {
  "n": 34,
  "setting": "Bluetooth scanning (Location services)",
  "where": "Settings > Location > Location services > Bluetooth scanning",
  "does": "Lets apps and services scan for nearby Bluetooth devices and beacons for location estimation.",
  "default": "not stated",
  "safest": "Off",
  "cost": "Bluetooth beacon-based indoor positioning and proximity features will be less accurate.",
  "url": "https://support.google.com/android/answer/3467281?hl=en",
  "quote": "Open Settings . Tap Location and then Location Services. Turn Wi-Fi scanning or Bluetooth scanning on or off."
 },
 {
  "n": 35,
  "setting": "Advertisement Using Customization Service",
  "where": "Settings > Samsung account > My profile > Manage Samsung Account Settings > Advertisement Using Customization Service",
  "does": "Uses data collected across apps, websites, and devices to deliver interest-based advertising and direct marketing communications from Samsung and third parties.",
  "default": "not stated",
  "safest": "Off",
  "cost": "Ads you still see in Samsung services will be generic rather than tailored to your activity.",
  "url": "https://www.samsung.com/us/account/customization-service/",
  "quote": "You may opt out of the Customization Service's use of this information for customized Ads via the My profile > Manage Samsung Account Settings menu in your Samsung Account, by turning off “Advertisement Using Customization Service.”"
 },
 {
  "n": 36,
  "setting": "Ads privacy (Ad topics, App-suggested ads, Ad measurement)",
  "where": "Settings > Google > All services > Ads > Ads privacy",
  "does": "Infers ad topics from apps you use, lets apps store ad suggestions on-device for other apps, and shares ad-performance measurement data among apps and sites.",
  "default": "not stated",
  "safest": "Off for all three toggles (Ad topics, App-suggested ads, and Ad measurement)",
  "cost": "In-app ads will not be personalized using Android's on-device ad privacy APIs.",
  "url": "https://support.google.com/android/answer/13720755?hl=en",
  "quote": "Android notes topics of interest based on apps you use. Apps can also store info with Android about your interests. An app you use later can ask for your ad topics or ads suggested by apps you've used previously to show you more relevant ads."
 },
 {
  "n": 37,
  "setting": "Advertising ID (Google Ads)",
  "where": "Settings > Security and privacy > More privacy settings > Ads",
  "does": "Provides a resettable/deletable device advertising identifier that apps can use to track and profile ad interactions across apps.",
  "default": "not stated",
  "safest": "Delete advertising ID (disable apps from using your ID)",
  "cost": "Apps can no longer use your Android Advertising ID for cross-app ad personalization.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002544/",
  "quote": "Ads: Reset your advertising ID or disable apps from using your ID."
 },
 {
  "n": 38,
  "setting": "Send diagnostic data (Samsung)",
  "where": "Settings > Security and privacy > More privacy settings > Send diagnostic data",
  "does": "Sends device diagnostic and telemetry information to Samsung to help improve its services.",
  "default": "not stated",
  "safest": "Off",
  "cost": "Samsung receives less automated crash/diagnostic telemetry from your device.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002544/",
  "quote": "Send diagnostic data: Allow Samsung to collect diagnostic data from your device to improve its services."
 },
 {
  "n": 39,
  "setting": "Usage & diagnostics (Google)",
  "where": "Settings > Google > More > Usage & diagnostics",
  "does": "Sends telemetry such as battery level, app usage frequency, and mobile/Wi-Fi/Bluetooth network quality and duration to Google.",
  "default": "not stated",
  "safest": "Off",
  "cost": "Google does not receive your device's automated usage/crash telemetry; OS updates and essential services still work normally.",
  "url": "https://support.google.com/android/answer/6078260?hl=en",
  "quote": "If you turn on usage and diagnostics, your device sends info to Google about what's working and not working."
 },
 {
  "n": 40,
  "setting": "Encrypt offline location (Samsung Find)",
  "where": "Settings > Samsung account > Samsung Find > More options > Settings > Encrypt offline location",
  "does": "Encrypts your device's offline location reports stored for Samsung Find and protects them behind a PIN.",
  "default": "not stated",
  "safest": "On (if using Offline finding)",
  "cost": "You must remember and enter your chosen PIN to view your device's encrypted offline location.",
  "url": "https://www.samsung.com/us/support/answer/ANS10003601/",
  "quote": "Encrypt offline location: Encrypt the offline location of your devices. You will need to set and use a PIN to view locations."
 },
 {
  "n": 41,
  "setting": "Allow devices to be found / Offline finding (Samsung Find)",
  "where": "Settings > Samsung account > Samsung Find > More options > Settings > Allow devices to be found",
  "does": "Controls whether your phone can be located via Samsung Find and whether it broadcasts an offline beacon for nearby Galaxy devices to relay its location.",
  "default": "not stated",
  "safest": "Off (for maximum location privacy) or On with Encrypt offline location enabled (for theft recovery)",
  "cost": "Disabling Offline finding prevents locating the phone via nearby Galaxy devices when it is offline or powered off.",
  "url": "https://www.samsung.com/us/support/answer/ANS10003601/",
  "quote": "Allow devices to be found: Choose which devices can be found with Samsung Find. You can also enable or disable Offline finding."
 },
 {
  "n": 42,
  "setting": "Permissions used in last 24 hours (Security and privacy dashboard)",
  "where": "Settings > Security and privacy > Privacy > Permissions used in last 24 hours",
  "does": "Displays a consolidated privacy dashboard timeline of every app that accessed Location, Camera, Microphone, and other permissions in the past 24 hours.",
  "default": "not stated",
  "safest": "Review regularly and revoke unexpected background accesses",
  "cost": "Requires periodic manual review; no feature loss.",
  "url": "https://docs.samsungknox.com/admin/fundamentals/whitepaper/samsung-knox-mobile-security/service-security/security-privacy-dashboard/",
  "quote": "Permissions used in last 24 hours: Provides insight into which applications have accessed permissions in the last 24 hours. Also provides a list of every application and the permissions they have."
 },
 {
  "n": 43,
  "setting": "Pause app activity if unused (Auto-revoke permissions)",
  "where": "Settings > Apps > [App] > Pause app activity if unused",
  "does": "Automatically removes granted permissions and pauses activity for apps you have not used recently.",
  "default": "not stated",
  "safest": "On for all non-essential apps",
  "cost": "Rarely used apps will stop sending notifications and will ask for permissions again the next time you open them.",
  "url": "https://support.google.com/android/answer/9431959?hl=en",
  "quote": "Under \"Unused app settings,\" turn on Pause app activity if unused."
 },
 {
  "n": 44,
  "setting": "Auto lock Secure Folder & Hide from Apps screen",
  "where": "Settings > Security and privacy > More security settings > Secure Folder",
  "does": "Automatically locks Secure Folder when the screen turns off and hides the Secure Folder icon from the Apps screen.",
  "default": "Auto lock default is 'When screen turns off' (One UI 8+); icon visibility not stated",
  "safest": "Auto lock 'When screen turns off' (or immediate) and 'Add Secure Folder to Apps screen' Off",
  "cost": "Extra steps to open Secure Folder from Settings or Quick Settings and frequent re-authentication.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001401/",
  "quote": "Starting from Android 16 with One UI 8, the 'Each time I leave an app' option has been removed. The default setting is now 'When screen turns off'."
 },
 {
  "n": 45,
  "setting": "Leave Bixby & Disable Voice wake-up",
  "where": "Settings > Advanced features > Bixby > Leave Bixby",
  "does": "Removes your Bixby account and erases stored Bixby voice data/recordings while stopping always-listening wake-word detection (and you can remap the Side button to the Power off menu).",
  "default": "not stated",
  "safest": "Leave Bixby (and turn off Voice wake-up; remap Side button to Power off menu)",
  "cost": "Cannot use Bixby voice commands; re-registering Bixby later may take up to one week.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002630/",
  "quote": "While you can't uninstall Bixby entirely, you can remove your Bixby account and data from your phone. Once this is done, you'll need to set up Bixby again if you want to use it."
 },
 {
  "n": 46,
  "setting": "Samsung Keyboard Predictive text & Erase personalized predictions",
  "where": "Settings > General management > Samsung Keyboard settings > Predictive text (and Reset to default settings > Erase personalized predictions)",
  "does": "Learns and stores your frequently typed words and phrases to suggest personalized predictions above the keyboard.",
  "default": "not stated",
  "safest": "Turn off Predictive text and tap Erase personalized predictions",
  "cost": "No personalized word suggestions or next-word predictions while typing.",
  "url": "https://www.samsung.com/us/support/answer/ANS10013525/",
  "quote": "As you use predictive texting, it will learn your most used words and phrases and prioritize them in the predictive text bar. You can clear everything that predictive texting has learned through the Smart typing settings."
 },
 {
  "n": 47,
  "setting": "Offline voice input (Samsung Keyboard)",
  "where": "Settings > General management > Samsung Keyboard settings > Voice input",
  "does": "Downloads offline language packs so Samsung voice input processes dictated speech locally instead of relying on cloud speech servers.",
  "default": "not stated",
  "safest": "Install offline language pack and enable Offline voice input (or disable Voice input entirely)",
  "cost": "Uses local storage for downloaded language packs and may have slightly narrower vocabulary than online dictation.",
  "url": "https://www.samsung.com/us/support/answer/ANS10001592/",
  "quote": "Select a language in the Offline voice input section, or tap Install offline language pack to download a new language."
 },
 {
  "n": 48,
  "setting": "Allow WEP networks & Detect suspicious networks (Wi-Fi)",
  "where": "Settings > Connections > Wi-Fi > More options > Advanced settings (and Intelligent Wi-Fi)",
  "does": "Controls whether the phone can connect to outdated, insecure WEP Wi-Fi networks and alerts you when suspicious activity is detected on your current Wi-Fi network.",
  "default": "not stated",
  "safest": "Allow WEP networks Off; Detect suspicious networks On",
  "cost": "Cannot join legacy WEP Wi-Fi routers.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002546/",
  "quote": "Allow WEP networks: Allow connection with older Wi-Fi networks that use this outdated security protocol."
 },
 {
  "n": 49,
  "setting": "Randomized MAC address (Wi-Fi)",
  "where": "Settings > Connections > Wi-Fi > [Network] > Settings > Randomized MAC address",
  "does": "Uses a randomized per-network Wi-Fi MAC address instead of your phone's permanent hardware MAC address to prevent cross-network device tracking.",
  "default": "not stated",
  "safest": "Randomized MAC address enabled for all Wi-Fi networks",
  "cost": "Router-level MAC filtering, static DHCP leases, or parental controls tied to your hardware MAC address may need to be updated.",
  "url": "https://support.google.com/android/answer/9654714?hl=en",
  "quote": "Next to your network, tap Settings . Scroll down to \"Randomized MAC address.\" Tip: If you're setting up parental controls for your network, include both MAC addresses."
 },
 {
  "n": 50,
  "setting": "Nearby device scanning",
  "where": "Settings > Connections > More connection settings > Nearby device scanning",
  "does": "Continuously scans in the background for nearby Bluetooth/smart devices and notifies you when available devices are detected to connect.",
  "default": "not stated",
  "safest": "Off",
  "cost": "No automatic pop-up prompts to pair nearby Galaxy Buds, watches, or accessories; you must pair manually in Bluetooth settings.",
  "url": "https://www.samsung.com/us/support/answer/ANS10002546/",
  "quote": "Nearby device scanning: Easily set up connections to other available devices by turning on Nearby device scanning. This feature sends you a notification when there are available devices to connect to."
 }
];
  PK_REFS({
    id: "v-s24-ref",
    title: "Galaxy S24 Ultra Deep Hardening Guide (50 settings)",
    intro: "Menu-by-menu One UI / Android security, telemetry, lock-screen, and network hardening settings with trade-offs.",
    rows: ROWS,
    head: function (r) { return r.setting; },
    sub: function (r) { return r.safest ? "Target: " + r.safest : r.where; },
    fields: [["where", "Menu path"], ["does", "Protection"], ["default", "Factory default"], ["cost", "Trade-off"]]
  });

  /* Stateful S24 Ultra 50-Setting Hardening Score & Tri-Bureau Credit Freeze / 48h Thaw Tracker */
  function mountPrivacyShield() {
    var app = document.getElementById("app");
    if (!app || document.getElementById("v-shield-v2")) return;
    var S24_KEY = "prometheus.privacy.s24DoneV1";
    window.PRIVACY_PHONE_ROWS = ROWS;   /* the room names where a setting is from these */
    var FRZ_KEY = "prometheus.privacy.freezesV1";
    function rd(k, fb) { try { return JSON.parse(localStorage.getItem(k) || "null") || fb; } catch (_) { return fb; } }
    function wr(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }

    var sec = document.createElement("section");
    sec.id = "v-shield-v2";
    sec.className = "glass";
    sec.style.marginTop = "14px";
    app.appendChild(sec);

    function render() {
      var doneMap = rd(S24_KEY, {});
      /* Honesty rule: absence is "not recorded", never an invented freeze.
         Only a state the user explicitly recorded under FRZ_KEY may render as
         FROZEN/THAWED; anything missing or unrecognised reads as unknown.
         Rendering writes nothing, so stored records are preserved as-is. */
      var freezes = rd(FRZ_KEY, {});
      if (!freezes || typeof freezes !== "object" || Array.isArray(freezes)) freezes = {};
      function stateOf(b) {
        var s = freezes[b] && freezes[b].state;
        return (s === "frozen" || s === "thawed" || s === "unfrozen") ? s : "unknown";
      }
      var doneCount = ROWS.filter(function (r) { return !!doneMap[r.n]; }).length;
      var pct = Math.round((doneCount / ROWS.length) * 100);
      sec.innerHTML = '<h2>Credit freezes, and fifty phone settings</h2>' +
        '<p class="stat-s">This page can’t see your credit files. It shows only what you tell it, so a bureau you haven’t recorded reads “not recorded”, never frozen. When you record that you lifted a freeze, a reminder to freeze it again goes on your calendar for two days later.</p>' +
        '<div style="display:grid;gap:6px;margin:8px 0 12px">' +
        ["Equifax", "Experian", "TransUnion"].map(function (b) {
          var st = freezes[b] || {};
          var state = stateOf(b);
          var label = state === "frozen" ? "Security Freeze Active (as recorded here)"
            : state === "thawed" ? "Temporarily Thawed (refreeze by " + (st.due || "48h") + ")"
            : state === "unfrozen" ? "Recorded not frozen"
            : "Freeze status not recorded";
          var pill = state === "frozen" ? '<span class="pill">FROZEN</span>'
            : state === "thawed" ? '<span class="pill over">THAWED — CLICK TO REFREEZE</span>'
            : state === "unfrozen" ? '<span class="pill st-open">NOT FROZEN — TAP TO RECORD FROZEN</span>'
            : '<span class="pill st-sent">NOT RECORDED — TAP TO RECORD FROZEN</span>';
          var extra = state === "unknown"
            ? '<button type="button" class="btn quiet small" data-frz-unfrozen="' + b + '"><span class="pill st-open">RECORD NOT FROZEN</span></button>'
            : '<button type="button" class="btn quiet small" data-frz-clear="' + b + '"><span class="pill st-sent">CLEAR RECORD</span></button>';
          return '<div class="kv"><span><b>' + b + '</b> · ' + label + '</span>' +
            '<span style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end">' +
            '<button type="button" class="btn quiet small" data-frz="' + b + '">' + pill + '</button>' + extra + '</span></div>';
        }).join("") +
        '</div>' +
        '<details><summary><b>Fifty phone settings, ' + doneCount + ' marked</b></summary>' +
          '<div style="margin-top:8px;display:grid;gap:6px">' +
          ROWS.map(function (r) {
            return '<label class="check"><input type="checkbox" data-s24="' + r.n + '" ' + (doneMap[r.n] ? "checked" : "") + '> <b>#' + r.n + ' ' + r.setting + '</b> — <span class="stat-s">Target: ' + (r.safest || "Verify") + '</span></label>';
          }).join("") +
          '</div></details>';

      function record(b, next) {
        /* Explicit user recording only. Other bureaus and any extra stored
           fields on this bureau are carried through untouched. */
        var entry = Object.assign({}, (freezes[b] && typeof freezes[b] === "object") ? freezes[b] : {}, { state: next });
        if (next === "thawed") {
          entry.due = new Date(Date.now() + 2 * 864e5).toISOString().slice(0, 10);
          if (window.PB && PB.deadlines) PB.deadlines.publish({ title: "Privacy: Refreeze " + b + " credit file", date: entry.due, source: "privacy", kind: "security", ref: "frz-" + b });
        } else {
          delete entry.due;
          if (window.PB && PB.deadlines) PB.deadlines.unpublish("privacy", "frz-" + b);
        }
        freezes[b] = entry;
        wr(FRZ_KEY, freezes);
        render();
      }
      sec.querySelectorAll("[data-frz]").forEach(function (btn) {
        btn.onclick = function () {
          var b = btn.getAttribute("data-frz");
          /* unknown/unfrozen -> record frozen; frozen -> record thaw;
             thawed -> record refreeze. No transition invents a prior state. */
          record(b, stateOf(b) === "frozen" ? "thawed" : "frozen");
        };
      });
      sec.querySelectorAll("[data-frz-unfrozen]").forEach(function (btn) {
        btn.onclick = function () { record(btn.getAttribute("data-frz-unfrozen"), "unfrozen"); };
      });
      sec.querySelectorAll("[data-frz-clear]").forEach(function (btn) {
        /* Back to honest absence — e.g. a "frozen" value the old default
           persisted on an unrelated click. Stored as explicit unknown. */
        btn.onclick = function () { record(btn.getAttribute("data-frz-clear"), "unknown"); };
      });
      sec.querySelectorAll("[data-s24]").forEach(function (cb) {
        cb.onchange = function () {
          doneMap[cb.getAttribute("data-s24")] = cb.checked;
          wr(S24_KEY, doneMap);
          render();
        };
      });
    }
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountPrivacyShield);
  else setTimeout(mountPrivacyShield, 0);
})();
