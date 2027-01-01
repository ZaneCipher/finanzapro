const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { categoriasDe } = require('../utils/categorias');

const userSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: [true, 'El nombre es obligatorio'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'El email es obligatorio'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'El email no es válido'],
    },
    password: {
      type: String,
      required: [true, 'La contraseña es obligatoria'],
      minlength: [8, 'La contraseña debe tener al menos 8 caracteres'],
      select: false,
    },
    // Lo que ya tenía antes de empezar a anotar. null: todavía no lo dijo
    saldoInicial: { type: Number, default: null },
    // Cuánto vale un dólar en la moneda que usa. null: no ve nada en dólares
    precioDolar: { type: Number, default: null },
    // Categorías creadas por la persona, además de las de siempre
    categorias: { egreso: { type: [String], default: [] }, ingreso: { type: [String], default: [] } },
    // Las sesiones abiertas antes de este momento dejan de valer
    claveCambiada: { type: Date },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// El token guarda segundos enteros, así que el momento del cambio también
userSchema.methods.cambiarClave = function (nueva) {
  this.password = nueva;
  this.claveCambiada = new Date(Math.floor(Date.now() / 1000) * 1000);
};

// Lo que se le muestra a la interfaz
userSchema.methods.publico = function () {
  return {
    id: this._id,
    nombre: this.nombre,
    email: this.email,
    saldoInicial: this.saldoInicial,
    precioDolar: this.precioDolar,
    categorias: { egreso: categoriasDe(this, 'egreso'), ingreso: categoriasDe(this, 'ingreso') },
    propias: { egreso: this.categorias.egreso, ingreso: this.categorias.ingreso },
  };
};

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

module.exports = mongoose.model('User', userSchema);
