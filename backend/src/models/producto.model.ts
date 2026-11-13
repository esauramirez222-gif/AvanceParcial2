import mongoose from 'mongoose';

const productoSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        trim: true
    },
    descripcion: {
        type: String,
        default: ''
    },
    precio: {
        type: Number,
        required: [true, 'El precio es obligatorio'],
        min: 0
    },
    imagen: {
        type: String,
        default: ''
    },
    stock: {
        type: Number,
        required: [true, 'El stock es obligatorio'],
        min: 0
    },
    disponibilidad: {
        type: Boolean,
        default: true
    },
    // Relación N Productos -> 1 Categoría
    categoria: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Categoria',
        required: [true, 'La categoría es obligatoria']
    }
}, { versionKey: false });

export const ProductoModel = mongoose.model('Producto', productoSchema);
