import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Acceso, Ambulancia, Atencion, AtencionFila, atencionParaGuardar, CatalogosAph, Datos, Establecimiento, Lote, ParteAph } from '../models/atencion.model';
import { MesSppat, Planilla, Tarifa } from '../models/sppat.model';

export interface RespuestaAph { msg: string; id: number; avisos?: string[]; faltantes?: string[]; inventario?: { estado: string; codigo: string | null; msg: string }; }
type ProductoLista = { producto_id: number; nombre: string };

@Injectable({ providedIn: 'root' })
export class AphService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.API_URL}/servicios/aph`;
  private readonly reportes = `${environment.API_URL}/reportes/aph`;

  getAtenciones(anio: number, mes: number | null) { return this.http.get<AtencionFila[]>(`${this.url}/getAtenciones.php`, { params: mes ? { anio, mes } : { anio } }); }
  getHojasDelParte(parte: number) { return this.http.get<AtencionFila[]>(`${this.url}/getAtenciones.php`, { params: { departe: parte } }); }
  getAtencion(id: number) { return this.http.get<Datos>(`${this.url}/getAtenciones.php`, { params: { id } }); }
  getAccesos(id: number) { return this.http.get<Acceso[]>(`${this.url}/getAtenciones.php`, { params: { accesos: id } }); }
  getConfig() { return this.http.get<CatalogosAph>(`${this.url}/getAtenciones.php`, { params: { config: 1 } }); }
  getPartes(buscar = '') { return this.http.get<ParteAph[]>(`${this.url}/getAtenciones.php`, { params: { partes: 1, buscar } }); }
  getDesdeParte(parte: number) { return this.http.get<Datos>(`${this.url}/getAtenciones.php`, { params: { parte } }); }
  getLotes(producto: number, vehiculo: number) { return this.http.get<Lote[]>(`${this.url}/getAtenciones.php`, { params: { lotes: producto, vehiculo } }); }
  guardar(a: Atencion) {
    const d = atencionParaGuardar(a);
    return a.atencion_id ? this.http.put<RespuestaAph>(`${this.url}/setAtencion.php`, d) : this.http.post<RespuestaAph>(`${this.url}/setAtencion.php`, d);
  }
  accion(id: number, accion: 'CERRAR' | 'ANULAR' | 'NOTA' | 'DESCONTAR', texto: string | null = null) {
    return this.http.post<RespuestaAph>(`${this.url}/setAtencionAccion.php`, { atencion_id: id, accion, texto });
  }
  subir(id: number, archivo: File) {
    const f = new FormData();
    f.append('atencion_id', String(id));
    f.append('accion', 'SUBIR');
    f.append('archivo', archivo, archivo.name);
    return this.http.post<RespuestaAph>(`${this.url}/setAtencionAccion.php`, f);
  }
  getCatalogos() { return this.http.get<{ ambulancias: Ambulancia[]; establecimientos: Establecimiento[]; vehiculos: { vehiculo_id: number; nombre: string; vehiculo_tipo: string }[] }>(`${this.url}/getCatalogos.php`); }
  guardarCatalogo(tipo: 'ambulancia' | 'establecimiento' | 'tarifa', datos: object) { return this.http.post<RespuestaAph>(`${this.url}/setCatalogo.php`, { ...datos, tipo }); }

  getMesSppat(anio: number, mes: number) { return this.http.get<MesSppat>(`${this.url}/getSppat.php`, { params: { anio, mes } }); }
  getPlanilla(id: number) { return this.http.get<Planilla>(`${this.url}/getSppat.php`, { params: { id } }); }
  getTarifas() { return this.http.get<{ tarifas: Tarifa[]; productos: ProductoLista[] }>(`${this.url}/getSppat.php`, { params: { tarifas: 1 } }); }
  generarPlanilla(atencion: number) { return this.http.post<RespuestaAph>(`${this.url}/setPlanilla.php`, { atencion_id: atencion }); }
  guardarPlanilla(p: Partial<Planilla>, accion?: 'PRESENTAR' | 'REABRIR' | 'ANULAR', motivo?: string) { return this.http.put<RespuestaAph>(`${this.url}/setPlanilla.php`, { ...p, accion, motivo }); }

  urlHoja(id: number) { return `${this.reportes}/atencion.php?id=${id}`; }
  urlEscaneado(id: number) { return `${this.url}/getAtencionArchivo.php?id=${id}`; }
  urlPlanilla(id: number) { return `${this.reportes}/planilla.php?id=${id}`; }
  urlMatriz(anio: number, mes: number) { return `${this.reportes}/matriz.php?anio=${anio}&mes=${mes}`; }
}
