import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';
import { AuthService } from '../../auth/auth.service';
import { PdfService } from '../../core/pdf.service';
import { colorEstadoAph } from '../models/atencion.model';
import { MESES, MesSppat } from '../models/sppat.model';
import { AphService } from '../services/aph.service';

/** Cobro mensual al SPPAT: una planilla por hoja 002 y la matriz en Excel */
@Component({
  selector: 'app-aph-sppat',
  imports: [CommonModule, FormsModule, RouterLink, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormSelectDirective, RowComponent, TableDirective],
  templateUrl: './sppat.component.html',
})
export class SppatComponent implements OnInit {
  private readonly servicio = inject(AphService);
  private readonly pdf = inject(PdfService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly auth = inject(AuthService);
  readonly meses = MESES;
  readonly anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);
  readonly color = colorEstadoAph;
  anio = Number(this.route.snapshot.queryParamMap.get('anio')) || new Date().getFullYear();
  mes = Number(this.route.snapshot.queryParamMap.get('mes')) || new Date().getMonth() + 1;
  d: MesSppat = { planillas: [], pendientes: [] };
  total = 0;
  vigentes = 0;
  incompletas = 0;
  error = '';

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.error = '';
    this.router.navigate([], { relativeTo: this.route, queryParams: { anio: this.anio, mes: this.mes }, replaceUrl: true });
    this.servicio.getMesSppat(this.anio, this.mes).subscribe({
      next: (d) => {
        this.d = d;
        const v = d.planillas.filter(p => p.planilla_estado !== 'ANULADA');
        this.vigentes = v.length;
        this.incompletas = v.filter(p => p.faltantes.length).length;
        this.total = v.reduce((t, p) => t + p.total, 0);
      },
      error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar las planillas',
    });
  }
  generar(atencion: number): void {
    this.servicio.generarPlanilla(atencion).subscribe({
      next: (r) => this.router.navigate(['./', r.id], { relativeTo: this.route }), error: (e) => Swal.fire('Atención', e.error?.msg ?? 'No se pudo generar', 'warning'),
    });
  }
  async descargar(): Promise<void> {
    if (this.incompletas) {
      const r = await Swal.fire({ title: 'Hay planillas incompletas', text: `${this.incompletas} planilla(s) tienen datos pendientes y saldrán con celdas vacías.`, icon: 'warning', showCancelButton: true, confirmButtonText: 'Descargar igual', cancelButtonText: 'Revisar' });
      if (!r.isConfirmed) return;
    }
    this.pdf.descargar(this.servicio.urlMatriz(this.anio, this.mes), `Matriz_SPPAT_${this.anio}-${String(this.mes).padStart(2, '0')}.xlsx`);
  }
}
