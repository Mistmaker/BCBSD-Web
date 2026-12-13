import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective,
  FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import { catchError, forkJoin, of } from 'rxjs';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import { PersonalModel } from '../../../tthh/models/personal.model';
import { PersonalService } from '../../../tthh/services/personal.service';
import {
  ConfigOrdenTrabajo, erroresOrdenTrabajo, filtrarUnidades, OrdenTrabajoGuardar, OrdenTrabajoModel, textoUnidad, unidadesPorArea, validoHastaPorDefecto,
  VehiculoOrdenTrabajo
} from '../../models/ordenes-trabajo.model';
import { OperadorOrdenTrabajo, OrdenesTrabajoService } from '../../services/ordenes-trabajo.service';
import { colorPrimarioActual } from '../../../core/marca';

@Component({
  selector: 'app-orden-trabajo-form',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, BadgeComponent, AlertComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, SpinnerComponent],
  templateUrl: './orden-trabajo-form.component.html',
  styles: [`
    .unidad { display: flex; align-items: center; gap: .6rem; width: 100%; text-align: left; padding: .45rem .6rem; border: 1px solid var(--cui-border-color);
              border-radius: .5rem; background: var(--cui-body-bg); color: var(--cui-body-color); }
    .unidad:hover:not(:disabled) { border-color: #3c8dbc; }
    .unidad.sel { border-color: #3c8dbc; background: rgba(60, 141, 188, .12); }
    .unidad:disabled { opacity: .6; }
    .check { flex: 0 0 auto; width: 1.9rem; height: 1.9rem; border-radius: 50%; border: 3px solid #3c8dbc; display: flex; align-items: center;
             justify-content: center; color: transparent; }
    .unidad.sel .check { background: #3c8dbc; color: #fff; }
    .unidad small { color: var(--cui-secondary-color); }
  `]
})
export class OrdenTrabajoFormComponent implements OnInit {
  orden: OrdenTrabajoModel | null = null;
  config: ConfigOrdenTrabajo = { tipos: [], cargos: [], director: null, responsable: null, vehiculos: [], destinos: [], fecha_emision: '', valido_hasta: '', validez_dias: 0 };
  personal: PersonalModel[] = [];
  operadores: OperadorOrdenTrabajo[] = [];
  datos: OrdenTrabajoGuardar = this.vacia();
  seleccion = new Set<number>();
  filtroUnidades = '';
  cargando = true;
  guardando = false;
  validado = false;
  readonly textoUnidad = textoUnidad;

  constructor(public auth: AuthService, private servicio: OrdenesTrabajoService, private personalService: PersonalService, private pdf: PdfService,
              private route: ActivatedRoute, private router: Router) { }

  get puedeEditar(): boolean { return this.auth.tienePermiso('ADM_ORDEN_TRABAJO_GESTIONAR') && this.orden?.orden_estado !== 'ANULADA'; }
  get esNueva(): boolean { return !this.orden; }
  get grupos() { return unidadesPorArea(filtrarUnidades(this.config.vehiculos, this.filtroUnidades)); }
  get directorNombre(): string { return this.orden ? (this.orden.director_nombre ?? '') : (this.config.director?.nombre_completo ?? ''); }
  /** Cargos sugeridos: el puesto del responsable y los del parámetro ODT_CARGOS_RESPONSABLE */
  get cargosSugeridos(): string[] {
    const puesto = this.personal.find(p => p.ppersonal_id === this.datos.responsable_id)?.puesto_nombre;
    return Array.from(new Set([puesto, ...this.config.cargos].filter((x): x is string => !!x)));
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const ordenId = id && id !== 'nuevo' ? Number(id) : null;
    forkJoin({
      config: this.servicio.getConfig(),
      personal: this.personalService.getTodos(),
      // el operador es opcional: si no se puede cargar la lista, se llena a mano en el impreso
      operadores: this.servicio.getOperadores().pipe(catchError(() => of([] as OperadorOrdenTrabajo[]))),
      orden: ordenId ? this.servicio.getById(ordenId) : of(null),
    }).subscribe({
      next: ({ config, personal, operadores, orden }) => {
        this.config = config;
        this.personal = personal;
        this.operadores = operadores;
        if (orden) {
          this.cargarOrden(orden);
        } else {
          this.datos.orden_fecha_emision = config.fecha_emision.replace(' ', 'T');
          this.datos.orden_valido_hasta = config.valido_hasta;
          this.datos.orden_tipo_trabajo = config.tipos[0] ?? '';
          if (config.director) {
            this.datos.director_id = config.director.ppersonal_id;
            this.datos.director_cargo = config.director.cargo ?? config.director.puesto_nombre ?? '';
          }
          if (config.responsable) {
            this.datos.responsable_id = config.responsable.ppersonal_id;
            this.datos.responsable_cargo = config.responsable.puesto_nombre ?? '';
          }
        }
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar la información. ' + (e.error?.msg ?? e.error?.error ?? e.message), 'error'); }
    });
  }

  private vacia(): OrdenTrabajoGuardar {
    return { vehiculos: [], orden_tipo_trabajo: '', orden_destino: '', orden_fecha_emision: '', orden_valido_hasta: '', orden_fecha_utilizacion: '',
             operador_id: null, responsable_id: null,
             responsable_cargo: '', director_id: null, director_cargo: '', orden_observaciones: '' };
  }

  private cargarOrden(o: OrdenTrabajoModel): void {
    this.orden = o;
    this.datos = {
      orden_id: o.orden_id, fk_vehiculo_id: o.fk_vehiculo_id, orden_tipo_trabajo: o.orden_tipo_trabajo, orden_destino: o.orden_destino,
      orden_fecha_emision: o.orden_fecha_emision.replace(' ', 'T'), orden_valido_hasta: o.orden_valido_hasta,
      orden_fecha_utilizacion: o.orden_fecha_utilizacion ?? '', operador_id: o.operador_id, responsable_id: o.responsable_id,
      responsable_cargo: o.responsable_cargo ?? '', director_id: o.director_id, director_cargo: o.director_cargo ?? '', orden_observaciones: o.orden_observaciones ?? '',
    };
    this.seleccion = new Set([o.fk_vehiculo_id]);
    if (o.operador_id && !this.operadores.some(x => x.conductor_id === o.operador_id)) {
      this.operadores = [...this.operadores, { conductor_id: o.operador_id, nombre_completo: o.operador_nombre ?? `Operador ${o.operador_id}` }];
    }
    // Una orden ya emitida puede ser de una unidad que hoy no está activa: se muestra igual
    if (!this.config.vehiculos.some(v => v.vehiculo_id === o.fk_vehiculo_id)) {
      this.config.vehiculos = [...this.config.vehiculos, { vehiculo_id: o.fk_vehiculo_id, vehiculo_sigla: o.vehiculo_sigla, vehiculo_placa: o.vehiculo_placa,
        vehiculo_marca: o.vehiculo_marca, vehiculo_modelo: o.vehiculo_modelo, vehiculo_tipo: o.vehiculo_tipo, vehiculo_motor: o.vehiculo_motor,
        vehiculo_chasis: o.vehiculo_chasis, vehiculo_unidad: o.vehiculo_unidad }];
    }
  }

  /** Nueva: marca o desmarca (varias). Edición: la orden es de una sola unidad. */
  alternar(v: VehiculoOrdenTrabajo): void {
    if (!this.puedeEditar) { return; }
    if (this.esNueva) {
      this.seleccion.has(v.vehiculo_id) ? this.seleccion.delete(v.vehiculo_id) : this.seleccion.add(v.vehiculo_id);
    } else {
      this.seleccion = new Set([v.vehiculo_id]);
    }
    this.sincronizarSeleccion();
  }

  /** Marca o desmarca todas las unidades visibles de un área */
  alternarArea(vehiculos: VehiculoOrdenTrabajo[]): void {
    const todas = vehiculos.every(v => this.seleccion.has(v.vehiculo_id));
    vehiculos.forEach(v => todas ? this.seleccion.delete(v.vehiculo_id) : this.seleccion.add(v.vehiculo_id));
    this.sincronizarSeleccion();
  }

  limpiarSeleccion(): void {
    this.seleccion.clear();
    this.sincronizarSeleccion();
  }

  private sincronizarSeleccion(): void {
    if (this.esNueva) {
      // En el orden de la lista, para que los números sigan el orden en pantalla
      this.datos.vehiculos = this.config.vehiculos.map(v => v.vehiculo_id).filter(id => this.seleccion.has(id));
    } else {
      this.datos.fk_vehiculo_id = [...this.seleccion][0] ?? null;
    }
  }

  todasMarcadas(vehiculos: VehiculoOrdenTrabajo[]): boolean {
    return vehiculos.length > 0 && vehiculos.every(v => this.seleccion.has(v.vehiculo_id));
  }

  alElegirResponsable(persona: PersonalModel | null): void {
    this.datos.responsable_cargo = persona?.puesto_nombre ?? '';
  }

  /** Al cambiar la emisión (nueva) se recalcula "válido hasta" con la regla del parámetro */
  alCambiarEmision(): void {
    if (this.esNueva && this.datos.orden_fecha_emision) {
      this.datos.orden_valido_hasta = validoHastaPorDefecto(this.datos.orden_fecha_emision, this.config.validez_dias);
    }
  }

  errores(): string[] {
    return erroresOrdenTrabajo(this.datos, !this.esNueva);
  }

  guardar(): void {
    this.validado = true;
    const errores = this.errores();
    if (errores.length) {
      Swal.fire('Atención', errores.join('<br>'), 'warning');
      return;
    }
    if (this.guardando) { return; }
    if (!this.esNueva) {
      this.guardando = true;
      this.servicio.editar(this.datos).subscribe({
        next: (r) => { this.guardando = false; Swal.fire('Listo', `${r.msg}: ${r.orden_codigo}`, 'success'); this.router.navigate(['/admin/ordenes-trabajo']); },
        error: (e) => { this.guardando = false; Swal.fire('No se pudo guardar', e.error?.msg ?? e.error?.error ?? e.message, 'error'); }
      });
      return;
    }
    const n = this.datos.vehiculos?.length ?? 0;
    Swal.fire({ icon: 'question', title: n === 1 ? 'Emitir 1 orden de trabajo' : `Emitir ${n} órdenes de trabajo`,
                text: `${this.datos.orden_tipo_trabajo} en ${this.datos.orden_destino.trim().toUpperCase()}. Se genera una orden por cada unidad.`,
                showCancelButton: true, confirmButtonText: 'Emitir', cancelButtonText: 'Cancelar' })
      .then(x => {
        if (!x.isConfirmed) { return; }
        this.guardando = true;
        this.servicio.emitir(this.datos).subscribe({
          next: (r) => {
            this.guardando = false;
            const codigos = r.ordenes.map(o => o.orden_codigo);
            const rango = codigos.length > 1 ? `${codigos[0]} a ${codigos[codigos.length - 1]}` : codigos[0];
            Swal.fire({ icon: 'success', title: r.msg, text: rango, showCancelButton: true, confirmButtonText: 'Imprimir', cancelButtonText: 'Cerrar' })
              .then(y => {
                if (y.isConfirmed) { this.pdf.abrir(this.servicio.urlPdfLote(r.lote)); }
                this.router.navigate(['/admin/ordenes-trabajo']);
              });
          },
          error: (e) => { this.guardando = false; Swal.fire('No se pudo emitir', e.error?.msg ?? e.error?.error ?? e.message, 'error'); }
        });
      });
  }

  imprimir(): void {
    if (this.orden) { this.pdf.abrir(this.servicio.urlPdf(this.orden.orden_id)); }
  }

  anular(): void {
    if (!this.orden) { return; }
    Swal.fire({ title: `Anular ${this.orden.orden_codigo}`, input: 'text', inputLabel: 'Motivo de la anulación', showCancelButton: true,
                confirmButtonText: 'Anular', cancelButtonText: 'Cancelar', confirmButtonColor: colorPrimarioActual(),
                inputValidator: (v) => v?.trim() ? undefined : 'Indique el motivo' })
      .then(x => {
        if (!x.isConfirmed) { return; }
        this.servicio.anular(this.orden!.orden_id, x.value.trim()).subscribe({
          next: (r) => { Swal.fire('Listo', r.msg, 'success'); this.router.navigate(['/admin/ordenes-trabajo']); },
          error: (e) => Swal.fire('No se pudo anular', e.error?.msg ?? e.message, 'error'),
        });
      });
  }
}
