const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Ruta no encontrada: ${req.originalUrl}`));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Error interno del servidor';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join('. ');
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'Recurso no encontrado';
  } else if (err.code === 11000) {
    status = 409;
    message = 'Ya existe un registro con esos datos';
  } else if (err.name === 'VersionError') {
    status = 409;
    message = 'Se guardó otro cambio al mismo tiempo. Inténtalo de nuevo';
  } else if (err.type === 'entity.too.large') {
    message = 'El archivo es demasiado grande';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'El cuerpo de la solicitud no es un JSON válido';
  }

  if (status === 500) {
    console.error(err);
    if (process.env.NODE_ENV === 'production') message = 'Error interno del servidor';
  }
  res.status(status).json({ message });
};

module.exports = { notFound, errorHandler };
