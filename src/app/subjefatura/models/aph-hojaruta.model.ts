import { errorIdentificacion } from '../../core/identificacion';

/** Hoja de ruta APH (provisional): nace de un parte de servicio. Funcionarios por personal_id (ficha). */
export class AphHojaRuta {
  aph_hojaruta_id?: number;
  fk_parte_id: number | null = null;
  parte_numero?: string | null;
  fk_responsable_atencion: number | null = null;
  responsable_nombre?: string | null;
  fk_tipo_emergencia: number | null = null;
  fk_estacion_id: number | null = null;
  state_id: number | null = null;
  town_id: number | null = null;
  fk_parroquia_id: number | null = null;
  aph_hojaruta_codigo002: string | null = null;
  aph_hojaruta_direccion: string | null = null;
  aph_hojaruta_hora_salida_estacion: string | null = null;
  aph_hojaruta_hora_retorno_estacion: string | null = null;
  vehiculos: AphHojaRuta_vehiculos[] = [];
  pacientes: AphHojaRuta_pacientes[] = [];
  medicamentos: AphHojaRuta_medicamentos[] = [];
}

export class AphHojaRuta_vehiculos {
  fk_vehiculo: number | null = null;
  fk_vehiculo_sigla?: string | null;
  fk_operador: number | null = null;
  fk_operador_nombres?: string | null;
  aph_hojaruta_vehiculo_kilometraje_salida: string | number | null = null;
  aph_hojaruta_vehiculo_kilometraje_retorno: string | number | null = null;
  aph_hojaruta_vehiculo_hora_salida: string | null = null;
  aph_hojaruta_vehiculo_hora_arribo: string | null = null;
  aph_hojaruta_vehiculo_hora_retorno: string | null = null;
}

export interface Cie10 { cie_id: number; cie_codigo?: string; cie_descripcion: string; }

export class AphHojaRuta_pacientes {
  aph_hojaruta_paciente_id?: number;
  fk_cie10: number | null = null;
  cie10_descripcion?: string | null;
  aph_hojaruta_paciente_cedula: string | null = null;
  aph_hojaruta_paciente_nombres: string | null = null;
  aph_hojaruta_paciente_apellidos: string | null = null;
  aph_hojaruta_paciente_edad: string | null = null;
  aph_hojaruta_paciente_sexo: string | null = null;
  aph_hojaruta_paciente_condicion_inicial: string | null = null;
  aph_hojaruta_paciente_condicion_final: string | null = null;
  aph_hojaruta_paciente_diagnostico_preliminar: string | null = null;
  aph_hojaruta_paciente_destino: string | null = null;
  /** Solo en el formulario: diagnóstico elegido y clave que une al paciente con sus medicamentos (la cédula es opcional) */
  cie?: Cie10 | null;
  clave?: string;
}

export class AphHojaRuta_medicamentos {
  fk_aph_hojaruta_paciente_id?: number;
  fk_paciente_clave: string | null = null;
  fk_medicamento_nombre: string | null = null;
  aph_hojaruta_medicamento_presentacion: string | null = null;
  aph_hojaruta_medicamento_cantidad: string | number | null = null;
}

/** Fila del listado (sin datos de pacientes) */
export interface AphHojaRutaResumen {
  aph_hojaruta_id: number; aph_hojaruta_fecha: string; aph_hojaruta_direccion: string | null; aph_hojaruta_hora_salida_estacion: string | null;
  aph_hojaruta_hora_retorno_estacion: string | null; fk_parte_id: number | null; parte_numero: string | null; parte_tipo: string | null; parte_estado: string | null;
  estacion_nombre: string | null; tipo_emergencia: string | null; responsable_nombre: string | null; unidades: string | null; pacientes_total: number;
}

export interface ParteOrigen {
  parte_id: number; parte_numero: string; parte_tipo?: string; parte_estado?: string; parte_fecha?: string; hora_aviso?: string | null;
  parte_direccion?: string | null; estacion_nombre?: string | null; hojas?: number;
}

export interface PersonalAph { personal_id: number; nombre: string; puesto_nombre: string | null; persona_doc_identidad?: string | null; }

export interface CatalogosHojaRuta {
  tipos: { aph_hojaruta_tipoemergencia_id: number; aph_hojaruta_tipoemergencia_descripcion: string }[];
  estaciones: { estacion_id: number; estacion_nombre: string }[];
  vehiculos: { vehiculo_id: number; vehiculo_sigla: string | null; vehiculo_placa: string; vehiculo_tipo: string | null }[];
  personal: PersonalAph[];
  medicamentos: { nombre: string; presentacion: string | null }[];
  sexos: string[]; condiciones: string[];
}

/** Hoja del API lista para el formulario: diagnóstico como objeto y cada medicamento unido a su paciente por clave */
export function prepararHoja(h: AphHojaRuta): AphHojaRuta {
  asignarClavesPacientes(h.pacientes);
  const claves = new Map(h.pacientes.map(p => [p.aph_hojaruta_paciente_id, p.clave ?? null]));
  h.pacientes.forEach(p => p.cie = p.fk_cie10 ? { cie_id: p.fk_cie10, cie_descripcion: p.cie10_descripcion ?? '' } : null);
  h.medicamentos.forEach(m => m.fk_paciente_clave = claves.get(m.fk_aph_hojaruta_paciente_id) ?? null);
  return h;
}

/** Copia a la hoja lo que el parte ya tiene; no borra lo que el parte no trae ni las unidades ya ingresadas */
export function aplicarParte(h: AphHojaRuta, parte: Partial<AphHojaRuta>): void {
  for (const k of ['fk_parte_id', 'parte_numero', 'fk_estacion_id', 'state_id', 'town_id', 'fk_parroquia_id', 'aph_hojaruta_direccion',
    'fk_responsable_atencion', 'responsable_nombre', 'aph_hojaruta_hora_salida_estacion'] as const) {
    if (parte[k] !== null && parte[k] !== undefined && parte[k] !== '') (h as unknown as Record<string, unknown>)[k] = parte[k];
  }
  if (parte.vehiculos?.length && !h.vehiculos.some(v => v.fk_vehiculo)) h.vehiculos = parte.vehiculos;
}

/** Agrega a la lista a quienes ya figuran en la hoja y hoy no están en funciones, para no perder su nombre */
export function personalConHoja(personal: PersonalAph[], h: AphHojaRuta): PersonalAph[] {
  const ids = new Set(personal.map(p => p.personal_id));
  const extra: PersonalAph[] = [];
  const agregar = (id: number | null, nombre?: string | null) => {
    if (id && !ids.has(id)) { ids.add(id); extra.push({ personal_id: id, nombre: nombre || `Funcionario ${id}`, puesto_nombre: null }); }
  };
  agregar(h.fk_responsable_atencion, h.responsable_nombre);
  h.vehiculos.forEach(v => agregar(v.fk_operador, v.fk_operador_nombres));
  return extra.length ? [...extra, ...personal] : personal;
}

/** Nombre corto del paciente para elegirlo en los medicamentos */
export function etiquetaPaciente(p: AphHojaRuta_pacientes, i: number): string {
  const nombre = [p.aph_hojaruta_paciente_apellidos, p.aph_hojaruta_paciente_nombres].map(x => (x ?? '').trim()).filter(Boolean).join(' ');
  return `${i + 1}. ${nombre || 'Sin nombre'} (${textoCedulaPaciente(p.aph_hojaruta_paciente_cedula)})`;
}

/** Errores antes de guardar (el API valida lo mismo). El parte es obligatorio salvo en hojas anteriores al enlace. */
export function erroresHoja(h: AphHojaRuta, exigirParte = true): string[] {
  const e: string[] = [];
  const antes = (a: string | null, b: string | null) => !!a && !!b && b.slice(0, 16) < a.slice(0, 16);
  if (exigirParte && !h.fk_parte_id) e.push('Seleccione el parte de servicio.');
  if (!h.fk_tipo_emergencia) e.push('Seleccione el tipo de emergencia.');
  if (!h.fk_estacion_id) e.push('Seleccione la estación.');
  if (!h.fk_parroquia_id) e.push('Seleccione la parroquia.');
  if (!(h.aph_hojaruta_direccion ?? '').trim()) e.push('Ingrese la dirección.');
  if (!h.fk_responsable_atencion) e.push('Seleccione al responsable de la atención.');
  if (!h.aph_hojaruta_hora_salida_estacion) e.push('Ingrese la fecha y hora de salida de la estación.');
  if (antes(h.aph_hojaruta_hora_salida_estacion, h.aph_hojaruta_hora_retorno_estacion)) e.push('El retorno a la estación no puede ser anterior a la salida.');
  if (!h.vehiculos.length) e.push('Registre al menos una unidad.');
  h.vehiculos.forEach((v, i) => {
    const n = `Unidad ${i + 1}: `;
    if (!v.fk_vehiculo) e.push(n + 'seleccione el vehículo.');
    if (!v.fk_operador) e.push(n + 'seleccione al operador.');
    if (v.fk_vehiculo && h.vehiculos.findIndex(x => x.fk_vehiculo === v.fk_vehiculo) < i) e.push(n + 'el vehículo está repetido.');
    const [s, r] = [v.aph_hojaruta_vehiculo_kilometraje_salida, v.aph_hojaruta_vehiculo_kilometraje_retorno];
    if (s !== null && s !== '' && r !== null && r !== '' && Number(r) < Number(s)) e.push(n + 'el kilometraje de retorno es menor al de salida.');
    if (antes(v.aph_hojaruta_vehiculo_hora_salida, v.aph_hojaruta_vehiculo_hora_arribo)) e.push(n + 'el arribo es anterior a la salida.');
    if (antes(v.aph_hojaruta_vehiculo_hora_arribo ?? v.aph_hojaruta_vehiculo_hora_salida, v.aph_hojaruta_vehiculo_hora_retorno)) e.push(n + 'el retorno es anterior a la salida o al arribo.');
  });
  h.pacientes.forEach((p, i) => {
    const error = errorIdentificacion(p.aph_hojaruta_paciente_cedula);
    if (error) e.push(`Paciente ${i + 1}: ${error}`);
  });
  h.medicamentos.forEach((m, i) => {
    const n = `Medicamento ${i + 1}: `;
    if (!h.pacientes.some(p => p.clave === m.fk_paciente_clave)) e.push(n + 'seleccione al paciente.');
    if (!(m.fk_medicamento_nombre ?? '').trim()) e.push(n + 'ingrese el nombre.');
    if (!(Number(m.aph_hojaruta_medicamento_cantidad) > 0)) e.push(n + 'la cantidad debe ser mayor a 0.');
  });
  return e;
}

/** Cuerpo de la petición: el diagnóstico elegido pasa a su id */
export function hojaParaGuardar(h: AphHojaRuta): AphHojaRuta {
  return { ...h, pacientes: h.pacientes.map(({ cie, ...p }) => ({ ...p, fk_cie10: cie?.cie_id ?? null })) };
}

/** Clave libre para un paciente nuevo. No usa la cédula: es opcional y se puede escribir o corregir después. */
export function clavePaciente(existentes: string[]): string {
  let n = 1;
  while (existentes.includes(`P${n}`)) { n++; }
  return `P${n}`;
}

/** Asigna la clave a los pacientes que vienen del API (no la guardan). */
export function asignarClavesPacientes(pacientes: AphHojaRuta_pacientes[]): void {
  const claves = pacientes.map(p => p.clave ?? '').filter(Boolean);
  for (const p of pacientes) {
    if (!p.clave) { p.clave = clavePaciente(claves); claves.push(p.clave); }
  }
}

/** "1712345675" o "Sin documento" */
export function textoCedulaPaciente(cedula: string | null | undefined): string {
  return (cedula ?? '').trim() || 'Sin documento';
}
