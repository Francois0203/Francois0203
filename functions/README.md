# Portfolio Cloud Functions

Two functions:

- `sendMessage`: the Connect form posts here. It drops bots (a hidden trap field
  and forms sent in under 3 seconds), then limits each sender to 2 letters per
  10 minutes and 5 per day, each email address to 5 per day, and everyone
  together to 40 per day. Repeats of the same letter are ignored. Only this
  function can write to `contacts`; the database rules block everything else.
  Limits are tracked in `rateLimits` with one-way scrambled keys that delete
  themselves after a day. Change the numbers in `LIMITS` in `index.js`.
- `onContactMessage`: fires when a letter is saved and emails it to you.
  Replying to the email replies to the visitor.
- `capBilling`: a hard stop on spending. The project budget in Cloud Billing
  publishes to the `billing-cap` topic, and once real spend passes the budget
  this switches billing off. Pages and the database keep running on the free
  tier, but functions and Storage photos stop, so turn billing back on by
  hand in the console soon. Its account holds Project Billing
  Manager on the project for this, and nothing else changes billing.

## One-time setup

Cloud Functions require the **Blaze** (pay-as-you-go) plan. It has a generous
free tier - a personal contact form costs effectively nothing - but a card must
be on file. Upgrade at: Firebase Console → ⚙️ → Usage and billing → Modify plan.

1. **Install deps**
   ```bash
   cd functions
   npm install
   ```

2. **Create a sending password.** With Gmail you need 2-Step Verification on,
   then create an **App Password** (Google Account → Security → App passwords).
   It's a 16-character code. Store it as a secret:
   ```bash
   firebase functions:secrets:set SMTP_PASSWORD
   # paste the app password when prompted
   ```

3. **Set the non-secret config.** Create `functions/.env` (it is not in git):
   ```bash
   SMTP_USER=you@gmail.com
   NOTIFY_TO=you@gmail.com
   ```
   Set `SMTP_USER` to the Gmail address that will send the mail. `NOTIFY_TO`
   defaults to `francoismeiring0203@gmail.com`. (Not using Gmail? Change
   `SMTP_HOST`/`SMTP_PORT` - e.g. SendGrid: `smtp.sendgrid.net` / `587`, with
   `SMTP_USER=apikey`.)

4. **Deploy**
   ```bash
   firebase deploy --only functions
   ```

## Test it

Submit the Connect form on the site (or add a doc to `contacts` in the console).
Within a few seconds you should get the email. If not:

```bash
firebase functions:log
```

Bad credentials or SMTP errors are logged there (the message is still saved in
Firestore regardless - the function never blocks or drops it).

## Notes

- Gmail sends `From` as your authenticated account; the visitor's address is on
  `Reply-To`, so **Reply** goes straight to them.
- To change the recipient later: edit `NOTIFY_TO` in `.env` and redeploy.
- To rotate the password: `firebase functions:secrets:set SMTP_PASSWORD` then redeploy.
- If deploy complains about the trigger **region/location**, your Firestore database
  isn't in the US multi-region. Find its location in the console (Firestore →
  top of the Data page) and set it on the trigger in `index.js`, e.g.
  `region: 'europe-west1'` (and matching `database` if you use a named DB).

## Going live

Limits that cap the cost of abuse, already in code:

- Both functions run at most 5 copies at once, with short timeouts.
- `sendMessage` needs App Check, refuses bodies over 32 KB, and has the
  per-sender, per-address and 40-a-day limits above.
- Public database lists must ask for at most 200 documents (`firestore.rules`,
  `PUBLIC_LIST_LIMIT` in `frontend/src/firebase/app.js`).

Console steps, once:

1. **Budget alert.** Google Cloud > Billing > Budgets: a small monthly budget
   (e.g. R100) with email alerts at 50, 90 and 100 percent.
2. **App Check enforcement.** Firebase > App Check > APIs: turn on
   **Enforce** for Cloud Firestore and Cloud Storage once the metrics show
   nearly all requests as verified. Functions already enforce it in code.
3. **TTL policies.** Firestore > TTL: add `expireAt` on the `contacts`
   collection group and on `rateLimits`. Without them, letters are never
   deleted after 12 months, which the privacy policy promises.

### When the custom domain is ready

Change the address in these places, then build and deploy:

1. `frontend/src/content/seo.js`: `SITE_URL` (canonical tags, share cards,
   sitemap and robots.txt are built from it).
2. `functions/index.js`: add the domain to `cors` in `sendMessage`.
3. `functions/email.js`: `SITE` (links in the notification email).
4. Google Cloud > reCAPTCHA: add the domain to the App Check site key.
5. Firebase > Authentication > Settings > Authorised domains: add it, or the
   admin sign-in fails.
6. Firebase > Hosting: add the domain and make it the primary one. The
   `*.web.app` and `*.firebaseapp.com` addresses keep working; the canonical
   tags point search engines at the new one.
7. Client sites that may be shown in frames: add the new domain to their
   `frame-ancestors`. If a client site moves off `*.web.app`, add its domain to
   `frame-src` in this repo's `firebase.json`.

The security headers live in `firebase.json`. The inline theme script in
`frontend/index.html` is allowed by its hash; if you edit it, the build stops
and prints the new hash to paste into `script-src`.
