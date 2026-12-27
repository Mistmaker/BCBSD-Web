import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective,
  FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { NgLabelTemplateDirective, NgOptionTemplateDirective, NgSelectComponent } from '@ng-select/ng-select';
import { catchError, debounceTime, distinctUntilChanged, forkJoin, of, Subject, switchMap } from 'rxjs';
import Swal from 'sweetalert2';

import { IdentificacionDirective } from '../../core/identificacion.directive';
import { AphHojaRuta, AphHojaRuta_medicamentos, AphHojaRuta_pacientes, AphHojaRuta_vehiculos, aplicarParte, CatalogosHojaRuta, Cie10, clavePaciente, erroresHoja,
  etiquetaPaciente, ParteOrigen, PersonalAph, personalConHoja, prepararHoja } from '../models/aph-hojaruta.model';
import { HojaRutaService } from '../services/aph/hoja-ruta.service';

/** Hoja de ruta APH (provisional, sin validar por el área). Nace de un parte de servicio. */
@Component({
  selector: 'app-aph-hoja-ruta-mantenimiento',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, NgLabelTemplateDirective, NgOptionTemplateDirective, IdentificacionDirective, RowComponent, ColComponent,
    CardComponent, CardHeaderComponent, CardBodyComponent, ButtonDirective, AlertComponent, SpinnerComponent, TableDirective, FormControlDirective, FormLabelDirective,
    FormSelectDirective],
  templateUrl: './aph-hoja-ruta-mantenimiento.component.html',
  styleUrl: './aph-hoja-ruta-mantenimiento.component.scss'
})
export class AphHojaRutaMantenimientoComponent implements OnInit {
  hoja = new AphHojaRuta();
  cat: CatalogosHojaRuta = { tipos: [], estaciones: [], vehiculos: [], personal: [], medicamentos: [], sexos: [], condiciones: [] };
  // Listas de los ng-select: campos fijos (un getter que arma la lista en cada ciclo no deja elegir)
  partes: ParteOrigen[] = [];
  personal: PersonalAph[] = [];
  cie10: Cie10[] = [];
  provincias: any[] = [];
  cantones: any[] = [];
  parroquias: any[] = [];

  cargando = true;
  guardando = false;
  /** Hoja registrada antes de enlazarse con el parte: se puede guardar sin él */
  anterior = false;
  noEncontrada = false;
  /** Tras el primer intento de guardar, los errores se muestran y desaparecen a medida que se corrigen */
  validado = false;
  readonly buscarParte$ = new Subject<string>();
  readonly buscarCie$ = new Subject<string>();
  readonly etiquetaPaciente = etiquetaPaciente;
  readonly mismoCie = (a: Cie10, b: Cie10) => a?.cie_id === b?.cie_id;
  private readonly destroyRef = inject(DestroyRef);

  constructor(private servicio: HojaRutaService, private route: ActivatedRoute, private router: Router) { }

  get errores(): string[] { return this.validado ? erroresHoja(this.hoja, !this.anterior) : []; }
  get esNueva(): boolean { return !this.hoja.aph_hojaruta_id; }

  ngOnInit(): void {
    this.buscarParte$.pipe(debounceTime(300), distinctUntilChanged(), switchMap(t => this.servicio.getPartes((t ?? '').trim()).pipe(catchError(() => of([])))),
      takeUntilDestroyed(this.destroyRef)).subscribe(d => this.partes = d);
    this.buscarCie$.pipe(debounceTime(300), distinctUntilChanged(), switchMap(t => (t ?? '').trim().length < 3 ? of([]) : this.servicio.getCie10(t.trim()).pipe(catchError(() => of([])))),
      takeUntilDestroyed(this.destroyRef)).subscribe(d => this.cie10 = d);

    const id = this.route.snapshot.paramMap.get('id');
    const hojaId = id && id !== 'nuevo' ? Number(id) : null;
    forkJoin({
      cat: this.servicio.getCatalogos(), partes: this.servicio.getPartes(), provincias: this.servicio.getProvincias(),
      hoja: hojaId ? this.servicio.getById(hojaId) : of(null),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ cat, partes, provincias, hoja }) => {
        this.cat = cat;
        this.partes = partes;
        this.provincias = provincias ?? [];
        if (hoja) {
          this.hoja = prepararHoja(hoja);
          this.anterior = !hoja.fk_parte_id;
          this.asegurarParte();
          this.cargarUbicacion();
        } else {
          this.agregarVehiculo();
        }
        this.personal = personalConHoja(cat.personal, this.hoja);
        this.cargando = false;
      },
      error: (e) => {
        this.cargando = false;
        this.noEncontrada = true;
        Swal.fire('Error', e.error?.msg ?? e.error?.error ?? 'No se pudo cargar la hoja de ruta', 'error');
      }
    });
  }

  /** El parte de la hoja puede no estar entre los más recientes */
  private asegurarParte(): void {
    const { fk_parte_id: id, parte_numero: numero } = this.hoja;
    if (id && !this.partes.some(p => p.parte_id === id)) this.partes = [{ parte_id: id, parte_numero: numero ?? `Parte ${id}` }, ...this.partes];
  }

  alElegirParte(parte: ParteOrigen | undefined): void {
    if (!parte) return;
    this.servicio.getDesdeParte(parte.parte_id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (d) => {
        if (this.hoja.fk_parte_id !== parte.parte_id) return; // eligió otro mientras respondía
        if (this.esNueva) {
          aplicarParte(this.hoja, d);
          this.personal = personalConHoja(this.cat.personal, this.hoja);
          this.cargarUbicacion();
        }
      },
      error: (e) => {
        this.hoja.fk_parte_id = null;
        Swal.fire('Atención', e.error?.msg ?? 'No se pudo leer el parte', 'warning');
      }
    });
  }

  // ---- Ubicación ----
  private cargarUbicacion(): void {
    if (this.hoja.state_id) this.servicio.getCantones(this.hoja.state_id).subscribe(d => this.cantones = d ?? []);
    if (this.hoja.town_id) this.servicio.getParroquias(this.hoja.town_id).subscribe(d => this.parroquias = d ?? []);
  }
  alCambiarProvincia(): void {
    this.hoja.town_id = this.hoja.fk_parroquia_id = null;
    this.cantones = this.parroquias = [];
    this.cargarUbicacion();
  }
  alCambiarCanton(): void {
    this.hoja.fk_parroquia_id = null;
    this.parroquias = [];
    this.cargarUbicacion();
  }

  // ---- Detalles ----
  agregarVehiculo(): void { this.hoja.vehiculos.push(new AphHojaRuta_vehiculos()); }
  agregarPaciente(): void {
    const p = new AphHojaRuta_pacientes();
    p.clave = clavePaciente(this.hoja.pacientes.map(x => x.clave ?? ''));
    this.hoja.pacientes.push(p);
  }
  async quitarPaciente(i: number): Promise<void> {
    const clave = this.hoja.pacientes[i].clave;
    const suyos = this.hoja.medicamentos.filter(m => m.fk_paciente_clave === clave).length;
    if (suyos) {
      const r = await Swal.fire({ title: '¿Quitar al paciente?', text: `También se quitarán ${suyos} medicamento(s) registrados para él.`, icon: 'warning',
        showCancelButton: true, confirmButtonText: 'Quitar', cancelButtonText: 'Cancelar' });
      if (!r.isConfirmed) return;
    }
    this.hoja.pacientes.splice(i, 1);
    this.hoja.medicamentos = this.hoja.medicamentos.filter(m => m.fk_paciente_clave !== clave);
  }
  agregarMedicamento(): void {
    const m = new AphHojaRuta_medicamentos();
    if (this.hoja.pacientes.length === 1) m.fk_paciente_clave = this.hoja.pacientes[0].clave ?? null;
    this.hoja.medicamentos.push(m);
  }
  /** Al escribir un medicamento conocido se propone su presentación */
  alElegirMedicamento(m: AphHojaRuta_medicamentos): void {
    const c = this.cat.medicamentos.find(x => x.nombre === (m.fk_medicamento_nombre ?? '').trim().toUpperCase());
    if (c?.presentacion && !m.aph_hojaruta_medicamento_presentacion) m.aph_hojaruta_medicamento_presentacion = c.presentacion;
  }

  guardar(): void {
    this.validado = true;
    if (this.errores.length) {
      Swal.fire('Atención', 'Revise los datos marcados al final del formulario.', 'warning');
      return;
    }
    this.guardando = true;
    this.servicio.guardar(this.hoja).subscribe({
      next: (r) => {
        this.guardando = false;
        Swal.fire('Listo', r.msg, 'success');
        this.router.navigate(['../'], { relativeTo: this.route });
      },
      error: (e) => {
        this.guardando = false;
        Swal.fire('Error', e.error?.msg ?? 'No se pudo guardar la hoja de ruta', 'error');
      }
    });
  }
}
