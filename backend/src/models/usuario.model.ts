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
    // Por ahora se guarda en texto plano; en la entrega 3 se guardará el hash (bcrypt) y se usará JWT
    contrasena: {
        type: String,
        required: [true, 'La contraseña es obligatoria'],
        minlength: 8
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
}, {
    // Al convertir a JSON (res.json) se quita la contraseña para no mandarla nunca al front
    toJSON: {
        transform: (doc, ret) => {
            const { contrasena, __v, ...usuario } = ret;
            return usuario;
        }
    }
});

export const UsuarioModel = mongoose.model('Usuario', usuarioSchema);
