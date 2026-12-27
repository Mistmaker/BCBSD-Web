import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FormControlDirective } from '@coreui/angular';
import { gruposDe, Marcas, Opcion } from '../models/atencion.model';

/** Casilleros con "X" de una sección de la hoja 002. Los que llevan un dato (hora, número, placa) muestran su campo al marcarlos. */
@Component({
  selector: 'app-aph-marcas',
  imports: [CommonModule, FormsModule, FormControlDirective],
  template: `
<fieldset *ngFor="let g of lista" class="mb-2">
  <legend class="small fw-semibold text-body-secondary mb-1" *ngIf="titulos">{{ g.grupo }}</legend>
  <div class="d-flex flex-wrap gap-3 align-items-center">
    <div class="d-flex align-items-center gap-2" *ngFor="let o of g.opciones">
      <div class="form-check mb-0"><input class="form-check-input" type="checkbox" [id]="'m_' + o.opcion_codigo" [checked]="marcas[o.opcion_codigo] !== undefined" (change)="marcar(o, $any($event.target).checked)" />
        <label class="form-check-label" [for]="'m_' + o.opcion_codigo">{{ o.opcion_etiqueta }}</label></div>
      <input *ngIf="o.opcion_tipo_valor !== 'NINGUNO' && marcas[o.opcion_codigo] !== undefined" cFormControl sizing="sm" style="width: 130px;" [type]="tipos[o.opcion_tipo_valor]" step="any" [placeholder]="o.opcion_unidad ?? ''"
             [ngModelOptions]="{ standalone: true }" [ngModel]="marcas[o.opcion_codigo] === true ? '' : marcas[o.opcion_codigo]" (ngModelChange)="valor(o, $event)" [attr.aria-label]="o.opcion_etiqueta + ': ' + o.opcion_unidad" [title]="o.opcion_unidad ?? ''" />
    </div>
  </div>
</fieldset>`,
})
export class AphMarcasComponent implements OnChanges {
  @Input({ required: true }) opciones: Opcion[] = [];
  @Input({ required: true }) seccion = '';
  @Input({ required: true }) marcas: Marcas = {};
  @Input() grupos?: string[];
  @Input() titulos = true;
  @Output() cambio = new EventEmitter<string>();
  lista: { grupo: string; opciones: Opcion[] }[] = [];
  readonly tipos: Record<string, string> = { TEXTO: 'text', NUMERO: 'number', HORA: 'time' };

  ngOnChanges(): void { this.lista = gruposDe(this.opciones, this.seccion, this.grupos); }
  marcar(o: Opcion, si: boolean): void {
    if (si) this.marcas[o.opcion_codigo] = true; else delete this.marcas[o.opcion_codigo];
    this.cambio.emit(o.opcion_codigo);
  }
  valor(o: Opcion, v: unknown): void { this.marcas[o.opcion_codigo] = v === null || v === '' ? true : String(v); }
}
