const crypto = require('node:crypto');

const env = () => {
  const url = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  const publishable = process.env.SUPABASE_PUBLISHABLE_KEY;
  return { configured: Boolean(url && secret && publishable && process.env.REGISTRATION_ALIAS_SECRET), url, secret, publishable };
};
function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
function method(req, res, allowed) {
  if (req.method === 'OPTIONS') { res.statusCode = 204; res.end(); return false; }
  if (!allowed.includes(req.method)) { json(res, 405, { error: 'Method not allowed.' }); return false; }
  return true;
}
async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = '';
  for await (const chunk of req) raw += chunk;
  try { return JSON.parse(raw || '{}'); } catch { throw new Error('Send valid JSON.'); }
}
async function rest(path, options = {}) {
  const c = env();
  const response = await fetch(`${c.url}/rest/v1/${path}`, {
    ...options,
    headers: { apikey: c.secret, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.text();
  if (!response.ok) throw Object.assign(new Error(data || 'Database request failed.'), { status: response.status });
  return data ? JSON.parse(data) : null;
}
async function authAdmin(path, options = {}) {
  const c = env();
  const response = await fetch(`${c.url}/auth/v1/${path}`, {
    ...options,
    headers: { apikey: c.secret, 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.msg || data.message || data.error_description || data.error || 'Authentication request failed.'), { status: response.status });
  return data;
}
function aliasEmail(registrationNumber) {
  const pepper = process.env.REGISTRATION_ALIAS_SECRET;
  if (!pepper) throw new Error('REGISTRATION_ALIAS_SECRET is not configured.');
  const hash = crypto.createHmac('sha256', pepper).update(registrationNumber.trim().toUpperCase()).digest('hex');
  return `${hash}@students.degreepath.invalid`;
}
async function requireStudent(req) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) throw Object.assign(new Error('Sign in to continue.'), { status: 401 });
  const c = env();
  const response = await fetch(`${c.url}/auth/v1/user`, { headers: { apikey: c.publishable, Authorization: `Bearer ${token}` } });
  const user = await response.json().catch(() => ({}));
  if (!response.ok || !user.id) throw Object.assign(new Error('Your session expired. Sign in again.'), { status: 401 });
  const profiles = await rest(`student_profiles?user_id=eq.${encodeURIComponent(user.id)}&select=user_id,name,registration_number,department,approval_status,role&limit=1`);
  const profile = profiles[0];
  if (!profile) throw Object.assign(new Error('Student profile was not found.'), { status: 403 });
  if (profile.approval_status !== 'approved') throw Object.assign(new Error('Your account is waiting for department admin approval.'), { status: 403, pending: true });
  return { user, profile, token };
}
async function requireAdmin(req) {
  const session = await requireStudent(req);
  if (session.profile.role !== 'admin') throw Object.assign(new Error('Admin access is required.'), { status: 403 });
  return session;
}
function error(res, err) {
  const status = Number(err.status) || 500;
  json(res, status, { error: status >= 500 ? 'The server could not complete that request.' : err.message, ...(err.pending ? { pending: true } : {}) });
}
module.exports = { env, json, method, body, rest, authAdmin, aliasEmail, requireStudent, requireAdmin, error };
