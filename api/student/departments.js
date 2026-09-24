const { json, method, rest, error } = require('../../lib/_shared.cjs');
module.exports = async (req, res) => {
  if (!method(req, res, ['GET'])) return;
  try { const rows = await rest('curricula?is_published=eq.true&select=department&order=department.asc'); json(res, 200, { departments: [...new Set(rows.map(x => x.department))] }); }
  catch (e) { error(res, e); }
};
