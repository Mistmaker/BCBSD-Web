import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { FiltroGeneralPipe } from '../../pipes/filtro-general.pipe';
import { Producto } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

@Component({
  selector: 'app-inventario-productos',
  imports: [CommonModule, FormsModule, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective, FiltroGeneralPipe],
  templateUrl: './productos.component.html',
})
export class ProductosComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  readonly auth = inject(AuthService);
  productos: Producto[] = [];
  categorias: string[] = [];
  unidades: string[] = [];
  tipos: string[] = [];
  /** Producto en edición (null = formulario cerrado) */
  p: Producto | null = null;
  filtro = '';
  validado = false;
  guardando = false;
  error = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.servicio.getProductos().subscribe({ next: (d) => this.productos = d, error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar los productos' });
    this.servicio.getCatalogos().subscribe({ next: (c) => { this.categorias = c.categorias; this.unidades = c.unidades; this.tipos = c.tipos_producto; } });
  }

  abrir(p?: Producto): void {
    this.p = Object.assign(new Producto(), p ?? {});
    this.validado = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  guardar(): void {
    this.validado = true;
    if (!this.p || !this.p.producto_codigo.trim() || !this.p.producto_nombre.trim()) return;
    this.guardando = true;
    this.servicio.guardarProducto(this.p).subscribe({
      next: (r) => { this.guardando = false; this.p = null; Swal.fire('Listo', r.msg, 'success'); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }
}
