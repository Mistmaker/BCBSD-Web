import { cedulaEcuatorianaValida, errorCedula, errorIdentificacion, errorIdentificacionCampo, errorRuc, limpiarIdentificacion, rucEcuatorianoValido,
  tipoIdentificacion, tipoRuc } from './identificacion';

describe('identificacion (cédula y RUC ecuatoriano, igual que el API)', () => {
  it('cédula', () => {
    ['1712345675', '2301234569', '0926687856', '3012345678'].forEach(c => expect(errorCedula(c)).withContext(c).toBeNull());
    expect(errorCedula('1712345670')).toContain('verificador');
    expect(errorCedula('2512345678')).toContain('provincia');
    expect(errorCedula('1762345675')).toContain('tercer dígito');
    expect(errorCedula('171234567')).toContain('10 dígitos');
    expect(cedulaEcuatorianaValida(' 171234567-5 ')).toBeTrue();
  });

  it('RUC de persona natural, entidad pública y sociedad', () => {
    expect(errorRuc('1712345675001')).toBeNull();
    expect(errorRuc('1760013210001')).toBeNull();
    expect(errorRuc('1768152560001')).toBeNull();
    expect(errorRuc('1790011674001')).toBeNull();
    expect(errorRuc('0990004196001')).toBeNull();
    expect(tipoRuc('1712345675001')).toBe('NATURAL');
    expect(tipoRuc('1760013210001')).toBe('PUBLICO');
    expect(tipoRuc('1790011674001')).toBe('PRIVADO');
    expect(errorRuc('1712345670001')).toContain('persona natural');
    expect(errorRuc('1712345675000')).toContain('establecimiento');
    expect(errorRuc('1790011675001')).toContain('verificador');
    expect(errorRuc('1760013220001')).toContain('verificador');
    expect(errorRuc('1782345675001')).toContain('tercer dígito');
    expect(errorRuc('179001167400')).toContain('13 dígitos');
    expect(errorRuc('1790011675001', false)).toBeNull();
    expect(rucEcuatorianoValido('1790011674001')).toBeTrue();
  });

  it('según el tipo del formulario', () => {
    expect(limpiarIdentificacion('ab-123 456')).toBe('AB123456');
    expect(tipoIdentificacion('Cédula')).toBe('CEDULA');
    expect(tipoIdentificacion('Licencia')).toBe('CEDULA');
    expect(tipoIdentificacion('Sin documento')).toBe('SIN DOCUMENTO');
    expect(errorIdentificacion('')).toBeNull();
    expect(errorIdentificacion('', { obligatorio: true })).toContain('ingrese');
    expect(errorIdentificacion('1712345675')).toBeNull();
    expect(errorIdentificacion('1790011674001')).toBeNull();
    expect(errorIdentificacion('AB123456')).toBeNull();
    expect(errorIdentificacion('12345678')).toContain('10 dígitos y el RUC 13');
    expect(errorIdentificacion('1712345670', { tipo: 'Cédula' })).toContain('verificador');
    expect(errorIdentificacion('1712345675', { tipo: 'Sin documento' })).toContain('no se ingresa número');
    expect(errorIdentificacion('X1', { tipo: 'Pasaporte' })).toContain('5 a 20');
    expect(errorIdentificacion('1712345675', { permitidos: ['RUC'] })).toContain('aquí se acepta: ruc');
    expect(errorIdentificacionCampo('RUC del contratista', '1790011675001', { tipo: 'RUC', permitidos: ['RUC'] }))
      .toBe('RUC del contratista: el dígito verificador del RUC (sociedad) no corresponde');
    expect(errorIdentificacionCampo('X', '1712345675')).toBeNull();
  });
});
