const { env, json } = require('../lib/_shared.cjs');
module.exports = (req, res) => json(res, 200, { backendConfigured: env().configured });
