export const APP_NAME = 'Partner App';

/**
 * This build's version, as the update gate and API headers report it.
 *
 * Must stay in sync with `package.json` (`version`), `android/app/build.gradle`
 * (`versionName`), and `ios/partner.xcodeproj/project.pbxproj` (`MARKETING_VERSION`).
 * Enforced by `__tests__/appVersion.test.ts`; bump all targets together with:
 *   npm run version:bump -- <major|minor|patch|X.Y.Z>
 */
export const APP_VERSION = '1.0.0';
export const REQUEST_TIMEOUT = 30000; // 30 seconds
export const DEBOUNCE_DELAY = 300; // 300ms
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
