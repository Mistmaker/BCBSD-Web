import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { of } from 'rxjs';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { PdfService } from '../../core/pdf.service';
import { HojaRutaService } from '../../subjefatura/services/aph/hoja-ruta.service';
import { AphService } from '../services/aph.service';
import { AtencionFormComponent } from './atencion-form.component';

describe('AtencionFormComponent', () => {
  const opcion = { opcion_codigo: 'TORNIQUETE', opcion_seccion: 'G', opcion_grupo: 'HEMORRAGIA', opcion_etiqueta: 'Torniquete', opcion_exclusiva: null, opcion_tipo_valor: 'HORA', opcion_unidad: 'hora' };
  let api: jasmine.SpyObj<AphService>;
  let hoja: any;

  function crear(id: string, permisos: string[]) {
    api = jasmine.createSpyObj('AphService', ['getConfig', 'getAtencion', 'getPartes', 'getHojasDelParte', 'getDesdeParte', 'getLotes', 'guardar', 'accion', 'subir', 'getAccesos']);
    api.getConfig.and.returnValue(of({ opciones: [opcion], ambulancias: [{ fk_vehiculo_id: 7, vehiculo_nombre: 'A-7', ambulancia_estado: 'ACTIVO' }, { fk_vehiculo_id: 8, vehiculo_nombre: 'A-8', ambulancia_estado: 'ACTIVO' }], establecimientos: [], personal: [], productos: [], lesiones: {} } as any));
    api.getPartes.and.returnValue(of([]));
    api.getHojasDelParte.and.returnValue(of([]));
    api.getAtencion.and.callFake(() => of(hoja));
    api.getDesdeParte.and.returnValue(of({ fk_parte_id: 3, fk_vehiculo_id: 7, unidades: [{ fk_vehiculo_id: 7 }], personas: [], equipo: [] }));
    api.guardar.and.returnValue(of({ msg: '', id: 1 }));
    api.accion.and.returnValue(of({ msg: 'Hoja cerrada', id: 1, inventario: { estado: 'DESCONTADO', codigo: 'E1', msg: '' } }));
    TestBed.configureTestingModule({
      imports: [AtencionFormComponent],
      providers: [provideRouter([]), provideNoopAnimations(), { provide: AphService, useValue: api }, { provide: HojaRutaService, useValue: {} }, { provide: PdfService, useValue: {} }, { provide: AuthService, useValue: { tienePermiso: (c: string) => permisos.includes(c) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }), queryParamMap: convertToParamMap(id === 'nuevo' ? { parte: '3' } : {}) } } }],
    });
    const f = TestBed.createComponent(AtencionFormComponent);
    f.detectChanges();
    return f;
  }
  beforeEach(() => hoja = { atencion_id: 1, atencion_estado: 'BORRADOR', fk_parte_id: 3, fk_vehiculo_id: 7, puede_editar: true, marcas: [], pcr: { pcr_presenciado: false }, avisos: [], faltantes: ['el sexo'] });
  afterEach(() => Swal.close());

  it('nueva desde un parte: solo ofrece las ambulancias del parte', () => {
    const c = crear('nuevo', ['APH_ATENCION_REGISTRAR']).componentInstance;
    expect([c.a.fk_parte_id, c.a.fk_vehiculo_id, c.ambulancias.length]).toEqual([3, 7, 1]);
  });

  it('marca un casillero con dato y lo envía; las secciones sin datos van vacías', async () => {
    const f = crear('1', ['APH_ATENCION_REGISTRAR']);
    const caja = f.nativeElement.querySelector('#m_TORNIQUETE') as HTMLInputElement;
    caja.click();
    f.detectChanges();
    expect(f.componentInstance.a.marcas).toEqual({ TORNIQUETE: true });
    expect(f.nativeElement.querySelector('[aria-label="Torniquete: hora"]')).toBeTruthy();
    await f.componentInstance.guardar(false);
    const d = api.guardar.calls.mostRecent().args[0] as any;
    expect(d.marcas).toEqual({ TORNIQUETE: true });
    expect([d.pcr.pcr_presenciado, d.obstetricia]).toEqual([false, null]);
  });

  it('no cierra si falta algo', async () => {
    const f = crear('1', ['APH_ATENCION_REGISTRAR']);
    spyOn(Swal, 'fire').and.resolveTo({ isConfirmed: true } as any);
    await f.componentInstance.cerrar();
    expect(api.accion).not.toHaveBeenCalled();
    hoja = { ...hoja, faltantes: [] };
    await f.componentInstance.cerrar();
    expect(api.accion).toHaveBeenCalledWith(1, 'CERRAR');
  });

  it('cerrada: no se edita y solo la supervisión anota o anula', () => {
    hoja = { ...hoja, atencion_estado: 'CERRADA', puede_editar: false };
    const f = crear('1', ['APH_ATENCION_REGISTRAR']);
    f.detectChanges();
    expect(f.nativeElement.querySelector('fieldset').disabled).toBeTrue();
    expect(f.nativeElement.textContent).not.toContain('Guardar borrador');
    expect([f.componentInstance.puedeAnular, f.nativeElement.textContent.includes('Agregar nota')]).toEqual([false, false]);
  });
});
