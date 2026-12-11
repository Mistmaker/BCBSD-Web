import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective,
  RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { PdfService } from '../../../core/pdf.service';
import { FiltroGeneralPipe } from '../../../pipes/filtro-general.pipe';
import { OrdenTrabajoModel, textoUnidad } from '../../models/ordenes-trabajo.model';
import { OrdenesTrabajoService } from '../../services/ordenes-trabajo.service';

@Component({
  selector: 'app-ordenes-trabajo-lista',
  imports: [CommonModule, FormsModule, RouterLink, FiltroGeneralPipe, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, BadgeComponent, TableDirective, FormControlDirective, FormSelectDirective, SpinnerComponent],
  templateUrl: './ordenes-trabajo-lista.component.html',
  styles: [`.dato { font-size: .8rem; line-height: 1.45; white-space: nowrap; } .dato i { width: 1.1rem; text-align: center; color: var(--cui-secondary-color); }
            .dato .texto { white-space: normal; }`]
})
export class OrdenesTrabajoListaComponent implements OnInit {
  ordenes: OrdenTrabajoModel[] = [];
  anio = new Date().getFullYear();
  filtro = '';
  cargando = true;
  readonly textoUnidad = textoUnidad;
  readonly anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);

  constructor(public auth: AuthService, private servicio: OrdenesTrabajoService, private pdf: PdfService) { }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.servicio.getAll(this.anio).subscribe({
      next: (d) => { this.ordenes = d; this.cargando = false; },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudieron cargar las órdenes de trabajo. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  imprimir(o: OrdenTrabajoModel): void {
    this.pdf.abrir(this.servicio.urlPdf(o.orden_id));
  }

  /** Vencida: emitida y ya pasó la fecha "válido hasta" */
  vencida(o: OrdenTrabajoModel): boolean {
    const hoy = new Date();
    const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
    return o.orden_estado === 'EMITIDA' && o.orden_valido_hasta < fecha;
  }
}
