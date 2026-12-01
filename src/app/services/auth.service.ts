import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { switchMap, tap } from 'rxjs';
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

// Respuesta de POST /api/auth/login
interface RespuestaLogin {
  ok: boolean;
  token: string;
  usuario: Usuario;
}

// Los datos del usuario se guardan en localStorage para pintar la pantalla al recargar (nombre, rol, dirección)
const CLAVE_USUARIO = 'tecnostore-usuario';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private http = inject(HttpClient);
  private router = inject(Router);
  private notificacion = inject(NotificacionService);
  // API propia (carpeta backend/)
  private apiUrl = `${API_URL}/auth`;
  private usuariosUrl = `${API_URL}/usuarios`;

  // ¿Hay sesión? (el !! convierte null en false). El header la usa para mostrar u ocultar opciones
  isLoggedIn = signal<boolean>(!!this.getToken());

  // Usuario de la sesión. Si ya no hay token (la cookie venció), no hay usuario.
  private _usuarioActual = signal<Usuario | null>(this.getToken() ? this.leerUsuario() : null);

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

  // Hace el login y, si sale bien, guarda el token y los datos del usuario que regresa la API
  login(correo: string, contrasena: string) {
    return this.http
      .post<RespuestaLogin>(`${this.apiUrl}/login`, { correo, contrasena })
      .pipe(
        tap(res => {
          this.saveToken(res.token);
          this.guardarUsuario(res.usuario);
        })
      );
  }

  // Crea la cuenta (siempre como cliente) y, si sale bien, inicia sesión con los mismos datos
  registrar(datos: DatosRegistro) {
    return this.http
      .post<{ ok: boolean; msg: string }>(`${this.apiUrl}/register`, datos)
      .pipe(
        switchMap(() => this.login(datos.correo, datos.contrasena))
      );
  }

  // Guarda el token en una cookie que dura 4 horas (14400 segundos), lo mismo que el token
  saveToken(token: string) {
    document.cookie = `token=${token}; path=/; max-age=14400`;
    this.isLoggedIn.set(true);
  }

  // Borra la cookie del token y los datos del usuario, y manda al login
  logout() {
    document.cookie = `token=; path=/; max-age=0`;
    this.isLoggedIn.set(false);
    this.guardarUsuario(null);
    this.rutaPendiente = null;
    this.router.navigateByUrl('/login');
  }

  // Lee el token de la cookie (o null si no hay sesión)
  getToken() {
    const cookie = document.cookie
      .split('; ')
      .find(row => row.startsWith('token='));

    return cookie ? cookie.slice('token='.length) : null;
  }

  private leerUsuario(): Usuario | null {
    try {
      const guardado = localStorage.getItem(CLAVE_USUARIO);
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  }

  private guardarUsuario(usuario: Usuario | null): void {
    this._usuarioActual.set(usuario);
    try {
      if (usuario) localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
      else localStorage.removeItem(CLAVE_USUARIO);
    } catch {
      // Si el navegador no deja usar localStorage, los datos solo duran mientras no se recargue
    }
  }

  // PUT /api/usuarios/:id (configuración de cuenta; la API solo deja editar la cuenta propia)
  actualizarCuenta(cambios: Partial<Usuario>, exito: () => void, correoRepetido: () => void): void {
    const actual = this._usuarioActual();
    if (!actual) return;

    this.http.put<RespuestaApi<Usuario>>(`${this.usuariosUrl}/${actual._id}`, cambios).subscribe({
      next: (response) => {
        this.guardarUsuario(response.data);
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
