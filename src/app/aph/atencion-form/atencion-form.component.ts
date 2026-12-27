import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NgSelectComponent, NgLabelTemplateDirective, NgOptionTemplateDirective } from '@ng-select/ng-select';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { catchError, debounceTime, distinctUntilChanged, firstValueFrom, forkJoin, of, Subject, switchMap } from 'rxjs';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { errorIdentificacion } from '../../core/identificacion';
import { PdfService } from '../../core/pdf.service';
import { nombreProducto } from '../../inventario/models/inventario.model';
import { Cie10 } from '../../subjefatura/models/aph-hojaruta.model';
import { HojaRutaService } from '../../subjefatura/services/aph/hoja-ruta.service';
import { AphCamposComponent } from '../campos/campos.component';
import { AphFigurasComponent } from '../figuras/figuras.component';
import { AphMarcasComponent } from '../marcas/marcas.component';
import { Acceso, Ambulancia, Atencion, AtencionFila, CAMPOS, CatalogosAph, colorEstadoAph, Datos, datosPersona, estadoInventario, ParteAph, PersonaParte, prepararAtencion, ROLES_EQUIPO, SeccionOpcional, SECCIONES_OPCIONALES, totalesSignos } from '../models/atencion.model';
import { AphService } from '../services/aph.service';

/**
 * Transcripción de la hoja 002 firmada, en el orden del papel (secciones A a S). Un borrador puede guardarse incompleto; el API
 * responde qué falta y qué no cuadra. Al cerrar se descuentan los insumos y la hoja solo admite notas.
 */
@Component({
  selector: 'app-aph-atencion-form',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, NgLabelTemplateDirective, NgOptionTemplateDirective, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective,
    RowComponent, SpinnerComponent, TableDirective, AphCamposComponent, AphFigurasComponent, AphMarcasComponent],
  templateUrl: './atencion-form.component.html',
  styleUrl: './atencion-form.component.scss',
})
export class AtencionFormComponent implements OnInit {
  private readonly servicio = inject(AphService);
  private readonly rutas = inject(HojaRutaService);
  private readonly pdf = inject(PdfService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);

  a = new Atencion();
  cat: CatalogosAph = { opciones: [], ambulancias: [], establecimientos: [], personal: [], productos: [], lesiones: {} };
  // Listas de los ng-select: campos fijos, no getters
  partes: ParteAph[] = [];
  ambulancias: Ambulancia[] = [];
  personas: (PersonaParte & { etiqueta: string })[] = [];
  otrasHojas: AtencionFila[] = [];
  cie10: Cie10[] = [];
  accesos: Acceso[] | null = null;
  readonly buscarCie$ = new Subject<string>();
  readonly buscarParte$ = new Subject<string>();
  readonly mismoCie = (x: Cie10, y: Cie10): boolean => x?.cie_id === y?.cie_id;
  readonly C = CAMPOS;
  readonly roles = ROLES_EQUIPO;
  readonly secciones = [...'ABCDEFGHIJKLMNOPRS'];
  readonly color = colorEstadoAph;
  readonly totales = totalesSignos;
  readonly solo = { standalone: true };
  abiertas: Record<SeccionOpcional, boolean> = { obstetricia: false, pcr: false, estabilizacion: false, pertenencias: false, acompanante: false };
  cargando = true;
  ocupado = false;
  noEncontrada = false;

  get editable(): boolean { return !this.a.atencion_id ? this.auth.tienePermiso('APH_ATENCION_REGISTRAR') : this.a['puede_editar'] === true; }
  get supervisa(): boolean { return this.auth.tienePermiso('APH_ATENCION_SUPERVISAR'); }
  get puedeAnular(): boolean { return !!this.a.atencion_id && (this.a.atencion_estado === 'BORRADOR' ? this.editable : this.a.atencion_estado === 'CERRADA' && this.supervisa); }
  get errorDocumento(): string | null {
    const t = this.a['paciente_tipo_documento'], n = this.a['paciente_documento'];
    if (!n) return null;
    if (t === 'SIN IDENTIFICACION') return 'Sin identificación no lleva número; si el del papel no es válido, escríbalo en la aclaración de transcripción';
    return t === 'CEDULA' || t === 'PASAPORTE' ? errorIdentificacion(n, { tipo: t }) : null;
  }
  get inventario(): ReturnType<typeof estadoInventario> {
    return estadoInventario({ atencion_estado: this.a.atencion_estado, inventario_estado: this.a['inventario_estado'], inventario_codigo: this.a['inventario_codigo'], tiene_insumos: this.a.insumos.some(i => i['fk_producto_id']) });
  }
  get puedeDescontar(): boolean { return this.inventario?.texto === 'Sin descontar' && (this.supervisa || this.auth.tienePermiso('APH_ATENCION_REGISTRAR')); }

  ngOnInit(): void {
    this.buscarCie$.pipe(debounceTime(300), distinctUntilChanged(), switchMap(t => (t ?? '').trim().length < 3 ? of([]) : this.rutas.getCie10(t.trim()).pipe(catchError(() => of([])))), takeUntilDestroyed(this.destroyRef))
      .subscribe(d => this.cie10 = d);
    this.buscarParte$.pipe(debounceTime(300), distinctUntilChanged(), switchMap(t => this.servicio.getPartes((t ?? '').trim()).pipe(catchError(() => of([])))), takeUntilDestroyed(this.destroyRef)).subscribe(d => this.ponerPartes(d));
    const p = this.route.snapshot.paramMap.get('id');
    const id = p && p !== 'nuevo' ? Number(p) : null;
    forkJoin({ cat: this.servicio.getConfig(), hoja: id ? this.servicio.getAtencion(id) : of(null), partes: id ? of([]) : this.servicio.getPartes() }).subscribe({
      next: ({ cat, hoja, partes }) => {
        cat.personal.forEach(x => x.etiqueta = `${x.persona_apellidos} ${x.persona_nombres}`);
        cat.productos.forEach(x => x.etiqueta = `${x.producto_codigo} · ${nombreProducto(x as any)}`);
        this.cat = cat;
        this.ponerPartes(partes);
        const parte = Number(this.route.snapshot.queryParamMap.get('parte'));
        if (hoja) this.mostrar(hoja); else if (parte) this.elegirParte(parte);
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; this.noEncontrada = true; this.aviso(e, 'No se pudo cargar la hoja'); },
    });
  }

  private ponerPartes(d: ParteAph[]): void {
    this.partes = d.map(p => ({ ...p, etiqueta: `${p.parte_numero} · ${p.parte_fecha} · ${p.parte_direccion ?? ''}${p.hojas ? ` · ${p.hojas} hoja(s) 002` : ''}` }));
  }

  private mostrar(hoja: Datos): void {
    this.a = prepararAtencion(hoja);
    for (const s of SECCIONES_OPCIONALES) {
      this.abiertas[s] = !!this.a[s];
      this.a[s] ??= {};
    }
    if (this.a.atencion_estado === 'BORRADOR') {
      this.ambulancias = this.cat.ambulancias.filter(x => x.ambulancia_estado === 'ACTIVO' || x.fk_vehiculo_id === this.a.fk_vehiculo_id);
      if (this.editable) this.a.insumos.forEach(i => this.cargarLotes(i));
    } else {
      this.ambulancias = this.cat.ambulancias;
    }
    this.servicio.getHojasDelParte(this.a.fk_parte_id!).subscribe({ next: (d) => this.otrasHojas = d.filter(h => h.atencion_id !== this.a.atencion_id && h.atencion_estado !== 'ANULADA') });
  }

  /** Hoja nueva: propone lo que el parte ya tiene */
  elegirParte(id: number | null): void {
    if (!id) { this.a = new Atencion(); this.personas = []; return; }
    this.servicio.getDesdeParte(id).subscribe({
      next: (d) => {
        const { personas, unidades, ...hoja } = d as any;
        this.mostrar(hoja);
        const suyas = new Set(unidades.map((u: Datos) => u['fk_vehiculo_id']));
        this.ambulancias = this.cat.ambulancias.filter(x => suyas.has(x.fk_vehiculo_id));
        this.a['unidades'] = unidades;
        this.personas = personas.map((p: PersonaParte) => ({ ...p, etiqueta: [p.nombre, p.documento, p.edad === null ? null : `${p.edad} años`].filter(Boolean).join(' · ') }));
      },
      error: (e) => { this.a.fk_parte_id = null; this.aviso(e, 'No se pudo usar el parte'); },
    });
  }
  /** Cada ambulancia tiene sus tiempos y kilometraje en el parte */
  elegirAmbulancia(id: number | null): void {
    const u = (this.a['unidades'] ?? []).find((x: Datos) => x['fk_vehiculo_id'] === id);
    if (u) for (const [k, v] of Object.entries(u)) if (v !== null) this.a[k] = v;
    this.a.insumos.forEach(i => { i['fk_lote_id'] = null; this.cargarLotes(i); });
  }
  usarPersona(p: PersonaParte | null): void { if (p) Object.assign(this.a, datosPersona(p)); }

  elegirPersonal(rol: string, id: number | null): void {
    const p = this.cat.personal.find(x => x.personal_id === id);
    this.a.equipo[rol] = p ? { fk_personal_id: id, equipo_apellidos: p.persona_apellidos, equipo_nombres: p.persona_nombres } : {};
  }
  elegirProducto(i: Datos): void {
    const p = this.cat.productos.find(x => x.producto_id === i['fk_producto_id']);
    i['fk_lote_id'] = null;
    i['insumo_nombre'] = p ? nombreProducto(p as any) : null;
    i['insumo_presentacion'] = p?.producto_presentacion ?? null;
    this.cargarLotes(i);
  }
  private cargarLotes(i: Datos): void {
    i['lotes'] = [];
    const p = this.cat.productos.find(x => x.producto_id === i['fk_producto_id']);
    if (p?.producto_controla_lote && this.a.fk_vehiculo_id) this.servicio.getLotes(p.producto_id, this.a.fk_vehiculo_id).subscribe({ next: (d) => i['lotes'] = d });
  }

  /** Guarda el borrador. Devuelve si se pudo. */
  async guardar(avisar = true): Promise<boolean> {
    if (this.ocupado) return false;
    this.ocupado = true;
    const nueva = !this.a.atencion_id;
    const datos = { ...this.a };
    for (const s of SECCIONES_OPCIONALES) if (!this.abiertas[s]) datos[s] = null;
    try {
      const r = await firstValueFrom(this.servicio.guardar(datos as Atencion));
      this.a.atencion_id = r.id;
      if (nueva) await this.router.navigate(['../', r.id], { relativeTo: this.route, replaceUrl: true });
      this.mostrar(await firstValueFrom(this.servicio.getAtencion(r.id)));
      if (avisar) Swal.fire({ toast: true, position: 'top-end', timer: 2500, showConfirmButton: false, icon: 'success', title: 'Borrador guardado' });
      return true;
    } catch (e) {
      this.aviso(e, 'No se pudo guardar');
      return false;
    } finally {
      this.ocupado = false;
    }
  }

  async subir(input: HTMLInputElement): Promise<void> {
    const archivo = input.files?.[0];
    input.value = '';
    if (!archivo || !(await this.guardar(false))) return;
    await this.ejecutar(() => firstValueFrom(this.servicio.subir(this.a.atencion_id!, archivo)));
  }

  async cerrar(): Promise<void> {
    if (!(await this.guardar(false))) return;
    if (this.a.faltantes.length) { Swal.fire('Aún no se puede cerrar', 'Falta: ' + this.a.faltantes.join('; ') + '.', 'warning'); return; }
    const r = await Swal.fire({ title: '¿Cerrar la hoja 002?', text: 'Se descontarán los insumos de la bodega de la ambulancia. Después solo se podrán agregar notas.', icon: 'question', showCancelButton: true, confirmButtonText: 'Cerrar hoja', cancelButtonText: 'Seguir revisando' });
    if (r.isConfirmed) await this.ejecutar(() => firstValueFrom(this.servicio.accion(this.a.atencion_id!, 'CERRAR')));
  }
  descontar(): Promise<void> { return this.ejecutar(() => firstValueFrom(this.servicio.accion(this.a.atencion_id!, 'DESCONTAR'))); }
  async conTexto(accion: 'NOTA' | 'ANULAR'): Promise<void> {
    const nota = accion === 'NOTA';
    const r = await Swal.fire({ title: nota ? 'Agregar nota aclaratoria' : 'Anular la hoja 002', text: nota || !this.inventario ? '' : 'Los insumos descontados vuelven a la bodega de la ambulancia.', input: 'textarea', inputLabel: nota ? 'Nota' : 'Motivo', showCancelButton: true,
      confirmButtonText: nota ? 'Agregar' : 'Anular', cancelButtonText: 'Cancelar', inputValidator: (v) => v.trim() ? null : 'Escriba el texto' });
    if (r.isConfirmed) await this.ejecutar(() => firstValueFrom(this.servicio.accion(this.a.atencion_id!, accion, r.value)));
  }
  private async ejecutar(f: () => Promise<{ msg: string; inventario?: { estado: string } }>): Promise<void> {
    if (this.ocupado) return;
    this.ocupado = true;
    try {
      const r = await f();
      this.mostrar(await firstValueFrom(this.servicio.getAtencion(this.a.atencion_id!)));
      Swal.fire('Listo', r.msg, ['PENDIENTE', 'SIN BODEGA'].includes(r.inventario?.estado ?? '') ? 'warning' : 'success');
    } catch (e) {
      this.aviso(e, 'No se pudo completar la acción');
    } finally {
      this.ocupado = false;
    }
  }

  verAccesos(): void { this.servicio.getAccesos(this.a.atencion_id!).subscribe({ next: (d) => this.accesos = d, error: (e) => this.aviso(e, 'No se pudo consultar') }); }
  imprimir(): void { this.pdf.abrir(this.servicio.urlHoja(this.a.atencion_id!)); }
  verEscaneado(): void { this.pdf.abrir(this.servicio.urlEscaneado(this.a.atencion_id!)); }
  ir(letra: string): void { document.getElementById('sec' + letra)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  private aviso(e: any, texto: string): void { Swal.fire('Atención', e?.error?.msg ?? e?.error?.error ?? texto, 'warning'); }
}
