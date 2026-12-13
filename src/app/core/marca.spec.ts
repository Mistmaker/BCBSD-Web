import { ajustarColor, completarMarca, contraste, luminancia, nombreTitulo, normalizarColor, textoSobre, urlLogo, variablesMarca } from './marca';

describe('marca institucional', () => {
  it('normaliza colores', () => {
    expect(normalizarColor('#bf0411')).toBe('#BF0411');
    expect(normalizarColor(' #abc ')).toBe('#AABBCC');
    expect(normalizarColor('rojo')).toBeNull();
    expect(normalizarColor(null)).toBeNull();
  });

  it('contraste WCAG y color de texto legible', () => {
    expect(luminancia('#FFFFFF')).toBeCloseTo(1, 5);
    expect(contraste('#000000', '#FFFFFF')).toBe(21);
    expect(textoSobre('#BF0411')).toBe('#FFFFFF');   // rojo: texto blanco
    expect(textoSobre('#212631')).toBe('#FFFFFF');   // menú oscuro
    expect(textoSobre('#F2B632')).toBe('#1B1F24');   // amarillo: texto oscuro
    expect(textoSobre('#E9ECEF')).toBe('#1B1F24');   // menú claro
    expect(contraste('#BF0411', textoSobre('#BF0411'))).toBeGreaterThanOrEqual(4.5);
  });

  it('aclara y oscurece', () => {
    expect(ajustarColor('#808080', -0.5)).toBe('#404040');
    expect(ajustarColor('#000000', 0.5)).toBe('#808080');
    expect(ajustarColor('#FFFFFF', 0.3)).toBe('#FFFFFF');
  });

  it('variables CSS según los colores elegidos', () => {
    const v = variablesMarca({ color_primario: '#1d4ed8', color_menu: '#f1f5f9' });
    expect(v['--inst-primario']).toBe('#1D4ED8');
    expect(v['--inst-primario-texto']).toBe('#FFFFFF');
    expect(v['--inst-menu']).toBe('#F1F5F9');
    expect(v['--inst-menu-texto']).toBe('#1B1F24');
    expect(variablesMarca({ color_primario: 'x', color_menu: '' })['--inst-primario']).toBe('#BF0411');
  });

  it('completa la marca y arma la URL del escudo', () => {
    const m = completarMarca({ nombre: '  ', siglas: 'CBM', color_primario: '#abc' });
    expect(m.nombre).toBe('CUERPO DE BOMBEROS');
    expect(m.siglas).toBe('CBM');
    expect(m.color_primario).toBe('#AABBCC');
    expect(urlLogo('http://api', { logo_version: '1700000000' })).toBe('http://api/servicios/auth/getLogo.php?v=1700000000');
    expect(nombreTitulo('CUERPO DE BOMBEROS DEL CANTÓN LA CONCORDIA')).toBe('Cuerpo de Bomberos del Cantón la Concordia');
  });
});
