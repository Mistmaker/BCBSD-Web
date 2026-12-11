import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective,
  FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import { forkJoin, of } from 'rxjs';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import {
  BorradorGuardar, borradorParaGuardar, CatalogosDocumental, Destinatario, destinatarioVacio, DocumentoDetalle, erroresBorrador, numeroDocumento
} from '../../models/documental.model';
import { DocumentalService } from '../../services/documental.service';

type ModoDestinatario = 'unidad' | 'usuario' | 'externo';

/** Redacción de memorandos, oficios, informes, resoluciones y órdenes generales (borrador; el número se asigna al emitir). */
@Component({
  selector: 'app-documental-redactar',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, AlertComponent, TableDirective, FormControlDirective, FormLabelDirective, FormSelectDirective, SpinnerComponent],
  templateUrl: './redactar.component.html',
  styles: [`.col-tipo { width: 110px; } .col-modo { width: 140px; } .col-accion { width: 44px; } textarea.contenido { font-family: inherit; }`]
})
export class RedactarComponent implements OnInit {
  catalogos: CatalogosDocumental | null = null;
  datos: BorradorGuardar = this.vacio();
  modos: ModoDestinatario[] = ['unidad'];
  respuestaA: DocumentoDetalle | null = null;
  cargando = true;
  guardando = false;
  validado = false;
  errores: string[] = [];

  constructor(public auth: AuthService, private servicio: DocumentalService, private pdf: PdfService, private route: ActivatedRoute,
              private router: Router) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const documentoId = id && id !== 'nuevo' ? Number(id) : null;
    const respuesta = Number(this.route.snapshot.queryParamMap.get('respuesta')) || null;
    forkJoin({
      catalogos: this.servicio.getCatalogos(),
      documento: documentoId ? this.servicio.getDocumento(documentoId) : of(null),
      original: respuesta ? this.servicio.getDocumento(respuesta) : of(null),
    }).subscribe({
      next: ({ catalogos, documento, original }) => {
        this.catalogos = catalogos;
        if (documento) {
          this.cargarDocumento(documento);
        } else {
          this.datos.fk_direccion_id = catalogos.yo?.direccion_id ?? null;
          this.unidadCambio();
          if (original) {
            this.prepararRespuesta(original);
          }
        }
        this.cargando = false;
      },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar la información. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  private vacio(): BorradorGuardar {
    return { fk_tipo_id: null, fk_direccion_id: null, documento_asunto: '', documento_contenido: '', fk_usuario_firmante: null,
             fk_documento_respuesta_id: null, documento_anexos: '', destinatarios: [destinatarioVacio()] };
  }

  private modoDe(d: Destinatario): ModoDestinatario {
    return d.fk_direccion_id ? 'unidad' : d.fk_usuario_id ? 'usuario' : (d.destinatario_nombre || d.destinatario_entidad) ? 'externo' : 'unidad';
  }

  private cargarDocumento(d: DocumentoDetalle): void {
    const doc = d.documento;
    if (doc.documento_estado !== 'BORRADOR' || !d.acciones.includes('editar')) {
      this.router.navigate(['/documental/documento', doc.documento_id]);
      return;
    }
    this.datos = {
      documento_id: doc.documento_id, fk_tipo_id: doc.fk_tipo_id, fk_direccion_id: doc.fk_direccion_id, documento_asunto: doc.documento_asunto,
      documento_contenido: doc.documento_contenido ?? '', fk_usuario_firmante: doc.fk_usuario_firmante, fk_documento_respuesta_id: doc.fk_documento_respuesta_id,
      documento_anexos: doc.documento_anexos ?? '',
      destinatarios: d.destinatarios.length ? d.destinatarios.map(x => ({ ...x })) : [destinatarioVacio()],
    };
    this.modos = this.datos.destinatarios.map(x => this.modoDe(x));
    const observacion = [...d.recorrido].reverse().find(r => r.recorrido_accion === 'DEVUELTO');
    if (observacion) {
      Swal.fire({ icon: 'info', title: 'Devuelto con observaciones', text: `${observacion.origen_nombre}: ${observacion.recorrido_comentario}` });
    }
  }

  private prepararRespuesta(o: DocumentoDetalle): void {
    const doc = o.documento;
    this.respuestaA = o;
    this.datos.fk_documento_respuesta_id = doc.documento_id;
    this.datos.documento_asunto = doc.documento_asunto.startsWith('RE:') ? doc.documento_asunto : `RE: ${doc.documento_asunto}`;
    this.datos.destinatarios = [doc.documento_origen === 'EXTERNO'
      ? { ...destinatarioVacio(), destinatario_nombre: doc.documento_remitente, destinatario_cargo: doc.documento_remitente_cargo,
          destinatario_entidad: doc.documento_remitente_entidad }
      : { ...destinatarioVacio(), fk_direccion_id: doc.fk_direccion_id }];
    // Oficio para responder a un externo; memorando a una unidad interna
    const tipo = this.catalogos?.tipos.find(t => t.tipo_externo === (doc.documento_origen === 'EXTERNO') && !t.tipo_iniciales_firmante);
    this.datos.fk_tipo_id = tipo?.tipo_id ?? null;
    this.modos = this.datos.destinatarios.map(x => this.modoDe(x));
  }

  get tipo() {
    return this.catalogos?.tipos.find(t => t.tipo_id === this.datos.fk_tipo_id) ?? null;
  }

  get unidad() {
    return this.catalogos?.unidades.find(u => u.direccion_id === this.datos.fk_direccion_id) ?? null;
  }

  /** Vista previa del formato del número (la serie real se asigna al emitir) */
  get formatoNumero(): string {
    const t = this.tipo;
    const u = this.unidad;
    if (!t || !u?.direccion_siglas || !this.catalogos) {
      return '';
    }
    const anio = new Date().getFullYear();
    const digitos = this.catalogos.digitos;
    return numeroDocumento(this.catalogos.siglas_institucion, u.direccion_siglas, anio, 1, digitos, t.tipo_sufijo, t.tipo_iniciales_firmante ? 'INICIALES' : null)
      .replace(`-${anio}-${'1'.padStart(digitos, '0')}-`, `-${anio}-${'#'.repeat(digitos)}-`);
  }

  /** Al cambiar de unidad, firma su titular (se puede cambiar) */
  unidadCambio(): void {
    const titular = this.unidad?.titular_usuario_id ?? null;
    if (titular) {
      this.datos.fk_usuario_firmante = titular;
    }
  }

  agregar(tipo: 'PARA' | 'COPIA'): void {
    this.datos.destinatarios.push(destinatarioVacio(tipo));
    this.modos.push('unidad');
  }

  quitar(i: number): void {
    this.datos.destinatarios.splice(i, 1);
    this.modos.splice(i, 1);
    if (!this.datos.destinatarios.length) {
      this.agregar('PARA');
    }
  }

  modoCambio(i: number): void {
    const d = this.datos.destinatarios[i];
    this.datos.destinatarios[i] = { ...destinatarioVacio(d.destinatario_tipo) };
  }

  guardar(despues: 'documento' | 'pdf' | 'quedarse' = 'documento'): void {
    this.validado = true;
    this.errores = erroresBorrador(this.datos);
    if (this.errores.length) {
      return;
    }
    this.guardando = true;
    this.servicio.guardarBorrador(borradorParaGuardar(this.datos)).subscribe({
      next: (r) => {
        this.guardando = false;
        const id = r.id ?? this.datos.documento_id!;
        this.datos.documento_id = id;
        if (despues === 'pdf') {
          this.pdf.abrir(this.servicio.urlPdf(id));
          this.router.navigate(['/documental/redactar', id], { replaceUrl: true });
        } else if (despues === 'documento') {
          this.router.navigate(['/documental/documento', id]);
        } else {
          Swal.fire({ icon: 'success', title: r.msg, timer: 1500, showConfirmButton: false });
          this.router.navigate(['/documental/redactar', id], { replaceUrl: true });
        }
      },
      error: (e) => { this.guardando = false; Swal.fire('No se pudo guardar', e.error?.msg ?? e.message, 'error'); }
    });
  }
}
