import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { DetalleCarrito } from '../interfaces/carrito.interface';
import { EstadoPedido, Pedido } from '../interfaces/pedido.interface';
import { RespuestaApi } from '../interfaces/respuesta-api.interface';
import { API_URL, mensajeDeError } from '../utils/api';
import { AuthService } from './auth.service';
import { NotificacionService } from './notificacion.service';
import { ProductosService } from './productos.service';

// En JSON las fechas llegan como texto; se convierten a Date para poder ordenarlas y usar el pipe date
const conFecha = (pedido: Pedido): Pedido => ({ ...pedido, fecha: new Date(pedido.fecha) });

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private productosService = inject(ProductosService);
  private notificacion = inject(NotificacionService);
  private apiUrl = `${API_URL}/pedidos`;

  public readonly estados: EstadoPedido[] = ['pendiente', 'enviado', 'entregado'];

  private _pedidos = signal<Pedido[]>([]);

  // Quién tiene la sesión ("_id|rol"). computed() solo cambia si cambia la persona, no si solo
  // se actualizan sus datos (por ejemplo al renovar el token o al editar su cuenta)
  private sesion = computed(() => {
    const usuario = this.authService.usuario();
    return usuario ? `${usuario._id}|${usuario.rol}` : null;
  });

  constructor() {
    // effect() se vuelve a ejecutar cada vez que cambia la sesión: al iniciar sesión se piden los pedidos
    // (la API decide cuáles según el token: el admin recibe todos y el cliente solo los suyos)
    effect(() => {
      if (this.sesion()) this.cargar();
      else this._pedidos.set([]);
    });
  }

  // GET /api/pedidos (con el token que agrega el interceptor)
  private cargar(): void {
    this.http.get<Pedido[]>(this.apiUrl).subscribe({
      next: (response) => {
        this._pedidos.set(response.map(conFecha));
        this.authService.registrarNombres(response);
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // Del más reciente al más antiguo
  public get pedidos(): Pedido[] {
    return [...this._pedidos()].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  }

  pedidosDeUsuario(usuarioId: string): Pedido[] {
    return this.pedidos.filter(p => p.usuario === usuarioId);
  }

  haComprado(usuarioId: string, productoId: string): boolean {
    return this._pedidos().some(
      p => p.usuario === usuarioId && p.productos.some(item => item.producto === productoId)
    );
  }

  // POST /api/pedidos. El pago se simula: la API registra el pedido con estado "pendiente",
  // calcula los totales con los precios de la base de datos y descuenta el stock.
  // El cliente no se manda: la API lo saca del token.
  crearPedido(detalle: DetalleCarrito[], exito: () => void): void {
    const body = {
      productos: detalle.map(d => ({ producto: d.producto._id, cantidad: d.cantidad })),
    };

    this.http.post<RespuestaApi<Pedido>>(this.apiUrl, body).subscribe({
      next: (response) => {
        this._pedidos.update(lista => [...lista, conFecha(response.data)]);
        this.productosService.cargar(); // el stock cambió
        exito();
      },
      error: (error: HttpErrorResponse) => {
        this.notificacion.mostrar(mensajeDeError(error, 'No se pudo registrar tu pedido.'), 'error');
        this.productosService.cargar(); // por si el error fue de stock, se muestra el stock real
      }
    });
  }

  // PUT /api/pedidos/:id
  actualizarEstado(id: string, estado: EstadoPedido, exito: () => void): void {
    this.http.put<RespuestaApi<Pedido>>(`${this.apiUrl}/${id}`, { estado }).subscribe({
      next: () => {
        this._pedidos.update(lista => lista.map(p => (p._id === id ? { ...p, estado } : p)));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }
}
