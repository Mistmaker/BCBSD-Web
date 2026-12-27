/*
 * Parte de servicio (auxilio o incendio): formato del área operativa (CBSD-PA / CBSD-PI).
 * El número lo asigna el API al guardar: {SIGLAS}-{PA|PI}-{ESTACIÓN}-{AAAA}-{NNNN}.
 * Vehículos, personal y recursos se eligen de catálogos para la estadística por vehículo, estación, bombero y herramienta.
 */

import { errorIdentificacionCampo } from '../../core/identificacion';
export const ROL_MANDO = 'PERSONA AL MANDO DE LA EMERGENCIA';
export const ROLES_PERSONAL = [ROL_MANDO, 'PERSONAL DE APH', 'PERSONAL OPERATIVO'];
export const TIPOS_PARTE = ['AUXILIO', 'INCENDIO'];
export const TIPOS_DIA = ['LABORABLE', 'FESTIVO', 'FERIADO', 'FIN DE SEMANA', 'ESTADO DE EMERGENCIA'];
export const TIPOS_IDENTIFICACION = ['Cédula', 'Pasaporte', 'Licencia', 'Sin documento'];
export const TRASLADOS_VICTIMA = ['C. Particular', 'H. Privado', 'H. Público', 'IESS', 'Sin traslado'];
export const TIPOS_EDAD = ['años', 'meses', 'días'];
export const SEXOS = ['F', 'M'];
export const PROPIEDADES = ['Propio', 'Arrendado', 'Desconocido'];

export class ParteModel {
  parte_id?: number;
  parte_numero = '';
  parte_estado = 'REGISTRADO';
  parte_anulado_motivo: string | null = null;
  parte_tipo = 'AUXILIO';
  parte_fecha: string;
  parte_tipo_dia = 'LABORABLE';
  parte_codigo_salida = '';
  fk_estacion_id: number | null = null;
  estacion_nombre?: string;
  parte_forma_aviso = '';
  fk_personal_despacho_id: number | null = null;
  parte_fecha_aviso = '';
  parte_hora_aviso = '';
  parte_hora_transferencia_ecu: number | null = null;
  parte_minuto_transferencia_ecu: number | null = null;
  parte_informacion_alertante = '';
  parte_apoyo_requerido = '';
  parte_apoyo = '';
  parte_apoyo_otros = '';
  parte_grupo_asiste = '';
  parte_provincia: number | null = null;
  parte_canton: number | null = null;
  parte_parroquia: number | null = null;
  parte_tipo_sector = '';
  parte_calle_principal = '';
  parte_calle_secundaria = '';
  parte_numero_domicilio = '';
  parte_sector = '';
  parte_referencia = '';
  parte_telefono = '';
  parte_datos_adicionales = '';
  // Personas / instituciones asistidas
  parte_personas_institucion = '';
  parte_institucion_tipo = '';
  parte_institucion_propiedad = '';
  parte_observacion_institucion = '';
  parte_observacion_victimas = '';
  parte_observacion_fallecidos = '';
  // Daños y datos del incendio
  parte_danios_materiales = '';
  parte_tipo_afectado = '';
  parte_afectado_propietario = '';
  parte_afectado_arrendatario = '';
  parte_afectado_otros = '';
  parte_area_destruida_m2: number | null = null;
  parte_total_superficie_quemada = '';
  parte_total_superficie_quemada_m2: number | null = null;
  parte_especies_predominantes = '';
  parte_lugar_posible_inicio = '';
  parte_causante_identificado: boolean | null = null;
  parte_nombre_causante = '';
  parte_otros_datos_causante = '';
  parte_naturaleza_especifique = '';
  // Formato impreso: "Especifique" de tipo, causas, lugar de inicio y traslados; cargos de las firmas; pelotón del distributivo
  parte_tipo_especifique = '';
  parte_causa_especifique = '';
  parte_lugar_inicio_especifique = '';
  parte_traslado_especifique = '';
  parte_elaborado_cargo = '';
  parte_revisado_cargo = '';
  parte_aprobado_cargo = '';
  fk_peloton_id: number | null = null;
  tipos_incendio: number[] = [];
  naturalezas: number[] = [];
  // Operaciones, croquis y cierre
  parte_descripcion_operaciones = '';
  parte_latitud: string | number | null = null;
  parte_longitud: string | number | null = null;
  parte_croquis_url = '';
  /** Mapa de la imagen impresa: calles (zona urbana) o satelital (zona rural, boscosa, caminos secundarios) */
  parte_mapa_tipo: TipoMapa = 'CALLES';
  parte_mapa_archivo: string | null = null;
  parte_novedades = '';
  /** Sección 13 del formato: observaciones */
  parte_observaciones = '';
  parte_visita_inspectores: boolean | null = null;
  parte_visita_inspectores_motivo = '';
  parte_anexo_requerido: boolean | null = null;
  parte_elaborado_por = '';
  parte_revisado_por = '';
  parte_aprobado_por = '';
  parte_entregado_a = '';
  parte_entregado_identificacion = '';
  parte_fecha_entrega = '';

  /** Solo lectura: quién intervino en cada paso */
  historial?: PasoHistorial[];
  /** Solo lectura: hojas 002 del parte (sin datos del paciente) */
  hojas_aph?: { atencion_id: number; atencion_orden: number; atencion_estado: string; ambulancia: string | null }[];
  personal: PartePersonalDetalle[] = [];
  vehiculos: ParteVehiculoDetalle[] = [];
  tipos_auxilio: ParteTipoAuxilioDetalle[] = [];
  causas: ParteCausaDetalle[] = [];
  equipos_herramientas: ParteRecursoDetalle[] = [];
  materiales_descartables: ParteRecursoDetalle[] = [];
  insumos: ParteRecursoDetalle[] = [];
  personas_asistidas: PartePersonaAsistidaDetalle[] = [];
  victimas: ParteVictimaDetalle[] = [];
  fallecidos: ParteFallecidoDetalle[] = [];

  constructor(hoy = new Date()) {
    this.parte_fecha = fechaISO(hoy);
  }
}

/** Un paso del parte: quién intervino, cuándo y qué hizo (nombre y cargo de ese momento) */
export interface PasoHistorial {
  historial_id: number; historial_fecha: string; historial_accion: string; historial_estado_anterior: string | null; historial_estado_nuevo: string | null;
  historial_detalle: string | null; usuario_nombre: string | null; usuario_cargo: string | null;
}

/** Color del estado en el listado, el parte y el despacho */
export function colorEstadoParte(estado: string): string {
  return ({ PENDIENTE: 'danger', FINALIZADO: 'success', ANULADO: 'dark' } as Record<string, string>)[estado] ?? 'warning';
}

/** Encabezado que crea el despachador; lo completa quien atendió la emergencia */
export class EncabezadoParte {
  parte_id: number | null = null;
  parte_numero?: string;
  parte_tipo = 'AUXILIO';
  fk_estacion_id: number | null = null;
  parte_fecha: string;
  parte_hora_aviso: string;
  parte_forma_aviso: string | null = null;
  parte_codigo_salida: string | null = null;
  parte_provincia: number | null = null;
  parte_canton: number | null = null;
  parte_parroquia: number | null = null;
  parte_calle_principal: string | null = null;
  parte_calle_secundaria: string | null = null;
  parte_sector: string | null = null;
  parte_referencia: string | null = null;
  parte_telefono: string | null = null;
  parte_informacion_alertante: string | null = null;
  vehiculos: number[] = [];
  constructor(ahora = new Date()) {
    this.parte_fecha = fechaISO(ahora);
    this.parte_hora_aviso = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`;
  }
}

/** Fila del listado de despacho */
export interface DespachoResumen extends EncabezadoParte {
  parte_id: number; parte_numero: string; parte_estado: string; estacion_nombre: string | null; parte_direccion: string | null;
  despachado_por: string | null; completado_por: string | null; unidades: string | null;
}

export interface CatalogosDespacho {
  estaciones: { estacion_id: number; estacion_nombre: string }[]; vehiculos: VehiculoCatalogo[]; formas_aviso: string[];
  ubicacion: { provincia: number; canton: number; parroquia: number } | null;
}

export function erroresEncabezado(e: EncabezadoParte, hoy = fechaISO(new Date())): string[] {
  const r: string[] = [];
  if (!e.fk_estacion_id) r.push('Seleccione la estación.');
  if (!e.parte_fecha) r.push('Indique la fecha.');
  else if (e.parte_fecha > hoy) r.push('La fecha no puede ser futura.');
  if (!e.parte_hora_aviso) r.push('Indique la hora del aviso.');
  if (!(e.parte_calle_principal ?? '').trim()) r.push('Ingrese la dirección de la emergencia.');
  return r;
}

export class PartePersonalDetalle {
  fk_personal_id: number | null = null;
  nombre?: string;
  parte_personal_rol = 'PERSONAL OPERATIVO';
  parte_personal_rango = '';
  parte_personal_grupo = '';
}

export class ParteVehiculoDetalle {
  fk_vehiculo_id: number | null = null;
  fk_estacion_id: number | null = null;
  parte_vehiculo_placa = '';
  parte_vehiculo_siglas = '';
  parte_vehiculo_km_salida: number | null = null;
  parte_vehiculo_km_retorno: number | null = null;
  parte_vehiculo_hora_despacho = '';
  parte_vehiculo_hora_salida = '';
  parte_vehiculo_hora_arribo = '';
  parte_vehiculo_hora_fin_operaciones = '';
  parte_vehiculo_apoyo = 'Apoyo interno';
}

export class ParteTipoAuxilioDetalle {
  fk_tipo_auxilio_id: number | null = null;
  parte_auxilio_clave = '';
  parte_auxilio_clasificacion = '';
  parte_auxilio_subclasificacion = '';
  parte_auxilio_uso_tipo = '';
  parte_auxilio_especifique = '';
}

export class ParteCausaDetalle {
  fk_causa_id: number | null = null;
  parte_causa_clave = '';
  parte_causa_clasificacion = '';
  parte_causa_descripcion = '';
  parte_causa_especifique = '';
}

export class ParteRecursoDetalle {
  fk_recurso_id: number | null = null;
  fk_estacion_id: number | null = null;
  parte_recurso_descripcion = '';
  parte_recurso_cantidad: number | null = 1;
  parte_recurso_observaciones = '';
}

export class PartePersonaAsistidaDetalle {
  parte_persona_institucion = '';
  parte_persona_tipo_institucion = '';
  parte_persona_nombre = '';
  parte_persona_identificacion = '';
  parte_persona_telefono = '';
  parte_persona_propiedad = '';
}

export class ParteVictimaDetalle {
  parte_victima_numero_hoja = '';
  parte_victima_tipo_identificacion = '';
  parte_victima_identificacion = '';
  parte_victima_nombres = '';
  parte_victima_edad: number | null = null;
  parte_victima_tipo_edad = 'años';
  parte_victima_sexo = '';
  parte_victima_signos_sintomas = '';
  /** Solo partes de incendio: Asfixia, Quemaduras, Caída, Otras */
  parte_victima_afectacion = '';
  parte_victima_traslado = '';
}

export class ParteFallecidoDetalle {
  parte_fallecido_numero = '';
  parte_fallecido_tipo_identificacion = '';
  parte_fallecido_identificacion = '';
  parte_fallecido_nombres = '';
  parte_fallecido_edad: number | null = null;
  parte_fallecido_tipo_edad = 'años';
  parte_fallecido_sexo = '';
  parte_fallecido_observaciones = '';
  parte_fallecido_traslado = '';
}

export type TipoMapa = 'CALLES' | 'SATELITE';
export interface MapaCatalogo { tipo: TipoMapa; url: string; atribucion: string; }

/** Fila del listado (getPartes.php) */
export interface ParteResumen {
  parte_id: number;
  parte_numero: string;
  parte_tipo: string;
  parte_estado: string;
  parte_fecha: string;
  parte_hora_aviso: string | null;
  fk_estacion_id: number;
  estacion_nombre: string | null;
  parte_direccion: string | null;
  tipos_auxilio: string | null;
  vehiculos: string | null;
  al_mando: string | null;
  parte_total_heridos: number;
  parte_total_muertos: number;
}

export interface TipoAuxilioCatalogo { tipo_auxilio_id: number; clasificacion: string; subclasificacion: string; uso_tipo: string; }
export interface CausaCatalogo { causa_id: number; clasificacion: string; descripcion: string; }
export interface RecursoCatalogo { recurso_id: number; recurso_tipo: 'EQUIPO' | 'MATERIAL' | 'INSUMO'; recurso_descripcion: string; }
export interface VehiculoCatalogo { vehiculo_id: number; vehiculo_placa: string; vehiculo_sigla: string | null; vehiculo_tipo: string | null; fk_estacion_id: number | null; }
export interface PersonalCatalogo {
  personal_id: number; nombre: string; persona_apellidos: string; persona_nombres: string; persona_doc_identidad: string;
  puesto_nombre: string | null; fk_estacion_id: number | null;
  /** OPERATIVO o ADMINISTRATIVO (modalidad del puesto) */
  puesto_modalidad?: string | null;
  /** Unidad y pelotón del distributivo activo (null si no está en el distributivo) */
  dist_estacion_id?: number | null; dist_estacion?: string | null; dist_peloton_id?: number | null; dist_peloton?: string | null;
  /** Grupo para el selector (pelotón de guardia, estación, otras unidades...) */
  grupo?: string;
}

/** Pelotón de guardia calculado por el API desde el distributivo activo */
export interface GuardiaParte {
  distributivo_id: number; distributivo_codigo: string | null; estacion: string; jornada: string | null; jornada_horas: number; rotativa: boolean;
  peloton_id: number; peloton_nombre: string; pelotones: number; guardia_desde: string | null; guardia_hasta: string | null;
  personal: { personal_id: number; nombre: string; puesto_nombre: string | null; cargo: string | null }[];
}
export interface CatalogosParte {
  estaciones: { estacion_id: number; estacion_nombre: string; estacion_descripcion?: string | null; estacion_tipo?: string | null }[];
  /** Incendio: lugares de posible inicio (parámetro OPE_PARTE_LUGARES_INICIO, orden del formato) */
  lugares_inicio?: string[];
  vehiculos: VehiculoCatalogo[];
  personal: PersonalCatalogo[];
  tipos_auxilio: TipoAuxilioCatalogo[];
  causas: CausaCatalogo[];
  recursos: RecursoCatalogo[];
  formas_aviso: string[];
  apoyos: string[];
  tipos_incendio: { id: number; codigo?: string; descripcion: string }[];
  naturalezas: { id: number; codigo?: string; descripcion: string }[];
  /** Reglas por tipo de parte (API): clasificación de las causas de incendio, tipos de incendio sin causa y afectación de víctimas */
  causa_incendio?: string;
  incendio_sin_causa?: string[];
  afectaciones?: string[];
  rangos: string[];
  pelotones: string[];
  claves: string[];
  ubicacion: { provincia: number; canton: number; parroquia: number } | null;
  /** Servidores de mapas (los mismos con los que el API genera la imagen impresa) */
  mapas?: MapaCatalogo[];
}

/** Bloques de recursos del formato: clave del parte y tipo en el catálogo */
export const BLOQUES_RECURSOS: { clave: 'equipos_herramientas' | 'materiales_descartables' | 'insumos'; titulo: string; tipo: RecursoCatalogo['recurso_tipo'] }[] = [
  { clave: 'equipos_herramientas', titulo: 'Equipos y herramientas', tipo: 'EQUIPO' },
  { clave: 'materiales_descartables', titulo: 'Material descartable MATPEL', tipo: 'MATERIAL' },
  { clave: 'insumos', titulo: 'Insumos', tipo: 'INSUMO' },
];

export function fechaISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const unicos = (xs: string[]) => [...new Set(xs)];

/** Clasificaciones del tipo de auxilio, en el orden del catálogo */
export function clasificacionesAuxilio(cat: TipoAuxilioCatalogo[]): string[] {
  return unicos(cat.map(t => t.clasificacion));
}

export function subclasificacionesAuxilio(cat: TipoAuxilioCatalogo[], clasificacion: string): string[] {
  return unicos(cat.filter(t => t.clasificacion === clasificacion && t.subclasificacion !== '').map(t => t.subclasificacion));
}

export function usosAuxilio(cat: TipoAuxilioCatalogo[], clasificacion: string, subclasificacion: string): string[] {
  return unicos(cat.filter(t => t.clasificacion === clasificacion && t.subclasificacion === subclasificacion && t.uso_tipo !== '').map(t => t.uso_tipo));
}

/** Id del catálogo para la combinación elegida (null si no existe) */
export function idTipoAuxilio(cat: TipoAuxilioCatalogo[], d: ParteTipoAuxilioDetalle): number | null {
  return cat.find(t => t.clasificacion === d.parte_auxilio_clasificacion && t.subclasificacion === (d.parte_auxilio_subclasificacion || '')
    && t.uso_tipo === (d.parte_auxilio_uso_tipo || ''))?.tipo_auxilio_id ?? null;
}

export function clasificacionesCausa(cat: CausaCatalogo[]): string[] {
  return unicos(cat.map(c => c.clasificacion));
}

export function causasDe(cat: CausaCatalogo[], clasificacion: string): string[] {
  return cat.filter(c => c.clasificacion === clasificacion).map(c => c.descripcion);
}

/** Clasificación de las causas de incendio (lista unificada del catálogo de causas) */
export const CAUSA_INCENDIO = 'Incendio';
/** Clasificación de las causas de auxilio del formato impreso (lista plana) */
export const CAUSA_AUXILIO = 'Auxilio';
/** Tipos de incendio que no exigen causa al finalizar (respaldo si el API no los envía) */
export const INCENDIO_SIN_CAUSA = ['FALSA_ALARMA', 'SIMULACRO', 'INSPECCION_SIRENA_BALIZA', 'INSPECCION_SIN_SIRENA_BALIZA'];

const igual = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').trim().toLowerCase() === (b ?? '').trim().toLowerCase();

/** Clasificación de las causas del parte según su tipo (formato impreso: una lista por tipo) */
export function clasificacionCausa(cat: CatalogosParte | null | undefined, tipo: string): string {
  return tipo === 'INCENDIO' ? (cat?.causa_incendio ?? CAUSA_INCENDIO) : CAUSA_AUXILIO;
}

/** Compatibilidad: clasificaciones de causa que admite el parte (una sola, la de su tipo) */
export function clasificacionesCausaPara(cat: CatalogosParte | null | undefined, p: Pick<ParteModel, 'parte_tipo'>): string[] {
  return [clasificacionCausa(cat, p.parte_tipo)];
}

/** Casillas del formato: marca o desmarca un tipo de auxilio */
export function alternarTipoAuxilio(p: ParteModel, nombre: string): void {
  const i = p.tipos_auxilio.findIndex(t => igual(t.parte_auxilio_clasificacion, nombre));
  if (i >= 0) {
    p.tipos_auxilio.splice(i, 1);
  } else {
    p.tipos_auxilio.push(Object.assign(new ParteTipoAuxilioDetalle(), { parte_auxilio_clasificacion: nombre }));
  }
}

/** Casillas del formato: marca o desmarca una causa de la lista del tipo del parte */
export function alternarCausa(p: ParteModel, cat: CatalogosParte | null | undefined, descripcion: string): void {
  const i = p.causas.findIndex(c => igual(c.parte_causa_descripcion, descripcion));
  if (i >= 0) {
    p.causas.splice(i, 1);
  } else {
    p.causas.push(Object.assign(new ParteCausaDetalle(), { parte_causa_clasificacion: clasificacionCausa(cat, p.parte_tipo), parte_causa_descripcion: descripcion }));
  }
}

/** Lista guardada como texto separado por comas (lugares de posible inicio) */
export function listaTexto(texto: string | null | undefined): string[] {
  return (texto ?? '').split(',').map(x => x.trim()).filter(Boolean);
}

/** Marca o desmarca un elemento de una lista guardada como texto, conservando el orden de la lista de opciones */
export function alternarEnTexto(texto: string | null | undefined, valor: string, opciones: string[]): string {
  const actuales = listaTexto(texto);
  const nuevos = actuales.some(x => igual(x, valor)) ? actuales.filter(x => !igual(x, valor)) : [...actuales, valor];
  const orden = (x: string) => { const k = opciones.findIndex(o => igual(o, x)); return k < 0 ? 999 : k; };
  return nuevos.sort((a, b) => orden(a) - orden(b)).join(', ');
}

/** Alterna un id en una lista de ids (casillas de tipo de incendio y naturaleza) */
export function alternarId(ids: number[], id: number): number[] {
  return ids.map(Number).includes(Number(id)) ? ids.filter(x => Number(x) !== Number(id)) : [...ids, Number(id)];
}

/**
 * Personal para el selector: primero el pelotón de guardia, luego el resto de la estación del parte, luego otras unidades
 * (apoyo) y al final quien no está en el distributivo activo.
 */
export function personalParaParte(personal: PersonalCatalogo[], estacionId: number | null, pelotonId: number | null): PersonalCatalogo[] {
  const grupo = (x: PersonalCatalogo): [number, string] => {
    if (pelotonId && x.dist_peloton_id === pelotonId) return [0, 'Pelotón de guardia'];
    if (estacionId && x.dist_estacion_id === estacionId) return [1, `${x.dist_estacion ?? 'Estación'} · otros pelotones`];
    if (x.dist_estacion_id) return [2, 'Otras unidades (apoyo)'];
    return [3, 'Sin distributivo vigente'];
  };
  return personal
    .map(x => ({ x, g: grupo(x) }))
    .sort((a, b) => a.g[0] - b.g[0] || a.x.nombre.localeCompare(b.x.nombre))
    .map(({ x, g }) => ({ ...x, grupo: g[1] }));
}

/**
 * Personal que se puede elegir en el parte: solo el OPERATIVO. Quien ya figura en el parte (ids de `conservar`) se mantiene
 * aunque sea administrativo, para no dejar en blanco un parte registrado antes.
 */
export function soloOperativos(personal: PersonalCatalogo[], conservar: (number | null | undefined)[] = []): PersonalCatalogo[] {
  const ya = new Set(conservar.filter(x => x != null).map(Number));
  return personal.filter(x => (x.puesto_modalidad ?? '').toUpperCase() === 'OPERATIVO' || ya.has(Number(x.personal_id)));
}

/**
 * Vehículos de la unidad del parte (o todos si se pide ver los de otras unidades). Si la unidad aún no tiene vehículos
 * asignados en la flota vehicular, se muestran todos para no dejar el parte sin opciones.
 */
export function vehiculosDeEstacion(vehiculos: VehiculoCatalogo[], estacionId: number | null, todos: boolean): VehiculoCatalogo[] {
  if (todos || !estacionId) return vehiculos;
  const propios = vehiculos.filter(v => Number(v.fk_estacion_id) === Number(estacionId));
  return propios.length ? propios : vehiculos;
}

/** Un incendio exige causa al finalizar, salvo si todos sus tipos son falsa alarma, simulacro o inspección */
export function incendioRequiereCausa(cat: CatalogosParte | null | undefined, tiposIds: number[]): boolean {
  const sinCausa = cat?.incendio_sin_causa ?? INCENDIO_SIN_CAUSA;
  const codigos = tiposIds.map(id => cat?.tipos_incendio.find(t => t.id === Number(id))?.codigo).filter((c): c is string => !!c);
  return !codigos.length || codigos.some(c => !sinCausa.includes(c));
}

/** Incendio forestal o en bosque / campo: se registran superficie quemada y especies predominantes */
export function esIncendioForestal(cat: CatalogosParte | null | undefined, p: Pick<ParteModel, 'tipos_incendio' | 'naturalezas'>): boolean {
  const tipo = (p.tipos_incendio ?? []).some(id => cat?.tipos_incendio.find(t => t.id === Number(id))?.codigo === 'FORESTAL');
  const lugar = (p.naturalezas ?? []).some(id => cat?.naturalezas.find(n => n.id === Number(id))?.codigo === 'BOSQUE_CAMPO');
  return tipo || lugar;
}

/** Al cambiar el tipo de un parte nuevo, quita lo que pertenece al otro tipo (no se guardan datos cruzados) */
export function ajustarPorTipo(p: ParteModel, cat: CatalogosParte | null | undefined): void {
  const incendio = cat?.causa_incendio ?? CAUSA_INCENDIO;
  p.parte_tipo_especifique = '';
  p.parte_causa_especifique = '';
  if (p.parte_tipo === 'INCENDIO') {
    p.tipos_auxilio = [];
    p.causas = p.causas.filter(c => igual(c.parte_causa_clasificacion, incendio));
  } else {
    p.tipos_incendio = [];
    p.naturalezas = [];
    p.causas = p.causas.filter(c => !igual(c.parte_causa_clasificacion, incendio));
    p.victimas.forEach(v => v.parte_victima_afectacion = '');
    p.parte_lugar_posible_inicio = '';
    p.parte_lugar_inicio_especifique = '';
  }
}

/** Revisión de las causas y de lo que exige cada tipo al finalizar (el API valida lo mismo) */
export function validarPorTipo(p: ParteModel, cat: CatalogosParte | null | undefined): string[] {
  const errores: string[] = [];
  const causas = p.causas.filter(c => c.parte_causa_descripcion || c.parte_causa_clasificacion);
  const permitidas = clasificacionesCausaPara(cat, p);
  const vistas = new Set<string>();
  causas.forEach((c, i) => {
    if (!c.parte_causa_descripcion) errores.push(`Causa ${i + 1}: seleccione la causa.`);
    else if (c.parte_causa_clasificacion && !permitidas.some(k => igual(k, c.parte_causa_clasificacion))) {
      errores.push(`Causa ${i + 1}: "${c.parte_causa_descripcion}" no es de la lista de ${p.parte_tipo === 'INCENDIO' ? 'incendio' : 'auxilio'}.`);
    }
    const clave = `${(c.parte_causa_clasificacion ?? '').toLowerCase()}|${(c.parte_causa_descripcion ?? '').toLowerCase()}`;
    if (c.parte_causa_descripcion && vistas.has(clave)) errores.push(`Causa ${i + 1}: "${c.parte_causa_descripcion}" está repetida.`);
    vistas.add(clave);
  });
  if (p.parte_estado === 'FINALIZADO') {
    if (p.parte_tipo === 'AUXILIO' && !p.tipos_auxilio.some(t => t.parte_auxilio_clasificacion)) {
      errores.push('Para finalizar el parte de auxilio registre al menos un tipo de auxilio.');
    }
    if (p.parte_tipo === 'INCENDIO') {
      if (!(p.tipos_incendio ?? []).length) errores.push('Para finalizar el parte de incendio seleccione el tipo de incendio.');
      if (!(p.naturalezas ?? []).length) errores.push('Para finalizar el parte de incendio seleccione la naturaleza del lugar.');
      if (!causas.length && incendioRequiereCausa(cat, p.tipos_incendio ?? [])) errores.push('Para finalizar el parte de incendio registre al menos una causa.');
    }
  }
  return errores;
}

/** '2026-03-05T22:14' o '2026-03-05 22:14:00' -> milisegundos (null si está vacío o es inválido) */
function ms(fh: string | null | undefined): number | null {
  if (!fh) return null;
  const t = Date.parse(fh.replace(' ', 'T').slice(0, 16));
  return Number.isNaN(t) ? null : t;
}

/** Minutos desde el aviso hasta el primer arribo (tiempo de respuesta); null si faltan datos o no es coherente */
export function minutosRespuesta(p: Pick<ParteModel, 'parte_fecha' | 'parte_fecha_aviso' | 'parte_hora_aviso' | 'vehiculos'>): number | null {
  if (!p.parte_hora_aviso) return null;
  const aviso = ms(`${p.parte_fecha_aviso || p.parte_fecha}T${p.parte_hora_aviso.slice(0, 5)}`);
  const arribos = p.vehiculos.map(v => ms(v.parte_vehiculo_hora_arribo)).filter((x): x is number => x !== null);
  if (aviso === null || !arribos.length) return null;
  const min = Math.round((Math.min(...arribos) - aviso) / 60000);
  return min >= 0 && min <= 24 * 60 ? min : null;
}

/** Km recorridos por el vehículo en la emergencia (null si falta un dato o el ingreso es menor) */
export function kmRecorridos(v: ParteVehiculoDetalle): number | null {
  const s = v.parte_vehiculo_km_salida, r = v.parte_vehiculo_km_retorno;
  if (s === null || r === null || s === undefined || r === undefined || (s as any) === '' || (r as any) === '') return null;
  return Number(r) >= Number(s) ? Number(r) - Number(s) : null;
}

/** Revisión antes de enviar (el API valida lo mismo). Devuelve los mensajes a corregir. */
export function validarParte(p: ParteModel, hoy = fechaISO(new Date()), cat?: CatalogosParte | null): string[] {
  const errores: string[] = [];
  if (!TIPOS_PARTE.includes(p.parte_tipo)) errores.push('Seleccione el tipo de parte.');
  if (!p.parte_fecha) errores.push('Indique la fecha del parte.');
  else if (p.parte_fecha > hoy) errores.push('La fecha del parte no puede ser futura.');
  if (!p.fk_estacion_id) errores.push('Seleccione la estación.');
  if (!p.parte_hora_aviso) errores.push('Indique la hora del aviso.');
  if (!p.parte_descripcion_operaciones?.trim()) errores.push('Describa las operaciones realizadas.');
  const personal = p.personal.filter(x => x.fk_personal_id);
  if (!personal.length) errores.push('Registre al personal que atendió la emergencia.');
  if (personal.filter(x => x.parte_personal_rol === ROL_MANDO).length !== 1) errores.push('Indique una (y solo una) persona al mando de la emergencia.');
  if (new Set(personal.map(x => x.fk_personal_id)).size !== personal.length) errores.push('Hay personal repetido.');
  const vehiculos = p.vehiculos.filter(v => v.fk_vehiculo_id || v.parte_vehiculo_placa?.trim());
  if (!vehiculos.length) errores.push('Registre al menos un vehículo.');
  vehiculos.forEach((v, i) => {
    const s = v.parte_vehiculo_km_salida, r = v.parte_vehiculo_km_retorno;
    if (s !== null && r !== null && (s as any) !== '' && (r as any) !== '' && Number(r) < Number(s)) {
      errores.push(`Vehículo ${i + 1}: el km de ingreso no puede ser menor que el de salida.`);
    }
    const horas = [v.parte_vehiculo_hora_despacho, v.parte_vehiculo_hora_salida, v.parte_vehiculo_hora_arribo, v.parte_vehiculo_hora_fin_operaciones]
      .map(ms).filter((x): x is number => x !== null);
    if (horas.some((h, k) => k > 0 && h < horas[k - 1])) {
      errores.push(`Vehículo ${i + 1}: las horas deben ir en orden (despacho, salida, arribo, fin de operaciones).`);
    }
  });
  // Identificaciones: cédula, pasaporte o (personas asistidas y quien recibe) RUC válidos, como el API
  const ids: (string | null)[] = [];
  p.personas_asistidas?.forEach((a, i) => ids.push(errorIdentificacionCampo(`Identificación de la persona asistida (fila ${i + 1})`, a.parte_persona_identificacion)));
  p.victimas?.forEach((v, i) => ids.push(errorIdentificacionCampo(`Identificación de la víctima (fila ${i + 1})`, v.parte_victima_identificacion,
    { tipo: v.parte_victima_tipo_identificacion, permitidos: ['CEDULA', 'PASAPORTE'] })));
  p.fallecidos?.forEach((f, i) => ids.push(errorIdentificacionCampo(`Identificación del fallecido (fila ${i + 1})`, f.parte_fallecido_identificacion,
    { tipo: f.parte_fallecido_tipo_identificacion, permitidos: ['CEDULA', 'PASAPORTE'] })));
  ids.push(errorIdentificacionCampo('Identificación de quien recibe el parte', p.parte_entregado_identificacion));
  errores.push(...ids.filter((e): e is string => !!e));
  return errores.concat(validarPorTipo(p, cat));
}

/** Hora de inicio por defecto de los vehículos: fecha del aviso (o del parte) con la hora del aviso */
export function fechaHoraAviso(p: Pick<ParteModel, 'parte_fecha' | 'parte_fecha_aviso' | 'parte_hora_aviso'>): string {
  const fecha = p.parte_fecha_aviso || p.parte_fecha;
  return fecha && p.parte_hora_aviso ? `${fecha}T${p.parte_hora_aviso.slice(0, 5)}` : '';
}

/** Mapa por defecto si el API aún no envía la configuración */
export const MAPA_CALLES_DEFECTO: MapaCatalogo = { tipo: 'CALLES', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', atribucion: '© colaboradores de OpenStreetMap' };

/** Configuración del tipo de mapa elegido (con respaldo al de calles) */
export function mapaDeTipo(mapas: MapaCatalogo[] | undefined, tipo: TipoMapa): MapaCatalogo {
  return mapas?.find(m => m.tipo === tipo) ?? mapas?.find(m => m.tipo === 'CALLES') ?? MAPA_CALLES_DEFECTO;
}
