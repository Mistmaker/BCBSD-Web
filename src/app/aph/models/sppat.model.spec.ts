import { erroresTarifa, itemIncompleto, Tarifa, totalItem, totalPlanilla } from './sppat.model';

describe('SPPAT: modelo', () => {
  const i = (c: number | null, v: number | null, k: string | null = 'X') => ({ detalle_codigo: k, detalle_descripcion: 'D', detalle_tipo: 'I', detalle_cantidad: c, detalle_valor: v });
  it('suma los ítems redondeados al centavo', () => {
    expect(totalItem(i(3, 0.335))).toBe(1.01);
    expect(totalItem(i(2, null))).toBe(0);
    expect(totalPlanilla([i(1, 20.57), i(4, 0.93)])).toBe(24.29);
  });
  it('reconoce los ítems incompletos; el valor cero es válido', () => {
    expect([itemIncompleto(i(1, 0)), itemIncompleto(i(1, null)), itemIncompleto(i(1, 2, ' '))]).toEqual([false, true, true]);
  });
  it('valida la tarifa', () => {
    expect(erroresTarifa(new Tarifa()).length).toBe(3);
    expect(erroresTarifa(Object.assign(new Tarifa(), { tarifa_codigo: 'A', tarifa_descripcion: 'B', tarifa_valor: 0 }))).toEqual([]);
  });
});
