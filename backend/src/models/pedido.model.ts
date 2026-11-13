import mongoose from 'mongoose';

// Cada renglón del pedido: qué producto, cuántos y cuánto costó en ese momento
const productoPedidoSchema = new mongoose.Schema({
    producto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Producto',
        required: true
    },
    cantidad: {
        type: Number,
        required: true,
        min: 1
    },
    subtotal: {
        type: Number,
        required: true
    }
}, { _id: false });

const pedidoSchema = new mongoose.Schema({
    // Relación 1 Pedido -> 1 Usuario
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },
    // Relación 1 Pedido -> N Productos
    productos: {
        type: [productoPedidoSchema],
        required: true
    },
    subtotal: { type: Number, required: true },
    costoEnvio: { type: Number, required: true },
    total: { type: Number, required: true },
    estado: {
        type: String,
        enum: ['pendiente', 'enviado', 'entregado'],
        default: 'pendiente'
    },
    fecha: {
        type: Date,
        default: Date.now
    }
}, { versionKey: false });

export const PedidoModel = mongoose.model('Pedido', pedidoSchema);
