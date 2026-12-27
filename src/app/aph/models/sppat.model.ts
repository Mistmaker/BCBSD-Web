/** Cobro al SPPAT de las hojas 002 (classes/sppat.php del API) */
export const TIPOS_TARIFA: { id: string; nombre: string }[] = [{ id: 'P', nombre: 'Procedimiento' }, { id: 'I', nombre: 'Insumo' }, { id: 'M', nombre: 'Medicamento' }];

export class Tarifa {
  tarifa_id: number | null = null;
  tarifa_codigo = '';
  tarifa_descripcion = '';
  tarifa_tipo = 'I';
  tarifa_valor: number | null = null;
  tarifa_automatica = false;
  tarifa_estado = 'ACTIVO';
  productos: number[] = [];
}
export interface ItemPlanilla { detalle_codigo: string | null; detalle_descripcion: string; detalle_tipo: string | null; detalle_cantidad: number | null; detalle_valor: number | null; }
export interface Planilla {
  planilla_id: number; fk_atencion_id: number; planilla_anio: number; planilla_mes: number; planilla_reclamo: number; planilla_formulario: string | null; planilla_estado: 'BORRADOR' | 'PRESENTADA' | 'ANULADA'; evento_fecha: string; evento_hora: string | null;
  evento_ciudad: string | null; planilla_nacimiento: string | null; planilla_cie1: string | null; planilla_cie2: string | null; planilla_observaciones: string | null; planilla_anulado_motivo: string | null; parte_numero: string; atencion_orden: number;
  atencion_fecha: string; paciente: string; paciente_documento: string | null; edad: number | null; total: number; faltantes: string[]; detalle: ItemPlanilla[];
}
export interface PendienteSppat { atencion_id: number; atencion_orden: number; atencion_estado: string; atencion_fecha: string; parte_numero: string; paciente: string; }
export interface MesSppat { planillas: Planilla[]; pendientes: PendienteSppat[]; }

export const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const totalItem = (d: ItemPlanilla): number => Math.round((Number(d.detalle_cantidad) || 0) * (Number(d.detalle_valor) || 0) * 100 + 1e-7) / 100;
export const totalPlanilla = (detalle: ItemPlanilla[]): number => Math.round(detalle.reduce((t, d) => t + totalItem(d), 0) * 100) / 100;
/** Un ítem sin código, tipo o valor se guarda, pero impide presentar la planilla */
export const itemIncompleto = (d: ItemPlanilla): boolean => !d.detalle_codigo?.trim() || !d.detalle_tipo || d.detalle_valor === null || (d.detalle_valor as unknown) === '';

export function erroresTarifa(t: Tarifa): string[] {
  const e: string[] = [];
  if (!t.tarifa_codigo.trim()) e.push('Ingrese el código');
  if (!t.tarifa_descripcion.trim()) e.push('Ingrese la descripción');
  if (t.tarifa_valor === null || (t.tarifa_valor as unknown) === '' || Number(t.tarifa_valor) < 0) e.push('Ingrese el valor unitario');
  return e;
}
