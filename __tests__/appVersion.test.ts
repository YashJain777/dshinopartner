/**
 * Ensures every version declaration across JS, Android, and iOS stays in sync.
 * Prevents shipping a build whose reported APP_VERSION diverges from native metadata.
 */

import fs from 'fs';
import path from 'path';
import {APP_VERSION} from '../src/constants/app.constants';

const ROOT = path.resolve(__dirname, '..');
const SEMVER_RE = /^\d+\.\d+\.\d+$/;

describe('app version consistency', () => {
  it('uses a valid X.Y.Z semver string in APP_VERSION', () => {
    expect(APP_VERSION).toMatch(SEMVER_RE);
  });

  it('matches package.json version', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'),
    );
    expect(pkg.version).toBe(APP_VERSION);
  });

  it('matches Android versionName and has a positive versionCode', () => {
    const gradle = fs.readFileSync(
      path.join(ROOT, 'android/app/build.gradle'),
      'utf8',
    );
    const versionName = /versionName\s+"([^"]+)"/.exec(gradle)?.[1];
    const versionCode = Number(/versionCode\s+(\d+)/.exec(gradle)?.[1]);

    expect(versionName).toBe(APP_VERSION);
    expect(Number.isInteger(versionCode)).toBe(true);
    expect(versionCode).toBeGreaterThan(0);
  });

  it('matches iOS MARKETING_VERSION and has a positive CURRENT_PROJECT_VERSION', () => {
    const pbx = fs.readFileSync(
      path.join(ROOT, 'ios/partner.xcodeproj/project.pbxproj'),
      'utf8',
    );
    const marketingVersions = [...pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(
      m => m[1].trim(),
    );
    const buildNumbers = [...pbx.matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g)].map(
      m => Number(m[1]),
    );

    expect(marketingVersions.length).toBeGreaterThan(0);
    marketingVersions.forEach(v => expect(v).toBe(APP_VERSION));

    expect(buildNumbers.length).toBeGreaterThan(0);
    buildNumbers.forEach(n => {
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThan(0);
    });
  });
});
