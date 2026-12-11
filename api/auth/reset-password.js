const { env, json, method, body } = require('../../lib/_shared.cjs');

module.exports = async (req, res) => {
  if (!method(req, res, ['POST'])) return;
  try {
    const c = env();
    if (!c.configured) return json(res, 503, { error: 'Password reset is not configured yet.' });
    const input = await body(req);
    const accessToken = String(input.accessToken || '');
    const password = String(input.password || '');
    if (!accessToken || accessToken.length > 5000) return json(res, 400, { error: 'The reset link is missing or invalid. Request a new reset email.' });
    if (password.length < 10 || password.length > 128) return json(res, 400, { error: 'Use a password between 10 and 128 characters.' });

    const response = await fetch(`${c.url}/auth/v1/user`, {
      method: 'PUT',
      headers: { apikey: c.publishable, Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ password })
    });
    if (!response.ok) {
      const status = response.status;
      return json(res, status === 401 || status === 403 ? 401 : 502, {
        error: status === 401 || status === 403
          ? 'This reset link has expired or is invalid. Request a new one.'
          : 'The password could not be changed. Please try again.'
      });
    }
    return json(res, 200, { updated: true });
  } catch (e) {
    console.error(`[DegreePath] password update failed; status=${Number(e.status) || 500}; type=${e.name || 'Error'}`);
    return json(res, 500, { error: 'The password could not be changed. Please try again.' });
  }
};
