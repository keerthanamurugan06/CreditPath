const { json, method, rest, error } = require('../lib/_shared.cjs');
module.exports = async (req, res) => {
  if (!method(req, res, ['GET'])) return;
  try { const rows = await rest('open_elective_catalog?select=course_list,source,updated_at&limit=1'); json(res, 200, rows[0] || { course_list: [], source: null }); }
  catch (e) { error(res, e); }
};
