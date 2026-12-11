import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { ConfigOrdenTrabajo, OrdenTrabajoGuardar, OrdenTrabajoModel } from '../models/ordenes-trabajo.model';

/** Operador del selector (getConductores.php: activos y en funciones; disabled si su licencia no permite asignarlo) */
export type OperadorOrdenTrabajo = { conductor_id: number; nombre_completo: string; disabled?: boolean };

export type RespuestaEmision = { msg: string; lote: string; ordenes: { orden_id: number; orden_codigo: string; orden_serie: number; fk_vehiculo_id: number }[] };
export type RespuestaOrden = { msg: string; orden_id: number; orden_codigo: string };

@Injectable({ providedIn: 'root' })
export class OrdenesTrabajoService {
  private readonly url = `${environment.API_URL}/servicios/administrativo/serv-generales`;

  constructor(private http: HttpClient) { }

  getAll(anio: number) {
    return this.http.get<OrdenTrabajoModel[]>(`${this.url}/getOrdenesTrabajo.php`, { params: { anio } });
  }
  getById(id: number) {
    return this.http.get<OrdenTrabajoModel>(`${this.url}/getOrdenesTrabajo.php`, { params: { id } });
  }
  getConfig() {
    return this.http.get<ConfigOrdenTrabajo>(`${this.url}/getOrdenesTrabajo.php`, { params: { config: 1 } });
  }
  getOperadores() {
    return this.http.get<OperadorOrdenTrabajo[]>(`${environment.API_URL}/servicios/tthh/getConductores.php`);
  }
  /** Emite una orden por cada unidad de o.vehiculos */
  emitir(o: OrdenTrabajoGuardar) {
    return this.http.post<RespuestaEmision>(`${this.url}/setOrdenTrabajo.php`, o);
  }
  editar(o: OrdenTrabajoGuardar) {
    return this.http.put<RespuestaOrden>(`${this.url}/setOrdenTrabajo.php`, o);
  }
  anular(id: number, motivo: string) {
    return this.http.put<RespuestaOrden>(`${this.url}/setOrdenTrabajo.php`, { orden_id: id, orden_estado: 'ANULADA', orden_motivo_anulacion: motivo });
  }
  /** URL del PDF de una orden (se abre con PdfService, que envía el token) */
  urlPdf(id: number): string {
    return `${environment.API_URL}/reportes/servicios-generales/ordenTrabajo.php?id=${id}`;
  }
  /** URL del PDF con todas las órdenes emitidas juntas */
  urlPdfLote(lote: string): string {
    return `${environment.API_URL}/reportes/servicios-generales/ordenTrabajo.php?lote=${encodeURIComponent(lote)}`;
  }
}
