/** Hoja de atención prehospitalaria 002. Los nombres de los campos son los del API (classes/atencionAph.php, APH_CAMPOS). */
export type Datos = Record<string, any>;
export type EstadoAtencion = 'BORRADOR' | 'CERRADA' | 'ANULADA';

export interface Opcion {
  opcion_codigo: string; opcion_seccion: string; opcion_grupo: string; opcion_etiqueta: string; opcion_exclusiva: string | null;
  opcion_tipo_valor: 'NINGUNO' | 'TEXTO' | 'NUMERO' | 'HORA'; opcion_unidad: string | null;
}
export interface Ambulancia {
  ambulancia_id: number | null; fk_vehiculo_id: number | null; ambulancia_numero: string | null; ambulancia_unicodigo: string | null; ambulancia_tipologia: string | null; ambulancia_zona: string | null;
  ambulancia_estado: string; vehiculo_nombre?: string; vehiculo_placa?: string; estacion_nombre?: string | null; bodega_id?: number | null;
}
export interface Establecimiento { establecimiento_id: number | null; establecimiento_nombre: string; establecimiento_unicodigo: string | null; establecimiento_estado: string; }
export interface PersonalAph { personal_id: number; persona_apellidos: string; persona_nombres: string; puesto_nombre: string | null; etiqueta?: string; }
export interface ProductoAph { producto_id: number; producto_codigo: string; producto_nombre: string; producto_presentacion: string | null; producto_concentracion: string | null; producto_controla_lote: boolean; etiqueta?: string; }
export interface CatalogosAph {
  opciones: Opcion[]; ambulancias: Ambulancia[]; establecimientos: Establecimiento[]; personal: PersonalAph[]; productos: ProductoAph[]; lesiones: Record<string, string>;
}
export interface ParteAph { parte_id: number; parte_numero: string; parte_tipo: string; parte_fecha: string; hora_aviso: string | null; parte_direccion: string | null; estacion_nombre: string | null; hojas: number; etiqueta?: string; }
export interface PersonaParte { nombre: string; documento: string | null; edad: number | null; sexo: string | null; }
export interface Lote { lote_id: number; lote_codigo: string; lote_caducidad: string; existencia_cantidad: number; }
export interface Acceso { acceso_accion: string; acceso_registro: string; usuario: string; }
export interface AtencionFila {
  atencion_id: number; atencion_orden: number; atencion_formulario: string | null; atencion_estado: EstadoAtencion; fecha: string; hora: string | null; fk_parte_id: number; parte_numero: string; paciente: string; ambulancia: string | null;
  estacion_nombre: string | null; tiene_archivo: boolean; inventario_estado: string | null; inventario_codigo: string | null; sppat: boolean; tiene_insumos: boolean; transcribe: string;
}
export type Marcas = Record<string, true | string>;

export const ROLES_EQUIPO: [string, string][] = [['OPERADOR', 'Operador del vehículo de emergencia'], ['PROFESIONAL 1', 'Profesional de salud 1'], ['PROFESIONAL 2', 'Profesional de salud 2'],
  ['PROFESIONAL 3', 'Profesional de salud 3'], ['RADIO DESPACHADOR', 'Radio despachador'], ['EVALUADOR PREHOSPITALAR', 'Evaluador prehospitalar']];
export const VISTAS: { vista: string; imagen: string }[] = [{ vista: 'ANTERIOR', imagen: 'anterior' }, { vista: 'POSTERIOR', imagen: 'posterior' }, { vista: 'LATERAL 1', imagen: 'lateral-1' }, { vista: 'LATERAL 2', imagen: 'lateral-2' }];
/** Secciones del formato que solo se llenan si aplican */
export const SECCIONES_OPCIONALES = ['obstetricia', 'pcr', 'estabilizacion', 'pertenencias', 'acompanante'] as const;
export type SeccionOpcional = typeof SECCIONES_OPCIONALES[number];
const LISTAS = ['signos', 'diagnosticos', 'medicacion', 'lesiones', 'contracciones', 'insumos'] as const;

export class Atencion {
  [campo: string]: any;
  atencion_id: number | null = null;
  atencion_estado: EstadoAtencion = 'BORRADOR';
  fk_parte_id: number | null = null;
  fk_vehiculo_id: number | null = null;
  marcas: Marcas = {};
  signos: Datos[] = [];
  diagnosticos: Datos[] = [];
  medicacion: Datos[] = [];
  lesiones: Datos[] = [];
  contracciones: Datos[] = [];
  insumos: Datos[] = [];
  /** Uno por cargo o rol: el formulario trabaja con el rol como clave */
  equipo: Record<string, Datos> = Object.fromEntries(ROLES_EQUIPO.map(([r]) => [r, {}]));
  firmas: Record<string, Datos> = Object.fromEntries(['ESTABILIZA', 'ENTREGA PERTENENCIAS', 'RECIBE PERTENENCIAS', 'ENTREGA PACIENTE', 'RECIBE PACIENTE', 'EXONERA'].map(r => [r, {}]));
  avisos: string[] = [];
  faltantes: string[] = [];
  notas: { nota_texto: string; nota_registro: string; usuario: string }[] = [];
}

/** Del API (o de la propuesta del parte) al formulario */
export function prepararAtencion(d: Datos): Atencion {
  const a = Object.assign(new Atencion(), d) as Atencion;
  const vacia = new Atencion();
  a.marcas = Array.isArray(d['marcas']) || !d['marcas'] ? {} : { ...d['marcas'] }; // PHP envía [] cuando no hay marcas
  a.equipo = vacia.equipo;
  for (const e of d['equipo'] ?? []) a.equipo[e.equipo_rol] = { ...e };
  a.firmas = vacia.firmas;
  for (const f of d['firmas'] ?? []) a.firmas[f.firma_rol] = { ...f };
  for (const l of LISTAS) a[l] = (d[l] ?? []).map((f: Datos) => ({ ...f }));
  a.diagnosticos.forEach(x => x['cie'] = x['fk_cie_id'] ? { cie_id: x['fk_cie_id'], cie_codigo: x['diagnostico_cie'], cie_descripcion: x['diagnostico_descripcion'] } : null);
  return a;
}

/** Del formulario al API */
export function atencionParaGuardar(a: Atencion): Datos {
  const { avisos, faltantes, notas, ...datos } = a;
  return {
    ...datos,
    equipo: Object.entries(a.equipo).map(([r, e]) => ({ ...e, equipo_rol: r })),
    firmas: Object.entries(a.firmas).map(([r, f]) => ({ ...f, firma_rol: r })),
    diagnosticos: a.diagnosticos.map(({ cie, ...d }) => ({ ...d, fk_cie_id: cie?.cie_id ?? null })),
    insumos: a.insumos.map(({ lotes, ...i }) => i),
  };
}

const puntaje = (v: number, cortes: [number, number][]): number => cortes.find(([desde]) => v >= desde)?.[1] ?? 0;
const numero = (v: unknown): number | null => v === null || v === undefined || v === '' ? null : Number(v);

/** Glasgow y RTS de una toma. Mismas tablas que el API (aphRts), que es quien guarda el resultado. */
export function totalesSignos(s: Datos): { glasgow: number | null; rts: number | null } {
  const g = [s['glasgow_ocular'], s['glasgow_verbal'], s['glasgow_motor']].map(numero);
  const glasgow = g.includes(null) ? null : g.reduce<number>((t, x) => t + x!, 0);
  const tas = numero(s['signo_tas']), fr = numero(s['signo_fr']);
  if (glasgow === null || tas === null || fr === null) return { glasgow, rts: null };
  return { glasgow, rts: puntaje(glasgow, [[13, 4], [9, 3], [6, 2], [4, 1]]) + puntaje(tas, [[90, 4], [76, 3], [50, 2], [1, 1]]) + puntaje(fr, [[30, 3], [10, 4], [6, 2], [1, 1]]) };
}

/** "UNO DOS ANA MARIA" -> apellidos y nombres del formato. Es una propuesta: quien transcribe la revisa contra el papel. */
export function separarNombre(nombre: string | null | undefined): Datos {
  const p = (nombre ?? '').trim().split(/\s+/).filter(Boolean);
  const [a1, a2, n1, ...resto] = p.length === 2 ? [p[0], null, p[1]] : p;
  return { paciente_primer_apellido: a1 ?? null, paciente_segundo_apellido: a2 ?? null, paciente_primer_nombre: n1 ?? null, paciente_segundo_nombre: resto.length ? resto.join(' ') : null };
}

/** Datos de una persona ya registrada en el parte */
export function datosPersona(p: PersonaParte): Datos {
  const s = (p.sexo ?? '').toUpperCase();
  return {
    ...separarNombre(p.nombre), paciente_sexo: /^(H|MASC)/.test(s) || s === 'M' ? 'HOMBRE' : /^(MUJ|F)/.test(s) ? 'MUJER' : null, paciente_edad: p.edad, paciente_edad_unidad: p.edad === null ? null : 'AÑOS',
    paciente_documento: p.documento, paciente_tipo_documento: p.documento ? (/^\d{10}$/.test(p.documento) ? 'CEDULA' : 'PASAPORTE') : null,
  };
}

/** Opciones de una sección agrupadas como en el formato */
export function gruposDe(opciones: Opcion[], seccion: string, grupos?: string[]): { grupo: string; opciones: Opcion[] }[] {
  const r: { grupo: string; opciones: Opcion[] }[] = [];
  for (const o of opciones.filter(x => x.opcion_seccion === seccion && (!grupos || grupos.includes(x.opcion_grupo)))) {
    let g = r.find(x => x.grupo === o.opcion_grupo);
    if (!g) r.push(g = { grupo: o.opcion_grupo, opciones: [] });
    g.opciones.push(o);
  }
  return r;
}

export const colorEstadoAph = (e: string | null | undefined): string => ({ BORRADOR: 'warning', CERRADA: 'success', ANULADA: 'secondary', PRESENTADA: 'success' } as Record<string, string>)[e ?? ''] ?? 'info';

/** Situación del descuento de insumos de una hoja cerrada */
export function estadoInventario(h: { atencion_estado: string; inventario_estado?: string | null; inventario_codigo?: string | null; tiene_insumos?: boolean }): { texto: string; color: string } | null {
  if (h.atencion_estado !== 'CERRADA' || !h.tiene_insumos) return null;
  if (!h.inventario_codigo || h.inventario_estado === 'ANULADO') return { texto: 'Sin descontar', color: 'danger' };
  return h.inventario_estado === 'CONFIRMADO' ? { texto: `Descontado ${h.inventario_codigo}`, color: 'success' } : { texto: `Pendiente ${h.inventario_codigo}`, color: 'warning' };
}

// ---- Campos del formulario -------------------------------------------------------------------------------------------

export interface Campo { campo: string; etiqueta: string; tipo?: 'texto' | 'area' | 'numero' | 'fecha' | 'hora' | 'si' | 'sino' | 'opcion'; md?: number; opciones?: string[]; min?: number; max?: number; paso?: string; requerido?: boolean; ayuda?: string; }
const DOCUMENTOS = ['CEDULA', 'PASAPORTE', 'CARNET DE REFUGIADO', 'SIN IDENTIFICACION'];
const c = (campo: string, etiqueta: string, tipo: Campo['tipo'] = 'texto', md = 3, mas: Partial<Campo> = {}): Campo => ({ campo, etiqueta, tipo, md, ...mas });
const firma = (cargo: string, documento = false): Campo[] => [c('firma_apellidos', 'Apellidos'), c('firma_nombres', 'Nombres'), documento ? c('firma_documento', 'Número de documento') : c('firma_cargo', cargo), c('firma_firmado', 'Consta la firma en el papel', 'si')];

export const CAMPOS = {
  formulario: [c('atencion_formulario', 'N.º de formulario impreso en el papel', 'texto', 4, { ayuda: 'Tal como está, con sus ceros. Obligatorio si es SPPAT' })],
  paciente: [
    c('paciente_tipo_documento', 'Tipo de documento', 'opcion', 3, { opciones: DOCUMENTOS, requerido: true }), c('paciente_documento', 'Número de documento'),
    c('paciente_sexo', 'Sexo', 'opcion', 2, { opciones: ['HOMBRE', 'MUJER'], requerido: true }), c('paciente_edad', 'Edad', 'numero', 2, { min: 0, max: 120 }),
    c('paciente_edad_unidad', 'Condición de la edad', 'opcion', 2, { opciones: ['AÑOS', 'MESES', 'DIAS', 'HORAS', 'IGNORADO'], requerido: true }),
    c('paciente_primer_apellido', 'Primer apellido'), c('paciente_segundo_apellido', 'Segundo apellido'), c('paciente_primer_nombre', 'Primer nombre'), c('paciente_segundo_nombre', 'Segundo nombre'),
    c('paciente_fecha_nacimiento', 'Fecha de nacimiento', 'fecha', 3, { ayuda: 'No está en el papel; la pide el SPPAT' }),
  ],
  evento: [
    c('despacho_fecha', 'Fecha de despacho', 'fecha', 3, { requerido: true }), c('despacho_hora', 'Hora de despacho', 'hora', 3, { requerido: true }), c('atencion_fecha', 'Fecha de atención', 'fecha', 3, { requerido: true }),
    c('atencion_hora', 'Hora de atención', 'hora', 3, { requerido: true }), c('evento_direccion', 'Dirección del evento', 'texto', 8), c('evento_escenario', 'Escenario del evento', 'texto', 4),
  ],
  interrogatorio: [c('alergias', 'Alergias', 'si', 2), c('alergias_detalle', '¿A qué?', 'texto', 10), c('interrogatorio', 'Antecedentes del evento, cinemática, síntomas, medicamentos, antecedentes y adicciones', 'area', 12)],
  examen: [c('examen_fisico', 'Descripción', 'area', 12)],
  procedimientos: [c('otros_procedimientos', 'Otros procedimientos', 'area', 12)],
  observaciones: [c('observaciones', 'Observaciones', 'area', 12)],
  obstetricia: [
    c('obs_tipo', 'Parto o aborto', 'opcion', 2, { opciones: ['PARTO', 'ABORTO'] }), c('obs_fum', 'FUM', 'fecha', 2), c('obs_semanas', 'Semanas de gestación', 'numero', 2), c('obs_gestas', 'Gestas', 'numero', 1), c('obs_partos', 'Partos', 'numero', 1),
    c('obs_abortos', 'Abortos', 'numero', 1), c('obs_cesareas', 'Cesáreas', 'numero', 1), c('obs_expulsivo', 'Expulsivo', 'si', 2), c('obs_membranas', 'Membranas', 'opcion', 2, { opciones: ['INTEGRAS', 'ROTAS'] }), c('obs_tiempo_ruptura', 'Tiempo de ruptura', 'texto', 2),
    c('obs_movimiento_fetal', 'Movimiento fetal', 'sino', 2), c('obs_fc_fetal', 'FC fetal', 'numero', 2), c('obs_presentacion', 'Presentación', 'texto', 2), c('obs_dilatacion', 'Dilatación', 'texto', 2), c('obs_borramiento', 'Borramiento', 'texto', 2),
    c('obs_plano', 'Plano', 'texto', 2), c('obs_altura_uterina', 'Altura uterina', 'texto', 2), c('obs_score_mama', 'Score MAMÁ', 'numero', 2), c('rn_fecha', 'Fecha de nacimiento del R.N.', 'fecha', 3), c('rn_hora', 'Hora del nacimiento', 'hora', 2),
    c('rn_apgar_1', 'APGAR 1 min', 'numero', 2, { min: 0, max: 10 }), c('rn_apgar_5', 'APGAR 5 min', 'numero', 2, { min: 0, max: 10 }), c('rn_sexo', 'Sexo del R.N.', 'opcion', 3, { opciones: ['HOMBRE', 'MUJER'] }),
  ],
  pcr: [
    c('pcr_presenciado', 'Presenciado', 'sino', 2), c('pcr_minutos_previo', 'RCP previo al arribo (min)', 'numero', 3), c('pcr_hora_inicio', 'Hora de inicio de RCP', 'hora', 3), c('pcr_hora_final', 'Hora final de RCP', 'hora', 3),
    c('pcr_entrenado', 'RCP por personal entrenado', 'si'), c('pcr_lego', 'RCP por lego', 'si'), c('pcr_via_publica', 'RCP en vía pública', 'si'), c('pcr_ambulancia', 'RCP en ambulancia', 'si'), c('pcr_terapia_electrica', 'Terapia eléctrica', 'si'),
    c('pcr_medicacion', 'Medicación', 'si'), c('pcr_basico', 'RCP básico', 'si'), c('pcr_avanzado', 'RCP avanzado', 'si'), c('pcr_observaciones', 'Observaciones', 'area', 12),
  ],
  estabilizacion: [c('est_establecimiento', 'Nombre del establecimiento', 'texto', 5), c('est_servicio', 'Servicio'), c('est_fecha', 'Fecha', 'fecha', 2), c('est_hora', 'Hora', 'hora', 2), c('est_causa', 'Causa', 'area', 12)],
  pertenencias: [c('per_descripcion', 'Descripción de las pertenencias', 'area', 12)],
  acompanante: [
    c('aco_tipo_documento', 'Tipo de documento', 'opcion', 3, { opciones: DOCUMENTOS }), c('aco_documento', 'Número de documento'), c('aco_parentesco', 'Parentesco'), c('aco_telefono', 'Teléfono de contacto'),
    c('aco_primer_apellido', 'Primer apellido'), c('aco_segundo_apellido', 'Segundo apellido'), c('aco_primer_nombre', 'Primer nombre'), c('aco_segundo_nombre', 'Segundo nombre'),
  ],
  kilometraje: [c('km_salida', 'Kilometraje de salida de base', 'numero', 4), c('km_llegada', 'Kilometraje de llegada a base', 'numero', 4), c('hora_en_base', 'Hora en base (clave 1)', 'hora', 4)],
  destino: [
    c('destino_atendido_lugar', 'Atendido en el lugar', 'si'), c('destino_amerita_traslado', '¿Amerita traslado?', 'sino'), c('destino_trasladado', 'Trasladado a un establecimiento', 'si'),
    c('destino_signos_vitales', 'Signos vitales', 'opcion', 3, { opciones: ['PRESENCIA', 'AUSENCIA'] }),
  ],
  destinoHoras: [c('destino_hora_llegada', 'Hora de llegada', 'hora'), c('destino_hora_firma', 'Hora de firma', 'hora')],
  exoneracion: [c('rehusa_atencion', 'Rehúsa atención', 'si', 4), c('rehusa_traslado', 'Rehúsa traslado', 'si', 4), c('rehusa_tratamiento', 'Rehúsa tratamiento', 'si', 4), c('exoneracion_observaciones', 'Observaciones', 'area', 12)],
  signos: [
    c('signo_hora', 'Hora', 'hora'), c('signo_fc', 'FC/min', 'numero'), c('signo_temperatura', 'Temp. °C', 'numero', 0, { paso: '0.1' }), c('signo_tas', 'TA sist.', 'numero'), c('signo_tad', 'TA diast.', 'numero'), c('signo_fr', 'FR/min', 'numero'), c('signo_spo2', 'SpO₂ %', 'numero'),
    c('signo_glucosa', 'Glucosa mg/dl', 'numero'), c('glasgow_ocular', 'Ocular (1-4)', 'numero', 0, { min: 1, max: 4 }), c('glasgow_verbal', 'Verbal (1-5)', 'numero', 0, { min: 1, max: 5 }), c('glasgow_motor', 'Motor (1-6)', 'numero', 0, { min: 1, max: 6 }),
  ],
  medicacion: [c('medicacion_autorizado', 'Autorizado por'), c('medicacion_nombre', 'Medicación'), c('medicacion_dosis', 'Dosis'), c('medicacion_via', 'Vía'), c('medicacion_hora', 'Hora', 'hora')],
  contracciones: [c('contraccion_hora', 'Hora', 'hora'), c('contraccion_duracion', 'Duración'), c('contraccion_frecuencia', 'Frecuencia')],
  firma: firma('Cargo'), firmaParentesco: firma('Cargo o parentesco'), firmaDocumento: firma('', true),
} satisfies Record<string, Campo[]>;
