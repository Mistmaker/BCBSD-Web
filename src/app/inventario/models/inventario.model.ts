/*
 * Inventario (/inventario): productos, bodegas (general -> estación -> unidad), movimientos con motivo, existencias y kardex.
 * El API confirma los movimientos y calcula costos y saldos; aquí solo se revisa antes de enviar.
 */
export type TipoMovimiento = 'INGRESO' | 'EGRESO' | 'TRANSFERENCIA' | 'AJUSTE';
export const TIPOS_MOVIMIENTO: TipoMovimiento[] = ['INGRESO', 'EGRESO', 'TRANSFERENCIA', 'AJUSTE'];
export const TIPOS_BODEGA = [{ v: 'GENERAL', t: 'Bodega general' }, { v: 'ESTACION', t: 'Bodega de estación' }, { v: 'UNIDAD', t: 'Unidad (ambulancia)' }];

export class Producto {
  producto_id?: number;
  producto_codigo = '';
  producto_nombre = '';
  producto_presentacion: string | null = null;
  producto_concentracion: string | null = null;
  producto_categoria: string | null = null;
  producto_unidad = 'UNIDAD';
  producto_tipo = 'MATERIAL';
  producto_controla_lote = false;
  producto_estado = 'ACTIVO';
  existencia?: number;
}

export class Bodega {
  bodega_id?: number;
  bodega_nombre = '';
  bodega_tipo = 'ESTACION';
  fk_bodega_padre_id: number | null = null;
  fk_estacion_id: number | null = null;
  fk_vehiculo_id: number | null = null;
  fk_responsable_id: number | null = null;
  bodega_estado = 'ACTIVO';
  estacion_nombre?: string | null; vehiculo?: string | null; padre_nombre?: string | null; responsable?: string | null; productos?: number;
}

export interface Motivo { motivo_id: number; motivo_tipo: string; motivo_nombre: string; motivo_pide_referencia: boolean; motivo_permite_caducado: boolean; }
export interface ProductoLista { producto_id: number; producto_codigo: string; producto_nombre: string; producto_presentacion: string | null; producto_concentracion: string | null; producto_unidad: string; producto_controla_lote: boolean; }
export interface CatalogosInventario {
  productos: ProductoLista[]; bodegas: { bodega_id: number; bodega_nombre: string; bodega_tipo: string; fk_bodega_padre_id: number | null }[]; motivos: Motivo[];
  personal: { personal_id: number; nombre: string; cargo: string | null }[]; categorias: string[]; unidades: string[]; tipos_producto: string[];
  estaciones: { estacion_id: number; estacion_nombre: string }[]; vehiculos: { vehiculo_id: number; vehiculo_sigla: string | null; vehiculo_placa: string; vehiculo_tipo: string | null }[];
}

export interface LoteExistencia { lote_id: number; lote_codigo: string; lote_caducidad: string; cantidad: number; aviso: string | null; }
export interface Existencia {
  bodega_id: number; bodega_nombre: string; bodega_tipo: string; producto_id: number; producto_codigo: string; producto_nombre: string; producto_presentacion: string | null;
  producto_concentracion: string | null; producto_categoria: string | null; producto_unidad: string; saldo: number; minimo: number; costo_promedio: number; valor: number;
  nivel: 'AGOTADO' | 'BAJO' | 'SUFICIENTE'; lotes: LoteExistencia[];
}

export class LineaMovimiento {
  fk_producto_id: number | null = null;
  fk_lote_id: number | null = null;
  lote_codigo: string | null = null;
  lote_caducidad: string | null = null;
  detalle_cantidad: number | null = null;
  detalle_costo: number | null = null;
  /** Solo en el formulario: lotes que se pueden elegir (arreglo fijo por línea) */
  lotes?: LoteExistencia[];
  producto_codigo?: string; producto_nombre?: string; producto_presentacion?: string | null; producto_unidad?: string; producto_controla_lote?: boolean;
}

export class Movimiento {
  documento_id?: number;
  documento_codigo?: string;
  documento_tipo: TipoMovimiento = 'INGRESO';
  documento_estado = 'BORRADOR';
  documento_fecha: string;
  fk_motivo_id: number | null = null;
  motivo_nombre?: string | null;
  /** Motivo escrito por el usuario: el API lo agrega a la lista */
  motivo_nuevo: string | null = null;
  documento_referencia: string | null = null;
  fk_bodega_origen_id: number | null = null;
  fk_bodega_destino_id: number | null = null;
  origen_nombre?: string | null; destino_nombre?: string | null;
  entrega_nombre: string | null = null; entrega_cargo: string | null = null; recibe_nombre: string | null = null; recibe_cargo: string | null = null;
  documento_observaciones: string | null = null;
  documento_anulado_motivo?: string | null;
  usuario_registra?: string | null; usuario_confirma?: string | null; usuario_anula?: string | null; documento_registro?: string; documento_confirmado?: string | null; documento_anulado?: string | null;
  items?: number;
  detalle: LineaMovimiento[] = [];
  constructor(hoy = new Date()) {
    this.documento_fecha = [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, '0'), String(hoy.getDate()).padStart(2, '0')].join('-');
  }
}

export interface MovimientoKardex {
  kardex_id: number; kardex_registro: string; kardex_fecha: string; kardex_concepto: string; kardex_entrada: number; kardex_salida: number; kardex_costo: number; kardex_saldo: number;
  kardex_promedio: number; lote_codigo: string | null; documento_id: number; documento_codigo: string; documento_referencia: string | null;
}
export interface Kardex { anterior: { saldo: number; promedio: number }; movimientos: MovimientoKardex[]; }

export const sale = (t: TipoMovimiento) => t === 'EGRESO' || t === 'TRANSFERENCIA';
export const entra = (t: TipoMovimiento) => t === 'INGRESO' || t === 'TRANSFERENCIA' || t === 'AJUSTE';

export function colorNivel(nivel: string): string { return nivel === 'AGOTADO' ? 'danger' : nivel === 'BAJO' ? 'warning' : 'success'; }
export function colorEstado(estado: string): string { return estado === 'CONFIRMADO' ? 'success' : estado === 'ANULADO' ? 'secondary' : 'warning'; }

export function nombreProducto(p: { producto_nombre?: string; producto_concentracion?: string | null; producto_presentacion?: string | null }): string {
  return [p.producto_nombre, p.producto_concentracion, p.producto_presentacion].filter(Boolean).join(' · ');
}

/** Lo que hay en la bodega para esa línea (del lote, si lleva); null si no aplica */
export function disponible(l: LineaMovimiento, existencias: Existencia[]): number | null {
  const e = existencias.find(x => x.producto_id === l.fk_producto_id);
  if (!l.fk_producto_id) return null;
  if (!e) return 0;
  return l.fk_lote_id ? e.lotes.find(x => x.lote_id === l.fk_lote_id)?.cantidad ?? 0 : e.saldo;
}

export function totalMovimiento(m: Movimiento): number {
  return Math.round(m.detalle.reduce((s, l) => s + Number(l.detalle_cantidad ?? 0) * Number(l.detalle_costo ?? 0), 0) * 100) / 100;
}

/** Errores antes de enviar (el API valida lo mismo y además bloquea las existencias) */
export function erroresMovimiento(m: Movimiento, cat: CatalogosInventario, existencias: Existencia[] = []): string[] {
  const e: string[] = [];
  const t = m.documento_tipo;
  if (sale(t) && !m.fk_bodega_origen_id) e.push('Seleccione la bodega de la que sale.');
  if (entra(t) && !m.fk_bodega_destino_id) e.push(t === 'AJUSTE' ? 'Seleccione la bodega que se contó.' : 'Seleccione la bodega a la que entra.');
  if (t === 'TRANSFERENCIA' && m.fk_bodega_origen_id && m.fk_bodega_origen_id === m.fk_bodega_destino_id) e.push('Las bodegas deben ser distintas.');
  const motivo = cat.motivos.find(x => x.motivo_id === m.fk_motivo_id);
  if ((t === 'INGRESO' || t === 'EGRESO') && !motivo && !m.motivo_nuevo) e.push('Seleccione o escriba el motivo.');
  if (motivo?.motivo_pide_referencia && !(m.documento_referencia ?? '').trim()) e.push('Ingrese el número de comprobante.');
  if (t === 'AJUSTE' && !(m.documento_observaciones ?? '').trim()) e.push('Explique en observaciones el motivo del ajuste.');
  if (!m.detalle.length) e.push('Agregue al menos un producto.');
  const vistos = new Set<string>();
  m.detalle.forEach((l, i) => {
    const n = `Ítem ${i + 1}: `;
    const p = cat.productos.find(x => x.producto_id === l.fk_producto_id);
    if (!l.fk_producto_id) { e.push(n + 'seleccione el producto.'); return; }
    const q = l.detalle_cantidad === null || (l.detalle_cantidad as unknown) === '' ? NaN : Number(l.detalle_cantidad);
    if (Number.isNaN(q) || q < 0 || (q === 0 && t !== 'AJUSTE')) e.push(n + (t === 'AJUSTE' ? 'ingrese la cantidad contada.' : 'la cantidad debe ser mayor a 0.'));
    if (p?.producto_controla_lote && !l.fk_lote_id && (sale(t) || !(l.lote_codigo ?? '').trim() || !l.lote_caducidad)) {
      e.push(n + (sale(t) ? 'seleccione el lote.' : 'ingrese el lote y la caducidad.'));
    }
    if (sale(t) && q > (disponible(l, existencias) ?? Infinity)) e.push(n + `solo hay ${disponible(l, existencias)} en la bodega.`);
    const clave = `${l.fk_producto_id}|${l.fk_lote_id ?? (l.lote_codigo ?? '').trim().toUpperCase() + l.lote_caducidad}`;
    if (vistos.has(clave)) e.push(n + 'está repetido.');
    vistos.add(clave);
  });
  return e;
}

/** Cuerpo para el API: sin lo que solo usa el formulario */
export function movimientoParaGuardar(m: Movimiento, confirmar: boolean): object {
  return { ...m, confirmar, detalle: m.detalle.map(({ fk_producto_id, fk_lote_id, lote_codigo, lote_caducidad, detalle_cantidad, detalle_costo }) =>
    ({ fk_producto_id, fk_lote_id, lote_codigo, lote_caducidad, detalle_cantidad, detalle_costo })) };
}
