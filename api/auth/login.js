const { env, json, method, body, rest, aliasEmail, error } = require('../../lib/_shared.cjs');
module.exports = async (req, res) => {
  if (!method(req, res, ['POST'])) return;
  try {
    const c = env(); if (!c.configured) return json(res, 503, { error: 'The shared account service is not configured yet.' });
    const input = await body(req), registrationNumber = String(input.registrationNumber || '').trim(), password = String(input.password || '');
    if (!registrationNumber || !password) return json(res, 400, { error: 'Enter your register number and password.' });
    const response = await fetch(`${c.url}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: c.publishable, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: aliasEmail(registrationNumber), password }) });
    const session = await response.json().catch(() => ({}));
    if (!response.ok || !session.access_token) return json(res, 401, { error: 'Register number or password is incorrect.' });
    const profiles = await rest(`student_profiles?user_id=eq.${encodeURIComponent(session.user.id)}&select=user_id,name,registration_number,department,approval_status,role&limit=1`);
    const profile = profiles[0];
    if (!profile) return json(res, 403, { error: 'Student profile was not found.' });
    if (profile.approval_status !== 'approved') return json(res, 403, { error: 'Your account is waiting for department admin approval.', pending: true });
    json(res, 200, { accessToken: session.access_token, refreshToken: session.refresh_token, expiresIn: session.expires_in, profile });
  } catch (e) { error(res, e); }
};
