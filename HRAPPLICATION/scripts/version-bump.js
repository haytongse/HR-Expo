const fs = require('fs');
const path = require('path');

const appJsonPath = path.join(__dirname, '..', 'app.json');
const pkgJsonPath = path.join(__dirname, '..', 'package.json');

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
appJson.expo.android.versionCode = currentCode + 1;

// bump ios buildNumber
const currentBuild = parseInt(appJson.expo.ios.buildNumber || '1', 10);
appJson.expo.ios.buildNumber = String(currentBuild + 1);

fs.writeFileSync(appJsonPath, JSON.stringify(appJson, null, 2) + '\n');
fs.writeFileSync(pkgJsonPath, JSON.stringify(pkgJson, null, 2) + '\n');

console.log(`✓ Version:          ${current} → ${next}`);
console.log(`✓ Android versionCode: ${currentCode} → ${currentCode + 1}`);
console.log(`✓ iOS buildNumber:     ${currentBuild} → ${currentBuild + 1}`);
