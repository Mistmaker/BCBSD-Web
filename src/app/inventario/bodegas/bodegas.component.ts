import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { Bodega, CatalogosInventario, TIPOS_BODEGA } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

@Component({
  selector: 'app-inventario-bodegas',
  imports: [CommonModule, FormsModule, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective, NgSelectComponent],
  templateUrl: './bodegas.component.html',
})
export class BodegasComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  readonly auth = inject(AuthService);
  bodegas: Bodega[] = [];
  cat: CatalogosInventario | null = null;
  personal: CatalogosInventario['personal'] = [];
  b: Bodega | null = null;
  guardando = false;
  error = '';
  readonly tipos = TIPOS_BODEGA;

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.servicio.getBodegas().subscribe({ next: (d) => this.bodegas = d, error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar las bodegas' });
    this.servicio.getCatalogos().subscribe({ next: (c) => { this.cat = c; this.personal = c.personal; } });
  }
  textoTipo(t: string): string { return TIPOS_BODEGA.find(x => x.v === t)?.t ?? t; }
  abrir(b?: Bodega): void {
    this.b = Object.assign(new Bodega(), b ?? {});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  /** Al elegir la unidad o la estación se propone el nombre */
  proponerNombre(): void {
    if (!this.b || this.b.bodega_nombre.trim()) return;
    const v = this.cat?.vehiculos.find(x => x.vehiculo_id === this.b!.fk_vehiculo_id);
    const e = this.cat?.estaciones.find(x => x.estacion_id === this.b!.fk_estacion_id);
    if (this.b.bodega_tipo === 'UNIDAD' && v) this.b.bodega_nombre = `AMBULANCIA ${v.vehiculo_sigla || v.vehiculo_placa}`;
    else if (this.b.bodega_tipo === 'ESTACION' && e) this.b.bodega_nombre = `BODEGA APH ${e.estacion_nombre}`;
  }
  guardar(): void {
    if (!this.b) return;
    this.guardando = true;
    this.servicio.guardarBodega(this.b).subscribe({
      next: (r) => { this.guardando = false; this.b = null; Swal.fire('Listo', r.msg, 'success'); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }
}
