import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { HistorialPersonalService } from './historial-personal.service';
import { nuevoContrato } from '../models/historial-personal.model';
import { environment } from '../../../environments/environment';

describe('HistorialPersonalService', () => {
  let service: HistorialPersonalService;
  let http: HttpTestingController;
  const base = `${environment.API_URL}/servicios/tthh`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(HistorialPersonalService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta el panel, el historial y los catálogos', () => {
    service.getPanel().subscribe();
    http.expectOne(`${base}/getHistorialPersonal.php`).flush([]);
    service.getHistorial(7).subscribe();
    http.expectOne(`${base}/getHistorialPersonal.php?id=7`).flush({});
    service.getCatalogos().subscribe();
    http.expectOne(`${base}/getCatalogosHistorial.php`).flush({});
    expect(service.urlPdf(3)).toBe(`${base}/getContratoPdf.php?id=3`);
  });

  it('guarda el contrato por POST multipart con el PDF opcional', () => {
    const pdf = new File(['%PDF-1.4'], 'contrato.pdf', { type: 'application/pdf' });
    service.guardarContrato({ ...nuevoContrato(7, 70), contrato_tipo: 'CONTRATO OCASIONAL', contrato_fecha_inicio: '2026-01-01' }, pdf).subscribe();
    let req = http.expectOne(`${base}/setContrato.php`);
    expect(req.request.method).toBe('POST');
    let cuerpo = req.request.body as FormData;
    expect(JSON.parse(cuerpo.get('datos') as string).fk_ppersonal_id).toBe(70);
    expect((cuerpo.get('contrato_pdf') as File).name).toBe('contrato.pdf');
    req.flush({ msg: 'ok', id: 1 });

    service.subirPdf(5, pdf).subscribe();
    req = http.expectOne(`${base}/setContrato.php`);
    cuerpo = req.request.body as FormData;
    expect(JSON.parse(cuerpo.get('datos') as string)).toEqual({ contrato_id: 5, solo_pdf: true });
    req.flush({ msg: 'ok', id: 5 });
  });

  it('anula con motivo y registra el cambio de puesto en JSON', () => {
    service.anularContrato(5, 'Registrado por error').subscribe();
    let req = http.expectOne(`${base}/setContrato.php`);
    expect(req.request.body).toEqual({ contrato_id: 5, accion: 'ANULAR', motivo: 'Registrado por error' });
    req.flush({});
    const m = { fk_ppersonal_anterior: 70, fk_puesto_nuevo: 3, movimiento_fecha: '2026-12-01', movimiento_motivo: 'Ascenso', movimiento_documento: '' };
    service.registrarCambioPuesto(m).subscribe();
    req = http.expectOne(`${base}/setMovimiento.php`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(m);
    req.flush({});
  });
});
