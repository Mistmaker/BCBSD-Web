import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective } from '@coreui/angular';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { PdfService } from '../../core/pdf.service';
import { FiltroGeneralPipe } from '../../pipes/filtro-general.pipe';
import { colorEstado, Movimiento, TIPOS_MOVIMIENTO } from '../models/inventario.model';
import { InventarioService } from '../services/inventario.service';

@Component({
  selector: 'app-inventario-movimientos',
  imports: [CommonModule, FormsModule, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormSelectDirective, RowComponent, SpinnerComponent, TableDirective, RouterLink, FiltroGeneralPipe],
  templateUrl: './movimientos-lista.component.html',
})
export class MovimientosListaComponent implements OnInit {
  private readonly servicio = inject(InventarioService);
  private readonly pdf = inject(PdfService);
  readonly auth = inject(AuthService);
  movimientos: Movimiento[] = [];
  filtro = '';
  consulta = { anio: new Date().getFullYear(), tipo: '', estado: '' };
  cargando = false;
  error = '';
  readonly anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  readonly tipos = TIPOS_MOVIMIENTO;
  readonly colorEstado = colorEstado;

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.cargando = true;
    this.servicio.getMovimientos(this.consulta).subscribe({
      next: (d) => { this.movimientos = d; this.cargando = false; this.error = ''; },
      error: (e) => { this.error = e.error?.msg ?? 'No se pudieron cargar los movimientos'; this.cargando = false; },
    });
  }
  imprimir(m: Movimiento): void { this.pdf.abrir(this.servicio.urlActa(m.documento_id!)); }
}
