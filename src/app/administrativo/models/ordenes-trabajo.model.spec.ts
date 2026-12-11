import { erroresOrdenTrabajo, filtrarUnidades, OrdenTrabajoGuardar, textoUnidad, unidadesPorArea, validoHastaPorDefecto, VehiculoOrdenTrabajo } from './ordenes-trabajo.model';

describe('ordenes-trabajo.model', () => {
  const orden = (extra: Partial<OrdenTrabajoGuardar> = {}): OrdenTrabajoGuardar => ({
    vehiculos: [1, 2], orden_tipo_trabajo: 'LAVADA COMPLETA', orden_destino: 'LAVADORA CEDEÑO', orden_fecha_emision: '2026-12-11T10:38',
    orden_valido_hasta: '2026-12-31', orden_fecha_utilizacion: '', operador_id: null, responsable_id: 5, responsable_cargo: '', director_id: 4, director_cargo: '', orden_observaciones: '', ...extra,
  });
  const v = (id: number, sigla: string | null, placa: string, unidad: string | null): VehiculoOrdenTrabajo => ({
    vehiculo_id: id, vehiculo_sigla: sigla, vehiculo_placa: placa, vehiculo_marca: 'CHEVROLET', vehiculo_modelo: 'D-MAX', vehiculo_tipo: 'CAMIONETA',
    vehiculo_motor: null, vehiculo_chasis: null, vehiculo_unidad: unidad,
  });

  it('valida como el API', () => {
    expect(erroresOrdenTrabajo(orden())).toEqual([]);
    expect(erroresOrdenTrabajo(orden({ vehiculos: [] }))).toContain('Seleccione al menos una unidad');
    expect(erroresOrdenTrabajo(orden({ fk_vehiculo_id: null }), true)).toContain('Seleccione la unidad');
    expect(erroresOrdenTrabajo(orden({ responsable_id: null, orden_destino: ' ', orden_tipo_trabajo: '' })).length).toBe(3);
    expect(erroresOrdenTrabajo(orden({ orden_valido_hasta: '2026-12-10' }))).toContain('"Válido hasta" no puede ser anterior a la fecha de emisión');
    expect(erroresOrdenTrabajo(orden({ orden_fecha_utilizacion: '2026-12-10' }))).toContain('La fecha de ingreso a la lavadora no puede ser anterior a la emisión');
    expect(erroresOrdenTrabajo(orden({ orden_fecha_utilizacion: '2026-12-12' }))).toEqual([]);
  });

  it('válido hasta: fin de mes o días', () => {
    expect(validoHastaPorDefecto('2026-06-03 08:13')).toBe('2026-06-30');
    expect(validoHastaPorDefecto('2026-12-11T10:38')).toBe('2026-12-31');
    expect(validoHastaPorDefecto('2027-02-01')).toBe('2027-02-28');
    expect(validoHastaPorDefecto('2026-06-03', 15)).toBe('2026-06-18');
  });

  it('texto, agrupación y filtro de unidades', () => {
    expect(textoUnidad(v(1, 'J-6', 'JMA1047', null))).toBe('J-6 [JMA1047]');
    expect(textoUnidad(v(1, ' ', 'JMA1047', null))).toBe('JMA1047');
    const lista = [v(1, 'A-1', 'PBZ9216', 'X1 - Santa Martha'), v(2, 'R-1', 'JMA1056', 'X6 - Alluriquín'), v(3, 'B-16', 'JMA1030', 'X1 - Santa Martha'), v(4, 'Z', 'P1', null)];
    const grupos = unidadesPorArea(lista);
    expect(grupos.map(g => g.area)).toEqual(['X1 - Santa Martha', 'X6 - Alluriquín', 'Sin estación ni área']);
    expect(grupos[0].vehiculos.map(x => x.vehiculo_id)).toEqual([1, 3]);
    expect(filtrarUnidades(lista, 'alluri').map(x => x.vehiculo_id)).toEqual([2]);
    expect(filtrarUnidades(lista, 'jma10').map(x => x.vehiculo_id)).toEqual([2, 3]);
    expect(filtrarUnidades(lista, '  ').length).toBe(4);
  });
});
