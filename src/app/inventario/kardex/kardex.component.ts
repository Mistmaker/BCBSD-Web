import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { RouterLink } from '@angular/router';
import { NgSelectComponent } from '@ng-select/ng-select';
import { Kardex, nombreProducto, ProductoLista } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

@Component({
  selector: 'app-inventario-kardex',
  imports: [CommonModule, FormsModule, AlertComponent, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective, RouterLink, NgSelectComponent],
  templateUrl: './kardex.component.html',
})
export class KardexComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  bodegas: { bodega_id: number; bodega_nombre: string }[] = [];
  productos: (ProductoLista & { etiqueta: string })[] = [];
  bodega: number | null = null;
  producto: number | null = null;
  desde = '';
  hasta = '';
  kardex: Kardex | null = null;
  cargando = false;
  error = '';

  get entradas(): number { return this.kardex?.movimientos.reduce((s, m) => s + m.kardex_entrada, 0) ?? 0; }
  get salidas(): number { return this.kardex?.movimientos.reduce((s, m) => s + m.kardex_salida, 0) ?? 0; }

  ngOnInit(): void {
    this.servicio.getCatalogos().subscribe({
      next: (c) => { this.bodegas = c.bodegas; this.productos = c.productos.map(p => ({ ...p, etiqueta: `${p.producto_codigo} · ${nombreProducto(p)}` })); },
      error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar las listas',
    });
  }
  consultar(): void {
    if (!this.bodega || !this.producto) { this.kardex = null; return; }
    this.cargando = true;
    this.servicio.getKardex(this.bodega, this.producto, this.desde, this.hasta).subscribe({
      next: (k) => { this.kardex = k; this.cargando = false; this.error = ''; },
      error: (e) => { this.error = e.error?.msg ?? 'No se pudo consultar el kardex'; this.cargando = false; },
    });
  }
}
