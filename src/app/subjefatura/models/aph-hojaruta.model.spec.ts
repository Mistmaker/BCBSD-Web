import {
  AphHojaRuta, AphHojaRuta_medicamentos, AphHojaRuta_pacientes, AphHojaRuta_vehiculos, aplicarParte, asignarClavesPacientes, clavePaciente, erroresHoja,
  etiquetaPaciente, hojaParaGuardar, personalConHoja, prepararHoja, textoCedulaPaciente
} from './aph-hojaruta.model';

const paciente = (x: Partial<AphHojaRuta_pacientes>) => Object.assign(new AphHojaRuta_pacientes(), x);
const unidad = (x: Partial<AphHojaRuta_vehiculos>) => Object.assign(new AphHojaRuta_vehiculos(), x);
const medicamento = (x: Partial<AphHojaRuta_medicamentos>) => Object.assign(new AphHojaRuta_medicamentos(), x);
const hoja = (x: Partial<AphHojaRuta> = {}) => Object.assign(new AphHojaRuta(), {
  fk_parte_id: 1, fk_tipo_emergencia: 2, fk_estacion_id: 3, fk_parroquia_id: 4, aph_hojaruta_direccion: 'Calle', fk_responsable_atencion: 5,
  aph_hojaruta_hora_salida_estacion: '2026-12-20T10:00', vehiculos: [unidad({ fk_vehiculo: 1, fk_operador: 2 })]
}, x);

describe('aph-hojaruta.model', () => {
  it('claves propias, sin depender de la cédula', () => {
    expect(clavePaciente([])).toBe('P1');
    expect(clavePaciente(['P1', 'P3'])).toBe('P2');
    const lista = [paciente({}), paciente({ clave: 'P1' }), paciente({})];
    asignarClavesPacientes(lista);
    expect(new Set(lista.map(x => x.clave)).size).toBe(3);
  });

  it('texto y etiqueta del paciente', () => {
    expect(textoCedulaPaciente(null)).toBe('Sin documento');
    expect(etiquetaPaciente(paciente({ aph_hojaruta_paciente_apellidos: 'PÉREZ', aph_hojaruta_paciente_cedula: '1712345675' }), 0)).toBe('1. PÉREZ (1712345675)');
    expect(etiquetaPaciente(paciente({}), 1)).toBe('2. Sin nombre (Sin documento)');
  });

  it('al abrir una hoja, cada medicamento queda con su paciente', () => {
    const h = prepararHoja(hoja({
      pacientes: [paciente({ aph_hojaruta_paciente_id: 50, fk_cie10: 9, cie10_descripcion: 'A00 - CÓLERA' }), paciente({ aph_hojaruta_paciente_id: 51 })],
      medicamentos: [medicamento({ fk_aph_hojaruta_paciente_id: 51 })]
    }));
    expect(h.medicamentos[0].fk_paciente_clave).toBe(h.pacientes[1].clave!);
    expect(h.pacientes[0].cie).toEqual({ cie_id: 9, cie_descripcion: 'A00 - CÓLERA' });
    expect(hojaParaGuardar(h).pacientes.map(p => p.fk_cie10)).toEqual([9, null]);
  });

  it('el parte completa la hoja sin borrar lo ingresado', () => {
    const h = hoja({ fk_responsable_atencion: 5, vehiculos: [unidad({ fk_vehiculo: 8 })] });
    aplicarParte(h, { fk_parte_id: 20, aph_hojaruta_direccion: 'Del parte', fk_responsable_atencion: null, vehiculos: [unidad({ fk_vehiculo: 9 })] });
    expect([h.fk_parte_id, h.aph_hojaruta_direccion, h.fk_responsable_atencion, h.vehiculos[0].fk_vehiculo]).toEqual([20, 'Del parte', 5, 8]);
    const nueva = new AphHojaRuta();
    aplicarParte(nueva, { vehiculos: [unidad({ fk_vehiculo: 9 })] });
    expect(nueva.vehiculos[0].fk_vehiculo).toBe(9);
  });

  it('conserva en la lista a quien ya no está en funciones', () => {
    const lista = [{ personal_id: 2, nombre: 'B', puesto_nombre: null }];
    expect(personalConHoja(lista, hoja({ responsable_nombre: 'ANTERIOR' })).map(p => p.nombre)).toEqual(['ANTERIOR', 'B']);
    expect(personalConHoja(lista, hoja({ fk_responsable_atencion: 2 }))).toBe(lista);
  });

  it('valida la hoja', () => {
    expect(erroresHoja(hoja())).toEqual([]);
    expect(erroresHoja(hoja({ fk_parte_id: null })).length).toBe(1);
    expect(erroresHoja(hoja({ fk_parte_id: null }), false)).toEqual([]);
    expect(erroresHoja(hoja({ aph_hojaruta_hora_retorno_estacion: '2026-12-20T09:00' }))[0]).toContain('retorno');
    const u = unidad({ fk_vehiculo: 1, fk_operador: 2, aph_hojaruta_vehiculo_kilometraje_salida: 10, aph_hojaruta_vehiculo_kilometraje_retorno: 5 });
    expect(erroresHoja(hoja({ vehiculos: [u, unidad({ fk_vehiculo: 1, fk_operador: 2 })] })).length).toBe(2);
    expect(erroresHoja(hoja({ pacientes: [paciente({ clave: 'P1', aph_hojaruta_paciente_cedula: '1712345678' })] })).length).toBe(1);
    expect(erroresHoja(hoja({ medicamentos: [medicamento({ fk_paciente_clave: 'P9' })] })).length).toBe(3);
  });
});
