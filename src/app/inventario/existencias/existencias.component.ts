import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { FiltroGeneralPipe } from '../../pipes/filtro-general.pipe';
import { colorNivel, Existencia } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

@Component({
  selector: 'app-inventario-existencias',
  imports: [CommonModule, FormsModule, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective, FiltroGeneralPipe],
  templateUrl: './existencias.component.html',
})
export class ExistenciasComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  readonly auth = inject(AuthService);
  todas: Existencia[] = [];
  filas: Existencia[] = [];
  bodegas: { id: number; nombre: string }[] = [];
  bodega: number | null = null;
  nivel = '';
  filtro = '';
  dias = 90;
  cargando = true;
  error = '';
  readonly colorNivel = colorNivel;

  get valorTotal(): number { return this.filas.reduce((s, f) => s + f.valor, 0); }
  cuantos(nivel: string): number { return this.enBodega().filter(f => nivel === 'CADUCA' ? f.lotes.some(l => l.aviso) : f.nivel === nivel).length; }
  private enBodega(): Existencia[] { return this.bodega ? this.todas.filter(f => f.bodega_id === this.bodega) : this.todas; }

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.servicio.getExistencias().subscribe({
      next: (r) => {
        this.todas = r.existencias;
        this.dias = r.dias_caducidad;
        this.bodegas = [...new Map(r.existencias.map(f => [f.bodega_id, f.bodega_nombre]))].map(([id, nombre]) => ({ id, nombre }));
        this.aplicar();
        this.cargando = false;
      },
      error: (e) => { this.error = e.error?.msg ?? 'No se pudieron cargar las existencias'; this.cargando = false; },
    });
  }

  aplicar(nivel = this.nivel): void {
    this.nivel = nivel;
    this.filas = this.enBodega().filter(f => !nivel || (nivel === 'CADUCA' ? f.lotes.some(l => l.aviso) : f.nivel === nivel));
  }

  async cambiarMinimo(f: Existencia): Promise<void> {
    const r = await Swal.fire({ title: 'Existencia mínima', text: `${f.producto_nombre} en ${f.bodega_nombre}`, input: 'number', inputValue: f.minimo, inputAttributes: { min: '0', step: 'any' },
      showCancelButton: true, confirmButtonText: 'Guardar', cancelButtonText: 'Cancelar' });
    if (!r.isConfirmed) return;
    this.servicio.guardarMinimo(f.bodega_id, f.producto_id, Number(r.value || 0)).subscribe({ next: () => this.cargar(), error: (e) => Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning') });
  }
}
