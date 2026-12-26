import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective,
  FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import { NgLabelTemplateDirective, NgOptionTemplateDirective, NgSelectComponent } from '@ng-select/ng-select';
import Swal from 'sweetalert2';

import { IntervencionesService } from '../../subjefatura/services/intervenciones.service';
import { CatalogosDespacho, colorEstadoParte, DespachoResumen, EncabezadoParte, erroresEncabezado, TIPOS_PARTE } from '../models/partes.model';
import { ParteService } from '../services/parte.service';

/** Despacho de emergencias (OPE_DESPACHO): crea el encabezado del parte, que queda PENDIENTE hasta que lo complete quien atendió */
@Component({
  selector: 'app-despacho',
  imports: [CommonModule, FormsModule, NgSelectComponent, NgLabelTemplateDirective, NgOptionTemplateDirective, RowComponent, ColComponent, CardComponent, CardHeaderComponent,
    CardBodyComponent, ButtonDirective, BadgeComponent, AlertComponent, TableDirective, FormControlDirective, FormLabelDirective, FormSelectDirective],
  templateUrl: './despacho.component.html',
})
export class DespachoComponent implements OnInit {
  private readonly servicio = inject(ParteService);
  private readonly ubicacion = inject(IntervencionesService);
  e = new EncabezadoParte();
  cat: CatalogosDespacho = { estaciones: [], vehiculos: [], formas_aviso: [], ubicacion: null };
  despachos: DespachoResumen[] = [];
  provincias: any[] = [];
  cantones: any[] = [];
  parroquias: any[] = [];
  validado = false;
  guardando = false;
  error = '';
  readonly tipos = TIPOS_PARTE;
  readonly colorEstado = colorEstadoParte;

  get errores(): string[] { return this.validado ? erroresEncabezado(this.e) : []; }
  get pendientes(): number { return this.despachos.filter(d => d.parte_estado === 'PENDIENTE').length; }

  ngOnInit(): void {
    this.servicio.getCatalogosDespacho().subscribe({
      next: (c) => { this.cat = c; if (!this.e.parte_id) this.ubicacionPorDefecto(); },
      error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar las listas',
    });
    this.ubicacion.getProvincias().subscribe({ next: (d) => this.provincias = d ?? [] });
    this.cargar();
  }

  cargar(): void {
    this.servicio.getDespachos().subscribe({ next: (d) => this.despachos = d, error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar los despachos' });
  }

  private ubicacionPorDefecto(): void {
    const u = this.cat.ubicacion;
    if (!u) return;
    Object.assign(this.e, { parte_provincia: Number(u.provincia), parte_canton: Number(u.canton), parte_parroquia: Number(u.parroquia) });
    this.cargarUbicacion();
  }
  private cargarUbicacion(): void {
    if (this.e.parte_provincia) this.ubicacion.getCantones(this.e.parte_provincia).subscribe({ next: (d) => this.cantones = d ?? [] });
    if (this.e.parte_canton) this.ubicacion.getParroquias(this.e.parte_canton).subscribe({ next: (d) => this.parroquias = d ?? [] });
  }
  alCambiarProvincia(): void {
    this.e.parte_canton = this.e.parte_parroquia = null;
    this.cantones = this.parroquias = [];
    this.cargarUbicacion();
  }
  alCambiarCanton(): void {
    this.e.parte_parroquia = null;
    this.parroquias = [];
    this.cargarUbicacion();
  }

  nuevo(): void {
    this.e = new EncabezadoParte();
    this.validado = false;
    this.ubicacionPorDefecto();
  }
  editar(d: DespachoResumen): void {
    const base = new EncabezadoParte() as unknown as Record<string, unknown>;
    for (const k of [...Object.keys(base), 'parte_numero']) base[k] = (d as unknown as Record<string, unknown>)[k];
    this.e = base as unknown as EncabezadoParte;
    this.e.vehiculos = [...(d.vehiculos ?? [])];
    this.validado = false;
    this.cargarUbicacion();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  guardar(): void {
    this.validado = true;
    if (this.errores.length || this.guardando) return;
    this.guardando = true;
    this.servicio.guardarEncabezado(this.e).subscribe({
      next: (r) => { this.guardando = false; Swal.fire('Listo', r.msg, 'success'); this.nuevo(); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }
}
