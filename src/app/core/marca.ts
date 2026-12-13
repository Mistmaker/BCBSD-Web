/*
 * Marca institucional: nombre, siglas, escudo y colores que configura cada cuerpo de bomberos
 * (Administración > Institución; en el API classes/marca.php). Lógica pura: colores, contraste y variables CSS.
 */

export interface Marca {
  nombre: string;
  siglas: string;
  slogan: string;
  color_primario: string;
  color_menu: string;
  logo_propio: boolean;
  logo_version: string;
}

export const MARCA_POR_DEFECTO: Marca = {
  nombre: 'CUERPO DE BOMBEROS', siglas: 'CB', slogan: '', color_primario: '#BF0411', color_menu: '#212631',
  logo_propio: false, logo_version: 'generico',
};

/** #RRGGBB en mayúsculas (acepta #RGB), o null si no es un color */
export function normalizarColor(color: string | null | undefined): string | null {
  let c = (color ?? '').trim().toUpperCase();
  if (/^#[0-9A-F]{3}$/.test(c)) { c = '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]; }
  return /^#[0-9A-F]{6}$/.test(c) ? c : null;
}

/** Luminancia relativa (WCAG 2.x) */
export function luminancia(color: string): number {
  const c = normalizarColor(color) ?? '#000000';
  const canal = (i: number) => {
    const v = parseInt(c.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** Contraste entre dos colores (1 a 21); 4.5 es el mínimo para texto normal */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100;
}

export const TEXTO_CLARO = '#FFFFFF';
export const TEXTO_OSCURO = '#1B1F24';

/** Color del texto que se lee mejor sobre el fondo dado: blanco u oscuro */
export function textoSobre(fondo: string): string {
  return contraste(fondo, TEXTO_CLARO) >= contraste(fondo, TEXTO_OSCURO) ? TEXTO_CLARO : TEXTO_OSCURO;
}

/** Aclara (factor > 0) u oscurece (factor < 0) un color: -0.15 = 15 % más oscuro */
export function ajustarColor(color: string, factor: number): string {
  const c = normalizarColor(color) ?? '#000000';
  const canal = (i: number) => {
    const v = parseInt(c.slice(i, i + 2), 16);
    const n = factor >= 0 ? v + (255 - v) * factor : v * (1 + factor);
    return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  };
  return ('#' + canal(1) + canal(3) + canal(5)).toUpperCase();
}

/** Variables CSS de la marca (se aplican en :root; las usan los encabezados, el menú y el inicio de sesión) */
export function variablesMarca(m: Pick<Marca, 'color_primario' | 'color_menu'>): Record<string, string> {
  const primario = normalizarColor(m.color_primario) ?? MARCA_POR_DEFECTO.color_primario;
  const menu = normalizarColor(m.color_menu) ?? MARCA_POR_DEFECTO.color_menu;
  const textoMenu = textoSobre(menu);
  return {
    '--inst-primario': primario,
    '--inst-primario-texto': textoSobre(primario),
    '--inst-primario-oscuro': ajustarColor(primario, -0.18),
    '--inst-menu': menu,
    '--inst-menu-texto': textoMenu,
    // enlaces del menú algo atenuados y el activo/encima resaltado, con el mismo tono de texto
    '--inst-menu-texto-suave': textoMenu === TEXTO_CLARO ? 'rgba(255, 255, 255, 0.72)' : 'rgba(27, 31, 36, 0.72)',
    '--inst-menu-resalte': textoMenu === TEXTO_CLARO ? 'rgba(255, 255, 255, 0.08)' : 'rgba(27, 31, 36, 0.08)',
    '--inst-menu-borde': textoMenu === TEXTO_CLARO ? 'rgba(255, 255, 255, 0.12)' : 'rgba(27, 31, 36, 0.14)',
  };
}

/** Marca recibida del API, con los valores por defecto donde falte algo */
export function completarMarca(m: Partial<Marca> | null | undefined): Marca {
  const r = { ...MARCA_POR_DEFECTO, ...(m ?? {}) };
  r.color_primario = normalizarColor(r.color_primario) ?? MARCA_POR_DEFECTO.color_primario;
  r.color_menu = normalizarColor(r.color_menu) ?? MARCA_POR_DEFECTO.color_menu;
  r.nombre = (r.nombre ?? '').trim() || MARCA_POR_DEFECTO.nombre;
  r.siglas = (r.siglas ?? '').trim() || MARCA_POR_DEFECTO.siglas;
  return r;
}

/** URL del escudo (servicio público del API); la versión cambia al subir otro escudo */
export function urlLogo(apiUrl: string, m: Pick<Marca, 'logo_version'>): string {
  return `${apiUrl}/servicios/auth/getLogo.php?v=${encodeURIComponent(m.logo_version || 'generico')}`;
}

/** "Cuerpo De Bomberos Municipal" -> nombre como se escribe en títulos (respeta "de", "del", "la"...) */
export function nombreTitulo(nombre: string): string {
  const menores = ['de', 'del', 'la', 'las', 'los', 'y', 'e'];
  return (nombre ?? '').toLowerCase().split(/\s+/).filter(Boolean)
    .map((p, i) => i > 0 && menores.includes(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)).join(' ');
}

/** Color principal vigente (variable CSS --inst-primario), para lo que no lee CSS, como los botones de SweetAlert */
export function colorPrimarioActual(): string {
  const v = typeof document !== 'undefined' ? getComputedStyle(document.documentElement).getPropertyValue('--inst-primario').trim() : '';
  return normalizarColor(v) ?? MARCA_POR_DEFECTO.color_primario;
}
