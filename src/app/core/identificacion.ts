/*
 * Identificación ecuatoriana: cédula, RUC (persona natural, entidad pública, sociedad) y pasaporte.
 * Misma regla que el API (classes/identificacion.php); mensajes iguales para que el usuario vea el mismo motivo.
 */

export type TipoIdentificacion = 'CEDULA' | 'RUC' | 'PASAPORTE' | 'SIN DOCUMENTO';
const TODOS: TipoIdentificacion[] = ['CEDULA', 'RUC', 'PASAPORTE'];

/** Solo dígitos y letras en mayúsculas ("171234567-5" -> "1712345675") */
export function limpiarIdentificacion(numero: string | null | undefined): string {
  return (numero ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
}

const provinciaValida = (n: string) => { const p = Number(n.slice(0, 2)); return (p >= 1 && p <= 24) || p === 30; };

/** Motivo por el que la cédula no es válida, o null */
export function errorCedula(cedula: string): string | null {
  if (!/^\d{10}$/.test(cedula)) { return 'la cédula debe tener 10 dígitos'; }
  if (!provinciaValida(cedula)) { return 'los dos primeros dígitos de la cédula deben ser una provincia (01 a 24, o 30)'; }
  if (Number(cedula[2]) > 5) { return 'el tercer dígito de la cédula debe estar entre 0 y 5'; }
  let suma = 0;
  for (let i = 0; i < 9; i++) {
    const d = Number(cedula[i]) * (i % 2 === 0 ? 2 : 1);
    suma += d > 9 ? d - 9 : d;
  }
  return (10 - suma % 10) % 10 === Number(cedula[9]) ? null : 'el dígito verificador de la cédula no corresponde';
}

export function cedulaEcuatorianaValida(cedula: string | null | undefined): boolean {
  return errorCedula(limpiarIdentificacion(cedula)) === null;
}

function modulo11(digitos: string, coeficientes: number[]): number {
  const resto = coeficientes.reduce((s, c, i) => s + Number(digitos[i]) * c, 0) % 11;
  return resto === 0 ? 0 : 11 - resto;
}

export type TipoRuc = 'NATURAL' | 'PUBLICO' | 'PRIVADO';

export function tipoRuc(ruc: string): TipoRuc | null {
  if (!/^\d{13}$/.test(ruc)) { return null; }
  const t = Number(ruc[2]);
  return t <= 5 ? 'NATURAL' : t === 6 ? 'PUBLICO' : t === 9 ? 'PRIVADO' : null;
}

/** Motivo por el que el RUC no es válido, o null. verificarSociedades: dígito verificador de entidades públicas y sociedades. */
export function errorRuc(ruc: string, verificarSociedades = true): string | null {
  if (!/^\d{13}$/.test(ruc)) { return 'el RUC debe tener 13 dígitos'; }
  if (!provinciaValida(ruc)) { return 'los dos primeros dígitos del RUC deben ser una provincia (01 a 24, o 30)'; }
  switch (tipoRuc(ruc)) {
    case 'NATURAL': {
      const e = errorCedula(ruc.slice(0, 10));
      if (e) { return 'RUC de persona natural: ' + e; }
      return ruc.slice(10) === '000' ? 'los tres últimos dígitos del RUC (establecimiento) no pueden ser 000' : null;
    }
    case 'PUBLICO':
      if (verificarSociedades && modulo11(ruc, [3, 2, 7, 6, 5, 4, 3, 2]) !== Number(ruc[8])) {
        return 'el dígito verificador del RUC (entidad pública) no corresponde';
      }
      return ruc.slice(9) === '0000' ? 'los cuatro últimos dígitos del RUC (establecimiento) no pueden ser 0000' : null;
    case 'PRIVADO':
      if (verificarSociedades && modulo11(ruc, [4, 3, 2, 7, 6, 5, 4, 3, 2]) !== Number(ruc[9])) {
        return 'el dígito verificador del RUC (sociedad) no corresponde';
      }
      return ruc.slice(10) === '000' ? 'los tres últimos dígitos del RUC (establecimiento) no pueden ser 000' : null;
    default:
      return 'el tercer dígito del RUC debe ser 0-5 (persona natural), 6 (entidad pública) o 9 (sociedad)';
  }
}

export function rucEcuatorianoValido(ruc: string | null | undefined, verificarSociedades = true): boolean {
  return errorRuc(limpiarIdentificacion(ruc), verificarSociedades) === null;
}

/** 'Cédula', 'Licencia' (lleva el número de cédula), 'Pasaporte', 'Sin documento'... -> tipo normalizado, o null si no se indicó */
export function tipoIdentificacion(tipo: string | null | undefined): TipoIdentificacion | string | null {
  const t = (tipo ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
  if (!t) { return null; }
  if (['CEDULA', 'CI', 'C.I.', 'LICENCIA'].includes(t)) { return 'CEDULA'; }
  if (['SIN DOCUMENTO', 'NINGUNO', 'N/A'].includes(t)) { return 'SIN DOCUMENTO'; }
  return t;
}

export interface OpcionesIdentificacion {
  tipo?: string | null;
  obligatorio?: boolean;
  permitidos?: TipoIdentificacion[];
  verificarSociedades?: boolean;
}

/**
 * Motivo por el que la identificación no es válida, o null (también si está vacía y no es obligatoria).
 * Sin tipo: 10 dígitos = cédula, 13 = RUC, con letras = pasaporte.
 */
export function errorIdentificacion(numero: string | null | undefined, o: OpcionesIdentificacion = {}): string | null {
  const n = limpiarIdentificacion(numero);
  const permitidos = o.permitidos ?? TODOS;
  let t = tipoIdentificacion(o.tipo);
  if (t === 'SIN DOCUMENTO') { return n ? 'si es "Sin documento" no se ingresa número' : null; }
  if (!n) { return o.obligatorio ? 'ingrese el número de identificación' : null; }
  if (t === null) {
    t = /^\d+$/.test(n) ? (n.length === 13 ? 'RUC' : 'CEDULA') : 'PASAPORTE';
    if (t === 'CEDULA' && n.length !== 10 && permitidos.includes('PASAPORTE')) {
      return 'número no válido: la cédula tiene 10 dígitos y el RUC 13 (si es un pasaporte, indíquelo como pasaporte)';
    }
  }
  if (!['CEDULA', 'RUC', 'PASAPORTE'].includes(t)) { return `tipo de documento no reconocido: ${o.tipo}`; }
  if (!permitidos.includes(t as TipoIdentificacion)) { return 'aquí se acepta: ' + permitidos.join(', ').toLowerCase(); }
  if (t === 'CEDULA') { return errorCedula(n); }
  if (t === 'RUC') { return errorRuc(n, o.verificarSociedades ?? true); }
  return /^[A-Z0-9]{5,20}$/.test(n) ? null : 'el pasaporte debe tener de 5 a 20 letras o números';
}

/** "Identificación de la víctima: el dígito verificador..." o null */
export function errorIdentificacionCampo(campo: string, numero: string | null | undefined, o: OpcionesIdentificacion = {}): string | null {
  const e = errorIdentificacion(numero, o);
  return e ? `${campo}: ${e}` : null;
}
