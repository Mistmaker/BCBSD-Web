import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Marca } from '../../core/marca';
import { InstitucionDatos, SistemaRespuesta } from '../models/institucion.model';

type RespuestaMarca = { msg: string; marca: Marca };

/** Administración > Institución: datos, colores y escudo */
@Injectable({ providedIn: 'root' })
export class InstitucionService {
  private readonly url = `${environment.API_URL}/servicios/admin`;

  constructor(private http: HttpClient) { }

  get() {
    return this.http.get<SistemaRespuesta>(`${this.url}/getSistema.php`);
  }
  guardar(d: InstitucionDatos) {
    return this.http.put<RespuestaMarca>(`${this.url}/setSistema.php`, d);
  }
  subirLogo(archivo: File) {
    const datos = new FormData();
    datos.append('logo', archivo, archivo.name);
    return this.http.post<RespuestaMarca>(`${this.url}/setLogo.php`, datos);
  }
  quitarLogo() {
    return this.http.delete<RespuestaMarca>(`${this.url}/setLogo.php`);
  }
}
