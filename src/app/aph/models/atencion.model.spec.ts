import { Atencion, atencionParaGuardar, datosPersona, estadoInventario, gruposDe, prepararAtencion, separarNombre, totalesSignos } from './atencion.model';

describe('Hoja 002: modelo', () => {
  it('calcula Glasgow y RTS con las mismas tablas que el API', () => {
    const t = (o: number, v: number, m: number, tas: number | null, fr: number | null) => totalesSignos({ glasgow_ocular: o, glasgow_verbal: v, glasgow_motor: m, signo_tas: tas, signo_fr: fr });
    expect(t(4, 5, 6, 120, 18)).toEqual({ glasgow: 15, rts: 12 });
    expect(t(4, 4, 4, 89, 30).rts).toBe(9);
    expect(t(2, 2, 4, 75, 9).rts).toBe(6);
    expect(t(1, 1, 1, 0, 0)).toEqual({ glasgow: 3, rts: 0 });
    expect(t(4, 5, 6, null, 18)).toEqual({ glasgow: 15, rts: null });
    expect(totalesSignos({ glasgow_ocular: 4 })).toEqual({ glasgow: null, rts: null });
  });

  it('separa el nombre del parte en apellidos y nombres', () => {
    expect(Object.values(separarNombre('UNO DOS ANA MARIA'))).toEqual(['UNO', 'DOS', 'ANA', 'MARIA']);
    expect(Object.values(separarNombre('UNO ANA'))).toEqual(['UNO', null, 'ANA', null]);
    expect(Object.values(separarNombre(''))).toEqual([null, null, null, null]);
    expect(datosPersona({ nombre: 'UNO ANA', documento: '1710034065', edad: 30, sexo: 'FEMENINO' })).toEqual(jasmine.objectContaining({ paciente_sexo: 'MUJER', paciente_tipo_documento: 'CEDULA', paciente_edad_unidad: 'AÑOS' }));
    expect(datosPersona({ nombre: '', documento: null, edad: null, sexo: 'M' })['paciente_sexo']).toBe('HOMBRE');
  });

  it('lleva la hoja del API al formulario y de vuelta', () => {
    const a = prepararAtencion({ atencion_id: 5, marcas: [], equipo: [{ equipo_rol: 'OPERADOR', fk_personal_id: 3 }], firmas: [], diagnosticos: [{ fk_cie_id: 9, diagnostico_cie: 'S06', diagnostico_descripcion: 'X' }], insumos: [{ fk_producto_id: 1, lotes: [1] }] });
    expect(a.marcas).toEqual({});
    expect(a.equipo['OPERADOR']['fk_personal_id']).toBe(3);
    expect(a.equipo['PROFESIONAL 1']).toEqual({});
    const g = atencionParaGuardar(a);
    expect(g['equipo'].length).toBe(6);
    expect(g['equipo'][0]).toEqual({ equipo_rol: 'OPERADOR', fk_personal_id: 3 });
    expect(g['diagnosticos'][0].fk_cie_id).toBe(9);
    expect('cie' in g['diagnosticos'][0]).toBeFalse();
    expect(g['insumos'][0]).toEqual({ fk_producto_id: 1 });
    expect('avisos' in g).toBeFalse();
    expect(new Atencion().equipo).not.toBe(new Atencion().equipo);
  });

  it('indica la situación del descuento', () => {
    const e = (c: string | null, i: string | null, estado = 'CERRADA', insumos = true) => estadoInventario({ atencion_estado: estado, inventario_codigo: c, inventario_estado: i, tiene_insumos: insumos })?.texto ?? null;
    expect([e(null, null), e('E1', 'BORRADOR'), e('E1', 'CONFIRMADO'), e('E1', 'ANULADO'), e(null, null, 'BORRADOR'), e(null, null, 'CERRADA', false)]).toEqual(['Sin descontar', 'Pendiente E1', 'Descontado E1', 'Sin descontar', null, null]);
  });

  it('agrupa los casilleros de una sección', () => {
    const o = (c: string, s: string, g: string) => ({ opcion_codigo: c, opcion_seccion: s, opcion_grupo: g, opcion_etiqueta: c, opcion_exclusiva: null, opcion_tipo_valor: 'NINGUNO' as const, opcion_unidad: null });
    expect(gruposDe([o('A', 'B', 'X'), o('B', 'B', 'Y'), o('C', 'B', 'X'), o('D', 'C', 'X')], 'B').map(g => g.grupo + g.opciones.length)).toEqual(['X2', 'Y1']);
  });
});
