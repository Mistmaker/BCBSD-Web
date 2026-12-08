import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BadgeComponent, ButtonCloseDirective, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective,
  FormLabelDirective, FormSelectDirective, ModalBodyComponent, ModalComponent, ModalFooterComponent, ModalHeaderComponent, ModalTitleDirective,
  RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import {
  AsignacionPuesto, CatalogosHistorial, colorSituacion, ContratoGuardar, contratoAFormulario, ContratoModel, diasHasta, fechaISO, HistorialPersonal,
  MovimientoGuardar, nuevoContrato, numeroRenovacion, puedeRenovarse, situacionEnHistorial, validarContrato, validarMovimiento
} from '../../models/historial-personal.model';
import { HistorialPersonalService } from '../../services/historial-personal.service';

const escapar = (t: string | null | undefined) => (t ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

/**
 * Talento Humano > Panel > historial de un funcionario (/tthh/personal/:id, TTHH_PERSONAL): contratos (registrar, renovar,
 * corregir, anular y PDF con TTHH_CONTRATO_GESTIONAR) y cambios de puesto (TTHH_MOVIMIENTO_REGISTRAR). Un cambio de puesto
 * no edita la asignación anterior: la cierra y crea otra, así los documentos firmados conservan el puesto de ese momento.
 */
@Component({
  selector: 'app-historial-personal',
  imports: [CommonModule, FormsModule, RouterLink, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent, ButtonDirective,
    ButtonCloseDirective, BadgeComponent, TableDirective, FormControlDirective, FormLabelDirective, FormSelectDirective, SpinnerComponent,
    ModalComponent, ModalHeaderComponent, ModalTitleDirective, ModalBodyComponent, ModalFooterComponent],
  templateUrl: './historial-personal.component.html'
})
export class HistorialPersonalComponent implements OnInit {
  personalId = 0;
  datos: HistorialPersonal | null = null;
  catalogos: CatalogosHistorial | null = null;
  cargando = true;
  guardando = false;
  verAnulados = false;
  readonly hoy = fechaISO(new Date());
  readonly colorSituacion = colorSituacion;
  readonly diasHasta = diasHasta;

  // Formulario de contrato
  contrato: ContratoGuardar | null = null;
  contratoAnterior: ContratoModel | null = null;
  pdf: File | null = null;
  errorPdf = '';

  // Formulario de cambio de puesto
  movimiento: MovimientoGuardar | null = null;

  constructor(public auth: AuthService, private route: ActivatedRoute, private servicio: HistorialPersonalService, private pdfService: PdfService) { }

  ngOnInit(): void {
    this.servicio.getCatalogos().subscribe({ next: (c) => this.catalogos = c });
    // La misma pantalla se reutiliza al pasar de un funcionario a otro: se recarga con cada :id
    this.route.paramMap.subscribe(p => {
      this.personalId = Number(p.get('id'));
      this.datos = null;
      this.cargar();
    });
  }

  cargar(): void {
    this.cargando = true;
    this.servicio.getHistorial(this.personalId).subscribe({
      next: (d) => { this.datos = d; this.cargando = false; },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar el historial. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  get puedeContratos(): boolean { return this.auth.tienePermiso('TTHH_CONTRATO_GESTIONAR'); }
  get puedeMovimientos(): boolean { return this.auth.tienePermiso('TTHH_MOVIMIENTO_REGISTRAR'); }

  get contratos(): ContratoModel[] {
    return (this.datos?.contratos ?? []).filter(c => this.verAnulados || c.contrato_estado === 'ACTIVO');
  }

  get anulados(): number {
    return (this.datos?.contratos ?? []).filter(c => c.contrato_estado === 'ANULADO').length;
  }

  /** Asignaciones vigentes (EN FUNCIONES con puesto activo): origen de un cambio de puesto y destino por defecto de un contrato */
  get vigentes(): AsignacionPuesto[] {
    return (this.datos?.asignaciones ?? []).filter(a => a.vigente);
  }

  situacion(c: ContratoModel) {
    return situacionEnHistorial(c, this.datos?.contratos ?? [], this.hoy, this.datos?.personal.dias_aviso ?? 30);
  }

  renovable(c: ContratoModel): boolean {
    return puedeRenovarse(c, this.datos?.contratos ?? []);
  }

  renovacion(c: ContratoModel): number {
    return numeroRenovacion(c, this.datos?.contratos ?? []);
  }

  // ---- Contratos ----
  nuevo(): void {
    this.abrirContrato(nuevoContrato(this.personalId, this.vigentes[0]?.ppersonal_id ?? null), null);
  }

  renovar(c: ContratoModel): void {
    this.abrirContrato(nuevoContrato(this.personalId, this.vigentes[0]?.ppersonal_id ?? null, c), c);
  }

  corregir(c: ContratoModel): void {
    const anterior = (this.datos?.contratos ?? []).find(x => x.contrato_id === c.fk_contrato_anterior) ?? null;
    this.abrirContrato(contratoAFormulario(c, this.personalId), anterior);
  }

  private abrirContrato(c: ContratoGuardar, anterior: ContratoModel | null): void {
    this.contrato = c;
    this.contratoAnterior = anterior;
    this.pdf = null;
    this.errorPdf = '';
  }

  get errorContrato(): string | null {
    return this.contrato ? validarContrato(this.contrato, this.datos?.contratos ?? [], this.contratoAnterior) : null;
  }

  elegirPdf(evento: Event): void {
    const archivo = (evento.target as HTMLInputElement).files?.[0] ?? null;
    const max = this.catalogos?.pdf_max_mb ?? 10;
    this.errorPdf = '';
    if (archivo && archivo.type !== 'application/pdf' && !archivo.name.toLowerCase().endsWith('.pdf')) {
      this.errorPdf = 'El archivo debe ser un PDF';
    } else if (archivo && archivo.size > max * 1024 * 1024) {
      this.errorPdf = `El archivo supera ${max} MB`;
    }
    this.pdf = this.errorPdf ? null : archivo;
  }

  guardarContrato(): void {
    if (!this.contrato || this.errorContrato || this.errorPdf) { return; }
    this.guardando = true;
    this.servicio.guardarContrato(this.contrato, this.pdf).subscribe({
      next: (r) => { this.guardando = false; this.contrato = null; Swal.fire('Listo', r.msg, 'success'); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('No se guardó', e.error?.msg ?? e.message, 'error'); }
    });
  }

  async subirPdf(c: ContratoModel): Promise<void> {
    const r = await Swal.fire({
      title: c.tiene_pdf ? 'Reemplazar el PDF del contrato' : 'Adjuntar el PDF del contrato',
      text: c.tiene_pdf ? 'El PDF actual se conserva en el histórico de documentos.' : undefined,
      input: 'file', inputAttributes: { accept: 'application/pdf', 'aria-label': 'PDF del contrato' },
      showCancelButton: true, confirmButtonText: 'Subir', cancelButtonText: 'Cancelar',
      inputValidator: (valor) => {
        const f = valor as File | null;
        const max = this.catalogos?.pdf_max_mb ?? 10;
        return !f ? 'Seleccione el PDF' : f.size > max * 1024 * 1024 ? `El archivo supera ${max} MB` : null;
      },
    });
    if (!r.isConfirmed || !r.value) { return; }
    this.servicio.subirPdf(c.contrato_id, r.value).subscribe({
      next: (x) => { Swal.fire('Listo', x.msg, 'success'); this.cargar(); },
      error: (e) => Swal.fire('No se guardó', e.error?.msg ?? e.message, 'error')
    });
  }

  verPdf(c: ContratoModel): void {
    this.pdfService.abrir(this.servicio.urlPdf(c.contrato_id));
  }

  async anular(c: ContratoModel): Promise<void> {
    const r = await Swal.fire({
      title: 'Anular contrato', icon: 'warning',
      text: 'El contrato queda en el historial como ANULADO. Indique el motivo.',
      input: 'text', inputAttributes: { 'aria-label': 'Motivo de la anulación' },
      showCancelButton: true, confirmButtonText: 'Anular', cancelButtonText: 'Cancelar', confirmButtonColor: '#bf0411',
      inputValidator: (v) => String(v ?? '').trim().length < 5 ? 'Indique el motivo de la anulación' : null,
    });
    if (!r.isConfirmed) { return; }
    this.servicio.anularContrato(c.contrato_id, r.value.trim()).subscribe({
      next: (x) => { Swal.fire('Listo', x.msg, 'success'); this.cargar(); },
      error: (e) => Swal.fire('No se anuló', e.error?.msg ?? e.message, 'error')
    });
  }

  // ---- Cambio de puesto ----
  nuevoMovimiento(): void {
    this.movimiento = { fk_ppersonal_anterior: this.vigentes[0]?.ppersonal_id ?? null, fk_puesto_nuevo: null, movimiento_fecha: this.hoy,
                        movimiento_motivo: '', movimiento_documento: '' };
  }

  get asignacionOrigen(): AsignacionPuesto | null {
    return this.vigentes.find(a => a.ppersonal_id === Number(this.movimiento?.fk_ppersonal_anterior)) ?? null;
  }

  get errorMovimiento(): string | null {
    return this.movimiento ? validarMovimiento({ ...this.movimiento, fk_puesto_nuevo: Number(this.movimiento.fk_puesto_nuevo) || null },
      this.asignacionOrigen, this.hoy) : null;
  }

  async guardarMovimiento(): Promise<void> {
    if (!this.movimiento || this.errorMovimiento) { return; }
    const puesto = this.catalogos?.puestos.find(p => p.puesto_id === Number(this.movimiento?.fk_puesto_nuevo));
    const ok = await Swal.fire({
      title: 'Confirmar cambio de puesto', icon: 'question', showCancelButton: true, confirmButtonText: 'Registrar', cancelButtonText: 'Cancelar',
      html: `<p><strong>${escapar(this.asignacionOrigen?.puesto_nombre)}</strong> → <strong>${escapar(puesto?.puesto_nombre)}</strong></p>
             <p class="small">Desde ese momento los selects de órdenes, partes y demás documentos lo mostrarán con el puesto nuevo.
             Los documentos ya firmados conservan el puesto anterior.</p>`,
    });
    if (!ok.isConfirmed) { return; }
    this.guardando = true;
    this.servicio.registrarCambioPuesto({ ...this.movimiento, fk_puesto_nuevo: Number(this.movimiento.fk_puesto_nuevo),
                                          fk_ppersonal_anterior: Number(this.movimiento.fk_ppersonal_anterior) }).subscribe({
      next: (r) => { this.guardando = false; this.movimiento = null; Swal.fire('Listo', r.msg, 'success'); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('No se registró', e.error?.msg ?? e.message, 'error'); }
    });
  }
}
