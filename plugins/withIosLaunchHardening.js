// Hardens iOS cold launch for Surefit:
// 1. RNFirebase 23.8.8 looks for factory.startReactNative() / self.moduleName in
//    AppDelegate.swift. Expo SDK 58 starts React Native from SceneDelegate, so the
//    plugin logs "Skipping Firebase addition" and never calls FirebaseApp.configure().
// 2. Firebase + Google Mobile Ads need static-framework flags when use_frameworks is on.
const fs = require("fs");
const path = require("path");
const { withFinalizedMod } = require("@expo/config-plugins");

const FIREBASE_GUARD = `    // Surefit: configure Firebase only when a readable GoogleService-Info.plist is in the bundle.
    if FirebaseApp.app() == nil,
       let plistPath = Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist"),
       let options = FirebaseOptions(contentsOfFile: plistPath) {
      FirebaseApp.configure(options: options)
    }`;

function ensureFirebaseImport(contents) {
  if (contents.includes("import FirebaseCore")) return contents;
  if (contents.includes("import Expo")) {
    return contents.replace("import Expo", "import Expo\nimport FirebaseCore");
  }
  return `import FirebaseCore\n${contents}`;
}

function ensureFirebaseConfigure(contents) {
  if (contents.includes("FirebaseApp.configure")) {
    // Replace an unguarded configure() left by older plugins / templates.
    return contents.replace(
      /^[ \t]*FirebaseApp\.configure\(\)[ \t]*$/m,
      FIREBASE_GUARD
    );
  }
  const marker = "didFinishLaunchingWithOptions launchOptions:";
  const idx = contents.indexOf(marker);
  if (idx === -1) return contents;
  const brace = contents.indexOf("{", idx);
  if (brace === -1) return contents;
  return `${contents.slice(0, brace + 1)}\n${FIREBASE_GUARD}${contents.slice(brace + 1)}`;
}

function patchAppDelegate(projectRoot) {
  const appDelegate = path.join(
    projectRoot,
    "ios",
    "SurefitAiWorkoutCoach",
    "AppDelegate.swift"
  );
  const fallback = findAppDelegate(path.join(projectRoot, "ios"));
  const file = fs.existsSync(appDelegate) ? appDelegate : fallback;
  if (!file) return;
  const src = fs.readFileSync(file, "utf8");
  const next = ensureFirebaseConfigure(ensureFirebaseImport(src));
  if (next !== src) fs.writeFileSync(file, next);
}

function findAppDelegate(iosDir) {
  if (!fs.existsSync(iosDir)) return null;
  for (const dir of fs.readdirSync(iosDir, { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const candidate = path.join(iosDir, dir.name, "AppDelegate.swift");
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function patchPodfile(projectRoot) {
  const podfile = path.join(projectRoot, "ios", "Podfile");
  if (!fs.existsSync(podfile)) return;
  let src = fs.readFileSync(podfile, "utf8");
  const flags = [];
  if (!src.includes("$RNFirebaseAsStaticFramework")) {
    flags.push("$RNFirebaseAsStaticFramework = true");
  }
  if (!src.includes("$RNGoogleMobileAdsAsStaticFramework")) {
    flags.push("$RNGoogleMobileAdsAsStaticFramework = true");
  }
  if (!flags.length) return;
  src = `${flags.join("\n")}\n${src}`;
  fs.writeFileSync(podfile, src);
}

function patchAppDelegateSource(contents) {
  return ensureFirebaseConfigure(ensureFirebaseImport(contents));
}

module.exports = function withIosLaunchHardening(config) {
  return withFinalizedMod(config, [
    "ios",
    async (c) => {
      const root = c.modRequest.projectRoot;
      patchAppDelegate(root);
      patchPodfile(root);
      return c;
    },
  ]);
};

module.exports.patchAppDelegateSource = patchAppDelegateSource;
module.exports.FIREBASE_GUARD = FIREBASE_GUARD;
