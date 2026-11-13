import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Resena } from '../interfaces/resena.interface';
import { RespuestaApi } from '../interfaces/respuesta-api.interface';
import { API_URL, mensajeDeError } from '../utils/api';
import { AuthService } from './auth.service';
import { NotificacionService } from './notificacion.service';

const conFecha = (resena: Resena): Resena => ({ ...resena, fecha: new Date(resena.fecha) });

@Injectable({ providedIn: 'root' })
export class ResenasService {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private notificacion = inject(NotificacionService);
  private apiUrl = `${API_URL}/resenas`;

  private _resenas = signal<Resena[]>([]);

  constructor() {
    this.cargar();
  }

  // GET /api/resenas (las reseñas son públicas: se ven en el detalle de cada producto)
  cargar(): void {
    this.http.get<Resena[]>(this.apiUrl).subscribe({
      next: (response) => {
        this._resenas.set(response.map(conFecha));
        this.authService.registrarNombres(response);
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // Más recientes primero
  public get resenas(): Resena[] {
    return [...this._resenas()].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());
  }

  porProducto(productoId: string): Resena[] {
    return this.resenas.filter(r => r.producto === productoId);
  }

  promedio(productoId: string): number {
    const lista = this._resenas().filter(r => r.producto === productoId);
    if (lista.length === 0) return 0;
    return lista.reduce((suma, r) => suma + r.calificacion, 0) / lista.length;
  }

  resenaDeUsuario(productoId: string, usuarioId: string): Resena | undefined {
    return this._resenas().find(r => r.producto === productoId && r.usuario === usuarioId);
  }

  // POST /api/resenas (la API revisa que el cliente haya comprado el producto)
  agregar(productoId: string, usuarioId: string, calificacion: number, comentario: string, exito: () => void): void {
    const body = { producto: productoId, usuario: usuarioId, calificacion, comentario: comentario.trim() };
    this.http.post<RespuestaApi<Resena>>(this.apiUrl, body).subscribe({
      next: (response) => {
        this._resenas.update(lista => [...lista, conFecha(response.data)]);
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // PUT /api/resenas/:id
  editar(id: string, calificacion: number, comentario: string, exito: () => void): void {
    this.http.put<RespuestaApi<Resena>>(`${this.apiUrl}/${id}`, { calificacion, comentario: comentario.trim() }).subscribe({
      next: (response) => {
        this._resenas.update(lista => lista.map(r => (r._id === id ? conFecha(response.data) : r)));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // DELETE /api/resenas/:id
  eliminar(id: string, exito: () => void): void {
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        this._resenas.update(lista => lista.filter(r => r._id !== id));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // Al borrar un producto la API ya borró sus reseñas; aquí solo se quitan de la lista en pantalla.
  eliminarDeProducto(productoId: string): void {
    this._resenas.update(lista => lista.filter(r => r.producto !== productoId));
  }
}
