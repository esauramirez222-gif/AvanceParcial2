// Respuesta de POST, PUT y DELETE de la API: { ok, msg, data }
export interface RespuestaApi<T> {
  ok: boolean;
  msg: string;
  data: T;
}
