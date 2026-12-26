/**
 * Single source of truth for the installed app version.
 * Bump both values here AND in public/version.json when releasing a new APK
 * so existing Android installations show the update prompt automatically.
 */
export const APP_VERSION = '2.2.0';
export const APP_VERSION_CODE = 7;

export const LIVE_ORIGIN = 'https://mahkamat-alzilal-game.ai.studio';
export const UPDATE_MANIFEST_URL = `${LIVE_ORIGIN}/version.json`;
export const UPDATE_PAGE_URL = `${LIVE_ORIGIN}/update.html`;
