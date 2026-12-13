import { avisosColores, errorArchivoLogo, erroresInstitucion, InstitucionDatos, institucionDesdeApi, textoVistaPrevia } from './institucion.model';

describe('institucion.model', () => {
  const datos = (extra: Partial<InstitucionDatos> = {}): InstitucionDatos => ({
    sistema_nombre: 'CUERPO DE BOMBEROS MUNICIPAL', sistema_siglas: 'CBM', sistema_slogan: '', sistema_ruc: '1760013210001', sistema_ciudad: '',
    sistema_direccion: '', sistema_telefono: '', sistema_correo: 'info@bomberos.example', sistema_sitioweb: '', sistema_facebook: '',
    sistema_twitter: '', color_primario: '#BF0411', color_menu: '#212631', pie_decorativo: 'NO', ...extra,
  });

  it('desde la respuesta del API', () => {
    const d = institucionDesdeApi({ sistema_nombre: 'CB', sistema_ruc: null,
      marca: { nombre: 'CB', siglas: 'CB', slogan: '', color_primario: '#1D4ED8', color_menu: '#0F172A', logo_propio: false, logo_version: 'x', pie_decorativo: 'SI' } });
    expect(d.sistema_ruc).toBe('');
    expect(d.color_primario).toBe('#1D4ED8');
    expect(d.pie_decorativo).toBe('SI');
  });

  it('valida como el API', () => {
    expect(erroresInstitucion(datos())).toEqual([]);
    expect(erroresInstitucion(datos({ sistema_nombre: ' ' }))).toContain('Ingrese el nombre de la institución');
    expect(erroresInstitucion(datos({ sistema_siglas: 'C B' })).some(e => e.includes('siglas'))).toBeTrue();
    expect(erroresInstitucion(datos({ sistema_ruc: '1790011675001' })).some(e => e.startsWith('RUC de la institución'))).toBeTrue();
    expect(erroresInstitucion(datos({ sistema_ruc: '' }))).toEqual([]);
    expect(erroresInstitucion(datos({ sistema_correo: 'correo' }))).toContain('El correo de la institución no es válido');
    expect(erroresInstitucion(datos({ color_menu: 'azul' }))).toContain('Color del menú inválido: use el formato #RRGGBB');
  });

  it('avisa colores poco distinguibles y elige el texto de la vista previa', () => {
    expect(avisosColores({ color_primario: '#BF0411', color_menu: '#212631' })).toEqual([]);
    expect(avisosColores({ color_primario: '#F5F5F5', color_menu: '#212631' }).length).toBe(1);
    expect(avisosColores({ color_primario: '#212632', color_menu: '#212631' }).some(a => a.includes('casi iguales'))).toBeTrue();
    expect(textoVistaPrevia('#F2B632')).toBe('#1B1F24');
    expect(textoVistaPrevia('#0F172A')).toBe('#FFFFFF');
  });

  it('archivo del escudo', () => {
    expect(errorArchivoLogo({ type: 'image/png', size: 300000 })).toBeNull();
    expect(errorArchivoLogo({ type: 'application/pdf', size: 1000 })).toContain('PNG, JPG o WEBP');
    expect(errorArchivoLogo({ type: 'image/png', size: 3 * 1024 * 1024 })).toContain('2 MB');
    expect(errorArchivoLogo(null)).toContain('Seleccione');
  });
});
