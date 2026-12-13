import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormCheckComponent,
  FormCheckInputDirective, FormCheckLabelDirective, FormControlDirective, FormLabelDirective, RowComponent, SpinnerComponent } from '@coreui/angular';
import Swal from 'sweetalert2';

import { AuthService } from '../../auth/auth.service';
import { IdentificacionDirective } from '../../core/identificacion.directive';
import { normalizarColor, urlLogo } from '../../core/marca';
import { MarcaService } from '../../core/marca.service';
import { environment } from '../../../environments/environment';
import { avisosColores, erroresInstitucion, errorArchivoLogo, InstitucionDatos, institucionDesdeApi, textoVistaPrevia } from '../models/institucion.model';
import { InstitucionService } from '../services/institucion.service';

@Component({
  selector: 'app-institucion',
  imports: [CommonModule, FormsModule, IdentificacionDirective, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, AlertComponent, FormControlDirective, FormLabelDirective, FormCheckComponent, FormCheckInputDirective,
    FormCheckLabelDirective, SpinnerComponent],
  templateUrl: './institucion.component.html',
  styles: [`
    .muestra { display: flex; border: 1px solid var(--cui-border-color); border-radius: .5rem; overflow: hidden; min-height: 210px; }
    .muestra-menu { width: 190px; padding: .75rem; display: flex; flex-direction: column; gap: .5rem; font-size: .8rem; }
    .muestra-menu img { height: 44px; object-fit: contain; align-self: flex-start; }
    .muestra-menu .item { opacity: .78; } .muestra-menu .item.activo { opacity: 1; font-weight: 600; }
    .muestra-cuerpo { flex: 1; padding: .75rem; background: var(--cui-tertiary-bg); }
    .muestra-encabezado { border-radius: .375rem .375rem 0 0; padding: .5rem .75rem; font-weight: 600; font-size: .85rem; }
    .muestra-tarjeta { background: var(--cui-body-bg); border-radius: 0 0 .375rem .375rem; padding: .75rem; font-size: .8rem; }
    .escudo { width: 160px; height: 160px; object-fit: contain; border: 1px dashed var(--cui-border-color); border-radius: .5rem; padding: .5rem; background: var(--cui-body-bg); }
    input[type=color] { width: 3rem; height: 2.4rem; padding: .15rem; }
  `]
})
export class InstitucionComponent implements OnInit {
  datos: InstitucionDatos | null = null;
  logoPropio = false;
  logoUrl = '';
  archivo: File | null = null;
  vistaArchivo: string | null = null;
  cargando = true;
  guardando = false;
  validado = false;
  readonly textoVistaPrevia = textoVistaPrevia;

  constructor(public auth: AuthService, private servicio: InstitucionService, private marca: MarcaService) { }

  get puedeEditar(): boolean { return this.auth.tienePermiso('SIS_INSTITUCION_EDITAR'); }
  get avisos(): string[] { return this.datos ? avisosColores(this.datos) : []; }

  ngOnInit(): void {
    this.servicio.get().subscribe({
      next: (r) => {
        this.datos = institucionDesdeApi(r);
        this.logoPropio = !!r.marca?.logo_propio;
        this.logoUrl = urlLogo(environment.API_URL, r.marca);
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudieron cargar los datos de la institución. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  /** El selector de color y la caja de texto editan el mismo valor */
  colorDesdeTexto(campo: 'color_primario' | 'color_menu', valor: string): void {
    const c = normalizarColor(valor);
    if (c && this.datos) { this.datos[campo] = c; }
  }

  errores(): string[] {
    return this.datos ? erroresInstitucion(this.datos) : [];
  }

  guardar(): void {
    if (!this.datos) { return; }
    this.validado = true;
    const errores = this.errores();
    if (errores.length) {
      Swal.fire('Atención', errores.join('<br>'), 'warning');
      return;
    }
    this.guardando = true;
    this.servicio.guardar({ ...this.datos, sistema_siglas: this.datos.sistema_siglas.trim().toUpperCase() }).subscribe({
      next: (r) => {
        this.guardando = false;
        this.marca.aplicar(r.marca); // los colores y el nombre cambian en toda la aplicación sin recargar
        Swal.fire('Listo', r.msg, 'success');
      },
      error: (e) => { this.guardando = false; Swal.fire('No se pudo guardar', e.error?.msg ?? e.message, 'error'); }
    });
  }

  elegirArchivo(evento: Event): void {
    const f = (evento.target as HTMLInputElement).files?.[0] ?? null;
    const error = errorArchivoLogo(f);
    if (error) {
      Swal.fire('Atención', error, 'warning');
      (evento.target as HTMLInputElement).value = '';
      this.archivo = null;
      this.vistaArchivo = null;
      return;
    }
    this.archivo = f;
    this.vistaArchivo = f ? URL.createObjectURL(f) : null;
  }

  subirLogo(): void {
    if (!this.archivo) { return; }
    this.guardando = true;
    this.servicio.subirLogo(this.archivo).subscribe({
      next: (r) => this.trasLogo(r.msg, r.marca),
      error: (e) => { this.guardando = false; Swal.fire('No se pudo subir el escudo', e.error?.msg ?? e.message, 'error'); }
    });
  }

  quitarLogo(): void {
    Swal.fire({ title: 'Quitar el escudo', text: 'Se usará el emblema genérico en el menú, el inicio de sesión y los reportes.', icon: 'question',
                showCancelButton: true, confirmButtonText: 'Quitar', cancelButtonText: 'Cancelar' })
      .then(x => {
        if (!x.isConfirmed) { return; }
        this.guardando = true;
        this.servicio.quitarLogo().subscribe({
          next: (r) => this.trasLogo(r.msg, r.marca),
          error: (e) => { this.guardando = false; Swal.fire('No se pudo quitar el escudo', e.error?.msg ?? e.message, 'error'); }
        });
      });
  }

  private trasLogo(msg: string, m: Parameters<MarcaService['aplicar']>[0]): void {
    this.guardando = false;
    this.marca.aplicar(m);
    this.logoPropio = !!m?.logo_propio;
    this.logoUrl = urlLogo(environment.API_URL, { logo_version: m?.logo_version ?? 'generico' });
    this.archivo = null;
    this.vistaArchivo = null;
    Swal.fire('Listo', msg, 'success');
  }
}
