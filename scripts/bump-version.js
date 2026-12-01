#!/usr/bin/env node
/**
 * Atomically bumps the app version across all four versioned targets:
 *   - package.json (version)
 *   - src/constants/app.constants.ts (APP_VERSION)
 *   - android/app/build.gradle (versionName, versionCode + 1)
 *   - ios/partner.xcodeproj/project.pbxproj (MARKETING_VERSION, CURRENT_PROJECT_VERSION + 1)
 *
 * Usage:
 *   npm run version:bump -- patch
 *   npm run version:bump -- minor
 *   npm run version:bump -- major
 *   npm run version:bump -- 1.2.0
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

const arg = process.argv[2];
if (!arg) {
  console.error('Usage: npm run version:bump -- <major|minor|patch|X.Y.Z>');
  process.exit(1);
}

const pkgPath = path.join(ROOT, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const currentMatch = SEMVER_RE.exec(pkg.version);
if (!currentMatch) {
  console.error(`Current package.json version "${pkg.version}" is not valid X.Y.Z semver.`);
  process.exit(1);
}

let [major, minor, patch] = currentMatch.slice(1).map(Number);
let nextVersion;

if (arg === 'major') {
  nextVersion = `${major + 1}.0.0`;
} else if (arg === 'minor') {
  nextVersion = `${major}.${minor + 1}.0`;
} else if (arg === 'patch') {
  nextVersion = `${major}.${minor}.${patch + 1}`;
} else if (SEMVER_RE.test(arg)) {
  nextVersion = arg;
} else {
  console.error(`Invalid version argument "${arg}". Expected major, minor, patch, or X.Y.Z.`);
  process.exit(1);
}

// 1. package.json
pkg.version = nextVersion;
fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8');

// 2. src/constants/app.constants.ts
const constantsPath = path.join(ROOT, 'src/constants/app.constants.ts');
const constantsSrc = fs.readFileSync(constantsPath, 'utf8');
const nextConstants = constantsSrc.replace(
  /export const APP_VERSION = ['"][^'"]+['"];/,
  `export const APP_VERSION = '${nextVersion}';`,
);
if (nextConstants === constantsSrc && !constantsSrc.includes(`'${nextVersion}'`)) {
  throw new Error('Could not locate APP_VERSION in src/constants/app.constants.ts');
}
fs.writeFileSync(constantsPath, nextConstants, 'utf8');

// 3. android/app/build.gradle
const gradlePath = path.join(ROOT, 'android/app/build.gradle');
let gradleSrc = fs.readFileSync(gradlePath, 'utf8');
const codeMatch = /versionCode\s+(\d+)/.exec(gradleSrc);
if (!codeMatch) {
  throw new Error('Could not locate versionCode in android/app/build.gradle');
}
const nextCode = Number(codeMatch[1]) + 1;
gradleSrc = gradleSrc
  .replace(/versionCode\s+\d+/, `versionCode ${nextCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
fs.writeFileSync(gradlePath, gradleSrc, 'utf8');

// 4. ios/partner.xcodeproj/project.pbxproj
const pbxPath = path.join(ROOT, 'ios/partner.xcodeproj/project.pbxproj');
let pbxSrc = fs.readFileSync(pbxPath, 'utf8');
const iosBuildMatch = /CURRENT_PROJECT_VERSION = (\d+);/.exec(pbxSrc);
if (!iosBuildMatch) {
  throw new Error('Could not locate CURRENT_PROJECT_VERSION in project.pbxproj');
}
const nextIosBuild = Number(iosBuildMatch[1]) + 1;
pbxSrc = pbxSrc
  .replace(/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${nextIosBuild};`)
  .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${nextVersion};`);
fs.writeFileSync(pbxPath, pbxSrc, 'utf8');

console.log(
  `Bumped Dshino Partner to v${nextVersion} (Android versionCode=${nextCode}, iOS build=${nextIosBuild})`,
);
