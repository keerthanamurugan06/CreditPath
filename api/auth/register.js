const { env, json, method, body, rest, authAdmin, error } = require('../../lib/_shared.cjs');
module.exports = async (req, res) => {
  if (!method(req, res, ['POST'])) return;
  let stage = 'configuration';
  try {
    if (!env().configured) return json(res, 503, { error: 'The shared account service is not configured yet.' });
    const input = await body(req), name = String(input.name || '').trim(), email = String(input.email || '').trim().toLowerCase(), registrationNumber = String(input.registrationNumber || '').trim(), department = String(input.department || '').trim(), password = String(input.password || '');
    if (name.length < 2 || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || registrationNumber.length < 4 || registrationNumber.length > 40 || !department || department.length > 120 || password.length < 10 || password.length > 128) return json(res, 400, { error: 'Enter a valid email, your name, register number, department, and a password of at least 10 characters.' });
    stage = 'creating authentication user';
    const user = await authAdmin('admin/users', { method: 'POST', body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { name, registration_number: registrationNumber, department } }) });
    try {
      stage = 'saving student profile';
      await rest('student_profiles', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ user_id: user.id, name, registration_number: registrationNumber, department, approval_status: 'pending', role: 'student' }) });
    } catch (e) {
      await authAdmin(`admin/users/${encodeURIComponent(user.id)}`, { method: 'DELETE' }).catch(() => {});
      if (e.status === 409) return json(res, 409, { error: 'An account already exists for that register number.' });
      throw e;
    }
    json(res, 201, { message: 'Account created. A department admin must approve it before you can use the tracker.' });
  } catch (e) {
    console.error(`[DegreePath] registration failed while ${stage}; status=${Number(e.status) || 500}; type=${e.name || 'Error'}`);
    error(res, e);
  }
};
