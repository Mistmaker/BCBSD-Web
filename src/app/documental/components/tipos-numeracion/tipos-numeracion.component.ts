import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormCheckInputDirective, FormControlDirective,
  FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { Numeracion, numeroDocumento, TipoDocumento, UnidadDocumental } from '../../models/documental.model';
import { DocumentalService } from '../../services/documental.service';

/** Tipos de documento (sufijo, iniciales del firmante) y último número usado por unidad, tipo y año. */
@Component({
  selector: 'app-documental-tipos-numeracion',
  imports: [CommonModule, FormsModule, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent, ButtonDirective, BadgeComponent,
    TableDirective, FormControlDirective, FormLabelDirective, FormSelectDirective, FormCheckInputDirective, SpinnerComponent],
  templateUrl: './tipos-numeracion.component.html'
})
export class TiposNumeracionComponent implements OnInit {
  readonly anios = [new Date().getFullYear() + 1, ...Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i)];
  numeracion: Numeracion | null = null;
  unidades: UnidadDocumental[] = [];
  anio = new Date().getFullYear();
  cargando = true;
  editando: Partial<TipoDocumento> | null = null;
  secuencia: { fk_direccion_id: number | null; fk_tipo_id: number | null; secuencia_ultimo: number | null } =
    { fk_direccion_id: null, fk_tipo_id: null, secuencia_ultimo: null };

  constructor(public auth: AuthService, private servicio: DocumentalService) { }

  get puedeConfigurar(): boolean { return this.auth.tienePermiso('DOC_CONFIGURAR'); }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    forkJoin({ n: this.servicio.getNumeracion(this.anio), c: this.servicio.getCatalogos() }).subscribe({
      next: ({ n, c }) => { this.numeracion = n; this.unidades = c.unidades; this.cargando = false; },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar la numeración. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  ejemplo(t: Partial<TipoDocumento>): string {
    const n = this.numeracion;
    return n && t.tipo_sufijo
      ? numeroDocumento(n.siglas_institucion, 'DA', n.anio, 1, n.digitos, t.tipo_sufijo.toUpperCase(), t.tipo_iniciales_firmante ? 'HJPC' : null) : '';
  }

  /** Siguiente número que saldrá con el último número escrito */
  get siguiente(): string {
    const n = this.numeracion;
    const u = this.unidades.find(x => x.direccion_id === this.secuencia.fk_direccion_id);
    const t = n?.tipos.find(x => x.tipo_id === this.secuencia.fk_tipo_id);
    if (!n || !u?.direccion_siglas || !t || this.secuencia.secuencia_ultimo === null || this.secuencia.secuencia_ultimo < 0) {
      return '';
    }
    return numeroDocumento(n.siglas_institucion, u.direccion_siglas, this.anio, this.secuencia.secuencia_ultimo + 1, n.digitos, t.tipo_sufijo,
      t.tipo_iniciales_firmante ? 'INICIALES' : null);
  }

  nuevo(): void {
    this.editando = { tipo_nombre: '', tipo_sufijo: '', tipo_iniciales_firmante: false, tipo_externo: false, tipo_orden: 100, tipo_estado: 'ACTIVO' };
  }

  editar(t: TipoDocumento): void {
    this.editando = { ...t };
  }

  guardarTipo(): void {
    const t = this.editando;
    if (!t?.tipo_nombre?.trim() || !/^[A-Za-z]{1,4}$/.test(t.tipo_sufijo ?? '')) {
      Swal.fire('Revise los datos', 'Escriba el nombre y un sufijo de 1 a 4 letras', 'warning');
      return;
    }
    this.servicio.guardarTipo({ ...t, tipo_sufijo: t.tipo_sufijo!.toUpperCase() }).subscribe({
      next: (r) => { Swal.fire({ icon: 'success', title: r.msg, timer: 1500, showConfirmButton: false }); this.editando = null; this.cargar(); },
      error: (e) => Swal.fire('No se pudo guardar', e.error?.msg ?? e.message, 'error')
    });
  }

  editarSecuencia(fk_direccion_id: number, fk_tipo_id: number, ultimo: number): void {
    this.secuencia = { fk_direccion_id, fk_tipo_id, secuencia_ultimo: ultimo };
  }

  guardarSecuencia(): void {
    const s = this.secuencia;
    if (!s.fk_direccion_id || !s.fk_tipo_id || s.secuencia_ultimo === null || s.secuencia_ultimo < 0 || !Number.isInteger(s.secuencia_ultimo)) {
      Swal.fire('Revise los datos', 'Seleccione la unidad, el tipo y el último número usado (entero, 0 o más)', 'warning');
      return;
    }
    this.servicio.fijarSecuencia({ fk_direccion_id: s.fk_direccion_id, fk_tipo_id: s.fk_tipo_id, secuencia_anio: this.anio, secuencia_ultimo: s.secuencia_ultimo })
      .subscribe({
        next: (r) => { Swal.fire({ icon: 'success', title: r.msg }); this.secuencia = { fk_direccion_id: null, fk_tipo_id: null, secuencia_ultimo: null }; this.cargar(); },
        error: (e) => Swal.fire('No se pudo guardar', e.error?.msg ?? e.message, 'error')
      });
  }
}
