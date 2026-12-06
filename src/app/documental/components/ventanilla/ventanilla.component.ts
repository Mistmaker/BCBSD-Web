import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormCheckComponent,
  FormCheckInputDirective, FormCheckLabelDirective, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, SpinnerComponent,
  TableDirective } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import { ahoraParaInput, CatalogosDocumental, erroresVentanilla, estadoDocumento, RegistroVentanilla, VentanillaGuardar } from '../../models/documental.model';
import { DocumentalService } from '../../services/documental.service';

/** Ventanilla: registro de la correspondencia que ingresa (Reglamento de Archivo, art. 26) y su ubicación actual. */
@Component({
  selector: 'app-documental-ventanilla',
  imports: [CommonModule, FormsModule, NgSelectComponent, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, BadgeComponent, AlertComponent, TableDirective, FormControlDirective, FormLabelDirective, FormSelectDirective, FormCheckComponent,
    FormCheckInputDirective, FormCheckLabelDirective, SpinnerComponent],
  templateUrl: './ventanilla.component.html'
})
export class VentanillaComponent implements OnInit {
  readonly estado = estadoDocumento;
  readonly anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  registros: RegistroVentanilla[] = [];
  catalogos: CatalogosDocumental | null = null;
  anio = new Date().getFullYear();
  buscar = '';
  cargando = true;
  mostrarFormulario = false;
  datos: VentanillaGuardar = this.vacio();
  archivo: File | null = null;
  validado = false;
  errores: string[] = [];
  guardando = false;

  constructor(public auth: AuthService, private servicio: DocumentalService, private pdf: PdfService, private router: Router) { }

  ngOnInit(): void {
    this.cargar();
    if (this.auth.tienePermiso('DOC_VENTANILLA_REGISTRAR')) {
      this.servicio.getCatalogos().subscribe({
        next: (c) => { this.catalogos = c; this.datos.destino_direccion_id = c.ventanilla_direccion_id; },
        error: (e) => Swal.fire('Error', 'No se pudieron cargar las unidades. ' + (e.error?.msg ?? e.message), 'error')
      });
    }
  }

  private vacio(): VentanillaGuardar {
    return { documento_remitente: '', documento_remitente_cargo: '', documento_remitente_entidad: '', documento_fecha: '', documento_numero_externo: '',
             documento_fecha_recepcion: ahoraParaInput(), documento_asunto: '', documento_anexos: '', documento_fojas: null,
             documento_remitente_direccion: '', documento_remitente_correo: '', documento_reservado: false, fk_tipo_id: null,
             destino_direccion_id: this.catalogos?.ventanilla_direccion_id ?? null, destino_usuario_id: null };
  }

  cargar(): void {
    this.cargando = true;
    this.servicio.getVentanilla(this.anio, this.buscar.trim() || undefined).subscribe({
      next: (r) => { this.registros = r; this.cargando = false; },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar la ventanilla. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  archivoElegido(ev: Event): void {
    this.archivo = (ev.target as HTMLInputElement).files?.[0] ?? null;
  }

  ver(r: RegistroVentanilla): void {
    this.router.navigate(['/documental/documento', r.documento_id]);
  }

  escaneado(r: RegistroVentanilla): void {
    this.pdf.abrir(this.servicio.urlPdf(r.documento_id, true));
  }

  registrar(): void {
    this.validado = true;
    this.errores = erroresVentanilla(this.datos, !!this.archivo);
    if (this.errores.length) {
      return;
    }
    this.guardando = true;
    this.servicio.registrarVentanilla(this.datos, this.archivo).subscribe({
      next: (r) => {
        this.guardando = false;
        Swal.fire({ icon: 'success', title: r.documento_registro_numero, text: r.msg });
        this.datos = this.vacio();
        this.archivo = null;
        this.validado = false;
        this.mostrarFormulario = false;
        this.anio = new Date().getFullYear();
        this.cargar();
      },
      error: (e) => { this.guardando = false; Swal.fire('No se pudo registrar', e.error?.msg ?? e.message, 'error'); }
    });
  }
}
