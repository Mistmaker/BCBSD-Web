import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { DocumentalService } from './documental.service';
import { environment } from '../../../environments/environment';
import { BorradorGuardar, VentanillaGuardar } from '../models/documental.model';

describe('DocumentalService', () => {
  let service: DocumentalService;
  let http: HttpTestingController;
  const url = `${environment.API_URL}/servicios/documental`;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(DocumentalService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('consulta bandejas, documento, catálogos y PDF', () => {
    service.getBandeja('recibidos').subscribe();
    http.expectOne(`${url}/getBandeja.php?bandeja=recibidos`).flush({ documentos: [], contadores: {} });
    service.getBandeja('enviados', 'memo').subscribe();
    http.expectOne(`${url}/getBandeja.php?bandeja=enviados&q=memo`).flush({ documentos: [], contadores: {} });
    service.getDocumento(7).subscribe();
    http.expectOne(`${url}/getDocumento.php?id=7`).flush({});
    service.getCatalogos().subscribe();
    http.expectOne(`${url}/getCatalogosDocumental.php`).flush({});
    expect(service.urlPdf(7)).toBe(`${environment.API_URL}/reportes/documental/documento.php?id=7`);
    expect(service.urlPdf(7, true)).toBe(`${environment.API_URL}/reportes/documental/documento.php?id=7&escaneado=1`);
  });

  it('POST crea el borrador y PUT lo edita; las acciones van con su destino y comentario', () => {
    const b: BorradorGuardar = { fk_tipo_id: 1, fk_direccion_id: 2, documento_asunto: 'A', documento_contenido: '', fk_usuario_firmante: null,
                                 fk_documento_respuesta_id: null, documento_anexos: '', destinatarios: [] };
    service.guardarBorrador(b).subscribe();
    expect(http.expectOne(`${url}/setDocumento.php`).request.method).toBe('POST');
    service.guardarBorrador({ ...b, documento_id: 4 }).subscribe();
    expect(http.expectOne(`${url}/setDocumento.php`).request.method).toBe('PUT');
    service.accion(4, 'reasignar', { usuario_destino_id: 9, comentario: 'Atender' }).subscribe();
    const req = http.expectOne(`${url}/setDocumentoAccion.php`);
    expect(req.request.body).toEqual({ documento_id: 4, accion: 'reasignar', usuario_destino_id: 9, comentario: 'Atender' });
    req.flush({ msg: 'ok' });
  });

  it('registra en ventanilla con multipart (datos + archivo)', () => {
    const v = { documento_remitente: 'Juan' } as VentanillaGuardar;
    const archivo = new File(['%PDF-1.4'], 'oficio.pdf', { type: 'application/pdf' });
    service.registrarVentanilla(v, archivo).subscribe();
    const req = http.expectOne(`${url}/setVentanilla.php`);
    const form = req.request.body as FormData;
    expect(JSON.parse(form.get('datos') as string)).toEqual(v);
    expect((form.get('archivo') as File).name).toBe('oficio.pdf');
    req.flush({ msg: 'ok' });
    service.getVentanilla(2026).subscribe();
    http.expectOne(`${url}/getVentanilla.php?anio=2026`).flush([]);
  });

  it('configura unidades, tipos y numeración', () => {
    service.guardarUnidad({ direccion_nombre: 'X' }).subscribe();
    expect(http.expectOne(`${url}/setUnidad.php`).request.method).toBe('POST');
    service.guardarUnidad({ direccion_id: 3 }).subscribe();
    expect(http.expectOne(`${url}/setUnidad.php`).request.method).toBe('PUT');
    service.guardarTipo({ tipo_id: 2 }).subscribe();
    expect(http.expectOne(`${url}/setTipo.php`).request.method).toBe('PUT');
    service.fijarSecuencia({ fk_direccion_id: 1, fk_tipo_id: 1, secuencia_anio: 2026, secuencia_ultimo: 4800 }).subscribe();
    expect(http.expectOne(`${url}/setSecuencia.php`).request.body.secuencia_ultimo).toBe(4800);
    service.getNumeracion(2026).subscribe();
    http.expectOne(`${url}/getNumeracion.php?anio=2026`).flush({});
    service.getOrganigrama().subscribe();
    http.expectOne(`${url}/getOrganigrama.php`).flush([]);
  });
});
