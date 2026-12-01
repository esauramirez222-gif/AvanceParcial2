// Carga los datos iniciales de TecnoStore (los mismos que tenía el front en el avance 1).
// Uso: npm run seed   -> BORRA las 5 colecciones y las vuelve a llenar.
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { dbConnection } from './config.ts';
import { UsuarioModel } from '../models/usuario.model.ts';
import { CategoriaModel } from '../models/categoria.model.ts';
import { ProductoModel } from '../models/producto.model.ts';
import { PedidoModel } from '../models/pedido.model.ts';
import { ResenaModel } from '../models/resena.model.ts';

const IMG = 'img/productos/';

const categorias = [
    { clave: 'audio', nombre: 'Audio', descripcion: 'Audífonos, bocinas y todo para escuchar música.' },
    { clave: 'cables', nombre: 'Cables', descripcion: 'Cables USB-C, Lightning y de datos.' },
    { clave: 'cargadores', nombre: 'Cargadores', descripcion: 'Cargadores de pared y baterías portátiles.' },
    { clave: 'computo', nombre: 'Cómputo', descripcion: 'Mouses, teclados y periféricos para tu equipo.' },
    { clave: 'accesorios', nombre: 'Accesorios', descripcion: 'Fundas, correas, memorias y más.' }
];

const productos = [
    { clave: 'p01', categoria: 'audio', nombre: 'Audífonos inalámbricos AuraSound Pro', precio: 1299, stock: 15, disponibilidad: true, imagen: IMG + 'audifonos-aurasound.svg',
      descripcion: 'Audífonos over-ear con Bluetooth 5.3, cancelación activa de ruido y hasta 40 horas de batería. Incluyen estuche rígido y cable de 3.5 mm.' },
    { clave: 'p02', categoria: 'audio', nombre: 'Audífonos in-ear Pulse Buds', precio: 649, stock: 30, disponibilidad: true, imagen: IMG + 'audifonos-pulse-buds.svg',
      descripcion: 'Audífonos true wireless con estuche de carga, resistencia al sudor IPX5 y controles táctiles.' },
    { clave: 'p03', categoria: 'audio', nombre: 'Bocina portátil BoomCube', precio: 899, stock: 8, disponibilidad: true, imagen: IMG + 'bocina-boomcube.svg',
      descripcion: 'Bocina Bluetooth resistente al agua con 12 horas de reproducción y sonido 360°.' },
    { clave: 'p04', categoria: 'cables', nombre: 'Cable USB-C a USB-C 2 m', precio: 199, stock: 60, disponibilidad: true, imagen: IMG + 'cable-usb-c.svg',
      descripcion: 'Cable trenzado de nylon con carga rápida de hasta 100 W y transferencia de datos a 480 Mbps.' },
    { clave: 'p05', categoria: 'cables', nombre: 'Cable USB-C a Lightning 1 m', precio: 249, stock: 0, disponibilidad: false, imagen: IMG + 'cable-lightning.svg',
      descripcion: 'Cable certificado para carga rápida de iPhone, con conectores reforzados.' },
    { clave: 'p06', categoria: 'cargadores', nombre: 'Cargador de pared GaN 65 W', precio: 749, stock: 20, disponibilidad: true, imagen: IMG + 'cargador-gan-65w.svg',
      descripcion: 'Cargador compacto con tecnología GaN, dos puertos USB-C y uno USB-A. Carga una laptop y un teléfono al mismo tiempo.' },
    { clave: 'p07', categoria: 'cargadores', nombre: 'Power bank 20,000 mAh', precio: 599, stock: 25, disponibilidad: true, imagen: IMG + 'power-bank-20000.svg',
      descripcion: 'Batería portátil con pantalla de porcentaje, carga rápida de 22.5 W y salida USB-C.' },
    { clave: 'p08', categoria: 'computo', nombre: 'Mouse inalámbrico ergonómico', precio: 459, stock: 18, disponibilidad: true, imagen: IMG + 'mouse-ergonomico.svg',
      descripcion: 'Mouse vertical con sensor de 4,000 DPI, conexión 2.4 GHz o Bluetooth y batería recargable.' },
    { clave: 'p09', categoria: 'computo', nombre: 'Teclado mecánico compacto 75%', precio: 1499, stock: 10, disponibilidad: true, imagen: IMG + 'teclado-mecanico.svg',
      descripcion: 'Teclado mecánico con switches intercambiables, retroiluminación RGB y conexión triple modo.' },
    { clave: 'p10', categoria: 'computo', nombre: 'Webcam Full HD 1080p', precio: 829, stock: 12, disponibilidad: true, imagen: IMG + 'webcam-fullhd.svg',
      descripcion: 'Cámara web con micrófono doble, enfoque automático y tapa de privacidad.' },
    { clave: 'p11', categoria: 'accesorios', nombre: 'Funda de silicón para smartphone', precio: 179, stock: 40, disponibilidad: true, imagen: IMG + 'funda-silicon.svg',
      descripcion: 'Funda de silicón suave al tacto con interior de microfibra y bordes elevados para proteger la cámara.' },
    { clave: 'p12', categoria: 'accesorios', nombre: 'Correa deportiva para smartwatch', precio: 229, stock: 22, disponibilidad: true, imagen: IMG + 'correa-smartwatch.svg',
      descripcion: 'Correa de silicón transpirable compatible con relojes de 42 a 45 mm.' },
    { clave: 'p13', categoria: 'accesorios', nombre: 'Memoria USB 128 GB', precio: 289, stock: 35, disponibilidad: true, imagen: IMG + 'memoria-usb-128.svg',
      descripcion: 'Memoria USB 3.2 con carcasa metálica y velocidades de lectura de hasta 150 MB/s.' },
    { clave: 'p14', categoria: 'accesorios', nombre: 'Control inalámbrico para PC y móvil', precio: 699, stock: 6, disponibilidad: true, imagen: IMG + 'control-inalambrico.svg',
      descripcion: 'Control con vibración, conexión Bluetooth y soporte para teléfono incluido.' }
];

const direccionVacia = { calle: '', numero: '', colonia: '', codigoPostal: '', ciudad: '', estado: '', pais: 'México' };

// Cuentas de prueba (las mismas que muestra la pantalla de inicio de sesión)
const usuarios = [
    { clave: 'admin', nombre: 'Administrador', apellidos: 'TecnoStore', correo: 'admin@tecnostore.mx', contrasena: 'admin1234',
      rol: 'administrador' as const, direccion: direccionVacia, fechaRegistro: new Date('2026-08-01') },
    { clave: 'ana', nombre: 'Ana', apellidos: 'López García', correo: 'cliente@tecnostore.mx', contrasena: 'cliente123', rol: 'cliente' as const,
      direccion: { calle: 'Av. Manuel Nava', numero: '8', colonia: 'Zona Universitaria', codigoPostal: '78290', ciudad: 'San Luis Potosí', estado: 'San Luis Potosí', pais: 'México' },
      fechaRegistro: new Date('2026-08-20') },
    { clave: 'luis', nombre: 'Luis', apellidos: 'Martínez Pérez', correo: 'luis@correo.com', contrasena: 'luis12345', rol: 'cliente' as const,
      direccion: { calle: 'Calle Reforma', numero: '120', colonia: 'Centro', codigoPostal: '78000', ciudad: 'San Luis Potosí', estado: 'San Luis Potosí', pais: 'México' },
      fechaRegistro: new Date('2026-09-02') }
];

const pedidos = [
    { usuario: 'luis', estado: 'entregado', fecha: new Date('2026-09-05T11:20:00'), productos: [['p01', 1], ['p03', 1]] },
    { usuario: 'ana', estado: 'entregado', fecha: new Date('2026-09-12T17:45:00'), productos: [['p01', 1], ['p08', 1]] },
    { usuario: 'luis', estado: 'enviado', fecha: new Date('2026-10-01T09:10:00'), productos: [['p09', 1]] },
    { usuario: 'ana', estado: 'pendiente', fecha: new Date('2026-10-15T20:05:00'), productos: [['p04', 2], ['p11', 1]] }
] as const;

const resenas = [
    { producto: 'p01', usuario: 'luis', calificacion: 5, fecha: new Date('2026-09-10'),
      comentario: 'La cancelación de ruido es excelente y la batería me dura toda la semana.' },
    { producto: 'p03', usuario: 'luis', calificacion: 4, fecha: new Date('2026-09-11'),
      comentario: 'Suena muy bien para su tamaño. Le faltaría un poco más de bajo.' },
    { producto: 'p08', usuario: 'ana', calificacion: 4, fecha: new Date('2026-09-20'),
      comentario: 'Muy cómodo para trabajar varias horas, me tomó un par de días acostumbrarme.' },
    { producto: 'p09', usuario: 'luis', calificacion: 5, fecha: new Date('2026-10-08'),
      comentario: 'Se siente sólido y los switches suenan increíble. Totalmente recomendable.' }
];

const seed = async () => {
    await dbConnection();

    await Promise.all([
        UsuarioModel.deleteMany({}), CategoriaModel.deleteMany({}), ProductoModel.deleteMany({}),
        PedidoModel.deleteMany({}), ResenaModel.deleteMany({})
    ]);

    // Las relaciones se guardan con el _id que asigna MongoDB, así que se van guardando en mapas clave -> _id
    const idCategoria = new Map<string, mongoose.Types.ObjectId>();
    for (const { clave, ...datos } of categorias) {
        idCategoria.set(clave, (await CategoriaModel.create(datos))._id);
    }

    const producto = new Map<string, { _id: mongoose.Types.ObjectId; precio: number }>();
    for (const { clave, categoria, ...datos } of productos) {
        const p = await ProductoModel.create({ ...datos, categoria: idCategoria.get(categoria) });
        producto.set(clave, { _id: p._id, precio: p.precio });
    }

    const idUsuario = new Map<string, mongoose.Types.ObjectId>();
    for (const { clave, contrasena, ...datos } of usuarios) {
        // Las contraseñas también se guardan con hash, igual que en el registro
        const salt = await bcrypt.genSalt(10);
        const usuario = await UsuarioModel.create({ ...datos, contrasena: await bcrypt.hash(contrasena, salt) });
        idUsuario.set(clave, usuario._id);
    }

    for (const p of pedidos) {
        const renglones = p.productos.map(([clave, cantidad]) => ({
            producto: producto.get(clave)!._id,
            cantidad,
            subtotal: producto.get(clave)!.precio * cantidad
        }));
        const subtotal = renglones.reduce((s, r) => s + r.subtotal, 0);
        const costoEnvio = subtotal >= 999 ? 0 : 99;
        await PedidoModel.create({
            usuario: idUsuario.get(p.usuario), productos: renglones, subtotal, costoEnvio,
            total: subtotal + costoEnvio, estado: p.estado, fecha: p.fecha
        });
    }

    for (const r of resenas) {
        await ResenaModel.create({ ...r, producto: producto.get(r.producto)!._id, usuario: idUsuario.get(r.usuario) });
    }

    console.log(`Listo: ${categorias.length} categorías, ${productos.length} productos, ${usuarios.length} usuarios, ${pedidos.length} pedidos y ${resenas.length} reseñas`);
    await mongoose.disconnect();
};

seed();
