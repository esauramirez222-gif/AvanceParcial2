import mongoose from 'mongoose';

const resenaSchema = new mongoose.Schema({
    // Relación 1 Reseña -> 1 Producto
    producto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Producto',
        required: true
    },
    // Relación 1 Reseña -> 1 Usuario
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    calificacion: {
        type: Number,
        required: [true, 'La calificación es obligatoria'],
        min: 1,
        max: 5
    },
    comentario: {
        type: String,
        required: [true, 'El comentario es obligatorio'],
        trim: true
    },
    fecha: {
        type: Date,
        default: Date.now
    }
}, { versionKey: false });

export const ResenaModel = mongoose.model('Resena', resenaSchema);
