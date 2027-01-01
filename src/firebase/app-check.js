// Firebase App Check with reCAPTCHA Enterprise: proves a Firestore request comes from this site, not a spam script.
// Off until VITE_RECAPTCHA_SITE_KEY is set (the site key is public by design; Enterprise needs no secret key).
// Imported by the Firestore modules, so pages that never touch Firestore never load reCAPTCHA.
import { initializeAppCheck, ReCaptchaEnterpriseProvider, getToken } from 'firebase/app-check';
import { app } from './app.js';

const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;

export const appCheck = app && siteKey
  ? initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true })
  : null;

/** A current App Check token for our own server to pass on to Firestore, or '' when App Check is off or fails. */
export async function appCheckToken() {
  if (!appCheck) return '';
  try {
    return (await getToken(appCheck, false)).token;
  } catch {
    return '';
  }
}
