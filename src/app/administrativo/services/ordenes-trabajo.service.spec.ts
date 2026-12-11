import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { OrdenesTrabajoService } from './ordenes-trabajo.service';
import { environment } from '../../../environments/environment';
import { OrdenTrabajoGuardar } from '../models/ordenes-trabajo.model';

describe('OrdenesTrabajoService', () => {
  let service: OrdenesTrabajoService;
  let http: HttpTestingController;
  const url = `${environment.API_URL}/servicios/administrativo/serv-generales`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(OrdenesTrabajoService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta por año, una, configuración y PDF', () => {
    service.getAll(2026).subscribe();
    http.expectOne(`${url}/getOrdenesTrabajo.php?anio=2026`).flush([]);
    service.getById(4).subscribe();
    http.expectOne(`${url}/getOrdenesTrabajo.php?id=4`).flush({});
    service.getConfig().subscribe();
    http.expectOne(`${url}/getOrdenesTrabajo.php?config=1`).flush({});
    service.getOperadores().subscribe();
    http.expectOne(`${environment.API_URL}/servicios/tthh/getConductores.php`).flush([]);
    expect(service.urlPdf(4)).toBe(`${environment.API_URL}/reportes/servicios-generales/ordenTrabajo.php?id=4`);
    expect(service.urlPdfLote('ab12')).toBe(`${environment.API_URL}/reportes/servicios-generales/ordenTrabajo.php?lote=ab12`);
  });

  it('POST emite, PUT edita y anula con motivo', () => {
    const o: OrdenTrabajoGuardar = { vehiculos: [1], orden_tipo_trabajo: 'LAVADA COMPLETA', orden_destino: 'X', orden_fecha_emision: '2026-12-11T10:38',
      orden_valido_hasta: '2026-12-31', orden_fecha_utilizacion: '', operador_id: null, responsable_id: 1, responsable_cargo: '', director_id: null, director_cargo: '', orden_observaciones: '' };
    service.emitir(o).subscribe();
    expect(http.expectOne(`${url}/setOrdenTrabajo.php`).request.method).toBe('POST');
    service.editar({ ...o, orden_id: 4 }).subscribe();
    expect(http.expectOne(`${url}/setOrdenTrabajo.php`).request.method).toBe('PUT');
    service.anular(4, 'Duplicada').subscribe();
    const r = http.expectOne(`${url}/setOrdenTrabajo.php`);
    expect(r.request.method).toBe('PUT');
    expect(r.request.body).toEqual({ orden_id: 4, orden_estado: 'ANULADA', orden_motivo_anulacion: 'Duplicada' });
  });
});
