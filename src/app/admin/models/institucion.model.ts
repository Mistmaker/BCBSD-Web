/** Administración > Institución: datos, escudo y colores de la institución (API: setSistema.php, setLogo.php). */
import { errorIdentificacion } from '../../core/identificacion';
import { contraste, Marca, normalizarColor, textoSobre } from '../../core/marca';

export interface InstitucionDatos {
  sistema_nombre: string;
  sistema_siglas: string;
  sistema_slogan: string;
  sistema_ruc: string;
  sistema_ciudad: string;
  sistema_direccion: string;
  sistema_telefono: string;
  sistema_correo: string;
  sistema_sitioweb: string;
  sistema_facebook: string;
  sistema_twitter: string;
  color_primario: string;
  color_menu: string;
  pie_decorativo: 'SI' | 'NO';
}

/** Respuesta de getSistema.php: la fila de admin.tb_sistema más la marca */
export type SistemaRespuesta = Partial<Record<keyof InstitucionDatos, string | null>> & { marca: Marca & { pie_decorativo: string } };

export const LOGO_MAX_MB = 2;
export const LOGO_TIPOS = ['image/png', 'image/jpeg', 'image/webp'];

export function institucionDesdeApi(r: SistemaRespuesta): InstitucionDatos {
  const t = (k: keyof InstitucionDatos) => (r[k] ?? '') as string;
  return {
    sistema_nombre: t('sistema_nombre'), sistema_siglas: t('sistema_siglas'), sistema_slogan: t('sistema_slogan'),
    sistema_ruc: t('sistema_ruc'), sistema_ciudad: t('sistema_ciudad'), sistema_direccion: t('sistema_direccion'),
    sistema_telefono: t('sistema_telefono'), sistema_correo: t('sistema_correo'), sistema_sitioweb: t('sistema_sitioweb'),
    sistema_facebook: t('sistema_facebook'), sistema_twitter: t('sistema_twitter'),
    color_primario: r.marca?.color_primario ?? '#BF0411', color_menu: r.marca?.color_menu ?? '#212631',
    pie_decorativo: r.marca?.pie_decorativo === 'SI' ? 'SI' : 'NO',
  };
}

/** Errores antes de guardar (mismas reglas que el API) */
export function erroresInstitucion(d: InstitucionDatos): string[] {
  const e: string[] = [];
  if (!d.sistema_nombre?.trim()) { e.push('Ingrese el nombre de la institución'); }
  if (!/^[A-Za-z0-9]{2,10}$/.test(d.sistema_siglas?.trim() ?? '')) {
    e.push('Las siglas deben tener de 2 a 10 letras o números, sin espacios');
  }
  const ruc = errorIdentificacion(d.sistema_ruc, { tipo: 'RUC', permitidos: ['RUC'] });
  if (ruc) { e.push('RUC de la institución: ' + ruc); }
  if (d.sistema_correo?.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.sistema_correo.trim())) {
    e.push('El correo de la institución no es válido');
  }
  if (!normalizarColor(d.color_primario)) { e.push('Color principal inválido: use el formato #RRGGBB'); }
  if (!normalizarColor(d.color_menu)) { e.push('Color del menú inválido: use el formato #RRGGBB'); }
  return e;
}

/** Advertencias de los colores (no impiden guardar): un color principal muy claro casi no se distingue del fondo */
export function avisosColores(d: Pick<InstitucionDatos, 'color_primario' | 'color_menu'>): string[] {
  const a: string[] = [];
  const p = normalizarColor(d.color_primario);
  if (p && contraste(p, '#FFFFFF') < 1.6) {
    a.push('El color principal es muy claro: los encabezados casi no se distinguen del fondo de la pantalla.');
  }
  const m = normalizarColor(d.color_menu);
  if (p && m && contraste(p, m) < 1.3) {
    a.push('El color principal y el del menú son casi iguales: conviene que se diferencien.');
  }
  return a;
}

/** Texto (blanco u oscuro) que el sistema pondrá sobre cada color, para la vista previa */
export function textoVistaPrevia(color: string): string {
  return textoSobre(normalizarColor(color) ?? '#000000');
}

/** Motivo por el que el archivo no sirve como escudo, o null */
export function errorArchivoLogo(f: { type: string; size: number } | null | undefined): string | null {
  if (!f) { return 'Seleccione la imagen del escudo'; }
  if (!LOGO_TIPOS.includes(f.type)) { return 'El escudo debe ser una imagen PNG, JPG o WEBP (de preferencia PNG con fondo transparente)'; }
  if (f.size > LOGO_MAX_MB * 1024 * 1024) { return `La imagen supera ${LOGO_MAX_MB} MB`; }
  return null;
}
