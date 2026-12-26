import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Bodega, CambioEgreso, CatalogosInventario, EgresoGeneral, Existencia, Kardex, Movimiento, movimientoParaGuardar, Producto } from '../models/inventario.model';

type Respuesta = { msg: string; id: number; codigo?: string };

@Injectable({ providedIn: 'root' })
export class InventarioService {
  private readonly url = `${environment.API_URL}/servicios/inventario`;
  constructor(private http: HttpClient) { }

  getCatalogos() { return this.http.get<CatalogosInventario>(`${this.url}/getCatalogos.php`); }
  getProductos() { return this.http.get<Producto[]>(`${this.url}/getProductos.php`); }
  guardarProducto(p: Producto) { return this.guardar('setProducto.php', p, !!p.producto_id); }
  getBodegas() { return this.http.get<Bodega[]>(`${this.url}/getBodegas.php`); }
  guardarBodega(b: Bodega) { return this.guardar('setBodega.php', b, !!b.bodega_id); }
  guardarMinimo(bodega_id: number, producto_id: number, minimo: number) { return this.http.put<Respuesta>(`${this.url}/setBodega.php`, { bodega_id, producto_id, minimo }); }

  getExistencias(bodega?: number | null) {
    return this.http.get<{ dias_caducidad: number; existencias: Existencia[] }>(`${this.url}/getExistencias.php`, { params: parametros({ bodega }) });
  }
  getKardex(bodega: number, producto: number, desde?: string, hasta?: string) {
    return this.http.get<Kardex>(`${this.url}/getKardex.php`, { params: parametros({ bodega, producto, desde, hasta }) });
  }

  getMovimientos(filtro: { anio: number; tipo?: string; estado?: string; bodega?: number | null }) {
    return this.http.get<Movimiento[]>(`${this.url}/getMovimientos.php`, { params: parametros(filtro) });
  }
  getMovimiento(id: number) { return this.http.get<Movimiento>(`${this.url}/getMovimientos.php`, { params: { id } }); }
  guardarMovimiento(m: Movimiento, confirmar: boolean) { return this.guardar('setMovimiento.php', movimientoParaGuardar(m, confirmar), !!m.documento_id); }
  anular(documento_id: number, motivo: string) { return this.http.put<Respuesta>(`${this.url}/setMovimiento.php`, { documento_id, accion: 'ANULAR', motivo }); }
  getEgresosGenerales(filtro: { desde?: string; hasta?: string; buscar?: string }) {
    return this.http.get<{ egresos: EgresoGeneral[]; cambios: CambioEgreso[] }>(`${this.url}/getEgresosGenerales.php`, { params: parametros(filtro) });
  }
  getEgresoGeneral(id: number) { return this.http.get<EgresoGeneral>(`${this.url}/getEgresosGenerales.php`, { params: { id } }); }
  registrarEgreso(cuerpo: object) { return this.http.post<Respuesta>(`${this.url}/setEgresoGeneral.php`, cuerpo); }
  urlActa(id: number): string { return `${environment.API_URL}/reportes/inventario/movimiento.php?id=${id}`; }

  private guardar(archivo: string, cuerpo: object, editar: boolean) {
    return editar ? this.http.put<Respuesta>(`${this.url}/${archivo}`, cuerpo) : this.http.post<Respuesta>(`${this.url}/${archivo}`, cuerpo);
  }
}

function parametros(o: Record<string, unknown>): HttpParams {
  return Object.entries(o).reduce((p, [k, v]) => v === null || v === undefined || v === '' ? p : p.set(k, String(v)), new HttpParams());
}
