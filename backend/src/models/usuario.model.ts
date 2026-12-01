import mongoose from 'mongoose';

// Subdocumento: la dirección de envío vive dentro del usuario
const direccionSchema = new mongoose.Schema({
    calle: { type: String, default: '' },
    numero: { type: String, default: '' },
    colonia: { type: String, default: '' },
    codigoPostal: { type: String, default: '' },
    ciudad: { type: String, default: '' },
    estado: { type: String, default: '' },
    pais: { type: String, default: 'México' }
}, { _id: false });

const usuarioSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es obligatorio']
    },
    apellidos: {
        type: String,
        required: [true, 'Los apellidos son obligatorios']
    },
    correo: {
        type: String,
        required: [true, 'El correo es obligatorio'],
        unique: true,
        lowercase: true,
        trim: true
    },
    // Se guarda el hash de bcrypt, no la contraseña (la longitud mínima de 8 se valida en el controlador)
    contrasena: {
        type: String,
        required: [true, 'La contraseña es obligatoria']
    },
    rol: {
        type: String,
        enum: ['cliente', 'administrador'],
        default: 'cliente'
    },
    direccion: {
        type: direccionSchema,
        default: () => ({})
    },
    fechaRegistro: {
        type: Date,
        default: Date.now
    }
}, { versionKey: false });

// Cuando el usuario se convierte a JSON (por ejemplo al responder), nunca se manda la contraseña
usuarioSchema.methods.toJSON = function () {
    const { contrasena, ...usuario } = this.toObject();
    return usuario;
};

export const UsuarioModel = mongoose.model('Usuario', usuarioSchema);
