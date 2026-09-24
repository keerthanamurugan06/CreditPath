const { json, method, body, rest, requireStudent, error } = require('../../lib/_shared.cjs');
module.exports = async (req, res) => {
  if (!method(req, res, ['GET', 'PUT'])) return;
  try {
    const { user, profile } = await requireStudent(req);
    const curricula = await rest(`curricula?department=eq.${encodeURIComponent(profile.department)}&is_published=eq.true&select=id,department,version,category_requirements,courses,source,updated_at&order=updated_at.desc&limit=1`);
    const curriculum = curricula[0];
    if (!curriculum) return profile.role === 'admin' ? json(res, 200, { profile, curriculum: null }) : json(res, 404, { error: `No published curriculum is available for ${profile.department}. Contact your department admin.` });
    if (req.method === 'GET') {
      const records = await rest(`student_progress?user_id=eq.${encodeURIComponent(user.id)}&curriculum_id=eq.${encodeURIComponent(curriculum.id)}&select=courses,updated_at&limit=1`);
      const saved = records[0]?.courses;
      const sourceCourses = curriculum.courses || [], used = new Set();
      const courses = sourceCourses.map((base, index) => {
        const current = Array.isArray(saved) && saved.find(x => (base.code && x.code === base.code) || (x.title && x.title === base.title && x.category === base.category));
        if (current) used.add(current);
        return current ? { ...base, ...current } : { ...base, status: 'Incomplete', semester: '' };
      });
      if (Array.isArray(saved)) courses.push(...saved.filter(x => !used.has(x) && !sourceCourses.some(base => (base.code && base.code === x.code) || (base.title === x.title && base.category === x.category))));
      return json(res, 200, { profile, curriculum: { id: curriculum.id, department: curriculum.department, version: curriculum.version, categories: curriculum.category_requirements, courses, source: curriculum.source }, updatedAt: records[0]?.updated_at || null });
    }
    const input = await body(req), courses = input.courses;
    if (!Array.isArray(courses) || courses.length > 1200) return json(res, 400, { error: 'Send a valid course list.' });
    const safeCourses = courses.map(x => ({ code: String(x.code || '').slice(0, 60), oldCode: String(x.oldCode || '').slice(0, 60), title: String(x.title || x.userTitle || '').slice(0, 200), userTitle: String(x.userTitle || x.title || '').slice(0, 200), category: String(x.category || '').slice(0, 20), credits: Math.max(0, Math.min(30, Number(x.credits) || 0)), semester: String(x.semester || '').slice(0, 60), status: ['Completed', 'In Progress', 'Incomplete'].includes(x.status) ? x.status : 'Incomplete', grade: String(x.grade || '').slice(0, 10), gradePoint: String(x.gradePoint || '').slice(0, 12), resultStatus: String(x.resultStatus || '').slice(0, 30), note: String(x.note || '').slice(0, 240), offeringDepartment: String(x.offeringDepartment || '').slice(0, 120), prerequisite: String(x.prerequisite || '').slice(0, 240) }));
    await rest('student_progress?on_conflict=user_id,curriculum_id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ user_id: user.id, curriculum_id: curriculum.id, courses: safeCourses, updated_at: new Date().toISOString() }) });
    json(res, 200, { saved: true });
  } catch (e) { error(res, e); }
};
