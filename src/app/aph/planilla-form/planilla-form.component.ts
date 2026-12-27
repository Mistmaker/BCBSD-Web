import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { PdfService } from '../../core/pdf.service';
import { colorEstadoAph } from '../models/atencion.model';
import { itemIncompleto, ItemPlanilla, Planilla, Tarifa, TIPOS_TARIFA, totalItem, totalPlanilla } from '../models/sppat.model';
import { AphService } from '../services/aph.service';

/** Planilla del SPPAT de una hoja 002: se corrige en BORRADOR; presentada solo se reabre o anula */
@Component({
  selector: 'app-aph-planilla-form',
  imports: [CommonModule, FormsModule, RouterLink, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective],
  templateUrl: './planilla-form.component.html',
})
export class PlanillaFormComponent implements OnInit {
  private readonly servicio = inject(AphService);
  private readonly pdf = inject(PdfService);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));
  private readonly auth = inject(AuthService);
  p: Planilla | null = null;
  tarifas: Tarifa[] = [];
  readonly tipos = TIPOS_TARIFA;
  readonly totalItem = totalItem;
  readonly incompleto = itemIncompleto;
  readonly color = colorEstadoAph;
  ocupado = false;
  error = '';

  get gestiona(): boolean { return this.auth.tienePermiso('APH_SPPAT_GESTIONAR'); }
  get editable(): boolean { return this.gestiona && this.p?.planilla_estado === 'BORRADOR'; }
  get total(): number { return totalPlanilla(this.p?.detalle ?? []); }

  ngOnInit(): void {
    this.cargar();
    this.servicio.getTarifas().subscribe({ next: (d) => this.tarifas = d.tarifas.filter(t => t.tarifa_estado === 'ACTIVO') });
  }
  cargar(): void { this.servicio.getPlanilla(this.id).subscribe({ next: (d) => this.p = d, error: (e) => this.error = e.error?.msg ?? e.error?.error ?? 'No se pudo cargar la planilla' }); }
  /** Al escribir un código registrado se completan la descripción, el tipo y el valor */
  ponerTarifa(d: ItemPlanilla): void {
    const t = this.tarifas.find(x => x.tarifa_codigo === d.detalle_codigo?.trim().toUpperCase());
    if (t) Object.assign(d, { detalle_codigo: t.tarifa_codigo, detalle_descripcion: t.tarifa_descripcion, detalle_tipo: t.tarifa_tipo, detalle_valor: t.tarifa_valor });
  }
  agregar(): void { this.p!.detalle.push({ detalle_codigo: null, detalle_descripcion: '', detalle_tipo: null, detalle_cantidad: 1, detalle_valor: null }); }
  async enviar(accion?: 'PRESENTAR' | 'REABRIR' | 'ANULAR'): Promise<void> {
    let motivo: string | undefined;
    if (accion === 'ANULAR') {
      const r = await Swal.fire({ title: 'Anular la planilla', input: 'text', inputLabel: 'Motivo', showCancelButton: true, confirmButtonText: 'Anular', cancelButtonText: 'Cancelar', inputValidator: (v) => v.trim() ? null : 'Escriba el motivo' });
      if (!r.isConfirmed) return;
      motivo = r.value;
    }
    this.ocupado = true;
    this.servicio.guardarPlanilla(this.p!, accion, motivo).subscribe({
      next: (r) => { this.ocupado = false; Swal.fire('Listo', r.msg, 'success'); this.cargar(); }, error: (e) => { this.ocupado = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }
  imprimir(): void { this.pdf.abrir(this.servicio.urlPlanilla(this.id)); }
}
