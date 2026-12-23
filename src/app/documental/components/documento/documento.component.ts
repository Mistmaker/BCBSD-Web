import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective,
  FormLabelDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { NgSelectComponent } from '@ng-select/ng-select';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import { ACCIONES, AccionDocumento, DocumentoDetalle, estadoDocumento, textoAccionRecorrido, UsuarioDocumental } from '../../models/documental.model';
import { DocumentalService } from '../../services/documental.service';
import { colorPrimarioActual } from '../../../core/marca';

/** Documento: datos, destinatarios, hoja de ruta y acciones que el API permite al usuario. */
@Component({
  selector: 'app-documental-documento',
  imports: [CommonModule, FormsModule, RouterLink, NgSelectComponent, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, BadgeComponent, AlertComponent, TableDirective, FormControlDirective, FormLabelDirective, SpinnerComponent],
  templateUrl: './documento.component.html',
  styles: [`.contenido { white-space: pre-wrap; } .datos th { width: 10rem; font-weight: 600; }`]
})
export class DocumentoComponent implements OnInit {
  readonly acciones = ACCIONES;
  readonly estado = estadoDocumento;
  readonly textoAccion = textoAccionRecorrido;
  detalle: DocumentoDetalle | null = null;
  usuarios: UsuarioDocumental[] = [];
  cargando = true;
  enviando = false;
  /** Acción en curso que pide usuario o comentario */
  accionActual: AccionDocumento | null = null;
  usuarioDestino: number | null = null;
  comentario = '';

  constructor(public auth: AuthService, private servicio: DocumentalService, private pdf: PdfService, private route: ActivatedRoute,
              private router: Router) { }

  ngOnInit(): void {
    this.servicio.getCatalogos().subscribe({ next: (c) => this.usuarios = c.usuarios, error: () => this.usuarios = [] });
    this.cargar();
  }

  get id(): number {
    return Number(this.route.snapshot.paramMap.get('id'));
  }

  get botones(): AccionDocumento[] {
    return this.detalle?.acciones ?? [];
  }

  /** Lista guardada: un arreglo nuevo en cada detección de cambios hace que ng-select pierda el clic sobre la opción */
  private destinoMemo: { usuarios: UsuarioDocumental[]; valor: UsuarioDocumental[] } | null = null;
  get usuariosDestino(): UsuarioDocumental[] {
    if (this.destinoMemo?.usuarios !== this.usuarios) {
      const yo = this.auth.getUsuarioId();
      this.destinoMemo = { usuarios: this.usuarios, valor: this.usuarios.filter(u => u.usuario_id !== yo) };
    }
    return this.destinoMemo.valor;
  }

  cargar(): void {
    this.cargando = true;
    this.servicio.getDocumento(this.id).subscribe({
      next: (d) => { this.detalle = d; this.cargando = false; },
      error: (e) => {
        this.cargando = false;
        Swal.fire('No disponible', e.error?.msg ?? e.error?.error ?? 'No se pudo cargar el documento', 'warning');
        this.router.navigate(['/documental/bandeja']);
      }
    });
  }

  verPdf(escaneado = false): void {
    this.pdf.abrir(this.servicio.urlPdf(this.id, escaneado));
  }

  elegir(a: AccionDocumento): void {
    if (a === 'editar') {
      this.router.navigate(['/documental/redactar', this.id]);
      return;
    }
    if (a === 'responder') {
      this.router.navigate(['/documental/redactar/nuevo'], { queryParams: { respuesta: this.id } });
      return;
    }
    const def = ACCIONES[a];
    if (def.usuario || def.comentario) {
      this.accionActual = a;
      this.usuarioDestino = null;
      this.comentario = '';
      return;
    }
    this.confirmarYEjecutar(a);
  }

  cancelar(): void {
    this.accionActual = null;
  }

  get faltaDato(): boolean {
    const a = this.accionActual;
    return !a || (!!ACCIONES[a].usuario && !this.usuarioDestino) || (ACCIONES[a].comentario === 'obligatorio' && !this.comentario.trim());
  }

  confirmarAccion(): void {
    if (this.accionActual && !this.faltaDato) {
      this.confirmarYEjecutar(this.accionActual);
    }
  }

  private confirmarYEjecutar(a: AccionDocumento): void {
    const def = ACCIONES[a];
    const ejecutar = () => {
      this.enviando = true;
      this.servicio.accion(this.id, a, { usuario_destino_id: this.usuarioDestino, comentario: this.comentario.trim() || null }).subscribe({
        next: (r) => {
          this.enviando = false;
          this.accionActual = null;
          Swal.fire({ icon: 'success', title: r.msg, timer: 2500, showConfirmButton: !!r.documento_numero });
          // Lo que sale de mi bandeja vuelve a la bandeja; lo demás se recarga
          if (['reasignar', 'archivar', 'descartar'].includes(a)) {
            this.router.navigate(['/documental/bandeja']);
          } else {
            this.cargar();
          }
        },
        error: (e) => { this.enviando = false; Swal.fire('No se pudo completar', e.error?.msg ?? e.message, 'error'); }
      });
    };
    if (!def.confirmar) {
      ejecutar();
      return;
    }
    Swal.fire({ title: def.texto, text: def.confirmar, icon: 'question', showCancelButton: true, confirmButtonText: def.texto, cancelButtonText: 'Cancelar',
                confirmButtonColor: a === 'anular' || a === 'descartar' ? colorPrimarioActual() : undefined })
      .then(x => { if (x.isConfirmed) { ejecutar(); } });
  }
}
