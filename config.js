// Public settings for the Policy repository app. Nothing secret goes here.
// clientId: the Google OAuth "Web application" client ID (safe to publish).
// Access control: the Google consent screen stays in "Testing" mode, so only
// the Google accounts listed as test users can sign in.
window.APP_CONFIG = {
  clientId: "599341893790-64o9srnc302od72ons5k53mqtkoen479.apps.googleusercontent.com",
  allowed: [] // optional extra check: SHA-256 hashes of allowed emails (lowercase)
};
