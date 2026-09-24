const { json, method, body, rest, requireAdmin, error } = require('../../lib/_shared.cjs');
module.exports = async (req, res) => {
  if (!method(req, res, ['GET', 'POST'])) return;
  try {
    await requireAdmin(req);
    if (req.method === 'GET') {
      const [profiles, curricula, electives] = await Promise.all([
        rest('student_profiles?approval_status=eq.pending&select=user_id,name,registration_number,department,approval_status&order=created_at.asc'),
        rest('curricula?select=id,department,version,is_published,created_at,source,category_requirements,courses,review_status&order=created_at.desc'),
        rest('open_elective_catalog?select=id,course_list,source,updated_at&limit=1')
      ]);
      return json(res, 200, { pendingProfiles: profiles, curricula, openElectives: electives[0] || null });
    }
    const input = await body(req);
    if (input.action === 'approve-student') {
      const uid = String(input.userId || '');
      if (!/^[0-9a-f-]{36}$/i.test(uid)) return json(res, 400, { error: 'Invalid student id.' });
      await rest(`student_profiles?user_id=eq.${encodeURIComponent(uid)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ approval_status: 'approved' }) });
      return json(res, 200, { ok: true });
    }
    if (input.action === 'submit-curriculum') {
      const { department, version, categories, courses, source } = input.curriculum || {};
      if (typeof department !== 'string' || !department.trim() || typeof version !== 'string' || !version.trim() || !Array.isArray(categories) || !Array.isArray(courses) || courses.length > 1200) return json(res, 400, { error: 'Provide a department, version, category requirements, and course list.' });
      const [record] = await rest('curricula', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify({ department: department.trim(), version: version.trim(), category_requirements: categories, courses, source: String(source || 'Uploaded by department admin'), review_status: 'pending', is_published: false }) });
      return json(res, 201, { curriculum: record, message: 'Curriculum submitted for review. Publish it from the admin review panel after checking the extracted data.' });
    }
    if (input.action === 'publish-curriculum') {
      const id = String(input.curriculumId || '');
      if (!/^[0-9a-f-]{36}$/i.test(id)) return json(res, 400, { error: 'Invalid curriculum id.' });
      const matches = await rest(`curricula?id=eq.${encodeURIComponent(id)}&select=id,department&limit=1`);
      if (!matches[0]) return json(res, 404, { error: 'Curriculum not found.' });
      const dept = encodeURIComponent(matches[0].department);
      await rest(`curricula?department=eq.${dept}&is_published=eq.true`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ is_published: false }) });
      await rest(`curricula?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ is_published: true, review_status: 'approved' }) });
      return json(res, 200, { ok: true });
    }
    if (input.action === 'save-open-electives') {
      if (!Array.isArray(input.courses) || input.courses.length > 3000) return json(res, 400, { error: 'Provide a valid elective list.' });
      const existing = await rest('open_elective_catalog?select=id&limit=1');
      const record = { course_list: input.courses, source: String(input.source || 'Uploaded Open Electives PDF'), updated_at: new Date().toISOString() };
      if (existing[0]) await rest(`open_elective_catalog?id=eq.${encodeURIComponent(existing[0].id)}`, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(record) });
      else await rest('open_elective_catalog', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(record) });
      return json(res, 200, { ok: true });
    }
    return json(res, 400, { error: 'Unknown admin action.' });
  } catch (e) { error(res, e); }
};
