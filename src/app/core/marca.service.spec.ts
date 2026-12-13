import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Title } from '@angular/platform-browser';

import { environment } from '../../environments/environment';
import { MarcaService } from './marca.service';

describe('MarcaService', () => {
  let service: MarcaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(MarcaService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('carga la marca pública y aplica colores, título y escudo', () => {
    service.cargar().subscribe();
    http.expectOne(`${environment.API_URL}/servicios/auth/getMarca.php`).flush({ nombre: 'CUERPO DE BOMBEROS MUNICIPAL', siglas: 'CBM', slogan: '',
      color_primario: '#1d4ed8', color_menu: '#f1f5f9', logo_propio: true, logo_version: '123' });
    const css = document.documentElement.style;
    expect(css.getPropertyValue('--inst-primario')).toBe('#1D4ED8');
    expect(css.getPropertyValue('--inst-menu-texto')).toBe('#1B1F24');
    expect(TestBed.inject(Title).getTitle()).toBe('CBM - Portal Web');
    expect(service.logoUrl).toBe(`${environment.API_URL}/servicios/auth/getLogo.php?v=123`);
    expect(service.nombreTitulo).toBe('Cuerpo de Bomberos Municipal');
  });

  it('si el API no responde usa la marca genérica', () => {
    service.cargar().subscribe();
    http.expectOne(`${environment.API_URL}/servicios/auth/getMarca.php`).flush('error', { status: 500, statusText: 'Error' });
    expect(service.marca().siglas).toBe('CB');
    expect(document.documentElement.style.getPropertyValue('--inst-primario')).toBe('#BF0411');
  });
});
