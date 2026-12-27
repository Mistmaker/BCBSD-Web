import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { AuthService } from '../../auth/auth.service';
import { FiltroGeneralPipe } from '../../pipes/filtro-general.pipe';
import { AtencionFila, colorEstadoAph, estadoInventario } from '../models/atencion.model';
import { MESES } from '../models/sppat.model';
import { AphService } from '../services/aph.service';

/** Hojas 002 que el usuario puede ver. Sin diagnósticos: son datos de salud. */
@Component({
  selector: 'app-aph-atenciones-listado',
  imports: [CommonModule, FormsModule, RouterLink, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective, FiltroGeneralPipe],
  templateUrl: './atenciones-listado.component.html',
})
export class AtencionesListadoComponent implements OnInit {
  private readonly servicio = inject(AphService);
  readonly auth = inject(AuthService);
  readonly meses = MESES;
  readonly anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  readonly color = colorEstadoAph;
  anio = new Date().getFullYear();
  mes: number | null = new Date().getMonth() + 1;
  filtro = '';
  filas: (AtencionFila & { inventario: ReturnType<typeof estadoInventario> })[] = [];
  cargando = false;
  error = '';

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.cargando = true;
    this.error = '';
    this.servicio.getAtenciones(this.anio, this.mes).subscribe({
      next: (d) => { this.filas = d.map(f => ({ ...f, inventario: estadoInventario(f) })); this.cargando = false; },
      error: (e) => { this.error = e.error?.msg ?? 'No se pudieron cargar las hojas'; this.cargando = false; },
    });
  }
}
