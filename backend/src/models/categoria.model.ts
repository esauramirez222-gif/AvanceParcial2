import mongoose from 'mongoose';

const categoriaSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre es obligatorio'],
        unique: true,
        trim: true
    },
    descripcion: {
        type: String,
        default: ''
    }
}, { versionKey: false });

export const CategoriaModel = mongoose.model('Categoria', categoriaSchema);
