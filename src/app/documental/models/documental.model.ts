/*
 * Gestión documental (fase 1). API: BCBSD-Api servicios/documental, classes/gestionDocumental.php.
 * Número: {SIGLAS}-{UNIDAD}-{AAAA}-{NNN}-{SUFIJO}; resoluciones y órdenes generales con las iniciales de quien firma
 * después de la unidad (BCBSD-JB-HJPC-2025-024-RA). Se asigna al emitir.
 */

export type EstadoDocumento = 'BORRADOR' | 'EN_REVISION' | 'POR_FIRMAR' | 'EMITIDO' | 'RECIBIDO' | 'ANULADO';
export type Bandeja = 'recibidos' | 'revision' | 'firmar' | 'borradores' | 'enviados' | 'archivados';
export type AccionDocumento = 'editar' | 'enviar_revision' | 'enviar_firma' | 'emitir' | 'descartar' | 'aprobar' | 'devolver'
  | 'reasignar' | 'informar' | 'responder' | 'archivar' | 'anular';

export interface TipoDocumento {
  tipo_id: number;
  tipo_nombre: string;
  tipo_sufijo: string;
  tipo_iniciales_firmante: boolean;
  tipo_externo: boolean;
  tipo_orden: number;
  tipo_estado?: 'ACTIVO' | 'INACTIVO';
}

export interface UnidadDocumental {
  direccion_id: number;
  direccion_nombre: string;
  direccion_siglas: string | null;
  direccion_tipo?: string | null;
  direccion_codigo?: string | null;
  direccion_estado?: string;
  fk_direccion_id: number | null;
  fk_usuario_titular?: number | null;
  titular_usuario_id: number | null;
  titular_nombre: string | null;
  titular_cargo: string | null;
  designado?: boolean;
  usuarios?: number;
}

export interface UsuarioDocumental {
  usuario_id: number;
  usuario_nombre: string;
  puesto_nombre: string | null;
  direccion_id: number | null;
  direccion_nombre: string | null;
}

export interface CatalogosDocumental {
  tipos: TipoDocumento[];
  unidades: UnidadDocumental[];
  usuarios: UsuarioDocumental[];
  yo: { usuario_id: number; usuario_nombre: string; puesto_nombre: string | null; direccion_id: number | null; direccion_nombre: string | null } | null;
  ventanilla_direccion_id: number | null;
  siglas_institucion: string;
  digitos: number;
}

export interface DocumentoFila {
  documento_id: number;
  documento_numero: string | null;
  documento_registro_numero: string | null;
  documento_estado: EstadoDocumento;
  documento_origen: 'INTERNO' | 'EXTERNO';
  documento_asunto: string;
  documento_fecha: string | null;
  documento_registro: string;
  documento_reservado: boolean;
  tipo_nombre: string | null;
  remitente: string | null;
  remitente_unidad: string | null;
  para: string | null;
  recorrido_id?: number;
  recorrido_accion?: string;
  recorrido_comentario?: string | null;
  recorrido_fecha?: string;
  leido?: boolean;
  enviado_por?: string | null;
}

export interface Contadores {
  recibidos: number;
  sin_leer: number;
  revision: number;
  firmar: number;
  borradores: number;
}

export interface Destinatario {
  destinatario_id?: number;
  destinatario_tipo: 'PARA' | 'COPIA';
  fk_direccion_id: number | null;
  fk_usuario_id: number | null;
  destinatario_nombre: string | null;
  destinatario_cargo: string | null;
  destinatario_entidad: string | null;
  nombre_mostrar?: string | null;
  cargo_mostrar?: string | null;
  direccion_nombre?: string | null;
}

export interface Documento {
  documento_id: number;
  documento_origen: 'INTERNO' | 'EXTERNO';
  documento_estado: EstadoDocumento;
  fk_tipo_id: number | null;
  fk_direccion_id: number | null;
  documento_numero: string | null;
  documento_registro_numero: string | null;
  documento_fecha: string | null;
  documento_asunto: string;
  documento_contenido: string | null;
  fk_usuario_crea: number;
  fk_usuario_firmante: number | null;
  documento_firmante_nombre: string | null;
  documento_firmante_cargo: string | null;
  fk_documento_respuesta_id: number | null;
  documento_anexos: string | null;
  documento_fojas: number | null;
  documento_remitente: string | null;
  documento_remitente_cargo: string | null;
  documento_remitente_entidad: string | null;
  documento_numero_externo: string | null;
  documento_fecha_recepcion: string | null;
  documento_remitente_direccion: string | null;
  documento_remitente_correo: string | null;
  documento_reservado: boolean;
  documento_anulado_motivo: string | null;
  documento_registro: string;
  tipo_nombre: string | null;
  tipo_iniciales_firmante: boolean | null;
  direccion_nombre: string | null;
  creador_nombre: string | null;
  firmante_actual_nombre: string | null;
  firmante_actual_cargo: string | null;
  respuesta_a_numero: string | null;
  respuesta_a_asunto: string | null;
  tiene_escaneado: boolean;
}

export interface PasoRecorrido {
  recorrido_id: number;
  recorrido_accion: string;
  recorrido_estado: 'PENDIENTE' | 'ATENDIDO' | 'ARCHIVADO' | 'INFORMATIVO';
  recorrido_comentario: string | null;
  recorrido_fecha: string;
  recorrido_leido: string | null;
  recorrido_atendido: string | null;
  origen_nombre: string | null;
  origen_cargo: string | null;
  destino_nombre: string | null;
  destino_cargo: string | null;
  destino_unidad: string | null;
}

export interface DocumentoDetalle {
  documento: Documento;
  destinatarios: Destinatario[];
  recorrido: PasoRecorrido[];
  pendiente: string | null;
  acciones: AccionDocumento[];
}

export interface BorradorGuardar {
  documento_id?: number;
  fk_tipo_id: number | null;
  fk_direccion_id: number | null;
  documento_asunto: string;
  documento_contenido: string;
  fk_usuario_firmante: number | null;
  fk_documento_respuesta_id: number | null;
  documento_anexos: string;
  destinatarios: Destinatario[];
}

export interface VentanillaGuardar {
  documento_remitente: string;
  documento_remitente_cargo: string;
  documento_remitente_entidad: string;
  documento_fecha: string;
  documento_numero_externo: string;
  documento_fecha_recepcion: string;
  documento_asunto: string;
  documento_anexos: string;
  documento_fojas: number | null;
  documento_remitente_direccion: string;
  documento_remitente_correo: string;
  documento_reservado: boolean;
  fk_tipo_id: number | null;
  destino_direccion_id: number | null;
  destino_usuario_id: number | null;
}

export interface RegistroVentanilla {
  documento_id: number;
  documento_registro_numero: string;
  documento_estado: EstadoDocumento;
  documento_reservado: boolean;
  documento_asunto: string;
  documento_remitente: string;
  documento_remitente_cargo: string | null;
  documento_remitente_entidad: string;
  documento_numero_externo: string | null;
  documento_fecha: string | null;
  documento_fecha_recepcion: string;
  documento_anexos: string | null;
  documento_fojas: number | null;
  tiene_escaneado: boolean;
  tipo_nombre: string | null;
  pendiente_de: string | null;
  registrado_por: string | null;
}

export interface SecuenciaNumeracion {
  fk_direccion_id: number;
  fk_tipo_id: number;
  secuencia_anio: number;
  secuencia_ultimo: number;
  direccion_nombre: string;
  direccion_siglas: string | null;
  tipo_nombre: string;
  tipo_sufijo: string;
  maximo_emitido: number | null;
  siguiente: string | null;
}

export interface Numeracion {
  tipos: TipoDocumento[];
  secuencias: SecuenciaNumeracion[];
  siglas_institucion: string;
  digitos: number;
  anio: number;
}

// ------------------------------------------------------------------ lógica pura

/** Mismo formato que gdNumero() del API: ('BCBSD','DA',2026,4801,3,'M') -> 'BCBSD-DA-2026-4801-M' */
export function numeroDocumento(institucion: string, unidad: string, anio: number, serie: number, digitos: number, sufijo: string,
                                iniciales?: string | null): string {
  const partes = [institucion, unidad];
  if (iniciales) {
    partes.push(iniciales);
  }
  partes.push(String(anio), String(serie).padStart(Math.max(1, Math.min(6, digitos)), '0'), sufijo);
  return partes.join('-');
}

/** Iniciales de quien firma (como gdIniciales del API): ('Hugo Javier', 'Parra Chávez') -> 'HJPC' */
export function inicialesFirmante(nombres: string | null | undefined, apellidos: string | null | undefined): string {
  const particulas = ['DE', 'DEL', 'LA', 'LAS', 'LOS', 'Y', 'E', 'DA', 'DI', 'VAN', 'VON'];
  return [nombres, apellidos]
    .flatMap(p => (p ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().split(/[\s-]+/))
    .map(p => p.replace(/[^A-Z]/g, ''))
    .filter(p => p && !particulas.includes(p))
    .map(p => p[0])
    .join('');
}

export const BANDEJAS: { clave: Bandeja; texto: string; icono: string; contador?: keyof Contadores }[] = [
  { clave: 'recibidos', texto: 'Recibidos', icono: 'fa-inbox', contador: 'recibidos' },
  { clave: 'revision', texto: 'Por revisar', icono: 'fa-magnifying-glass', contador: 'revision' },
  { clave: 'firmar', texto: 'Por firmar', icono: 'fa-file-signature', contador: 'firmar' },
  { clave: 'borradores', texto: 'Borradores', icono: 'fa-file-pen', contador: 'borradores' },
  { clave: 'enviados', texto: 'Enviados', icono: 'fa-paper-plane' },
  { clave: 'archivados', texto: 'Atendidos y archivados', icono: 'fa-box-archive' },
];

const ESTADOS: Record<EstadoDocumento, { texto: string; color: string }> = {
  BORRADOR: { texto: 'Borrador', color: 'secondary' },
  EN_REVISION: { texto: 'En revisión', color: 'info' },
  POR_FIRMAR: { texto: 'Por firmar', color: 'warning' },
  EMITIDO: { texto: 'Emitido', color: 'success' },
  RECIBIDO: { texto: 'Recibido (ventanilla)', color: 'primary' },
  ANULADO: { texto: 'Anulado', color: 'dark' },
};

export function estadoDocumento(e: EstadoDocumento | string | null | undefined): { texto: string; color: string } {
  return ESTADOS[e as EstadoDocumento] ?? { texto: e ?? '', color: 'secondary' };
}

const ACCIONES_RECORRIDO: Record<string, string> = {
  CREADO: 'Creó el borrador', REVISION: 'Envió a revisión / firma', DEVUELTO: 'Devolvió con observaciones', APROBADO: 'Aprobó y envió a firma',
  EMITIDO: 'Emitió', RECIBIDO: 'Registró en ventanilla', ENVIADO: 'Enviado a', COPIA: 'Copia a', REASIGNADO: 'Reasignó a', INFORMADO: 'Informó a',
  RESPONDIDO: 'Respondió con', ARCHIVADO: 'Archivó', ANULADO: 'Anuló', COMENTARIO: 'Comentó',
};

export function textoAccionRecorrido(accion: string): string {
  return ACCIONES_RECORRIDO[accion] ?? accion;
}

/** Botones de acción: texto, icono, color y qué pide (usuario destino y/o comentario obligatorio). */
export const ACCIONES: Record<AccionDocumento, { texto: string; icono: string; color: string; usuario?: boolean; comentario?: 'opcional' | 'obligatorio'; confirmar?: string }> = {
  editar: { texto: 'Editar', icono: 'fa-pen', color: 'secondary' },
  enviar_revision: { texto: 'Enviar a revisión', icono: 'fa-magnifying-glass', color: 'info', usuario: true, comentario: 'opcional' },
  enviar_firma: { texto: 'Enviar a firma', icono: 'fa-file-signature', color: 'primary', comentario: 'opcional' },
  emitir: { texto: 'Emitir (asignar número)', icono: 'fa-stamp', color: 'success',
            confirmar: 'Se asignará el número y se enviará a los destinatarios. Ya no se podrá editar.' },
  descartar: { texto: 'Descartar', icono: 'fa-trash', color: 'danger', comentario: 'opcional', confirmar: 'El borrador quedará anulado.' },
  aprobar: { texto: 'Aprobar y enviar a firma', icono: 'fa-check', color: 'success', comentario: 'opcional' },
  devolver: { texto: 'Devolver', icono: 'fa-rotate-left', color: 'warning', comentario: 'obligatorio' },
  reasignar: { texto: 'Reasignar', icono: 'fa-share', color: 'primary', usuario: true, comentario: 'opcional' },
  informar: { texto: 'Informar', icono: 'fa-share-nodes', color: 'info', usuario: true, comentario: 'opcional' },
  responder: { texto: 'Responder', icono: 'fa-reply', color: 'success' },
  archivar: { texto: 'Archivar', icono: 'fa-box-archive', color: 'secondary', comentario: 'opcional' },
  anular: { texto: 'Anular', icono: 'fa-ban', color: 'danger', comentario: 'obligatorio', confirmar: 'El documento quedará anulado; el número no se reutiliza.' },
};

export function destinatarioVacio(tipo: 'PARA' | 'COPIA' = 'PARA'): Destinatario {
  return { destinatario_tipo: tipo, fk_direccion_id: null, fk_usuario_id: null, destinatario_nombre: null, destinatario_cargo: null, destinatario_entidad: null };
}

/** Destinatario con algo escrito o elegido */
export function destinatarioConDatos(d: Destinatario): boolean {
  return !!(d.fk_direccion_id || d.fk_usuario_id || (d.destinatario_nombre ?? '').trim() || (d.destinatario_entidad ?? '').trim());
}

/** Errores del borrador antes de guardar (el API vuelve a validar). $paraEmitir agrega lo necesario para enviar a firma o emitir. */
export function erroresBorrador(b: BorradorGuardar, paraEmitir = false): string[] {
  const errores: string[] = [];
  if (!b.fk_tipo_id) {
    errores.push('Seleccione el tipo de documento');
  }
  if (!b.documento_asunto.trim()) {
    errores.push('Escriba el asunto');
  }
  const llenos = b.destinatarios.filter(destinatarioConDatos);
  llenos.forEach((d, i) => {
    if (!d.fk_direccion_id && !d.fk_usuario_id && !(d.destinatario_nombre ?? '').trim()) {
      errores.push(`Destinatario ${i + 1}: indique la unidad, el usuario o el nombre de la persona`);
    }
  });
  const claves = llenos.map(d => d.fk_direccion_id ? `d${d.fk_direccion_id}` : d.fk_usuario_id ? `u${d.fk_usuario_id}`
    : `n${(d.destinatario_nombre ?? '').trim().toUpperCase()}|${(d.destinatario_entidad ?? '').trim().toUpperCase()}`);
  if (new Set(claves).size !== claves.length) {
    errores.push('Hay destinatarios repetidos');
  }
  if (paraEmitir) {
    if (!b.documento_contenido.trim()) {
      errores.push('Escriba el contenido del documento');
    }
    if (!llenos.some(d => d.destinatario_tipo === 'PARA')) {
      errores.push('Agregue al menos un destinatario principal (PARA)');
    }
    if (!b.fk_direccion_id) {
      errores.push('Seleccione la unidad que emite');
    }
    if (!b.fk_usuario_firmante) {
      errores.push('Seleccione quién firma');
    }
  }
  return errores;
}

/** Datos que se envían al API: sin filas vacías ni campos de presentación. */
export function borradorParaGuardar(b: BorradorGuardar): BorradorGuardar {
  return {
    ...b,
    documento_asunto: b.documento_asunto.trim(),
    destinatarios: b.destinatarios.filter(destinatarioConDatos).map(d => ({
      destinatario_tipo: d.destinatario_tipo, fk_direccion_id: d.fk_direccion_id, fk_usuario_id: d.fk_usuario_id,
      destinatario_nombre: d.destinatario_nombre?.trim() || null, destinatario_cargo: d.destinatario_cargo?.trim() || null,
      destinatario_entidad: d.destinatario_entidad?.trim() || null,
    })),
  };
}

/** Errores del registro de ventanilla (art. 26.4); el escaneado es obligatorio salvo correspondencia reservada. */
export function erroresVentanilla(v: VentanillaGuardar, tieneArchivo: boolean, hoy = new Date()): string[] {
  const errores: string[] = [];
  if (!v.documento_remitente.trim()) {
    errores.push('Indique quién remite el documento');
  }
  if (!v.documento_remitente_entidad.trim()) {
    errores.push('Indique la entidad u organización del remitente (o "Particular")');
  }
  if (!v.documento_asunto.trim() && !v.documento_reservado) {
    errores.push('Escriba el asunto');
  }
  const hoyTexto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  if (v.documento_fecha && v.documento_fecha > hoyTexto) {
    errores.push('La fecha de emisión no puede ser posterior a hoy');
  }
  if (v.documento_remitente_correo.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.documento_remitente_correo.trim())) {
    errores.push('Correo electrónico del remitente inválido');
  }
  if (v.documento_fojas !== null && (v.documento_fojas < 0 || !Number.isInteger(v.documento_fojas))) {
    errores.push('El número de fojas debe ser un entero positivo');
  }
  if (!tieneArchivo && !v.documento_reservado) {
    errores.push('Adjunte el documento escaneado (PDF)');
  }
  return errores;
}

export interface NodoOrganigrama {
  unidad: UnidadDocumental;
  nivel: number;
  ruta: string;
}

/** Organigrama en orden de árbol (raíces primero, hijos debajo por nombre) con su nivel de sangría. Tolera ciclos y padres inexistentes. */
export function arbolOrganigrama(unidades: UnidadDocumental[]): NodoOrganigrama[] {
  const ids = new Set(unidades.map(u => u.direccion_id));
  const hijos = new Map<number | null, UnidadDocumental[]>();
  for (const u of unidades) {
    const padre = u.fk_direccion_id !== null && ids.has(u.fk_direccion_id) && u.fk_direccion_id !== u.direccion_id ? u.fk_direccion_id : null;
    hijos.set(padre, [...(hijos.get(padre) ?? []), u]);
  }
  const resultado: NodoOrganigrama[] = [];
  const visitados = new Set<number>();
  const recorrer = (padre: number | null, nivel: number, ruta: string) => {
    for (const u of [...(hijos.get(padre) ?? [])].sort((a, b) => a.direccion_nombre.localeCompare(b.direccion_nombre))) {
      if (visitados.has(u.direccion_id)) {
        continue;
      }
      visitados.add(u.direccion_id);
      const r = ruta ? `${ruta} > ${u.direccion_siglas || u.direccion_nombre}` : (u.direccion_siglas || u.direccion_nombre);
      resultado.push({ unidad: u, nivel, ruta: r });
      recorrer(u.direccion_id, nivel + 1, r);
    }
  };
  recorrer(null, 0, '');
  // Unidades en un ciclo (no alcanzables desde una raíz): al final, sin sangría
  unidades.filter(u => !visitados.has(u.direccion_id)).forEach(u => resultado.push({ unidad: u, nivel: 0, ruta: u.direccion_nombre }));
  return resultado;
}

/** Unidades que pueden ser superiores de $id: ninguna que dependa de ella (ni ella misma). */
export function superioresPosibles(unidades: UnidadDocumental[], id: number | null): UnidadDocumental[] {
  if (id === null) {
    return unidades;
  }
  const padre = new Map(unidades.map(u => [u.direccion_id, u.fk_direccion_id]));
  const dependeDe = (u: number): boolean => {
    const vistos = new Set<number>();
    for (let a: number | null | undefined = u; a != null; a = padre.get(a)) {
      if (a === id) {
        return true;
      }
      if (vistos.has(a)) {
        return false;
      }
      vistos.add(a);
    }
    return false;
  };
  return unidades.filter(u => !dependeDe(u.direccion_id));
}

/** "2026-12-06 09:30" -> fecha y hora local para inputs datetime-local ("2026-12-06T09:30") */
export function ahoraParaInput(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
