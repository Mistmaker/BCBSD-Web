import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, RowComponent,
  SpinnerComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';

import { AuthService } from '../../../auth/auth.service';
import { BANDEJAS, Bandeja, Contadores, DocumentoFila, estadoDocumento, textoAccionRecorrido } from '../../models/documental.model';
import { DocumentalService } from '../../services/documental.service';

/** Panel de gestión documental: bandejas del usuario (recibidos, por revisar, por firmar, borradores, enviados, archivados). */
@Component({
  selector: 'app-documental-bandeja',
  imports: [CommonModule, FormsModule, RouterLink, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent, ButtonDirective,
    BadgeComponent, TableDirective, FormControlDirective, SpinnerComponent],
  templateUrl: './bandeja.component.html',
  styles: [`.bandeja-item { cursor: pointer; } .no-leido td { font-weight: 600; } .fila { cursor: pointer; }`]
})
export class BandejaComponent implements OnInit {
  readonly bandejas = BANDEJAS;
  readonly estado = estadoDocumento;
  readonly textoAccion = textoAccionRecorrido;
  bandeja: Bandeja = 'recibidos';
  documentos: DocumentoFila[] = [];
  contadores: Contadores | null = null;
  buscar = '';
  cargando = true;

  constructor(public auth: AuthService, private servicio: DocumentalService, private route: ActivatedRoute, private router: Router) { }

  ngOnInit(): void {
    const b = this.route.snapshot.queryParamMap.get('b') as Bandeja | null;
    if (b && BANDEJAS.some(x => x.clave === b)) {
      this.bandeja = b;
    }
    this.cargar();
  }

  get titulo(): string {
    return BANDEJAS.find(b => b.clave === this.bandeja)?.texto ?? '';
  }

  elegir(b: Bandeja): void {
    this.bandeja = b;
    this.router.navigate([], { queryParams: { b }, replaceUrl: true });
    this.cargar();
  }

  cargar(): void {
    this.cargando = true;
    this.servicio.getBandeja(this.bandeja, this.buscar.trim() || undefined).subscribe({
      next: (r) => { this.documentos = r.documentos; this.contadores = r.contadores; this.cargando = false; },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar la bandeja. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  abrir(d: DocumentoFila): void {
    this.router.navigate(d.documento_estado === 'BORRADOR' ? ['/documental/redactar', d.documento_id] : ['/documental/documento', d.documento_id]);
  }
}
