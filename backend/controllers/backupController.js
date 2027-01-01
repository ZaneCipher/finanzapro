const asyncHandler = require('../middleware/asyncHandler');
const respaldo = require('../services/respaldo');
const papelera = require('../services/papelera');
const { registrarPendientes } = require('../services/fijos');

exports.download = asyncHandler(async (req, res) => {
  await registrarPendientes(req.user._id);
  res.attachment('finanzapro-copia.json').json(await respaldo.crear(req.user));
});

exports.restore = asyncHandler(async (req, res) => {
  const cantidades = await respaldo.restaurar(req.user, req.body);
  res.json({ cantidades, user: req.user.publico() });
});

exports.undo = asyncHandler(async (req, res) => {
  await papelera.deshacer(req.user._id, req.params.id);
  res.json({ message: 'Listo, se recuperó' });
});
