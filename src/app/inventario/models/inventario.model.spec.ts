import { CatalogosInventario, costoUnitario, disponible, erroresMovimiento, erroresRecepcion, esperado, Existencia, LineaEgreso, LineaMovimiento, Movimiento, movimientoParaGuardar, nombreProducto,
  RecepcionEgreso, recepcionParaGuardar, totalMovimiento } from './inventario.model';

const linea = (x: Partial<LineaMovimiento>) => Object.assign(new LineaMovimiento(), x);
const mov = (x: Partial<Movimiento>) => Object.assign(new Movimiento(new Date(2026, 11, 26)), x);
const cat = {
  productos: [{ producto_id: 1, producto_nombre: 'SUERO', producto_controla_lote: true }, { producto_id: 2, producto_nombre: 'GASA', producto_controla_lote: false }],
  motivos: [{ motivo_id: 1, motivo_tipo: 'INGRESO', motivo_nombre: 'EGRESO DE LA BODEGA GENERAL', motivo_pide_referencia: true }],
} as unknown as CatalogosInventario;
const hay = [{ producto_id: 1, saldo: 5, lotes: [{ lote_id: 9, cantidad: 3 }] }, { producto_id: 2, saldo: 7, lotes: [] }] as unknown as Existencia[];

describe('inventario.model', () => {
  it('ingreso: motivo con comprobante, lote y caducidad', () => {
    const m = mov({ fk_bodega_destino_id: 1, fk_motivo_id: 1, detalle: [linea({ fk_producto_id: 1, detalle_cantidad: 2 })] });
    expect(erroresMovimiento(m, cat).length).toBe(2);
    m.documento_referencia = 'EGR-1';
    Object.assign(m.detalle[0], { lote_codigo: 'A', lote_caducidad: '2027-01-01' });
    expect(erroresMovimiento(m, cat)).toEqual([]);
    m.detalle.push(linea({ fk_producto_id: 1, detalle_cantidad: 1, lote_codigo: 'a', lote_caducidad: '2027-01-01' }));
    expect(erroresMovimiento(m, cat)).toEqual(['Ítem 2: está repetido.']);
  });

  it('salida: lote y existencias', () => {
    const l = linea({ fk_producto_id: 1, fk_lote_id: 9, detalle_cantidad: 4 });
    expect([disponible(l, hay), disponible(linea({ fk_producto_id: 2 }), hay), disponible(linea({ fk_producto_id: 3 }), hay)]).toEqual([3, 7, 0]);
    const m = mov({ documento_tipo: 'TRANSFERENCIA', fk_bodega_origen_id: 1, fk_bodega_destino_id: 1, detalle: [l] });
    expect(erroresMovimiento(m, cat, hay)).toEqual(['Las bodegas deben ser distintas.', 'Ítem 1: solo hay 3 en la bodega.']);
  });

  it('ajuste: admite contar 0 y exige explicación', () => {
    const m = mov({ documento_tipo: 'AJUSTE', fk_bodega_destino_id: 1, detalle: [linea({ fk_producto_id: 2, detalle_cantidad: 0 })] });
    expect(erroresMovimiento(m, cat)).toEqual(['Explique en observaciones el motivo del ajuste.']);
  });

  it('total, nombre y cuerpo de la petición', () => {
    const m = mov({ detalle: [linea({ detalle_cantidad: 3, detalle_costo: 1.115, lotes: [] }), linea({ detalle_cantidad: 1 })] });
    expect(totalMovimiento(m)).toBeCloseTo(3.35, 1);
    expect(nombreProducto({ producto_nombre: 'SUERO', producto_presentacion: '500 ML', producto_concentracion: null })).toBe('SUERO · 500 ML');
    expect((movimientoParaGuardar(m, true) as any).detalle[0].lotes).toBeUndefined();
  });

  it('egreso de la bodega general: unidades, lote y diferencias', () => {
    const l = { linea_id: 1, nombre: 'GUANTES', cantidad: 2, costo: 5, factor: 100, producto_id: 2, recibido: [{ cantidad: 200, lote_codigo: 'x', lote_caducidad: null }] } as LineaEgreso;
    const r = Object.assign(new RecepcionEgreso(), { egreso_id: 1, fk_bodega_destino_id: 1, lineas: [l] });
    expect([esperado(l), costoUnitario(l)]).toEqual([200, 0.05]);
    expect(erroresRecepcion(r, cat.productos)).toEqual([]);
    expect((recepcionParaGuardar(r, cat.productos) as any).lineas[0].recibido).toEqual([{ cantidad: 200 }]);
    l.recibido![0].cantidad = 201;
    expect(erroresRecepcion(r, cat.productos)[0]).toContain('el egreso es por 200');
    l.recibido![0].cantidad = 150;
    expect(erroresRecepcion(r, cat.productos)).toEqual(['Explique en observaciones por qué no llegó todo.']);
    l.producto_id = 1; r.documento_observaciones = 'Faltó';
    expect(erroresRecepcion(r, cat.productos)).toEqual(['GUANTES: ingrese el lote y la caducidad.']);
  });
});
