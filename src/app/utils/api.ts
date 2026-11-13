import { HttpErrorResponse } from '@angular/common/http';

// URL base de la API propia (carpeta backend/). Debe estar corriendo con: npm run dev
export const API_URL = 'http://localhost:8080/api';

// La API responde los errores como { ok: false, msg: '...' }; aquí se saca ese mensaje.
// status 0 significa que ni siquiera se pudo conectar (la API está apagada).
export function mensajeDeError(error: HttpErrorResponse, porDefecto = 'Ocurrió un error, intenta de nuevo.'): string {
  if (error.status === 0) return 'No se pudo conectar con el servidor. ¿Está corriendo la API?';
  return error.error?.msg ?? porDefecto;
}
