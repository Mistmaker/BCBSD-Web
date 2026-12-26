import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective,
  RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { CambioEgreso, CatalogosInventario, costoUnitario, EgresoGeneral, erroresRecepcion, esperado, LineaEgreso, llevaLote, nombreProducto, Producto, ProductoLista, RecepcionEgreso,
  recepcionParaGuardar, Recibido } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

/** Egresos aprobados de la bodega general (sistema financiero): se revisan y entran como ingreso a una bodega. */
@Component({
  selector: 'app-inventario-egresos-generales',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent,
    FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective],
  templateUrl: './egresos-generales.component.html',
})
export class EgresosGeneralesComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  readonly auth = inject(AuthService);
  egresos: EgresoGeneral[] = [];
  cambios: CambioEgreso[] = [];
  filtro = { desde: '', hasta: '', buscar: '' };
  cat: CatalogosInventario | null = null;
  productos: (ProductoLista & { etiqueta: string })[] = [];
  egreso: EgresoGeneral | null = null;
  r = new RecepcionEgreso();
  cargando = false;
  guardando = false;
  validado = false;
  error = '';
  readonly esperado = esperado;
  readonly costoUnitario = costoUnitario;

  get errores(): string[] { return this.validado ? erroresRecepcion(this.r, this.productos) : []; }
  conLote = (l: LineaEgreso) => llevaLote(l, this.productos);

  ngOnInit(): void { this.cargarCatalogos(); this.buscar(); }

  private cargarCatalogos(): void {
    this.servicio.getCatalogos().subscribe({ next: (c) => { this.cat = c; this.productos = c.productos.map(p => ({ ...p, etiqueta: `${p.producto_codigo} · ${nombreProducto(p)}` })); } });
  }

  buscar(): void {
    this.cargando = true;
    this.servicio.getEgresosGenerales(this.filtro).subscribe({
      next: (d) => { this.egresos = d.egresos; this.cambios = d.cambios; this.cargando = false; this.error = ''; },
      error: (e) => { this.error = e.error?.msg ?? 'No se pudieron consultar los egresos'; this.cargando = false; },
    });
  }

  abrir(e: EgresoGeneral): void {
    this.servicio.getEgresoGeneral(e.egreso_id).subscribe({
      next: (d) => {
        this.egreso = d;
        this.validado = false;
        this.r = Object.assign(new RecepcionEgreso(), { egreso_id: d.egreso_id, fk_bodega_destino_id: this.r.fk_bodega_destino_id, lineas: d.lineas ?? [] });
        this.r.lineas.forEach(l => this.proponer(l));
        window.scrollTo({ top: 0 });
      },
      error: (x) => Swal.fire('Atención', x.error?.msg ?? x.error?.error ?? 'No se pudo abrir el egreso', 'warning'),
    });
  }

  /** Se propone que llegó todo; el usuario corrige si faltó */
  proponer(l: LineaEgreso): void {
    if (!l.recibido || l.recibido.length < 2) l.recibido = [Object.assign(new Recibido(), l.recibido?.[0], { cantidad: esperado(l) })];
  }
  agregarLote(l: LineaEgreso): void { l.recibido!.push(new Recibido()); }

  crearProducto(l: LineaEgreso): void {
    l.producto_id = null;
    l.nuevo = Object.assign(new Producto(), { producto_codigo: l.codigo || `BG-${l.externo_id}`, producto_nombre: l.nombre, producto_categoria: 'INSUMOS APH' });
  }

  registrar(): void {
    this.validado = true;
    if (this.errores.length || this.guardando) return;
    this.guardando = true;
    this.servicio.registrarEgreso(recepcionParaGuardar(this.r, this.productos)).subscribe({
      next: (x) => { this.guardando = false; this.egreso = null; Swal.fire('Listo', x.msg, 'success'); this.cargarCatalogos(); this.buscar(); },
      error: (x) => { this.guardando = false; Swal.fire('Atención', x.error?.msg ?? 'No se pudo registrar', 'warning'); },
    });
  }
}
