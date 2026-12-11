/** Órdenes de trabajo (servicios generales): lavado de vehículos y trabajos externos. Una orden por unidad. */

export type EstadoOrdenTrabajo = 'EMITIDA' | 'ANULADA';

export interface OrdenTrabajoModel {
  orden_id: number;
  orden_codigo: string;
  orden_anio: number;
  orden_serie: number;
  orden_lote: string | null;
  fk_vehiculo_id: number;
  orden_tipo_trabajo: string;
  orden_destino: string;
  orden_fecha_emision: string;     // 'YYYY-MM-DD HH:mm'
  orden_valido_hasta: string;      // 'YYYY-MM-DD'
  orden_fecha_utilizacion: string | null;  // F. de ingreso a la lavadora
  orden_estacion: string | null;
  operador_id: number | null;
  operador_nombre: string | null;
  operador_cc: string | null;
  director_id: number | null;
  director_cargo: string | null;
  director_nombre: string | null;
  director_puesto: string | null;
  responsable_id: number;
  responsable_cargo: string | null;
  responsable_nombre: string | null;
  responsable_puesto: string | null;
  orden_observaciones: string | null;
  orden_estado: EstadoOrdenTrabajo;
  orden_motivo_anulacion: string | null;
  orden_fecha_anulacion: string | null;
  orden_registro: string;
  vehiculo_sigla: string | null;
  vehiculo_placa: string;
  vehiculo_marca: string | null;
  vehiculo_modelo: string | null;
  vehiculo_tipo: string | null;
  vehiculo_motor: string | null;
  vehiculo_chasis: string | null;
  vehiculo_unidad: string | null;
  usuario: string | null;
  usuario_anula: string | null;
}

export interface VehiculoOrdenTrabajo {
  vehiculo_id: number;
  vehiculo_sigla: string | null;
  vehiculo_placa: string;
  vehiculo_marca: string | null;
  vehiculo_modelo: string | null;
  vehiculo_tipo: string | null;
  vehiculo_motor: string | null;
  vehiculo_chasis: string | null;
  vehiculo_unidad: string | null;
}

export interface ConfigOrdenTrabajo {
  tipos: string[];
  cargos: string[];
  director: { ppersonal_id: number; nombre_completo: string; puesto_nombre: string; cargo?: string } | null;
  responsable: { ppersonal_id: number; nombre: string; puesto_nombre: string } | null;
  vehiculos: VehiculoOrdenTrabajo[];
  destinos: string[];
  fecha_emision: string;
  valido_hasta: string;
  validez_dias: number;
}

export interface OrdenTrabajoGuardar {
  orden_id?: number;
  vehiculos?: number[];            // al emitir
  fk_vehiculo_id?: number | null;  // al editar
  orden_tipo_trabajo: string;
  orden_destino: string;
  orden_fecha_emision: string;     // 'YYYY-MM-DDTHH:mm' (input datetime-local)
  orden_valido_hasta: string;
  orden_fecha_utilizacion: string;  // opcional
  operador_id: number | null;       // opcional (conductor_id)
  responsable_id: number | null;
  responsable_cargo: string;
  director_id: number | null;
  director_cargo: string;
  orden_observaciones: string;
}

/** Errores de la orden (mismas reglas que el API). */
export function erroresOrdenTrabajo(o: OrdenTrabajoGuardar, editando = false): string[] {
  const e: string[] = [];
  if (editando ? !o.fk_vehiculo_id : !(o.vehiculos?.length)) { e.push(editando ? 'Seleccione la unidad' : 'Seleccione al menos una unidad'); }
  if (!o.responsable_id) { e.push('Seleccione al responsable'); }
  if (!o.orden_tipo_trabajo?.trim()) { e.push('Seleccione el tipo de trabajo'); }
  if (!o.orden_destino?.trim()) { e.push('Indique el destino (lavadora o taller)'); }
  if (!o.orden_fecha_emision) { e.push('Ingrese la fecha de emisión'); }
  if (!o.orden_valido_hasta) { e.push('Ingrese la fecha "válido hasta"'); }
  if (o.orden_fecha_emision && o.orden_valido_hasta && o.orden_valido_hasta < o.orden_fecha_emision.slice(0, 10)) {
    e.push('"Válido hasta" no puede ser anterior a la fecha de emisión');
  }
  if (o.orden_fecha_emision && o.orden_fecha_utilizacion && o.orden_fecha_utilizacion < o.orden_fecha_emision.slice(0, 10)) {
    e.push('La fecha de ingreso a la lavadora no puede ser anterior a la emisión');
  }
  return e;
}

/** "Válido hasta" por defecto: días después de la emisión, o fin del mes de emisión si dias <= 0 (como el API). */
export function validoHastaPorDefecto(emision: string, dias = 0): string {
  const [a, m, d] = emision.slice(0, 10).split('-').map(Number);
  const f = dias > 0 ? new Date(a, m - 1, d + dias) : new Date(a, m, 0);
  return `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, '0')}-${String(f.getDate()).padStart(2, '0')}`;
}

/** "J-6 [JMA1047]" (como el sistema anterior); solo la placa si no tiene sigla */
export function textoUnidad(v: { vehiculo_sigla: string | null; vehiculo_placa: string }): string {
  return v.vehiculo_sigla?.trim() ? `${v.vehiculo_sigla.trim()} [${v.vehiculo_placa}]` : v.vehiculo_placa;
}

/** Unidades agrupadas por estación o área, en el orden recibido */
export function unidadesPorArea(vehiculos: VehiculoOrdenTrabajo[]): { area: string; vehiculos: VehiculoOrdenTrabajo[] }[] {
  const grupos = new Map<string, VehiculoOrdenTrabajo[]>();
  for (const v of vehiculos) {
    const area = v.vehiculo_unidad?.trim() || 'Sin estación ni área';
    grupos.set(area, [...(grupos.get(area) ?? []), v]);
  }
  return Array.from(grupos, ([area, lista]) => ({ area, vehiculos: lista }));
}

/** Filtro de unidades por sigla, placa, marca, modelo o área */
export function filtrarUnidades(vehiculos: VehiculoOrdenTrabajo[], texto: string): VehiculoOrdenTrabajo[] {
  const t = texto.trim().toLowerCase();
  if (!t) { return vehiculos; }
  return vehiculos.filter(v => [v.vehiculo_sigla, v.vehiculo_placa, v.vehiculo_marca, v.vehiculo_modelo, v.vehiculo_unidad, v.vehiculo_tipo]
    .some(x => (x ?? '').toLowerCase().includes(t)));
}
