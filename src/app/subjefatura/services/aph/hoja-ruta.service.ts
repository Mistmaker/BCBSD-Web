import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AphHojaRuta, AphHojaRutaResumen, CatalogosHojaRuta, Cie10, hojaParaGuardar, ParteOrigen } from '../../models/aph-hojaruta.model';

@Injectable({
  providedIn: 'root'
})
export class HojaRutaService {
  private readonly url = `${environment.API_URL}/servicios/subjefatura/aph`;
  private readonly recursos = `${environment.API_URL}/servicios/recursos`;

  constructor(private http: HttpClient) { }

  getAll(anio: number) { return this.http.get<AphHojaRutaResumen[]>(`${this.url}/getHojasRuta.php`, { params: { anio } }); }

  getById(id: number) { return this.http.get<AphHojaRuta>(`${this.url}/getHojasRuta.php`, { params: { id } }); }

  getCatalogos() { return this.http.get<CatalogosHojaRuta>(`${this.url}/getHojasRuta.php`, { params: { config: 1 } }); }

  /** Partes no anulados: los más recientes o los que coinciden con el número o la dirección */
  getPartes(buscar = '') { return this.http.get<ParteOrigen[]>(`${this.url}/getHojasRuta.php`, { params: { partes: 1, buscar } }); }

  /** Datos del parte para proponerlos en una hoja nueva */
  getDesdeParte(parte: number) { return this.http.get<Partial<AphHojaRuta>>(`${this.url}/getHojasRuta.php`, { params: { parte } }); }

  guardar(hoja: AphHojaRuta) {
    const cuerpo = hojaParaGuardar(hoja);
    return hoja.aph_hojaruta_id
      ? this.http.put<{ msg: string; id: number }>(`${this.url}/setHojaRuta.php`, cuerpo)
      : this.http.post<{ msg: string; id: number }>(`${this.url}/setHojaRuta.php`, cuerpo);
  }

  getCie10(query: string) { return this.http.get<Cie10[]>(`${this.url}/getCie10ByText.php`, { params: { query } }); }

  getProvincias() { return this.http.get<any[]>(`${this.recursos}/getProvincias.php`); }
  getCantones(id: number) { return this.http.get<any[]>(`${this.recursos}/getCantones.php`, { params: { id } }); }
  getParroquias(id: number) { return this.http.get<any[]>(`${this.recursos}/getParroquias.php`, { params: { id } }); }
}
