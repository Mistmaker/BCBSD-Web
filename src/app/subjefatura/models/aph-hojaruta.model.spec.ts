import { AphHojaRuta_pacientes, asignarClavesPacientes, clavePaciente, textoCedulaPaciente } from './aph-hojaruta.model';

describe('aph-hojaruta.model: cédula del paciente opcional', () => {
  it('la clave es la cédula, o SIN-DOC-n si no tiene', () => {
    expect(clavePaciente(' 1712345675 ', [])).toBe('1712345675');
    expect(clavePaciente('', [])).toBe('SIN-DOC-1');
    expect(clavePaciente(null, ['SIN-DOC-1', '1712345675'])).toBe('SIN-DOC-2');
  });

  it('asigna claves a los pacientes que vienen del API', () => {
    const p = (cedula: string) => Object.assign(new AphHojaRuta_pacientes(), { aph_hojaruta_paciente_cedula: cedula });
    const lista = [p('1712345675'), p(''), p('')];
    asignarClavesPacientes(lista);
    expect(lista.map(x => x.clave)).toEqual(['1712345675', 'SIN-DOC-1', 'SIN-DOC-2']);
  });

  it('texto de la cédula', () => {
    expect(textoCedulaPaciente('1712345675')).toBe('1712345675');
    expect(textoCedulaPaciente('')).toBe('Sin documento');
    expect(textoCedulaPaciente(null)).toBe('Sin documento');
  });
});
