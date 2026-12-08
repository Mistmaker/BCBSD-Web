import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { CatalogosHistorial, ContratoGuardar, HistorialPersonal, MovimientoGuardar, PersonalContratoFila } from '../models/historial-personal.model';

/** Talento Humano > Panel: contratos y cambios de puesto del personal */
@Injectable({ providedIn: 'root' })
export class HistorialPersonalService {
  private readonly url = `${environment.API_URL}/servicios/tthh`;

  constructor(private http: HttpClient) { }

  getPanel() {
    return this.http.get<PersonalContratoFila[]>(`${this.url}/getHistorialPersonal.php`);
  }

  getHistorial(personalId: number) {
    return this.http.get<HistorialPersonal>(`${this.url}/getHistorialPersonal.php`, { params: { id: personalId } });
  }

  getCatalogos() {
    return this.http.get<CatalogosHistorial>(`${this.url}/getCatalogosHistorial.php`);
  }

  /** Registra, renueva o corrige un contrato. POST multipart: 'datos' en JSON y, si hay, el PDF en 'contrato_pdf'. */
  guardarContrato(c: ContratoGuardar, pdf: File | null = null) {
    return this.http.post<{ msg: string; id: number }>(`${this.url}/setContrato.php`, this.formulario(c, pdf));
  }

  /** Adjunta o reemplaza el PDF de un contrato (también de los importados del sistema anterior) */
  subirPdf(contratoId: number, pdf: File) {
    return this.http.post<{ msg: string; id: number }>(`${this.url}/setContrato.php`, this.formulario({ contrato_id: contratoId, solo_pdf: true }, pdf));
  }

  anularContrato(contratoId: number, motivo: string) {
    return this.http.post<{ msg: string; id: number }>(`${this.url}/setContrato.php`, { contrato_id: contratoId, accion: 'ANULAR', motivo });
  }

  registrarCambioPuesto(m: MovimientoGuardar) {
    return this.http.post<{ msg: string; id: number; ppersonal_id: number }>(`${this.url}/setMovimiento.php`, m);
  }

  /** URL del PDF del contrato (se abre con PdfService, que envía el token) */
  urlPdf(contratoId: number): string {
    return `${this.url}/getContratoPdf.php?id=${contratoId}`;
  }

  private formulario(datos: object, pdf: File | null): FormData {
    const form = new FormData();
    form.append('datos', JSON.stringify(datos));
    if (pdf) { form.append('contrato_pdf', pdf, pdf.name); }
    return form;
  }
}
