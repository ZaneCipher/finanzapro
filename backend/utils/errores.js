// Error con el código HTTP que le corresponde
module.exports = (status, mensaje) => Object.assign(new Error(mensaje), { status });
