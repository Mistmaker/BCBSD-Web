import {
  colorEstadoParte, EncabezadoParte, erroresEncabezado,
  ajustarPorTipo, alternarCausa, alternarEnTexto, alternarId, alternarTipoAuxilio, listaTexto, PersonalCatalogo, personalParaParte, soloOperativos, VehiculoCatalogo, vehiculosDeEstacion, CatalogosParte, clasificacionesCausaPara, esIncendioForestal, incendioRequiereCausa, ParteCausaDetalle, ParteVictimaDetalle, validarPorTipo,
  causasDe, clasificacionesAuxilio, fechaHoraAviso, idTipoAuxilio, kmRecorridos, minutosRespuesta, ParteModel, ParteTipoAuxilioDetalle,
  ParteVehiculoDetalle, PartePersonalDetalle, ROL_MANDO, subclasificacionesAuxilio, TipoAuxilioCatalogo, usosAuxilio, validarParte
} from './partes.model';

const CATALOGO: TipoAuxilioCatalogo[] = [
  { tipo_auxilio_id: 1, clasificacion: 'Falsa alarma', subclasificacion: '', uso_tipo: '' },
  { tipo_auxilio_id: 2, clasificacion: 'Auxilio', subclasificacion: 'Evacuación', uso_tipo: 'Personas' },
  { tipo_auxilio_id: 3, clasificacion: 'Auxilio', subclasificacion: 'Evacuación', uso_tipo: 'Menaje + personas' },
  { tipo_auxilio_id: 4, clasificacion: 'Auxilio', subclasificacion: 'General', uso_tipo: '' },
];

function vehiculo(cambios: Partial<ParteVehiculoDetalle> = {}): ParteVehiculoDetalle {
  return Object.assign(new ParteVehiculoDetalle(), { fk_vehiculo_id: 7 }, cambios);
}

function parteValido(): ParteModel {
  const p = new ParteModel(new Date(2026, 10, 20));
  p.fk_estacion_id = 1;
  p.parte_hora_aviso = '22:05';
  p.parte_descripcion_operaciones = 'Operaciones';
  p.personal = [Object.assign(new PartePersonalDetalle(), { fk_personal_id: 5, parte_personal_rol: ROL_MANDO })];
  p.vehiculos = [vehiculo({ parte_vehiculo_hora_salida: '2026-11-20T22:14', parte_vehiculo_hora_arribo: '2026-11-20T22:20' })];
  return p;
}

describe('partes.model', () => {
  it('niveles del tipo de auxilio como en el formato (clasificación -> subclasificación -> usos)', () => {
    expect(clasificacionesAuxilio(CATALOGO)).toEqual(['Falsa alarma', 'Auxilio']);
    expect(subclasificacionesAuxilio(CATALOGO, 'Falsa alarma')).toEqual([]);
    expect(subclasificacionesAuxilio(CATALOGO, 'Auxilio')).toEqual(['Evacuación', 'General']);
    expect(usosAuxilio(CATALOGO, 'Auxilio', 'Evacuación')).toEqual(['Personas', 'Menaje + personas']);
    expect(usosAuxilio(CATALOGO, 'Auxilio', 'General')).toEqual([]);
    const d = Object.assign(new ParteTipoAuxilioDetalle(), { parte_auxilio_clasificacion: 'Auxilio', parte_auxilio_subclasificacion: 'General' });
    expect(idTipoAuxilio(CATALOGO, d)).toBe(4);
    expect(causasDe([{ causa_id: 1, clasificacion: 'Rescate', descripcion: 'Caída' }], 'Rescate')).toEqual(['Caída']);
  });

  it('tiempo de respuesta: aviso -> primer arribo', () => {
    const p = parteValido();
    expect(minutosRespuesta(p)).toBe(15);
    p.vehiculos.push(vehiculo({ fk_vehiculo_id: 8, parte_vehiculo_hora_arribo: '2026-11-20T22:12' }));
    expect(minutosRespuesta(p)).toBe(7);
    p.parte_fecha_aviso = '2026-11-21';
    expect(minutosRespuesta(p)).withContext('arribo antes del aviso: incoherente').toBeNull();
    p.parte_hora_aviso = '';
    expect(minutosRespuesta(p)).toBeNull();
  });

  it('km recorridos y hora de despacho sugerida', () => {
    expect(kmRecorridos(vehiculo({ parte_vehiculo_km_salida: 23337, parte_vehiculo_km_retorno: 23343 }))).toBe(6);
    expect(kmRecorridos(vehiculo({ parte_vehiculo_km_salida: 100, parte_vehiculo_km_retorno: 90 }))).toBeNull();
    expect(kmRecorridos(vehiculo({ parte_vehiculo_km_salida: 100 }))).toBeNull();
    expect(fechaHoraAviso({ parte_fecha: '2026-11-20', parte_fecha_aviso: '', parte_hora_aviso: '22:05' })).toBe('2026-11-20T22:05');
    expect(fechaHoraAviso({ parte_fecha: '2026-11-20', parte_fecha_aviso: '', parte_hora_aviso: '' })).toBe('');
  });

  it('validación antes de enviar', () => {
    expect(validarParte(parteValido(), '2026-11-22')).toEqual([]);
    const p = parteValido();
    p.parte_fecha = '2026-11-23';
    p.personal[0].parte_personal_rol = 'PERSONAL OPERATIVO';
    p.vehiculos[0].parte_vehiculo_km_salida = 100;
    p.vehiculos[0].parte_vehiculo_km_retorno = 90;
    p.vehiculos[0].parte_vehiculo_hora_arribo = '2026-11-20T22:00';
    const errores = validarParte(p, '2026-11-22');
    expect(errores).toContain('La fecha del parte no puede ser futura.');
    expect(errores).toContain('Indique una (y solo una) persona al mando de la emergencia.');
    expect(errores.some(e => e.includes('km de ingreso'))).toBeTrue();
    expect(errores.some(e => e.includes('en orden'))).toBeTrue();
    const sinVehiculo = parteValido();
    sinVehiculo.vehiculos = [new ParteVehiculoDetalle()];
    expect(validarParte(sinVehiculo, '2026-11-22')).toContain('Registre al menos un vehículo.');
  });

  it('identificaciones: cédula o pasaporte válidos (como el API)', () => {
    const p = parteValido();
    const v = new ParteVictimaDetalle();
    v.parte_victima_nombres = 'Ana';
    v.parte_victima_tipo_identificacion = 'Cédula';
    v.parte_victima_identificacion = '1712345670';
    p.victimas = [v];
    p.parte_entregado_identificacion = '123';
    const errores = validarParte(p, '2026-11-22');
    expect(errores).toContain('Identificación de la víctima (fila 1): el dígito verificador de la cédula no corresponde');
    expect(errores.some(e => e.startsWith('Identificación de quien recibe el parte:'))).toBeTrue();
    v.parte_victima_identificacion = '1712345675';
    p.parte_entregado_identificacion = '';
    expect(validarParte(p, '2026-11-22').filter(e => e.startsWith('Identificación'))).toEqual([]);
    v.parte_victima_tipo_identificacion = 'Sin documento';
    v.parte_victima_identificacion = '';
    expect(validarParte(p, '2026-11-22').filter(e => e.startsWith('Identificación'))).toEqual([]);
  });
});

describe('partes de auxilio e incendio', () => {
  const cat = {
    causas: [
      { causa_id: 1, clasificacion: 'Auxilio', descripcion: 'Daño de tubería' }, { causa_id: 2, clasificacion: 'Rescate', descripcion: 'Caída' },
      { causa_id: 3, clasificacion: 'Incendio', descripcion: 'Eléctrica' }, { causa_id: 4, clasificacion: 'Incendio', descripcion: 'Descuido' },
    ],
    tipos_incendio: [{ id: 1, codigo: 'DECLARADO', descripcion: 'Declarado' }, { id: 2, codigo: 'FALSA_ALARMA', descripcion: 'Falsa alarma' },
      { id: 3, codigo: 'FORESTAL', descripcion: 'Forestal' }],
    naturalezas: [{ id: 1, codigo: 'VIVIENDA', descripcion: 'Vivienda' }, { id: 7, codigo: 'BOSQUE_CAMPO', descripcion: 'Bosque / campo' }],
    causa_incendio: 'Incendio', incendio_sin_causa: ['FALSA_ALARMA', 'SIMULACRO'], afectaciones: ['Asfixia', 'Quemaduras', 'Caída', 'Otras'],
  } as unknown as CatalogosParte;
  const causa = (clasificacion: string, descripcion: string) => Object.assign(new ParteCausaDetalle(), { parte_causa_clasificacion: clasificacion, parte_causa_descripcion: descripcion });
  const tipoAux = (c: string) => Object.assign(new ParteTipoAuxilioDetalle(), { parte_auxilio_clasificacion: c });

  it('clasificación de causa: una lista por tipo, como en el formato impreso', () => {
    const p = new ParteModel(new Date(2026, 10, 20));
    expect(clasificacionesCausaPara(cat, p)).toEqual(['Auxilio']);
    p.tipos_auxilio = [tipoAux('Rescate / salvamento')];
    expect(clasificacionesCausaPara(cat, p)).toEqual(['Auxilio']);
    p.parte_tipo = 'INCENDIO';
    expect(clasificacionesCausaPara(cat, p)).toEqual(['Incendio']);
  });

  it('casillas del formato: tipos, causas, lugares e ids', () => {
    const p = new ParteModel(new Date(2026, 10, 20));
    alternarTipoAuxilio(p, 'Evacuación');
    alternarTipoAuxilio(p, 'Inundación');
    expect(p.tipos_auxilio.map(t => t.parte_auxilio_clasificacion)).toEqual(['Evacuación', 'Inundación']);
    alternarTipoAuxilio(p, 'evacuación');
    expect(p.tipos_auxilio.map(t => t.parte_auxilio_clasificacion)).toEqual(['Inundación']);
    alternarCausa(p, cat, 'Daño de tubería');
    expect(p.causas[0].parte_causa_clasificacion).toBe('Auxilio');
    alternarCausa(p, cat, 'Daño de tubería');
    expect(p.causas).toEqual([]);
    p.parte_tipo = 'INCENDIO';
    alternarCausa(p, cat, 'Eléctrica');
    expect(p.causas[0].parte_causa_clasificacion).toBe('Incendio');
    const opciones = ['Cocina', 'Comedor', 'Motor'];
    let t = alternarEnTexto('', 'Motor', opciones);
    t = alternarEnTexto(t, 'Cocina', opciones);
    expect(t).toBe('Cocina, Motor');
    expect(listaTexto(alternarEnTexto(t, 'cocina', opciones))).toEqual(['Motor']);
    expect(alternarId([1, 2], 2)).toEqual([1]);
    expect(alternarId([1], 3)).toEqual([1, 3]);
  });

  it('personal: pelotón de guardia primero, luego la estación, apoyo y sin distributivo', () => {
    const per = (id: number, nombre: string, est: number | null, pel: number | null) =>
      ({ personal_id: id, nombre, dist_estacion_id: est, dist_estacion: est ? `X-${est}` : null, dist_peloton_id: pel }) as unknown as PersonalCatalogo;
    const lista = personalParaParte([per(1, 'Zeta', null, null), per(2, 'Beta', 2, 20), per(3, 'Alfa', 1, 11), per(4, 'Gama', 1, 10)], 1, 10);
    expect(lista.map(x => x.personal_id)).toEqual([4, 3, 2, 1]);
    expect(lista.map(x => x.grupo)).toEqual(['Pelotón de guardia', 'X-1 · otros pelotones', 'Otras unidades (apoyo)', 'Sin distributivo vigente']);
  });

  it('vehículos de la estación del parte', () => {
    const v = [{ vehiculo_id: 1, fk_estacion_id: 1 }, { vehiculo_id: 2, fk_estacion_id: 2 }, { vehiculo_id: 3, fk_estacion_id: null }] as unknown as VehiculoCatalogo[];
    expect(vehiculosDeEstacion(v, 1, false).map(x => x.vehiculo_id)).toEqual([1]);
    expect(vehiculosDeEstacion(v, 1, true).length).toBe(3);
    expect(vehiculosDeEstacion(v, null, false).length).toBe(3);
    expect(vehiculosDeEstacion(v, 5, false).length).toBe(3, 'unidad sin vehículos asignados: todos');
  });

  it('la causa no se exige en falsa alarma; forestal o bosque pide superficie', () => {
    expect(incendioRequiereCausa(cat, [1])).toBeTrue();
    expect(incendioRequiereCausa(cat, [2])).toBeFalse();
    expect(incendioRequiereCausa(cat, [1, 2])).toBeTrue();
    expect(incendioRequiereCausa(cat, [])).toBeTrue();
    expect(esIncendioForestal(cat, { tipos_incendio: [3], naturalezas: [] })).toBeTrue();
    expect(esIncendioForestal(cat, { tipos_incendio: [1], naturalezas: [7] })).toBeTrue();
    expect(esIncendioForestal(cat, { tipos_incendio: [1], naturalezas: [1] })).toBeFalse();
  });

  it('al cambiar el tipo se quitan los datos del otro tipo', () => {
    const p = new ParteModel(new Date(2026, 10, 20));
    p.tipos_auxilio = [tipoAux('Auxilio')];
    p.causas = [causa('Auxilio', 'Daño de tubería'), causa('Incendio', 'Eléctrica')];
    p.parte_tipo = 'INCENDIO';
    ajustarPorTipo(p, cat);
    expect(p.tipos_auxilio).toEqual([]);
    expect(p.causas.map(c => c.parte_causa_descripcion)).toEqual(['Eléctrica']);
    p.tipos_incendio = [1];
    p.victimas = [Object.assign(new ParteVictimaDetalle(), { parte_victima_afectacion: 'Asfixia' })];
    p.parte_tipo = 'AUXILIO';
    ajustarPorTipo(p, cat);
    expect(p.causas).toEqual([]);
    expect(p.tipos_incendio).toEqual([]);
    expect(p.victimas[0].parte_victima_afectacion).toBe('');
  });

  it('reglas al finalizar y causas válidas por tipo', () => {
    const p = new ParteModel(new Date(2026, 10, 20));
    p.parte_estado = 'FINALIZADO';
    expect(validarPorTipo(p, cat)).toContain('Para finalizar el parte de auxilio registre al menos un tipo de auxilio.');
    p.tipos_auxilio = [tipoAux('Auxilio')];
    p.causas = [causa('Incendio', 'Eléctrica'), causa('Auxilio', 'Daño de tubería'), causa('Auxilio', 'Daño de tubería')];
    const e = validarPorTipo(p, cat);
    expect(e.some(x => x.includes('no es de la lista de auxilio'))).toBeTrue();
    expect(e.some(x => x.includes('repetida'))).toBeTrue();

    const i = new ParteModel(new Date(2026, 10, 20));
    i.parte_tipo = 'INCENDIO';
    i.parte_estado = 'FINALIZADO';
    expect(validarPorTipo(i, cat)).toEqual(['Para finalizar el parte de incendio seleccione el tipo de incendio.',
      'Para finalizar el parte de incendio seleccione la naturaleza del lugar.', 'Para finalizar el parte de incendio registre al menos una causa.']);
    i.tipos_incendio = [2];
    i.naturalezas = [1];
    expect(validarPorTipo(i, cat)).toEqual([], 'falsa alarma sin causa');
    i.tipos_incendio = [1];
    i.causas = [causa('Incendio', 'Eléctrica'), causa('Incendio', 'Descuido')];
    expect(validarPorTipo(i, cat)).toEqual([], 'varias causas de incendio');
  });

  describe('soloOperativos', () => {
    const p = (id: number, modalidad: string | null) => ({ personal_id: id, nombre: 'P' + id, persona_apellidos: '', persona_nombres: '',
      persona_doc_identidad: '', puesto_nombre: null, fk_estacion_id: null, puesto_modalidad: modalidad }) as PersonalCatalogo;

    it('deja solo el personal operativo', () => {
      expect(soloOperativos([p(1, 'OPERATIVO'), p(2, 'ADMINISTRATIVO'), p(3, null)]).map(x => x.personal_id)).toEqual([1]);
    });

    it('conserva al administrativo que ya figura en el parte', () => {
      expect(soloOperativos([p(1, 'OPERATIVO'), p(2, 'ADMINISTRATIVO'), p(3, 'ADMINISTRATIVO')], [2, null]).map(x => x.personal_id)).toEqual([1, 2]);
    });
  });

  it('encabezado de despacho: lo mínimo', () => {
    const e = new EncabezadoParte(new Date(2026, 11, 26, 9, 5));
    expect([e.parte_fecha, e.parte_hora_aviso]).toEqual(['2026-12-26', '09:05']);
    expect(erroresEncabezado(e, '2026-12-26').length).toBe(2);
    Object.assign(e, { fk_estacion_id: 1, parte_calle_principal: 'Av. Quito' });
    expect(erroresEncabezado(e, '2026-12-26')).toEqual([]);
    expect(erroresEncabezado(e, '2026-12-25').length).toBe(1);
    expect(colorEstadoParte('PENDIENTE')).toBe('danger');
  });
});
