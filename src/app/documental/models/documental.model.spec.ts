import {
  arbolOrganigrama, BorradorGuardar, borradorParaGuardar, destinatarioVacio, erroresBorrador, erroresVentanilla, estadoDocumento, inicialesFirmante,
  numeroDocumento, superioresPosibles, UnidadDocumental, VentanillaGuardar
} from './documental.model';

describe('documental.model', () => {
  it('arma el número como el API: 3 dígitos que crecen e iniciales en RA/OG', () => {
    expect(numeroDocumento('BCBSD', 'DA', 2026, 1, 3, 'M')).toBe('BCBSD-DA-2026-001-M');
    expect(numeroDocumento('BCBSD', 'DA', 2026, 4801, 3, 'M')).toBe('BCBSD-DA-2026-4801-M');
    expect(numeroDocumento('BCBSD', 'JB', 2025, 24, 3, 'RA', 'HJPC')).toBe('BCBSD-JB-HJPC-2025-024-RA');
    expect(numeroDocumento('BCBSD', 'JB', 2025, 3, 3, 'OG', 'HJPC')).toBe('BCBSD-JB-HJPC-2025-003-OG');
  });

  it('obtiene las iniciales sin tildes ni partículas', () => {
    expect(inicialesFirmante('Hugo Javier', 'Parra Chávez')).toBe('HJPC');
    expect(inicialesFirmante('maría josé', 'de la Torre')).toBe('MJT');
    expect(inicialesFirmante('Ángel', 'Ortiz-Échez')).toBe('AOE');
    expect(inicialesFirmante(null, undefined)).toBe('');
  });

  it('describe los estados', () => {
    expect(estadoDocumento('POR_FIRMAR')).toEqual({ texto: 'Por firmar', color: 'warning' });
    expect(estadoDocumento('OTRO').texto).toBe('OTRO');
  });

  const borrador = (cambios: Partial<BorradorGuardar> = {}): BorradorGuardar => ({
    fk_tipo_id: 1, fk_direccion_id: 2, documento_asunto: 'Asunto', documento_contenido: 'Texto', fk_usuario_firmante: 5,
    fk_documento_respuesta_id: null, documento_anexos: '', destinatarios: [{ ...destinatarioVacio(), fk_direccion_id: 3 }, destinatarioVacio('COPIA')], ...cambios
  });

  it('valida el borrador y lo necesario para emitir', () => {
    expect(erroresBorrador(borrador())).toEqual([]);
    expect(erroresBorrador(borrador(), true)).toEqual([]);
    expect(erroresBorrador(borrador({ fk_tipo_id: null, documento_asunto: ' ' }))).toEqual(['Seleccione el tipo de documento', 'Escriba el asunto']);
    expect(erroresBorrador(borrador({ destinatarios: [{ ...destinatarioVacio(), destinatario_entidad: 'GAD' }] }))[0]).toContain('Destinatario 1');
    expect(erroresBorrador(borrador({ destinatarios: [{ ...destinatarioVacio(), fk_direccion_id: 3 }, { ...destinatarioVacio('COPIA'), fk_direccion_id: 3 }] })))
      .toContain('Hay destinatarios repetidos');
    const paraEmitir = erroresBorrador(borrador({ documento_contenido: '', fk_usuario_firmante: null,
      destinatarios: [{ ...destinatarioVacio('COPIA'), fk_usuario_id: 9 }] }), true);
    expect(paraEmitir).toEqual(['Escriba el contenido del documento', 'Agregue al menos un destinatario principal (PARA)', 'Seleccione quién firma']);
  });

  it('envía al API solo los destinatarios con datos y sin campos de presentación', () => {
    const b = borradorParaGuardar(borrador({ documento_asunto: '  Asunto  ', destinatarios: [
      { ...destinatarioVacio(), fk_direccion_id: 3, nombre_mostrar: 'X', cargo_mostrar: 'Y' },
      destinatarioVacio(),
      { ...destinatarioVacio('COPIA'), destinatario_nombre: ' Ing. Pedro ', destinatario_entidad: ' GAD ', destinatario_cargo: ' ' }] }));
    expect(b.documento_asunto).toBe('Asunto');
    expect(b.destinatarios.length).toBe(2);
    expect(b.destinatarios[0]).toEqual({ destinatario_tipo: 'PARA', fk_direccion_id: 3, fk_usuario_id: null, destinatario_nombre: null,
                                         destinatario_cargo: null, destinatario_entidad: null });
    expect(b.destinatarios[1].destinatario_nombre).toBe('Ing. Pedro');
    expect(b.destinatarios[1].destinatario_cargo).toBeNull();
  });

  const ventanilla = (c: Partial<VentanillaGuardar> = {}): VentanillaGuardar => ({
    documento_remitente: 'Juan Pérez', documento_remitente_cargo: '', documento_remitente_entidad: 'GAD', documento_fecha: '2026-12-01',
    documento_numero_externo: '', documento_fecha_recepcion: '2026-12-02T09:00', documento_asunto: 'Pedido', documento_anexos: '', documento_fojas: 2,
    documento_remitente_direccion: '', documento_remitente_correo: '', documento_reservado: false, fk_tipo_id: null, destino_direccion_id: 1,
    destino_usuario_id: null, ...c
  });

  it('valida el registro de ventanilla (art. 26.4) y exige el escaneado salvo reservado', () => {
    const hoy = new Date(2026, 11, 6);
    expect(erroresVentanilla(ventanilla(), true, hoy)).toEqual([]);
    expect(erroresVentanilla(ventanilla(), false, hoy)).toEqual(['Adjunte el documento escaneado (PDF)']);
    expect(erroresVentanilla(ventanilla({ documento_reservado: true, documento_asunto: '' }), false, hoy)).toEqual([]);
    expect(erroresVentanilla(ventanilla({ documento_remitente: '', documento_remitente_entidad: ' ', documento_asunto: '' }), true, hoy).length).toBe(3);
    expect(erroresVentanilla(ventanilla({ documento_fecha: '2026-12-07' }), true, hoy)).toEqual(['La fecha de emisión no puede ser posterior a hoy']);
    expect(erroresVentanilla(ventanilla({ documento_remitente_correo: 'malo' }), true, hoy)).toEqual(['Correo electrónico del remitente inválido']);
    expect(erroresVentanilla(ventanilla({ documento_fojas: 1.5 }), true, hoy)).toEqual(['El número de fojas debe ser un entero positivo']);
  });

  const u = (id: number, nombre: string, padre: number | null, siglas: string | null = null): UnidadDocumental =>
    ({ direccion_id: id, direccion_nombre: nombre, direccion_siglas: siglas, fk_direccion_id: padre, titular_usuario_id: null, titular_nombre: null, titular_cargo: null });

  it('ordena el organigrama como árbol y tolera ciclos', () => {
    const arbol = arbolOrganigrama([u(3, 'Talento Humano', 2, 'UTH'), u(2, 'Dirección Administrativa', 1, 'DA'), u(1, 'Jefatura', null, 'JB'),
                                    u(4, 'Dirección Jurídica', 1, 'DJ'), u(5, 'Huérfana', 99)]);
    expect(arbol.map(n => [n.unidad.direccion_id, n.nivel])).toEqual([[5, 0], [1, 0], [2, 1], [3, 2], [4, 1]]);
    expect(arbol[3].ruta).toBe('JB > DA > UTH');
    const ciclo = arbolOrganigrama([u(1, 'A', 2), u(2, 'B', 1)]);
    expect(ciclo.length).toBe(2);
  });

  it('no ofrece como superior a la misma unidad ni a las que dependen de ella', () => {
    const lista = [u(1, 'Jefatura', null), u(2, 'DA', 1), u(3, 'UTH', 2), u(4, 'DJ', 1)];
    expect(superioresPosibles(lista, 2).map(x => x.direccion_id)).toEqual([1, 4]);
    expect(superioresPosibles(lista, null).length).toBe(4);
  });
});
