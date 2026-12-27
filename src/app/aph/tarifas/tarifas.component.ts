import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { NgSelectComponent } from '@ng-select/ng-select';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { FiltroGeneralPipe } from '../../pipes/filtro-general.pipe';
import { erroresTarifa, Tarifa, TIPOS_TARIFA } from '../models/sppat.model';
import { AphService } from '../services/aph.service';

/** Tarifas del SPPAT y los productos del inventario que se cobran con cada una */
@Component({
  selector: 'app-aph-tarifas',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective, FiltroGeneralPipe],
  templateUrl: './tarifas.component.html',
})
export class TarifasComponent implements OnInit {
  private readonly servicio = inject(AphService);
  readonly gestiona = inject(AuthService).tienePermiso('APH_SPPAT_GESTIONAR');
  readonly tipos = TIPOS_TARIFA;
  tarifas: (Tarifa & { cobra: string })[] = [];
  productos: { producto_id: number; nombre: string }[] = [];
  t: Tarifa | null = null;
  filtro = '';
  errores: string[] = [];
  guardando = false;
  error = '';

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.servicio.getTarifas().subscribe({
      next: (d) => {
        this.productos = d.productos;
        const nombres = new Map(d.productos.map(p => [p.producto_id, p.nombre]));
        this.tarifas = d.tarifas.map(t => ({ ...t, cobra: t.productos.map(p => nombres.get(p) ?? '(inactivo)').join(', ') }));
      },
      error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar las tarifas',
    });
  }
  abrir(t?: Tarifa): void { this.t = Object.assign(new Tarifa(), t, { productos: [...(t?.productos ?? [])] }); this.errores = []; window.scrollTo({ top: 0, behavior: 'smooth' }); }
  guardar(): void {
    this.errores = erroresTarifa(this.t!);
    if (this.errores.length) return;
    this.guardando = true;
    this.servicio.guardarCatalogo('tarifa', this.t!).subscribe({
      next: (r) => { this.guardando = false; this.t = null; Swal.fire('Listo', r.msg, 'success'); this.cargar(); }, error: (e) => { this.guardando = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }
}
