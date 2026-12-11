const { env, json, method, body } = require('../../lib/_shared.cjs');

module.exports = async (req, res) => {
  if (!method(req, res, ['POST'])) return;
  try {
    const c = env();
    if (!c.configured) return json(res, 503, { error: 'Password reset is not configured yet.' });
    const input = await body(req);
    const email = String(input.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return json(res, 400, { error: 'Enter a valid email address.' });
    }

    // The redirect must also be allowed in Supabase Auth URL Configuration.
    const redirectTo = 'https://credit-path-eta.vercel.app/';
    const response = await fetch(`${c.url}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: 'POST',
      headers: { apikey: c.publishable, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    if (!response.ok) {
      console.error(`[DegreePath] password reset request failed; status=${response.status}`);
      return json(res, 502, { error: 'The reset email could not be sent. Please try again later.' });
    }
    // Keep the response identical whether or not this email belongs to an account.
    return json(res, 200, { message: 'If an account exists for that email, a password reset link has been sent.' });
  } catch (e) {
    console.error(`[DegreePath] password reset request failed; status=${Number(e.status) || 500}; type=${e.name || 'Error'}`);
    return json(res, 500, { error: 'The reset email could not be sent. Please try again later.' });
  }
};
