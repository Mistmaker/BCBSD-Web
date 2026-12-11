import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import { PersonalService } from '../../../tthh/services/personal.service';
import { ConfigOrdenTrabajo, OrdenTrabajoModel } from '../../models/ordenes-trabajo.model';
import { OrdenesTrabajoService } from '../../services/ordenes-trabajo.service';
import { OrdenTrabajoFormComponent } from './orden-trabajo-form.component';

describe('OrdenTrabajoFormComponent', () => {
  const v = (id: number, sigla: string, unidad: string) => ({ vehiculo_id: id, vehiculo_sigla: sigla, vehiculo_placa: 'P' + id, vehiculo_marca: 'X', vehiculo_modelo: 'Y',
    vehiculo_tipo: 'CAMIONETA', vehiculo_motor: null, vehiculo_chasis: null, vehiculo_unidad: unidad });
  const config: ConfigOrdenTrabajo = {
    tipos: ['LAVADA COMPLETA', 'LAVADA SENCILLA'], cargos: ['CONDUCTOR'], destinos: ['LAVADORA CEDEÑO'],
    director: { ppersonal_id: 4, nombre_completo: 'HALLO SILVA CHRISTIAN', puesto_nombre: 'ANALISTA DE SERVICIOS GENERALES',
                cargo: 'ANALISTA DE SERVICIOS GENERALES - ADMINISTRADOR DE LA ORDEN DE COMPRA' },
    responsable: { ppersonal_id: 7, nombre: 'MUÑOZ SHIRLEY', puesto_nombre: 'ASISTENTE' },
    vehiculos: [v(1, 'A-1', 'X1 - Santa Martha'), v(2, 'R-1', 'X6 - Alluriquín'), v(3, 'B-16', 'X1 - Santa Martha')],
    fecha_emision: '2026-12-11 10:38', valido_hasta: '2026-12-31', validez_dias: 0,
  };

  function crear(id: string, servicio: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({
      imports: [OrdenTrabajoFormComponent],
      providers: [provideRouter([]), provideNoopAnimations(),
        { provide: OrdenesTrabajoService, useValue: { getConfig: () => of(structuredClone(config)), getById: () => of(null), urlPdf: (i: number) => `pdf?id=${i}`,
          urlPdfLote: (l: string) => `pdf?lote=${l}`, getOperadores: () => of([{ conductor_id: 3, nombre_completo: 'OPERADOR UNO' }]), ...servicio } },
        { provide: PersonalService, useValue: { getTodos: () => of([{ ppersonal_id: 7, nombre_completo: 'MUÑOZ SHIRLEY', puesto_nombre: 'ASISTENTE' }]) } },
        { provide: PdfService, useValue: { abrir: jasmine.createSpy() } },
        { provide: AuthService, useValue: { tienePermiso: () => true } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } }],
    });
    const f = TestBed.createComponent(OrdenTrabajoFormComponent);
    f.detectChanges();
    return f.componentInstance;
  }

  it('nueva: director, responsable (usuario conectado), primer tipo y fechas por defecto', () => {
    const c = crear('nuevo');
    expect(c.datos.director_id).toBe(4);
    expect(c.datos.director_cargo).toBe('ANALISTA DE SERVICIOS GENERALES - ADMINISTRADOR DE LA ORDEN DE COMPRA');
    expect(c.operadores.length).toBe(1);
    expect(c.datos.operador_id).toBeNull();
    expect(c.datos.responsable_id).toBe(7);
    expect(c.datos.responsable_cargo).toBe('ASISTENTE');
    expect(c.datos.orden_tipo_trabajo).toBe('LAVADA COMPLETA');
    expect(c.datos.orden_fecha_emision).toBe('2026-12-11T10:38');
    expect(c.datos.orden_valido_hasta).toBe('2026-12-31');
    expect(c.cargosSugeridos).toEqual(['ASISTENTE', 'CONDUCTOR']);
  });

  it('selección de varias unidades en el orden de la lista y por área', () => {
    const c = crear('nuevo');
    c.alternar(config.vehiculos[2]);
    c.alternar(config.vehiculos[0]);
    expect(c.datos.vehiculos).toEqual([1, 3]);
    c.alternar(config.vehiculos[0]);
    expect(c.datos.vehiculos).toEqual([3]);
    const x1 = c.grupos.find(g => g.area === 'X1 - Santa Martha')!.vehiculos;
    c.alternarArea(x1);
    expect(c.datos.vehiculos).toEqual([1, 3]);
    c.alternarArea(x1);
    expect(c.datos.vehiculos).toEqual([]);
  });

  it('al cambiar la emisión recalcula "válido hasta" (fin de mes)', () => {
    const c = crear('nuevo');
    c.datos.orden_fecha_emision = '2027-02-03T08:00';
    c.alCambiarEmision();
    expect(c.datos.orden_valido_hasta).toBe('2027-02-28');
  });

  it('edición: una sola unidad y conserva la orden', () => {
    const orden = { orden_id: 9, orden_serie: 340, orden_codigo: 'CBSD26ODT00340', fk_vehiculo_id: 2, orden_tipo_trabajo: 'LAVADA COMPLETA', orden_destino: 'LAVADORA',
      orden_fecha_emision: '2026-06-03 08:13', orden_valido_hasta: '2026-06-30', responsable_id: 7, responsable_cargo: null, director_id: 4, director_cargo: null,
      orden_observaciones: null, orden_estado: 'EMITIDA', operador_id: 77, operador_nombre: 'OPERADOR ANTIGUO', orden_fecha_utilizacion: '2026-06-05' } as unknown as OrdenTrabajoModel;
    const c = crear('9', { getById: () => of(orden) });
    expect(c.esNueva).toBeFalse();
    expect(c.datos.fk_vehiculo_id).toBe(2);
    expect(c.datos.orden_fecha_utilizacion).toBe('2026-06-05');
    expect(c.operadores.some(o => o.conductor_id === 77)).toBeTrue();
    c.alternar(config.vehiculos[0]);
    c.alternar(config.vehiculos[2]);
    expect(c.datos.fk_vehiculo_id).toBe(3);
    expect(c.seleccion.size).toBe(1);
  });

  it('no emite sin unidades', () => {
    const emitir = jasmine.createSpy();
    spyOn(Swal, 'fire').and.returnValue(Promise.resolve({ isConfirmed: false } as any));
    const c = crear('nuevo', { emitir });
    c.datos.orden_destino = 'LAVADORA';
    c.guardar();
    expect(emitir).not.toHaveBeenCalled();
    expect(c.errores()).toContain('Seleccione al menos una unidad');
  });
});
