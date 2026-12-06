import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import {
  AccionDocumento, Bandeja, BorradorGuardar, CatalogosDocumental, Contadores, DocumentoDetalle, DocumentoFila, Numeracion, RegistroVentanilla,
  TipoDocumento, UnidadDocumental, VentanillaGuardar
} from '../models/documental.model';

type Respuesta = { msg: string; id?: number; documento_numero?: string; documento_registro_numero?: string };

@Injectable({ providedIn: 'root' })
export class DocumentalService {
  private readonly url = `${environment.API_URL}/servicios/documental`;

  constructor(private http: HttpClient) { }

  getCatalogos() {
    return this.http.get<CatalogosDocumental>(`${this.url}/getCatalogosDocumental.php`);
  }
  getBandeja(bandeja: Bandeja, q?: string) {
    return this.http.get<{ documentos: DocumentoFila[]; contadores: Contadores }>(`${this.url}/getBandeja.php`,
      { params: q ? { bandeja, q } : { bandeja } });
  }
  getDocumento(id: number) {
    return this.http.get<DocumentoDetalle>(`${this.url}/getDocumento.php`, { params: { id } });
  }
  guardarBorrador(b: BorradorGuardar) {
    return b.documento_id ? this.http.put<Respuesta>(`${this.url}/setDocumento.php`, b) : this.http.post<Respuesta>(`${this.url}/setDocumento.php`, b);
  }
  accion(documentoId: number, accion: AccionDocumento, extra: { usuario_destino_id?: number | null; comentario?: string | null } = {}) {
    return this.http.post<Respuesta>(`${this.url}/setDocumentoAccion.php`, { documento_id: documentoId, accion, ...extra });
  }
  getVentanilla(anio: number, q?: string) {
    return this.http.get<RegistroVentanilla[]>(`${this.url}/getVentanilla.php`, { params: q ? { anio, q } : { anio } });
  }
  registrarVentanilla(datos: VentanillaGuardar, archivo: File | null) {
    const form = new FormData();
    form.append('datos', JSON.stringify(datos));
    if (archivo) {
      form.append('archivo', archivo, archivo.name);
    }
    return this.http.post<Respuesta>(`${this.url}/setVentanilla.php`, form);
  }
  getOrganigrama() {
    return this.http.get<UnidadDocumental[]>(`${this.url}/getOrganigrama.php`);
  }
  guardarUnidad(u: Partial<UnidadDocumental>) {
    return u.direccion_id ? this.http.put<Respuesta>(`${this.url}/setUnidad.php`, u) : this.http.post<Respuesta>(`${this.url}/setUnidad.php`, u);
  }
  getNumeracion(anio: number) {
    return this.http.get<Numeracion>(`${this.url}/getNumeracion.php`, { params: { anio } });
  }
  guardarTipo(t: Partial<TipoDocumento>) {
    return t.tipo_id ? this.http.put<Respuesta>(`${this.url}/setTipo.php`, t) : this.http.post<Respuesta>(`${this.url}/setTipo.php`, t);
  }
  fijarSecuencia(s: { fk_direccion_id: number; fk_tipo_id: number; secuencia_anio: number; secuencia_ultimo: number }) {
    return this.http.put<Respuesta>(`${this.url}/setSecuencia.php`, s);
  }
  /** URL del PDF (se abre con PdfService, que envía el token) */
  urlPdf(id: number, escaneado = false): string {
    return `${environment.API_URL}/reportes/documental/documento.php?id=${id}${escaneado ? '&escaneado=1' : ''}`;
  }
}
