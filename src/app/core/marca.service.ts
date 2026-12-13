import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Title } from '@angular/platform-browser';
import { catchError, of, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { completarMarca, Marca, MARCA_POR_DEFECTO, nombreTitulo, urlLogo, variablesMarca } from './marca';

/**
 * Marca de la institución (servicio público del API, sin sesión): la carga al iniciar la aplicación y aplica los colores
 * como variables CSS, el título de la pestaña y el escudo. Administración > Institución la vuelve a aplicar al guardar.
 */
@Injectable({ providedIn: 'root' })
export class MarcaService {
  readonly marca = signal<Marca>(MARCA_POR_DEFECTO);

  constructor(private http: HttpClient, private titulo: Title) { }

  get logoUrl(): string { return urlLogo(environment.API_URL, this.marca()); }
  get nombreTitulo(): string { return nombreTitulo(this.marca().nombre); }

  cargar() {
    return this.http.get<Marca>(`${environment.API_URL}/servicios/auth/getMarca.php`).pipe(
      catchError(() => of(MARCA_POR_DEFECTO)),
      tap(m => this.aplicar(m)),
    );
  }

  aplicar(m: Partial<Marca> | null | undefined): void {
    const marca = completarMarca(m);
    this.marca.set(marca);
    const raiz = document.documentElement.style;
    Object.entries(variablesMarca(marca)).forEach(([k, v]) => raiz.setProperty(k, v));
    this.titulo.setTitle(`${marca.siglas} - Portal Web`);
  }

  /** Color principal para lo que no lee CSS (p. ej. botones de SweetAlert) */
  colorPrimario(): string { return this.marca().color_primario; }
}
