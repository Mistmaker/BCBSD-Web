import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonDirective, FormSelectDirective } from '@coreui/angular';
import { Datos, VISTAS } from '../models/atencion.model';

/** Localización de lesiones: se elige el tipo y se toca la figura; se guarda la posición en porcentaje (igual que en el PDF). */
@Component({
  selector: 'app-aph-figuras',
  imports: [CommonModule, FormsModule, ButtonDirective, FormSelectDirective],
  template: `
<div class="d-flex flex-wrap gap-2 align-items-center mb-2" *ngIf="!bloqueado">
  <label for="lesionTipo" class="mb-0">Lesión que va a señalar</label>
  <select cSelect id="lesionTipo" style="max-width: 260px;" [ngModelOptions]="{ standalone: true }" [(ngModel)]="tipo"><option *ngFor="let t of tipos" [ngValue]="t">{{ t }}. {{ nombres[t] }}</option></select>
  <small class="text-body-secondary">Toque la figura en el lugar de la lesión.</small>
</div>
<div class="d-flex flex-wrap gap-4">
  <div class="figura" *ngFor="let v of vistas" (click)="tocar(v.vista, $event)" [class.activa]="!bloqueado">
    <img [src]="'assets/aph/' + v.imagen + '.png'" [alt]="'Figura: vista ' + v.vista.toLowerCase()" draggable="false" />
    <ng-container *ngFor="let l of lesiones"><span class="punto" *ngIf="l['lesion_vista'] === v.vista" [style.left.%]="l['lesion_x']" [style.top.%]="l['lesion_y']" [title]="nombres[l['lesion_tipo']]">{{ l['lesion_tipo'] }}</span></ng-container>
  </div>
  <ul class="list-unstyled small mb-0 flex-grow-1"><li *ngFor="let l of lesiones; let i = index" class="d-flex align-items-center gap-2 mb-1"><span><strong>{{ l['lesion_tipo'] }}</strong> {{ nombres[l['lesion_tipo']] }} · {{ l['lesion_vista'].toLowerCase() }}</span>
    <button *ngIf="!bloqueado" cButton type="button" color="danger" variant="ghost" size="sm" (click)="lesiones.splice(i, 1)" [attr.aria-label]="'Quitar lesión ' + (i + 1)">Quitar</button></li></ul>
</div>`,
  styles: `
.figura { position: relative; height: 260px; background: #fff; border: 1px solid var(--cui-border-color); border-radius: 4px; }
.figura.activa { cursor: crosshair; }
.figura img { height: 100%; width: auto; display: block; user-select: none; }
.punto { position: absolute; transform: translate(-50%, -50%); min-width: 20px; height: 20px; border-radius: 10px; border: 1.5px solid #bf0411; background: #fff; color: #bf0411; font-size: 11px; font-weight: 700; line-height: 17px; text-align: center; }`,
})
export class AphFigurasComponent {
  @Input({ required: true }) lesiones: Datos[] = [];
  @Input({ required: true }) nombres: Record<string, string> = {};
  @Input() bloqueado = false;
  readonly vistas = VISTAS;
  readonly tipos = Array.from({ length: 15 }, (_, i) => i + 1);
  tipo = 1;

  tocar(vista: string, e: MouseEvent): void {
    if (this.bloqueado) return;
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const pct = (v: number, total: number): number => Math.round(Math.min(100, Math.max(0, v / total * 100)) * 100) / 100;
    this.lesiones.push({ lesion_tipo: this.tipo, lesion_vista: vista, lesion_x: pct(e.clientX - r.left, r.width), lesion_y: pct(e.clientY - r.top, r.height) });
  }
}
