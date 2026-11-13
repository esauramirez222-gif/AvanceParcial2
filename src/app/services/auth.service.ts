import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Usuario } from '../interfaces/usuario.interface';
import { RespuestaApi } from '../interfaces/respuesta-api.interface';
import { API_URL, mensajeDeError } from '../utils/api';
import { NotificacionService } from './notificacion.service';

export interface DatosRegistro {
  nombre: string;
  apellidos: string;
  correo: string;
  contrasena: string;
}

// Llave con la que se guarda la sesión en localStorage (para no perderla al recargar la página)
const CLAVE_SESION = 'tecnostore-sesion';

function leerSesion(): Usuario | null {
  try {
    const guardado = localStorage.getItem(CLAVE_SESION);
    return guardado ? JSON.parse(guardado) : null;
  } catch {
    return null;
  }
}

// Maneja el inicio/cierre de sesión, el registro y la cuenta del usuario actual contra la API.
// Por ahora la API solo valida correo y contraseña; en la entrega 3 regresará un JWT.
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private notificacion = inject(NotificacionService);
  private apiUrl = `${API_URL}/usuarios`;

  private _usuarioActual = signal<Usuario | null>(leerSesion());

  // Signal de solo lectura para que otros servicios reaccionen al iniciar o cerrar sesión
  public usuario = this._usuarioActual.asReadonly();

  // Nombres de los clientes (_id -> "Nombre Apellidos"); los llenan los pedidos y reseñas que llegan de la API
  private nombres = signal<Record<string, string>>({});

  // Ruta a la que se intentó entrar sin sesión; tras iniciar sesión se regresa ahí.
  public rutaPendiente: string | null = null;

  public get usuarioActual(): Usuario | null {
    return this._usuarioActual();
  }

  public get estaAutenticado(): boolean {
    return this._usuarioActual() !== null;
  }

  public get esAdmin(): boolean {
    return this._usuarioActual()?.rol === 'administrador';
  }

  public get esCliente(): boolean {
    return this._usuarioActual()?.rol === 'cliente';
  }

  public get tieneDireccion(): boolean {
    const d = this._usuarioActual()?.direccion;
    return !!d && !!d.calle && !!d.numero && !!d.codigoPostal && !!d.ciudad;
  }

  private guardarSesion(usuario: Usuario | null): void {
    this._usuarioActual.set(usuario);
    try {
      if (usuario) localStorage.setItem(CLAVE_SESION, JSON.stringify(usuario));
      else localStorage.removeItem(CLAVE_SESION);
    } catch {
      // Si el navegador no deja usar localStorage, la sesión solo dura mientras no se recargue
    }
  }

  // POST /api/usuarios/login -> alTerminar(true) si las credenciales son correctas
  iniciarSesion(correo: string, contrasena: string, alTerminar: (exito: boolean) => void): void {
    this.http.post<RespuestaApi<Usuario>>(`${this.apiUrl}/login`, { correo, contrasena }).subscribe({
      next: (response) => {
        this.guardarSesion(response.data);
        alTerminar(true);
      },
      error: (error: HttpErrorResponse) => {
        // 401 = correo o contraseña incorrectos (la página lo muestra); cualquier otro error se avisa
        if (error.status !== 401) this.notificacion.mostrar(mensajeDeError(error), 'error');
        alTerminar(false);
      }
    });
  }

  cerrarSesion(): void {
    this.guardarSesion(null);
    this.rutaPendiente = null;
  }

  // POST /api/usuarios. Todo usuario que se registra desde el sitio es cliente (lo decide la API).
  // Si el correo ya existe la API responde 409 y se llama a correoRepetido().
  registrar(datos: DatosRegistro, exito: () => void, correoRepetido: () => void): void {
    this.http.post<RespuestaApi<Usuario>>(this.apiUrl, datos).subscribe({
      next: (response) => {
        this.guardarSesion(response.data);
        exito();
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 409) correoRepetido();
        else this.notificacion.mostrar(mensajeDeError(error, 'No se pudo crear la cuenta.'), 'error');
      }
    });
  }

  // PUT /api/usuarios/:id (configuración de cuenta)
  actualizarCuenta(cambios: Partial<Usuario>, exito: () => void, correoRepetido: () => void): void {
    const actual = this._usuarioActual();
    if (!actual) return;

    this.http.put<RespuestaApi<Usuario>>(`${this.apiUrl}/${actual._id}`, cambios).subscribe({
      next: (response) => {
        this.guardarSesion(response.data);
        exito();
      },
      error: (error: HttpErrorResponse) => {
        if (error.status === 409) correoRepetido();
        else this.notificacion.mostrar(mensajeDeError(error, 'No se pudieron guardar tus datos.'), 'error');
      }
    });
  }

  registrarNombres(lista: { usuario: string | null; nombreUsuario?: string }[]): void {
    const nuevos: Record<string, string> = {};
    lista.forEach(item => {
      if (item.usuario && item.nombreUsuario) nuevos[item.usuario] = item.nombreUsuario;
    });
    this.nombres.update(actuales => ({ ...actuales, ...nuevos }));
  }

  nombreDeUsuario(id: string): string {
    const actual = this._usuarioActual();
    if (actual && actual._id === id) return `${actual.nombre} ${actual.apellidos}`;
    return this.nombres()[id] ?? 'Usuario eliminado';
  }
}
