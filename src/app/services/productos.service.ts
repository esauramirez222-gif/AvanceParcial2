import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Producto } from '../interfaces/producto.interface';
import { RespuestaApi } from '../interfaces/respuesta-api.interface';
import { API_URL, mensajeDeError } from '../utils/api';
import { NotificacionService } from './notificacion.service';

@Injectable({ providedIn: 'root' })
export class ProductosService {
  private http = inject(HttpClient);
  private notificacion = inject(NotificacionService);
  private apiUrl = `${API_URL}/productos`;

  private _productos = signal<Producto[]>([]);

  // false mientras llega la primera respuesta (para no mostrar "producto no encontrado" antes de tiempo)
  private _cargado = signal(false);

  constructor() {
    this.cargar();
  }

  public get productos(): Producto[] {
    return this._productos();
  }

  public get cargado(): boolean {
    return this._cargado();
  }

  // GET /api/productos. También se llama después de una compra para ver el stock actualizado.
  cargar(): void {
    this.http.get<Producto[]>(this.apiUrl).subscribe({
      next: (response) => {
        this._productos.set(response);
        this._cargado.set(true);
      },
      error: (error: HttpErrorResponse) => {
        this._cargado.set(true);
        this.notificacion.mostrar(mensajeDeError(error), 'error');
      }
    });
  }

  obtenerPorId(id: string): Producto | undefined {
    return this._productos().find(p => p._id === id);
  }

  contarPorCategoria(categoriaId: string): number {
    return this._productos().filter(p => p.categoria === categoriaId).length;
  }

  // Un producto se puede comprar si el administrador lo marcó disponible y tiene stock.
  sePuedeComprar(producto: Producto): boolean {
    return producto.disponibilidad && producto.stock > 0;
  }

  // POST /api/productos
  agregar(datos: Omit<Producto, '_id'>, exito: () => void): void {
    this.http.post<RespuestaApi<Producto>>(this.apiUrl, datos).subscribe({
      next: (response) => {
        this._productos.update(lista => [...lista, response.data]);
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // PUT /api/productos/:id
  actualizar(id: string, datos: Omit<Producto, '_id'>, exito: () => void): void {
    this.http.put<RespuestaApi<Producto>>(`${this.apiUrl}/${id}`, datos).subscribe({
      next: (response) => {
        this._productos.update(lista => lista.map(p => (p._id === id ? response.data : p)));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // DELETE /api/productos/:id (la API también borra sus reseñas)
  eliminar(id: string, exito: () => void): void {
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        this._productos.update(lista => lista.filter(p => p._id !== id));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }
}
