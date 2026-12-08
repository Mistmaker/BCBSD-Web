/**
 * Talento Humano > Panel: historial de contratos y cambios de puesto (API servicios/tthh/getHistorialPersonal.php).
 * La situación del contrato es informativa: no cambia quién aparece EN FUNCIONES en los selects de personal.
 */

export type SituacionContrato = 'VIGENTE' | 'POR VENCER' | 'VENCIDO' | 'SIN PLAZO' | 'POR INICIAR' | 'SIN CONTRATO'
  /** Solo en el historial: le siguió otro contrato que ya empezó */
  | 'TERMINADO';
export type FiltroPanel = 'EN FUNCIONES' | 'POR VENCER' | 'VENCIDO' | 'SIN CONTRATO' | 'SIN PDF' | 'TODOS';

/** Una fila del panel: funcionario, puesto vigente y contrato actual */
export interface PersonalContratoFila {
  personal_id: number;
  persona_doc_identidad: string;
  persona_apellidos: string;
  persona_nombres: string;
  personal_estado: string;
  ppersonal_id: number | null;
  puesto_nombre: string | null;
  puesto_modalidad: string | null;
  en_funciones: boolean;
  asignaciones_vigentes: number;
  contrato_id: number | null;
  contrato_tipo: string | null;
  contrato_fecha_inicio: string | null;
  contrato_fecha_fin: string | null;
  contrato_situacion: SituacionContrato;
  contrato_tiene_pdf: boolean | null;
  contrato_origen: 'SISTEMA' | 'IMPORTADO' | null;
  dias_aviso: number;
}

export interface AsignacionPuesto {
  ppersonal_id: number;
  fk_puesto_id: number;
  puesto_nombre: string;
  puesto_modalidad: string | null;
  ppersonal_estado: string;
  personal_definicion: string | null;
  personal_fecha_ingreso: string | null;
  /** Columna heredada: en el sistema anterior es el FIN DEL CONTRATO, no la salida de la institución */
  personal_fecha_salida: string | null;
  personal_motivo_salida: string | null;
  /** Aparece en los selects (EN FUNCIONES y puesto activo) */
  vigente: boolean;
}

export interface ContratoModel {
  contrato_id: number;
  fk_ppersonal_id: number;
  puesto_nombre: string;
  contrato_tipo: string;
  contrato_regimen: string | null;
  contrato_numero: string | null;
  contrato_fecha_inicio: string;
  contrato_fecha_fin: string | null;
  fk_contrato_anterior: number | null;
  contrato_baselegal: string | null;
  contrato_observacion: string | null;
  tiene_pdf: boolean;
  contrato_origen: 'SISTEMA' | 'IMPORTADO';
  contrato_estado: 'ACTIVO' | 'ANULADO';
  contrato_motivo_anulacion: string | null;
  contrato_registro: string;
  contrato_actualizado: string | null;
  registrado_por: string | null;
  /** Ya tiene registrada su renovación */
  renovado: boolean;
}

export interface MovimientoModel {
  movimiento_id: number;
  movimiento_tipo: 'INGRESO' | 'CAMBIO DE PUESTO';
  movimiento_fecha: string;
  movimiento_motivo: string | null;
  movimiento_documento: string | null;
  movimiento_origen: 'SISTEMA' | 'IMPORTADO';
  fk_ppersonal_anterior: number | null;
  puesto_anterior: string | null;
  fk_ppersonal_nuevo: number;
  puesto_nuevo: string;
  movimiento_registro: string;
  registrado_por: string | null;
}

export interface HistorialPersonal {
  personal: {
    personal_id: number; personal_estado: string; persona_doc_identidad: string; persona_apellidos: string; persona_nombres: string;
    contrato_actual_id: number | null; contrato_situacion: SituacionContrato; dias_aviso: number;
  };
  asignaciones: AsignacionPuesto[];
  contratos: ContratoModel[];
  movimientos: MovimientoModel[];
}

export interface PuestoCatalogo { puesto_id: number; puesto_nombre: string; puesto_modalidad: string | null; }
export interface CatalogosHistorial { tipos: string[]; regimenes: string[]; puestos: PuestoCatalogo[]; dias_aviso: number; pdf_max_mb: number; }

/** Datos del formulario de contrato (registrar, renovar o corregir) */
export interface ContratoGuardar {
  contrato_id?: number;
  fk_personal_id: number;
  fk_ppersonal_id: number | null;
  contrato_tipo: string;
  contrato_regimen: string;
  contrato_numero: string;
  contrato_fecha_inicio: string;
  contrato_fecha_fin: string;
  fk_contrato_anterior: number | null;
  contrato_baselegal: string;
  contrato_observacion: string;
}

export interface MovimientoGuardar {
  fk_ppersonal_anterior: number | null;
  fk_puesto_nuevo: number | null;
  movimiento_fecha: string;
  movimiento_motivo: string;
  movimiento_documento: string;
}

/** 'YYYY-MM-DD' en hora local */
export function fechaISO(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Suma días a una fecha 'YYYY-MM-DD' */
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return fechaISO(new Date(a, m - 1, d + dias));
}

/** Días desde hoy hasta la fecha (negativo si ya pasó) */
export function diasHasta(fecha: string, hoy: string): number {
  const ms = (f: string) => { const [a, m, d] = f.split('-').map(Number); return Date.UTC(a, m - 1, d); };
  return Math.round((ms(fecha) - ms(hoy)) / 86400000);
}

/**
 * Situación de un contrato. Igual que tthh.fn_situacion_contrato del API (para el contrato actual) y aplicada a cada
 * contrato del historial: un contrato ya renovado no se avisa POR VENCER.
 */
export function situacionContrato(c: { contrato_fecha_inicio: string | null; contrato_fecha_fin: string | null } | null, hoy: string,
                                  diasAviso: number, renovado = false): SituacionContrato {
  if (!c?.contrato_fecha_inicio) { return 'SIN CONTRATO'; }
  if (c.contrato_fecha_inicio > hoy) { return 'POR INICIAR'; }
  if (!c.contrato_fecha_fin) { return 'SIN PLAZO'; }
  if (c.contrato_fecha_fin < hoy) { return 'VENCIDO'; }
  if (c.contrato_fecha_fin <= sumarDias(hoy, diasAviso) && !renovado) { return 'POR VENCER'; }
  return 'VIGENTE';
}

/** Contratos ACTIVOS que empiezan después de este (su renovación o el contrato de un puesto posterior) */
export function contratosPosteriores(c: ContratoModel, contratos: ContratoModel[]): ContratoModel[] {
  return contratos.filter(x => x.contrato_estado === 'ACTIVO' && x.contrato_id !== c.contrato_id && x.contrato_fecha_inicio > c.contrato_fecha_inicio);
}

/**
 * Situación de un contrato dentro del historial: TERMINADO si le siguió otro que ya empezó; si el siguiente aún no
 * empieza, no se avisa POR VENCER (ya está renovado). null si está anulado.
 */
export function situacionEnHistorial(c: ContratoModel, contratos: ContratoModel[], hoy: string, diasAviso: number): SituacionContrato | null {
  if (c.contrato_estado === 'ANULADO') { return null; }
  const posteriores = contratosPosteriores(c, contratos);
  if (posteriores.some(x => x.contrato_fecha_inicio <= hoy)) { return 'TERMINADO'; }
  return situacionContrato(c, hoy, diasAviso, c.renovado || posteriores.length > 0);
}

/** Se ofrece renovar: activo, con fecha de fin y sin un contrato posterior */
export function puedeRenovarse(c: ContratoModel, contratos: ContratoModel[]): boolean {
  return c.contrato_estado === 'ACTIVO' && !!c.contrato_fecha_fin && !c.renovado && !contratosPosteriores(c, contratos).length;
}

/** Color de CoreUI para la situación (siempre acompañado del texto) */
export function colorSituacion(s: SituacionContrato): 'success' | 'warning' | 'danger' | 'info' | 'secondary' {
  switch (s) {
    case 'VIGENTE': case 'SIN PLAZO': return 'success';
    case 'POR VENCER': return 'warning';
    case 'VENCIDO': case 'SIN CONTRATO': return 'danger';
    case 'POR INICIAR': return 'info';
    case 'TERMINADO': return 'secondary';
    default: return 'secondary';
  }
}

/** Filas del panel según el filtro. Los avisos de contrato se refieren al personal EN FUNCIONES. */
export function filtrarPanel(filas: PersonalContratoFila[], filtro: FiltroPanel): PersonalContratoFila[] {
  switch (filtro) {
    case 'TODOS': return filas;
    case 'EN FUNCIONES': return filas.filter(f => f.en_funciones);
    case 'SIN PDF': return filas.filter(f => f.en_funciones && f.contrato_id !== null && !f.contrato_tiene_pdf);
    default: return filas.filter(f => f.en_funciones && f.contrato_situacion === filtro);
  }
}

/** Contrato vacío para registrar; con `anterior` es la renovación (mismo tipo y puesto, empieza al día siguiente) */
export function nuevoContrato(personalId: number, ppersonalId: number | null, anterior: ContratoModel | null = null): ContratoGuardar {
  return {
    fk_personal_id: personalId,
    fk_ppersonal_id: ppersonalId ?? anterior?.fk_ppersonal_id ?? null,
    contrato_tipo: anterior?.contrato_tipo ?? '',
    contrato_regimen: anterior?.contrato_regimen ?? '',
    contrato_numero: '',
    contrato_fecha_inicio: anterior?.contrato_fecha_fin ? sumarDias(anterior.contrato_fecha_fin, 1) : '',
    contrato_fecha_fin: '',
    fk_contrato_anterior: anterior?.contrato_id ?? null,
    contrato_baselegal: anterior?.contrato_baselegal ?? '',
    contrato_observacion: '',
  };
}

/** Contrato existente en el formulario para corregirlo */
export function contratoAFormulario(c: ContratoModel, personalId: number): ContratoGuardar {
  return {
    contrato_id: c.contrato_id, fk_personal_id: personalId, fk_ppersonal_id: c.fk_ppersonal_id, contrato_tipo: c.contrato_tipo,
    contrato_regimen: c.contrato_regimen ?? '', contrato_numero: c.contrato_numero ?? '', contrato_fecha_inicio: c.contrato_fecha_inicio,
    contrato_fecha_fin: c.contrato_fecha_fin ?? '', fk_contrato_anterior: c.fk_contrato_anterior, contrato_baselegal: c.contrato_baselegal ?? '',
    contrato_observacion: c.contrato_observacion ?? '',
  };
}

const fechaCorta = (f: string) => f.split('-').reverse().join('/');

/**
 * Valida el contrato antes de enviarlo (el API valida lo mismo). `otros`: los demás contratos ACTIVOS del funcionario.
 * Devuelve el mensaje del primer error o null.
 */
export function validarContrato(c: ContratoGuardar, otros: ContratoModel[], anterior: ContratoModel | null): string | null {
  if (!c.fk_ppersonal_id) { return 'Seleccione el puesto al que corresponde el contrato'; }
  if (!c.contrato_tipo.trim()) { return 'Seleccione el tipo de contrato'; }
  if (!c.contrato_fecha_inicio) { return 'Ingrese la fecha de inicio del contrato'; }
  const fin = c.contrato_fecha_fin || null;
  if (fin && fin < c.contrato_fecha_inicio) { return 'La fecha de fin no puede ser anterior a la de inicio'; }
  if (anterior) {
    if (!anterior.contrato_fecha_fin) { return 'El contrato que se renueva no tiene fecha de fin'; }
    if (c.contrato_fecha_inicio <= anterior.contrato_fecha_fin) {
      return `La renovación debe empezar después del fin del contrato anterior (${fechaCorta(anterior.contrato_fecha_fin)})`;
    }
  }
  const cruce = otros.find(o => o.contrato_estado === 'ACTIVO' && o.contrato_id !== c.contrato_id
    && (!o.contrato_fecha_fin || c.contrato_fecha_inicio <= o.contrato_fecha_fin) && (!fin || o.contrato_fecha_inicio <= fin));
  if (cruce) {
    return `Las fechas se cruzan con otro contrato del funcionario (del ${fechaCorta(cruce.contrato_fecha_inicio)}`
      + (cruce.contrato_fecha_fin ? ` al ${fechaCorta(cruce.contrato_fecha_fin)})` : ', sin plazo)');
  }
  return null;
}

/** Valida el cambio de puesto. `actual`: la asignación EN FUNCIONES de origen. */
export function validarMovimiento(m: MovimientoGuardar, actual: AsignacionPuesto | null, hoy: string): string | null {
  if (!actual) { return 'Seleccione el puesto actual del funcionario'; }
  if (!m.fk_puesto_nuevo) { return 'Seleccione el puesto nuevo'; }
  if (m.fk_puesto_nuevo === actual.fk_puesto_id) { return 'El puesto nuevo es el mismo que el actual'; }
  if (!m.movimiento_fecha) { return 'Ingrese la fecha del cambio'; }
  if (m.movimiento_fecha > hoy) { return 'La fecha del cambio no puede ser futura: regístrelo el día en que se hace efectivo'; }
  if (actual.personal_fecha_ingreso && m.movimiento_fecha < actual.personal_fecha_ingreso) {
    return 'La fecha del cambio es anterior al ingreso al puesto actual';
  }
  if (m.movimiento_motivo.trim().length < 5) { return 'Indique el motivo del cambio de puesto'; }
  return null;
}

/** Cadena de renovaciones: cuántos contratos anteriores tiene (para mostrar "renovación n.º N") */
export function numeroRenovacion(c: ContratoModel, contratos: ContratoModel[]): number {
  const porId = new Map(contratos.map(x => [x.contrato_id, x]));
  let n = 0;
  let actual: ContratoModel | undefined = c;
  const vistos = new Set<number>();
  while (actual?.fk_contrato_anterior && !vistos.has(actual.contrato_id)) {
    vistos.add(actual.contrato_id);
    actual = porId.get(actual.fk_contrato_anterior);
    n++;
  }
  return n;
}
