import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Categoria } from '../interfaces/categoria.interface';
import { RespuestaApi } from '../interfaces/respuesta-api.interface';
import { API_URL, mensajeDeError } from '../utils/api';
import { NotificacionService } from './notificacion.service';

@Injectable({ providedIn: 'root' })
export class CategoriasService {
  private http = inject(HttpClient);
  private notificacion = inject(NotificacionService);
  private apiUrl = `${API_URL}/categorias`;

  private _categorias = signal<Categoria[]>([]);

  constructor() {
    this.cargar();
  }

  public get categorias(): Categoria[] {
    return this._categorias();
  }

  // GET /api/categorias
  cargar(): void {
    this.http.get<Categoria[]>(this.apiUrl).subscribe({
      next: (response) => this._categorias.set(response),
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  obtenerPorId(id: string): Categoria | undefined {
    return this._categorias().find(c => c._id === id);
  }

  nombreDe(id: string): string {
    return this.obtenerPorId(id)?.nombre ?? 'Sin categoría';
  }

  // POST /api/categorias
  agregar(datos: Omit<Categoria, '_id'>, exito: () => void): void {
    this.http.post<RespuestaApi<Categoria>>(this.apiUrl, datos).subscribe({
      next: (response) => {
        this._categorias.update(lista => [...lista, response.data]);
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // PUT /api/categorias/:id
  actualizar(id: string, datos: Omit<Categoria, '_id'>, exito: () => void): void {
    this.http.put<RespuestaApi<Categoria>>(`${this.apiUrl}/${id}`, datos).subscribe({
      next: (response) => {
        this._categorias.update(lista => lista.map(c => (c._id === id ? response.data : c)));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }

  // DELETE /api/categorias/:id (la API no deja borrar una categoría con productos)
  eliminar(id: string, exito: () => void): void {
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        this._categorias.update(lista => lista.filter(c => c._id !== id));
        exito();
      },
      error: (error: HttpErrorResponse) => this.notificacion.mostrar(mensajeDeError(error), 'error')
    });
  }
}
