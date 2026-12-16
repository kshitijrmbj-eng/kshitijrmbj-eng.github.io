// Public settings for the Policy repository app. Nothing secret goes here.
// clientId: the Google OAuth "Web application" client ID (safe to publish).
// Access control: the Google consent screen stays in "Testing" mode, so only
// the Google accounts listed as test users can sign in.
window.APP_CONFIG = {
  clientId: "516219965384-t9840qfia7t5knes8a17jim1jr4bots9.apps.googleusercontent.com",
  allowed: [] // optional extra check: SHA-256 hashes of allowed emails (lowercase)
};
