import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent } from '@coreui/angular';
import { Campo, Datos } from '../models/atencion.model';

/** Dibuja los campos de una sección de la hoja 002 (models/atencion.model.ts, CAMPOS) sobre el objeto [datos]. */
@Component({
  selector: 'app-aph-campos',
  imports: [CommonModule, FormsModule, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent],
  template: `
<c-row class="g-2">
  <c-col *ngFor="let c of campos; trackBy: porCampo" [md]="$any(c.md ?? 3)" [xs]="c.tipo === 'numero' ? 6 : 12">
    <ng-container [ngSwitch]="c.tipo">
      <div *ngSwitchCase="'si'" class="form-check mt-md-4 pt-md-2"><input class="form-check-input" type="checkbox" [id]="prefijo + c.campo" [ngModelOptions]="solo" [(ngModel)]="datos[c.campo]" />
        <label class="form-check-label" [for]="prefijo + c.campo">{{ c.etiqueta }}</label></div>
      <ng-container *ngSwitchDefault>
        <label cLabel class="mb-1" [for]="prefijo + c.campo">{{ c.etiqueta }}</label>
        <textarea *ngIf="c.tipo === 'area'" cFormControl rows="3" [id]="prefijo + c.campo" [ngModelOptions]="solo" [(ngModel)]="datos[c.campo]"></textarea>
        <select *ngIf="c.tipo === 'opcion'" cSelect [id]="prefijo + c.campo" [ngModelOptions]="solo" [(ngModel)]="datos[c.campo]" [required]="!!c.requerido"><option [ngValue]="null"></option><option *ngFor="let o of c.opciones" [ngValue]="o">{{ o }}</option></select>
        <select *ngIf="c.tipo === 'sino'" cSelect [id]="prefijo + c.campo" [ngModelOptions]="solo" [(ngModel)]="datos[c.campo]"><option [ngValue]="null"></option><option [ngValue]="true">SÍ</option><option [ngValue]="false">NO</option></select>
        <input *ngIf="tipoInput(c) as t" cFormControl [type]="t" [id]="prefijo + c.campo" [ngModelOptions]="solo" [(ngModel)]="datos[c.campo]" [required]="!!c.requerido" [attr.min]="c.min ?? (t === 'number' ? 0 : null)" [attr.max]="c.max"
               [attr.step]="t === 'number' ? 'any' : null" autocomplete="off" />
        <small class="text-body-secondary" *ngIf="c.ayuda">{{ c.ayuda }}</small>
      </ng-container>
    </ng-container>
  </c-col>
</c-row>`,
})
export class AphCamposComponent {
  @Input({ required: true }) campos: Campo[] = [];
  @Input({ required: true }) datos: Datos = {};
  /** Distingue los id cuando la misma sección se repite (firmas) */
  @Input() prefijo = 'c_';
  readonly solo = { standalone: true };
  porCampo = (_: number, c: Campo): string => c.campo;
  tipoInput(c: Campo): string | null {
    return ({ numero: 'number', fecha: 'date', hora: 'time', texto: 'text' } as Record<string, string>)[c.tipo ?? 'texto'] ?? null;
  }
}
