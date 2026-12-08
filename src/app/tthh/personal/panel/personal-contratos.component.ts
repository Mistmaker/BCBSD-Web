import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective,
  RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';

import { FiltroGeneralPipe } from '../../../pipes/filtro-general.pipe';
import { colorSituacion, FiltroPanel, filtrarPanel, PersonalContratoFila } from '../../models/historial-personal.model';
import { HistorialPersonalService } from '../../services/historial-personal.service';

/**
 * Talento Humano > Panel (/tthh/personal, TTHH_PERSONAL): situación del contrato de cada funcionario y acceso a su historial
 * de contratos y cambios de puesto. La situación es informativa: quien está EN FUNCIONES sigue en los selects aunque su
 * contrato figure vencido (en el sistema anterior la fecha de salida era el fin del contrato y no se actualizaba al renovar).
 */
@Component({
  selector: 'app-personal-contratos',
  imports: [CommonModule, FormsModule, RouterLink, FiltroGeneralPipe, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent,
    ButtonDirective, BadgeComponent, TableDirective, FormControlDirective, FormSelectDirective, SpinnerComponent],
  templateUrl: './personal-contratos.component.html'
})
export class PersonalContratosComponent implements OnInit {
  filas: PersonalContratoFila[] = [];
  filtro: FiltroPanel = 'EN FUNCIONES';
  texto = '';
  cargando = true;
  readonly colorSituacion = colorSituacion;
  /** Indicadores del panel: cada uno filtra la tabla */
  readonly avisos: { filtro: FiltroPanel; titulo: string; color: string; icono: string }[] = [
    { filtro: 'VENCIDO', titulo: 'Contrato vencido', color: 'danger', icono: 'fa-circle-xmark' },
    { filtro: 'POR VENCER', titulo: 'Por vencer', color: 'warning', icono: 'fa-clock' },
    { filtro: 'SIN CONTRATO', titulo: 'Sin contrato registrado', color: 'danger', icono: 'fa-file-circle-question' },
    { filtro: 'SIN PDF', titulo: 'Contrato sin PDF', color: 'secondary', icono: 'fa-file-pdf' },
  ];

  constructor(private servicio: HistorialPersonalService) { }

  ngOnInit(): void {
    this.servicio.getPanel().subscribe({
      next: (d) => { this.filas = d; this.cargando = false; },
      error: (e) => { this.cargando = false; Swal.fire('Error', 'No se pudo cargar el personal. ' + (e.error?.msg ?? e.message), 'error'); }
    });
  }

  get visibles(): PersonalContratoFila[] {
    return filtrarPanel(this.filas, this.filtro);
  }

  cuenta(f: FiltroPanel): number {
    return filtrarPanel(this.filas, f).length;
  }

  get diasAviso(): number {
    return this.filas[0]?.dias_aviso ?? 30;
  }
}
