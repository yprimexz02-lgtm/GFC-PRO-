const fs = require('fs');
const path = require('path');

const SOURCE_DIR = path.join(__dirname, 'native_src');
const ANDROID_MAIN = path.join(__dirname, 'android/app/src/main');
const JAVA_PKG_DIR = path.join(ANDROID_MAIN, 'java/com/gfcpro/driver'); // Package path

console.log("🛠️ Starting Native Module Installation...");

if (!fs.existsSync(ANDROID_MAIN)) {
    console.error("❌ ERROR: 'android' folder not found. Please run 'npx expo prebuild' first.");
    process.exit(1);
}

// 1. Create Package Directory
if (!fs.existsSync(JAVA_PKG_DIR)) {
    console.log("📂 Creating Java Package Directory...");
    fs.mkdirSync(JAVA_PKG_DIR, { recursive: true });
}

// 2. Copy Files
const files = ['AutoPilotService.kt', 'AutoPilotModule.java', 'AutoPilotPackage.java'];
files.forEach(file => {
    const src = path.join(SOURCE_DIR, file);
    const dest = path.join(JAVA_PKG_DIR, file);
    // Fix Package Name in content if it was different in source (It was com.gfcpro.autopilot or accessibility)
    // We unify everything to 'com.gfcpro.driver' for simplicity in this generated project
    let content = fs.readFileSync(src, 'utf8');

    // Replace package declarations
    content = content.replace(/package com\.gfcpro\..*/g, 'package com.gfcpro.driver');

    // Fix imports between them
    content = content.replace(/import com\.gfcpro\.autopilot\.AutoPilotModule/g, 'import com.gfcpro.driver.AutoPilotModule');
    content = content.replace(/import com\.gfcpro\.accessibility\.AutoPilotService/g, 'import com.gfcpro.driver.AutoPilotService');

    fs.writeFileSync(dest, content);
    console.log(`✅ Copied & Patched: ${file}`);
});

// 3. Update MainApplication.kt/.java to add Package
const mainAppPathKt = path.join(ANDROID_MAIN, 'java/com/gfcpro/driver/MainApplication.kt');
const mainAppPathJava = path.join(ANDROID_MAIN, 'java/com/gfcpro/driver/MainApplication.java');
let mainAppPath = fs.existsSync(mainAppPathKt) ? mainAppPathKt : (fs.existsSync(mainAppPathJava) ? mainAppPathJava : null);

if (mainAppPath) {
    let mainContent = fs.readFileSync(mainAppPath, 'utf8');
    if (!mainContent.includes('new AutoPilotPackage()') && !mainContent.includes('AutoPilotPackage()')) {
        console.log("🔧 Patching MainApplication...");
        // This is tricky with Regex, simple instruction to user might be better, but let's try
        // React Native < 0.73 uses getPackages(), newer uses PackageList
        // We will just Log a warning for manual step if simpler
        console.warn("⚠️ IMPORTANT: Open 'android/app/src/main/java/com/gfcpro/driver/MainApplication.kt' and add 'packages.add(new AutoPilotPackage())' or 'packages.add(AutoPilotPackage())' manually to the getPackages() method.");
    }
}

// 4. Update AndroidManifest.xml
const manifestPath = path.join(ANDROID_MAIN, 'AndroidManifest.xml');
let manifest = fs.readFileSync(manifestPath, 'utf8');

if (!manifest.includes('AutoPilotService')) {
    console.log("🔧 Patching AndroidManifest.xml...");
    const serviceEntry = `
        <service
            android:name=".AutoPilotService"
            android:permission="android.permission.BIND_ACCESSIBILITY_SERVICE"
            android:exported="true">
            <intent-filter>
                <action android:name="android.accessibilityservice.AccessibilityService" />
            </intent-filter>
            <meta-data
                android:name="android.accessibilityservice"
                android:resource="@xml/accessibility_service_config" />
        </service>
    `;
    // Insert before </application>
    manifest = manifest.replace('</application>', `${serviceEntry}\n    </application>`);
    fs.writeFileSync(manifestPath, manifest);
}

// 5. Create accessibility_service_config.xml
const resXmlDir = path.join(ANDROID_MAIN, 'res/xml');
if (!fs.existsSync(resXmlDir)) fs.mkdirSync(resXmlDir, { recursive: true });

const xmlConfig = `<?xml version="1.0" encoding="utf-8"?>
<accessibility-service xmlns:android="http://schemas.android.com/apk/res/android"
    android:accessibilityEventTypes="typeWindowContentChanged|typeWindowStateChanged"
    android:accessibilityFeedbackType="feedbackAllMask"
    android:accessibilityFlags="flagDefault|flagIncludeNotImportantViews|flagReportViewIds|flagRequestTouchExplorationMode|flagRetrieveInteractiveWindows"
    android:canRetrieveWindowContent="true"
    android:canRequestTouchExplorationMode="true" 
    android:canPerformGestures="true"
    android:description="@string/accessibility_service_description"
    android:notificationTimeout="100" />`;

fs.writeFileSync(path.join(resXmlDir, 'accessibility_service_config.xml'), xmlConfig);
console.log("✅ Created accessibility config XML");

console.log("🎉 Native Setup Complete! Now run 'npx expo run:android'");
