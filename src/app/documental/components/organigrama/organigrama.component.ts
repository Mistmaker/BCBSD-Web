import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective,
  FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import { forkJoin } from 'rxjs';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { arbolOrganigrama, NodoOrganigrama, superioresPosibles, UnidadDocumental, UsuarioDocumental } from '../../models/documental.model';
import { DocumentalService } from '../../services/documental.service';

/** Organigrama: jerarquía de unidades, siglas para la numeración y titular que recibe y firma. */
@Component({
  selector: 'app-documental-organigrama',
  imports: [CommonModule, FormsModule, NgSelectComponent, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent, ButtonDirective,
    BadgeComponent, AlertComponent, TableDirective, FormControlDirective, FormLabelDirective, FormSelectDirective, SpinnerComponent],
  templateUrl: './organigrama.component.html'
})
export class OrganigramaComponent implements OnInit {
  unidades: UnidadDocumental[] = [];
  arbol: NodoOrganigrama[] = [];
  usuarios: UsuarioDocumental[] = [];
  cargando = true;
  editando: Partial<UnidadDocumental> | null = null;
  guardando = false;

  constructor(public auth: AuthService, private servicio: DocumentalService) { }

  get puedeConfigurar(): boolean { return this.auth.tienePermiso('DOC_CONFIGURAR'); }

  get sinSiglas(): number { return this.unidades.filter(u => u.direccion_estado !== 'INACTIVO' && !u.direccion_siglas).length; }
  get sinTitular(): number { return this.unidades.filter(u => u.direccion_estado !== 'INACTIVO' && !u.titular_usuario_id).length; }

  /** Lista guardada: un arreglo nuevo en cada detección de cambios hace que ng-select pierda el clic sobre la opción */
  private superioresMemo: { unidades: UnidadDocumental[]; id: number | null; valor: UnidadDocumental[] } | null = null;
  get superiores(): UnidadDocumental[] {
    const id = this.editando?.direccion_id ?? null;
    if (this.superioresMemo?.unidades !== this.unidades || this.superioresMemo.id !== id) {
      this.superioresMemo = { unidades: this.unidades, id, valor: superioresPosibles(this.unidades, id) };
    }
    return this.superioresMemo.valor;
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    forkJoin({ org: this.servicio.getOrganigrama(), cat: this.servicio.getCatalogos() }).subscribe({
      next: ({ org, cat }) => {
        this.unidades = org;
        this.arbol = arbolOrganigrama(org);
        this.usuarios = cat.usuarios;
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar el organigrama. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  nueva(): void {
    this.editando = { direccion_nombre: '', direccion_codigo: '', direccion_siglas: '', direccion_tipo: 'DIRECCION', direccion_estado: 'ACTIVO',
                      fk_direccion_id: null, fk_usuario_titular: null };
  }

  editar(u: UnidadDocumental): void {
    this.editando = { ...u };
  }

  guardar(): void {
    const u = this.editando;
    if (!u?.direccion_nombre?.trim()) {
      Swal.fire('Revise los datos', 'Escriba el nombre de la unidad', 'warning');
      return;
    }
    if (u.direccion_siglas && !/^[A-Za-z][A-Za-z0-9]{0,9}$/.test(u.direccion_siglas.trim())) {
      Swal.fire('Revise los datos', 'Las siglas deben tener de 1 a 10 letras o números, sin espacios ni guiones (p. ej. DA, DPCE)', 'warning');
      return;
    }
    this.guardando = true;
    this.servicio.guardarUnidad({ ...u, direccion_siglas: u.direccion_siglas?.trim().toUpperCase() || null }).subscribe({
      next: (r) => { this.guardando = false; this.editando = null; Swal.fire({ icon: 'success', title: r.msg, timer: 1500, showConfirmButton: false }); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('No se pudo guardar', e.error?.msg ?? e.message, 'error'); }
    });
  }
}
