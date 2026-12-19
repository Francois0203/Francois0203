// Sends a letter through the server, which checks for spam and limits how often one person can write.
// company is the hidden trap field, elapsed is how long the form was open.
export const submitContactForm = async ({ name, email, message, company = '', elapsed = 0 }) => {
  try {
    // Loaded on the first send, so the page itself opens without it.
    const [{ getFunctions, httpsCallable }, { app }] = await Promise.all([import('firebase/functions'), import('./app')]);
    // The server accepts each App Check token once, so ask for a fresh one per send.
    const send = httpsCallable(getFunctions(app, 'europe-west1'), 'sendMessage', { limitedUseAppCheckTokens: true });
    await send({ name: name.trim(), email: email.trim(), message: message.trim(), company, elapsed });
  } catch (err) {
    const tooMany = err?.code === 'functions/resource-exhausted';
    const error = new Error(tooMany ? 'limit' : 'failed');
    error.limit = tooMany ? (err.message === 'everyone' ? 'everyone' : 'sender') : null;
    throw error;
  }
};
