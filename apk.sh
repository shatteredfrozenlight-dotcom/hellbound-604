#!/bin/bash
# Packs dist/index.html into a signed Hellbound604.apk. Run "npm run build" first, or use "npm run apk".
# Ubuntu/Debian: apt install aapt apksigner zipalign dalvik-exchange libandroid-23-java default-jdk-headless
set -e
cd "$(dirname "$0")/android"
[ -f ../dist/index.html ] || { echo 'dist/index.html is missing. Run "npm run build" first.'; exit 1; }
J=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
[ -f "$J" ] || { echo "android.jar not found at $J. Set ANDROID_JAR to its path."; exit 1; }
# Signing key: KEYSTORE and KEY_PASS, or a local test key made on the first run. Neither is committed.
KS=${KEYSTORE:-$PWD/key.jks}; export KEY_PASS=${KEY_PASS:-hellbound}
rm -rf out; mkdir -p out/cls assets; cp ../dist/index.html ../dist/film.webm assets/
# the SDK jar in Ubuntu predates this Android 8 class, so compile against a stub; the real one is on the phone
mkdir -p out/stub/android/webkit out/stubc
echo 'package android.webkit; public abstract class RenderProcessGoneDetail { public abstract boolean didCrash(); }' > out/stub/android/webkit/RenderProcessGoneDetail.java
javac -nowarn --release 8 -d out/stubc out/stub/android/webkit/*.java
javac -nowarn --release 8 -cp "$J:out/stubc" -d out/cls java/ca/hellbound604/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=out/classes.dex out/cls
aapt package -f -0 webm -M AndroidManifest.xml -S res -A assets -I "$J" -F out/u.apk
(cd out && aapt add u.apk classes.dex >/dev/null)
zipalign -f 4 out/u.apk out/a.apk
[ -f "$KS" ] || keytool -genkeypair -keystore "$KS" -storepass:env KEY_PASS -keypass:env KEY_PASS -alias hb -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Hellbound 604"
apksigner sign --ks "$KS" --ks-pass env:KEY_PASS --min-sdk-version 26 --out ../Hellbound604.apk out/a.apk
apksigner verify --min-sdk-version 26 ../Hellbound604.apk
echo "Built Hellbound604.apk"
