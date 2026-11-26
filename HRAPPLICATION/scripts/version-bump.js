const fs = require('fs');
const path = require('path');

const appJsonPath = path.join(__dirname, '..', 'app.json');
const pkgJsonPath = path.join(__dirname, '..', 'package.json');
const buildGradlePath = path.join(__dirname, '..', 'android', 'app', 'build.gradle');

const appJson = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, 'utf8'));

const current = appJson.expo.version;
const parts = current.split('.').map(Number);
parts[2] += 1;
const next = parts.join('.');

// bump version
appJson.expo.version = next;
pkgJson.version = next;

// bump android versionCode
const currentCode = appJson.expo.android.versionCode || 1;
const nextCode = currentCode + 1;
appJson.expo.android.versionCode = nextCode;

// bump ios buildNumber
const currentBuild = parseInt(appJson.expo.ios.buildNumber || '1', 10);
appJson.expo.ios.buildNumber = String(currentBuild + 1);

// bump build.gradle versionCode and versionName
let gradle = fs.readFileSync(buildGradlePath, 'utf8');
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${nextCode}`);
gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${next}"`);

fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n');
fs.writeFileSync(pkgJsonPath, JSON.stringify(pkgJson, null, 2) + '\n');
fs.writeFileSync(buildGradlePath, gradle);

console.log(`✓ Version:             ${current} → ${next}`);
console.log(`✓ Android versionCode: ${currentCode} → ${nextCode}`);
console.log(`✓ iOS buildNumber:     ${currentBuild} → ${currentBuild + 1}`);
console.log(`✓ build.gradle:        updated`);
