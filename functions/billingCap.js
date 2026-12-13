// A hard stop on spending: when the budget says this month's cost has passed its limit, billing is switched off.
// Pages and the database keep running on the free tier; functions (the contact form) and Storage photos stop until billing is turned back on by hand.
const { onMessagePublished } = require('firebase-functions/v2/pubsub');
const logger = require('firebase-functions/logger');
const { GoogleAuth } = require('google-auth-library');

// The budget in Google Cloud Billing publishes to this topic. The names must match.
const TOPIC = 'billing-cap';

const auth = new GoogleAuth({ scopes: ['https://www.googleapis.com/auth/cloud-billing'] });

exports.capBilling = onMessagePublished(
  // Its own account can only switch billing; the trailing @ adds the project domain at deploy.
  { topic: TOPIC, region: 'europe-west1', serviceAccount: 'fn-billing-cap@francois-portfolio.iam.gserviceaccount.com', maxInstances: 1, timeoutSeconds: 60, memory: '256MiB', retry: false },
  async (event) => {
    const note = event.data?.message?.json ?? {};
    const cost = Number(note.costAmount);
    const limit = Number(note.budgetAmount);
    // Forecasts and partial messages never trip the stop, only real spend past the limit.
    if (!Number.isFinite(cost) || !Number.isFinite(limit) || limit <= 0 || cost < limit) {
      logger.info('Budget update, under the limit', { cost, limit });
      return;
    }

    const project = process.env.GCLOUD_PROJECT;
    const client = await auth.getClient();
    const url = `https://cloudbilling.googleapis.com/v1/projects/${project}/billingInfo`;
    const { data: now } = await client.request({ url });
    if (!now.billingEnabled) {
      logger.info('Billing is already off', { cost, limit });
      return;
    }
    await client.request({ url, method: 'PUT', data: { billingAccountName: '' } });
    logger.warn('Budget passed: billing switched off', { cost, limit, project });
  },
);
