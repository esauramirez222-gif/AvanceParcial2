import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { NotificacionService } from '../../services/notificacion.service';
import { mensajeDeError } from '../../utils/api';

// Formulario basado en plantilla (Template Form) con ngModel.
@Component({
  selector: 'app-login-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.page.html',
  styleUrl: './login.page.css',
})
export class LoginPage {
  public credencialesInvalidas: boolean = false;
  public mostrarContrasena: boolean = false;
  public enviando: boolean = false;

  constructor(
    private authService: AuthService,
    private notificacion: NotificacionService,
    private router: Router,
  ) {
    // Si ya hay sesión no tiene sentido mostrar el login
    if (this.authService.estaAutenticado) {
      this.router.navigate(['/']);
    }
  }

  iniciarSesion(form: NgForm): void {
    this.credencialesInvalidas = false;
    if (form.invalid || this.enviando) return;

    this.enviando = true;

    // El login del AuthService guarda el token; si sale bien se manda a cada quien a su pantalla
    this.authService.login(form.value.correo, form.value.contrasena).subscribe({
      next: () => {
        this.enviando = false;
        this.notificacion.mostrar(`¡Hola, ${this.authService.usuarioActual?.nombre}!`);

        // Administrador -> panel; cliente -> donde se había quedado o al catálogo
        if (this.authService.esAdmin) {
          this.router.navigateByUrl('/admin');
        } else {
          const destino = this.authService.rutaPendiente ?? '/catalogo';
          this.authService.rutaPendiente = null;
          this.router.navigateByUrl(destino);
        }
      },
      // 401 = correo o contraseña incorrectos; cualquier otro error se avisa con el mensaje del servidor
      error: err => {
        this.enviando = false;
        if (err.status == 401) this.credencialesInvalidas = true;
        else this.notificacion.mostrar(mensajeDeError(err, 'Error al iniciar sesión'), 'error');
      }
    });
  }

  // Atajo para la demostración: llena el formulario con una cuenta de prueba
  usarCuentaDemo(form: NgForm, tipo: 'cliente' | 'admin'): void {
    form.setValue({
      correo: tipo === 'cliente' ? 'cliente@tecnostore.mx' : 'admin@tecnostore.mx',
      contrasena: tipo === 'cliente' ? 'cliente123' : 'admin1234',
    });
  }
}
