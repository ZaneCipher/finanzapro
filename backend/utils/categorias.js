const fallo = require('./errores');

// "Otros" siempre va al final: ahí pasan los movimientos de una categoría que se elimina
const BASE = {
  egreso: ['Alimentación', 'Transporte', 'Vivienda', 'Salud', 'Educación', 'Ocio', 'Otros'],
  ingreso: ['Salario', 'Inversiones', 'Otros'],
};
const MAXIMO = 30;
const LARGO = 30;

const categoriasDe = (usuario, tipo) => [...BASE[tipo].slice(0, -1), ...(usuario.categorias?.[tipo] || []), 'Otros'];

const todas = (usuario) => new Set([...categoriasDe(usuario, 'egreso'), ...categoriasDe(usuario, 'ingreso')]);

const exigirCategoria = (usuario, categoria) => {
  if (categoria !== undefined && !todas(usuario).has(categoria)) throw fallo(400, 'Categoría no válida');
};

const normal = (texto) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Nombre limpio de una categoría nueva. `excepto` es el nombre actual cuando se cambia.
const leerNombre = (usuario, tipo, valor, excepto) => {
  const nombre = String(valor ?? '').trim().replace(/\s+/g, ' ');
  if (!nombre || nombre.length > LARGO) throw fallo(400, `Escribe un nombre de hasta ${LARGO} letras`);
  const repetida = categoriasDe(usuario, tipo).some((c) => c !== excepto && normal(c) === normal(nombre));
  if (repetida) throw fallo(409, `Ya existe la categoría ${nombre}`);
  return nombre;
};

module.exports = { BASE, MAXIMO, LARGO, categoriasDe, todas, exigirCategoria, leerNombre };
