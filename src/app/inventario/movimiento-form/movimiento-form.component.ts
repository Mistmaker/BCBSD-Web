import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgSelectComponent } from '@ng-select/ng-select';
import { forkJoin, of } from 'rxjs';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { PdfService } from '../../core/pdf.service';
import { CatalogosInventario, colorEstado, disponible, entra, erroresMovimiento, Existencia, LineaMovimiento, LoteExistencia, Motivo, Movimiento, nombreProducto, ProductoLista, sale,
  TIPOS_MOVIMIENTO, TipoMovimiento, totalMovimiento } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

/** Ingreso, egreso, transferencia o ajuste. En BORRADOR no mueve existencias; al confirmar ya no se edita, solo se anula. */

@Component({
  selector: 'app-inventario-movimiento',
  imports: [CommonModule, FormsModule, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective, RouterLink, NgSelectComponent],
  templateUrl: './movimiento-form.component.html',
})
export class MovimientoFormComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  private readonly pdf = inject(PdfService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  m = new Movimiento();
  cat: CatalogosInventario = { productos: [], bodegas: [], motivos: [], personal: [], categorias: [], unidades: [], tipos_producto: [], estaciones: [], vehiculos: [] };
  // Listas de los ng-select: campos fijos, no getters
  productos: (ProductoLista & { etiqueta: string })[] = [];
  motivos: Motivo[] = [];
  motivo: Partial<Motivo> | null = null;
  existencias: Existencia[] = [];
  cargando = true;
  guardando = false;
  validado = false;
  noEncontrado = false;
  readonly colorEstado = colorEstado;

  get errores(): string[] { return this.validado ? erroresMovimiento(this.m, this.cat, this.existencias) : []; }
  get puedeEditar(): boolean { return this.m.documento_estado === 'BORRADOR' && this.auth.tienePermiso(this.m.documento_tipo === 'AJUSTE' ? 'INV_AJUSTAR' : 'INV_MOVIMIENTO_REGISTRAR'); }
  get puedeAnular(): boolean {
    return !!this.m.documento_id && (this.m.documento_estado === 'CONFIRMADO' ? this.auth.tienePermiso('INV_AJUSTAR') : this.puedeEditar);
  }
  get sale(): boolean { return sale(this.m.documento_tipo); }
  get entra(): boolean { return entra(this.m.documento_tipo); }
  get conCosto(): boolean { return this.m.documento_tipo === 'INGRESO' || !this.puedeEditar; }
  get total(): number { return totalMovimiento(this.m); }
  disponible = (l: LineaMovimiento) => disponible(l, this.existencias);
  controlaLote = (l: LineaMovimiento) => this.cat.productos.find(p => p.producto_id === l.fk_producto_id)?.producto_controla_lote ?? l.producto_controla_lote ?? false;
  nombre = nombreProducto;
  nuevoMotivo = (nombre: string) => ({ motivo_nombre: nombre.trim().toUpperCase() });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const movId = id && id !== 'nuevo' ? Number(id) : null;
    forkJoin({ cat: this.servicio.getCatalogos(), mov: movId ? this.servicio.getMovimiento(movId) : of(null) }).subscribe({
      next: ({ cat, mov }) => {
        this.cat = cat;
        this.productos = cat.productos.map(p => ({ ...p, etiqueta: `${p.producto_codigo} · ${nombreProducto(p)}` }));
        if (mov) {
          this.m = Object.assign(new Movimiento(), mov);
        } else {
          const t = this.route.snapshot.queryParamMap.get('tipo') as TipoMovimiento;
          this.m.documento_tipo = TIPOS_MOVIMIENTO.includes(t) ? t : 'INGRESO';
          this.agregar();
        }
        this.motivos = cat.motivos.filter(x => x.motivo_tipo === this.m.documento_tipo);
        this.motivo = this.motivos.find(x => x.motivo_id === this.m.fk_motivo_id) ?? (this.m.motivo_nombre ? { motivo_id: this.m.fk_motivo_id!, motivo_nombre: this.m.motivo_nombre } : null);
        if (this.puedeEditar) this.cargarExistencias(false);
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; this.noEncontrado = true; Swal.fire('Error', e.error?.msg ?? e.error?.error ?? 'No se pudo cargar el movimiento', 'error'); },
    });
  }

  alElegirMotivo(x: Partial<Motivo> | null): void {
    this.m.fk_motivo_id = x?.motivo_id ?? null;
    this.m.motivo_nuevo = x && !x.motivo_id ? x.motivo_nombre ?? null : null;
  }

  /** Existencias de la bodega de la que sale (o la que se cuenta): de ahí se eligen los lotes */
  cargarExistencias(limpiarLotes = true): void {
    const bodega = this.sale ? this.m.fk_bodega_origen_id : this.m.documento_tipo === 'AJUSTE' ? this.m.fk_bodega_destino_id : null;
    if (limpiarLotes && this.sale) this.m.detalle.forEach(l => l.fk_lote_id = null);
    this.existencias = [];
    if (!bodega) { this.m.detalle.forEach(l => this.ponerLotes(l)); return; }
    this.servicio.getExistencias(bodega).subscribe({ next: (r) => { this.existencias = r.existencias; this.m.detalle.forEach(l => this.ponerLotes(l)); } });
  }
  private ponerLotes(l: LineaMovimiento): void {
    l.lotes = (this.existencias.find(e => e.producto_id === l.fk_producto_id)?.lotes ?? []).map((x: LoteExistencia) => x);
  }
  alElegirProducto(l: LineaMovimiento): void {
    l.fk_lote_id = l.lote_codigo = l.lote_caducidad = null;
    this.ponerLotes(l);
    // Se propone el lote que caduca antes y aún sirve
    if (this.sale && this.controlaLote(l)) l.fk_lote_id = (l.lotes ?? []).find(x => x.aviso !== 'CADUCADO')?.lote_id ?? null;
  }
  agregar(): void { this.m.detalle.push(new LineaMovimiento()); }

  /** Ajuste: trae todo lo que el sistema dice que hay, para escribir lo contado */
  cargarConteo(): void {
    this.m.detalle = this.existencias.filter(e => e.saldo > 0).flatMap(e => (e.lotes.length ? e.lotes : [null]).map(x => Object.assign(new LineaMovimiento(),
      { fk_producto_id: e.producto_id, fk_lote_id: x?.lote_id ?? null, lote_codigo: x?.lote_codigo ?? null, lote_caducidad: x?.lote_caducidad ?? null, detalle_cantidad: x?.cantidad ?? e.saldo })));
    if (!this.m.detalle.length) this.agregar();
  }

  alElegirPersona(quien: 'entrega' | 'recibe', nombre: string): void {
    const p = this.cat.personal.find(x => x.nombre === nombre);
    if (p) this.m[`${quien}_cargo`] = p.cargo;
  }

  async guardar(confirmar: boolean): Promise<void> {
    this.validado = true;
    if (this.errores.length || this.guardando) return;
    if (confirmar) {
      const r = await Swal.fire({ title: '¿Confirmar el movimiento?', text: 'Se actualizan las existencias y el kardex. Después solo se puede anular.', icon: 'question', showCancelButton: true,
        confirmButtonText: 'Confirmar', cancelButtonText: 'Revisar' });
      if (!r.isConfirmed) return;
    }
    this.guardando = true;
    this.servicio.guardarMovimiento(this.m, confirmar).subscribe({
      next: (r) => { this.guardando = false; Swal.fire('Listo', r.msg, 'success'); this.router.navigate(['../'], { relativeTo: this.route }); },
      error: (e) => { this.guardando = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }

  async anular(): Promise<void> {
    const r = await Swal.fire({ title: `Anular ${this.m.documento_codigo}`, text: this.m.documento_estado === 'CONFIRMADO' ? 'Se registrará el movimiento contrario en el kardex.' : '', input: 'text',
      inputLabel: 'Motivo', showCancelButton: true, confirmButtonText: 'Anular', cancelButtonText: 'Cancelar', inputValidator: (v) => v.trim() ? null : 'Escriba el motivo' });
    if (!r.isConfirmed) return;
    this.servicio.anular(this.m.documento_id!, r.value).subscribe({
      next: (x) => { Swal.fire('Listo', x.msg, 'success'); this.router.navigate(['../'], { relativeTo: this.route }); },
      error: (e) => Swal.fire('Atención', e.error?.msg ?? 'No se pudo anular', 'warning'),
    });
  }
  imprimir(): void { this.pdf.abrir(this.servicio.urlActa(this.m.documento_id!)); }
}
