import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective,
  RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';

import { FiltroGeneralPipe } from '../../pipes/filtro-general.pipe';
import { AphHojaRutaResumen } from '../models/aph-hojaruta.model';
import { HojaRutaService } from '../services/aph/hoja-ruta.service';

@Component({
  selector: 'app-aph-hoja-ruta-listado',
  imports: [CommonModule, FormsModule, RouterLink, FiltroGeneralPipe, RowComponent, ColComponent, CardComponent, CardHeaderComponent, CardBodyComponent, ButtonDirective,
    BadgeComponent, AlertComponent, SpinnerComponent, TableDirective, FormControlDirective, FormSelectDirective],
  templateUrl: './aph-hoja-ruta-listado.component.html',
  styleUrl: './aph-hoja-ruta-listado.component.scss'
})
export class AphHojaRutaListadoComponent implements OnInit {
  hojas: AphHojaRutaResumen[] = [];
  filtro = '';
  anio = new Date().getFullYear();
  readonly anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  cargando = false;
  error = '';

  constructor(private servicio: HojaRutaService) { }

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.servicio.getAll(this.anio).subscribe({
      next: (d) => { this.hojas = d; this.cargando = false; },
      error: (e) => { this.hojas = []; this.error = e.error?.msg ?? 'No se pudieron cargar las hojas de ruta'; this.cargando = false; }
    });
  }
}
