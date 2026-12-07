// The security policy refuses any text handed to the browser as script or HTML. reCAPTCHA and Google sign-in
// add their scripts by address, so this lets only those addresses and this site's own files through.
const SCRIPT_SOURCES = [
  'https://www.google.com/recaptcha/',
  'https://www.gstatic.com/recaptcha/',
  'https://apis.google.com/',
];

const scriptUrl = (value) => {
  const url = new URL(value, window.location.href);
  if (url.origin === window.location.origin || SCRIPT_SOURCES.some(s => url.href.startsWith(s))) return url.href;
  throw new TypeError(`Blocked script address: ${url.origin}`);
};

// The README reader decodes a name like &amp; by handing it to the browser. One such name cannot form a tag, so only that passes.
const entity = (value) => {
  if (/^&[a-z0-9]+;$/i.test(value)) return value;
  throw new TypeError('Blocked HTML text');
};

// No createScript is given, so inline script text stays refused everywhere.
try {
  window.trustedTypes?.createPolicy('default', { createScriptURL: scriptUrl, createHTML: entity });
} catch { /* a second copy of the policy is not allowed; the first one stays */ }
