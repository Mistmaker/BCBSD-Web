import {
  AsignacionPuesto, colorSituacion, puedeRenovarse, situacionEnHistorial, ContratoModel, contratoAFormulario, diasHasta, filtrarPanel, MovimientoGuardar, nuevoContrato, numeroRenovacion,
  PersonalContratoFila, situacionContrato, sumarDias, validarContrato, validarMovimiento
} from './historial-personal.model';

const HOY = '2026-12-08';

function contrato(c: Partial<ContratoModel>): ContratoModel {
  return {
    contrato_id: 1, fk_ppersonal_id: 10, puesto_nombre: 'BOMBERO', contrato_tipo: 'CONTRATO OCASIONAL', contrato_regimen: 'LOSEP', contrato_numero: null,
    contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2026-12-31', fk_contrato_anterior: null, contrato_baselegal: null, contrato_observacion: null,
    tiene_pdf: false, contrato_origen: 'SISTEMA', contrato_estado: 'ACTIVO', contrato_motivo_anulacion: null, contrato_registro: '2026-01-01',
    contrato_actualizado: null, registrado_por: null, renovado: false, ...c,
  };
}

function fila(f: Partial<PersonalContratoFila>): PersonalContratoFila {
  return {
    personal_id: 1, persona_doc_identidad: '1', persona_apellidos: 'A', persona_nombres: 'B', personal_estado: 'EN FUNCIONES', ppersonal_id: 1,
    puesto_nombre: 'BOMBERO', puesto_modalidad: 'OPERATIVO', en_funciones: true, asignaciones_vigentes: 1, contrato_id: 1, contrato_tipo: 'X',
    contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: null, contrato_situacion: 'VIGENTE', contrato_tiene_pdf: true, contrato_origen: 'SISTEMA',
    dias_aviso: 30, ...f,
  };
}

describe('historial-personal.model', () => {
  it('fechas', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
    expect(sumarDias('2024-02-28', 1)).toBe('2024-02-29');
    expect(diasHasta('2026-12-31', HOY)).toBe(23);
    expect(diasHasta('2026-12-01', HOY)).toBe(-7);
  });

  it('situación del contrato (igual que tthh.fn_situacion_contrato)', () => {
    expect(situacionContrato(null, HOY, 30)).toBe('SIN CONTRATO');
    expect(situacionContrato({ contrato_fecha_inicio: '2027-01-01', contrato_fecha_fin: null }, HOY, 30)).toBe('POR INICIAR');
    expect(situacionContrato({ contrato_fecha_inicio: '2020-01-01', contrato_fecha_fin: null }, HOY, 30)).toBe('SIN PLAZO');
    expect(situacionContrato({ contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2026-12-07' }, HOY, 30)).toBe('VENCIDO');
    expect(situacionContrato({ contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: HOY }, HOY, 30)).toBe('POR VENCER');
    expect(situacionContrato({ contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2027-01-07' }, HOY, 30)).toBe('POR VENCER');
    expect(situacionContrato({ contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2027-01-08' }, HOY, 30)).toBe('VIGENTE');
    expect(situacionContrato({ contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2026-12-31' }, HOY, 30, true)).toBe('VIGENTE');
    expect(situacionContrato({ contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2026-12-01' }, HOY, 30, true)).toBe('VENCIDO');
  });

  it('en el historial, un contrato al que le siguió otro ya iniciado está TERMINADO y no se renueva', () => {
    const viejo = contrato({ contrato_id: 1, contrato_fecha_inicio: '2019-01-01', contrato_fecha_fin: '2020-12-31' });
    const nombramiento = contrato({ contrato_id: 2, contrato_fecha_inicio: '2021-01-01', contrato_fecha_fin: null, contrato_tipo: 'NOMBRAMIENTO DEFINITIVO' });
    const todos = [viejo, nombramiento];
    expect(situacionEnHistorial(viejo, todos, HOY, 30)).toBe('TERMINADO');
    expect(puedeRenovarse(viejo, todos)).toBeFalse();
    expect(situacionEnHistorial(nombramiento, todos, HOY, 30)).toBe('SIN PLAZO');
    expect(puedeRenovarse(nombramiento, todos)).toBeFalse();
    // Renovación registrada que aún no empieza: el actual no se avisa POR VENCER
    const actual = contrato({ contrato_id: 3, contrato_fecha_inicio: '2026-01-01', contrato_fecha_fin: '2026-12-31' });
    const siguiente = contrato({ contrato_id: 4, contrato_fecha_inicio: '2027-01-01', contrato_fecha_fin: '2027-12-31', fk_contrato_anterior: 3 });
    expect(situacionEnHistorial(actual, [actual, siguiente], HOY, 30)).toBe('VIGENTE');
    expect(situacionEnHistorial(siguiente, [actual, siguiente], HOY, 30)).toBe('POR INICIAR');
    expect(puedeRenovarse(actual, [actual])).toBeTrue();
    expect(situacionEnHistorial(contrato({ contrato_estado: 'ANULADO' }), [], HOY, 30)).toBeNull();
  });

  it('color con texto para cada situación', () => {
    expect(colorSituacion('TERMINADO')).toBe('secondary');
    expect(colorSituacion('VIGENTE')).toBe('success');
    expect(colorSituacion('POR VENCER')).toBe('warning');
    expect(colorSituacion('VENCIDO')).toBe('danger');
    expect(colorSituacion('SIN CONTRATO')).toBe('danger');
    expect(colorSituacion('POR INICIAR')).toBe('info');
  });

  it('filtra el panel: los avisos solo para el personal EN FUNCIONES', () => {
    const filas = [
      fila({ personal_id: 1 }),
      fila({ personal_id: 2, contrato_situacion: 'VENCIDO' }),
      fila({ personal_id: 3, contrato_situacion: 'VENCIDO', en_funciones: false }),
      fila({ personal_id: 4, contrato_situacion: 'SIN CONTRATO', contrato_id: null, contrato_tiene_pdf: null }),
      fila({ personal_id: 5, contrato_tiene_pdf: false }),
    ];
    const ids = (f: PersonalContratoFila[]) => f.map(x => x.personal_id);
    expect(ids(filtrarPanel(filas, 'TODOS'))).toEqual([1, 2, 3, 4, 5]);
    expect(ids(filtrarPanel(filas, 'EN FUNCIONES'))).toEqual([1, 2, 4, 5]);
    expect(ids(filtrarPanel(filas, 'VENCIDO'))).toEqual([2]);
    expect(ids(filtrarPanel(filas, 'SIN CONTRATO'))).toEqual([4]);
    expect(ids(filtrarPanel(filas, 'SIN PDF'))).toEqual([5]);
  });

  it('renovación: mismo tipo y puesto, empieza al día siguiente', () => {
    const anterior = contrato({ contrato_id: 9, contrato_baselegal: 'Art. 58 LOSEP' });
    const r = nuevoContrato(7, null, anterior);
    expect(r.fk_contrato_anterior).toBe(9);
    expect(r.fk_ppersonal_id).toBe(10);
    expect(r.contrato_tipo).toBe('CONTRATO OCASIONAL');
    expect(r.contrato_fecha_inicio).toBe('2027-01-01');
    expect(r.contrato_fecha_fin).toBe('');
    expect(contratoAFormulario(anterior, 7).contrato_id).toBe(9);
  });

  it('valida el contrato como el API', () => {
    const base = { ...nuevoContrato(7, 10), contrato_tipo: 'CONTRATO OCASIONAL', contrato_fecha_inicio: '2027-01-01', contrato_fecha_fin: '2027-12-31' };
    const otros = [contrato({ contrato_id: 1 })];
    expect(validarContrato(base, otros, null)).toBeNull();
    expect(validarContrato({ ...base, fk_ppersonal_id: null }, otros, null)).toContain('puesto');
    expect(validarContrato({ ...base, contrato_tipo: ' ' }, otros, null)).toContain('tipo de contrato');
    expect(validarContrato({ ...base, contrato_fecha_fin: '2026-12-31' }, otros, null)).toContain('anterior a la de inicio');
    expect(validarContrato({ ...base, contrato_fecha_inicio: '2026-12-31' }, otros, null)).toBe('Las fechas se cruzan con otro contrato del funcionario (del 01/01/2026 al 31/12/2026)');
    expect(validarContrato({ ...base, contrato_fecha_inicio: '2026-12-31' }, [contrato({ contrato_estado: 'ANULADO' })], null)).toBeNull();
    expect(validarContrato({ ...base, contrato_id: 1, contrato_fecha_inicio: '2026-12-31' }, otros, null)).toBeNull();
    expect(validarContrato(base, [contrato({ contrato_fecha_fin: null })], null)).toContain('sin plazo');
    expect(validarContrato({ ...base, contrato_fecha_inicio: '2026-12-31' }, [], contrato({}))).toContain('después del fin del contrato anterior (31/12/2026)');
    expect(validarContrato(base, [], contrato({ contrato_fecha_fin: null }))).toContain('no tiene fecha de fin');
  });

  it('valida el cambio de puesto como el API', () => {
    const actual: AsignacionPuesto = {
      ppersonal_id: 10, fk_puesto_id: 1, puesto_nombre: 'BOMBERO', puesto_modalidad: 'OPERATIVO', ppersonal_estado: 'EN FUNCIONES',
      personal_definicion: 'TITULAR', personal_fecha_ingreso: '2024-01-01', personal_fecha_salida: null, personal_motivo_salida: null, vigente: true,
    };
    const m: MovimientoGuardar = { fk_ppersonal_anterior: 10, fk_puesto_nuevo: 2, movimiento_fecha: HOY, movimiento_motivo: 'Ascenso por concurso', movimiento_documento: '' };
    expect(validarMovimiento(m, actual, HOY)).toBeNull();
    expect(validarMovimiento(m, null, HOY)).toContain('puesto actual');
    expect(validarMovimiento({ ...m, fk_puesto_nuevo: null }, actual, HOY)).toContain('puesto nuevo');
    expect(validarMovimiento({ ...m, fk_puesto_nuevo: 1 }, actual, HOY)).toContain('mismo que el actual');
    expect(validarMovimiento({ ...m, movimiento_fecha: '2026-12-09' }, actual, HOY)).toContain('no puede ser futura');
    expect(validarMovimiento({ ...m, movimiento_fecha: '2023-12-31' }, actual, HOY)).toContain('anterior al ingreso');
    expect(validarMovimiento({ ...m, movimiento_motivo: 'x' }, actual, HOY)).toContain('motivo');
  });

  it('número de renovación por la cadena de contratos anteriores', () => {
    const c1 = contrato({ contrato_id: 1 });
    const c2 = contrato({ contrato_id: 2, fk_contrato_anterior: 1 });
    const c3 = contrato({ contrato_id: 3, fk_contrato_anterior: 2 });
    expect(numeroRenovacion(c1, [c1, c2, c3])).toBe(0);
    expect(numeroRenovacion(c3, [c1, c2, c3])).toBe(2);
  });
});
