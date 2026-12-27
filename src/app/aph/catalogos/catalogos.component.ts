import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective } from '@coreui/angular';
import Swal from 'sweetalert2';
import { Ambulancia, Establecimiento } from '../models/atencion.model';
import { AphService } from '../services/aph.service';

/** Ambulancias (sección A de la hoja 002) y establecimientos de salud a los que se traslada */
@Component({
  selector: 'app-aph-catalogos',
  imports: [CommonModule, FormsModule, AlertComponent, BadgeComponent, ButtonDirective, CardBodyComponent, CardComponent, CardHeaderComponent, ColComponent, FormControlDirective, FormLabelDirective, FormSelectDirective, RowComponent, TableDirective],
  templateUrl: './catalogos.component.html',
})
export class AphCatalogosComponent implements OnInit {
  private readonly servicio = inject(AphService);
  ambulancias: Ambulancia[] = [];
  establecimientos: Establecimiento[] = [];
  vehiculos: { vehiculo_id: number; nombre: string }[] = [];
  amb: Ambulancia | null = null;
  est: Establecimiento | null = null;
  guardando = false;
  error = '';

  ngOnInit(): void { this.cargar(); }
  cargar(): void {
    this.servicio.getCatalogos().subscribe({
      next: (d) => { this.ambulancias = d.ambulancias; this.establecimientos = d.establecimientos; this.vehiculos = d.vehiculos; }, error: (e) => this.error = e.error?.msg ?? 'No se pudieron cargar los catálogos',
    });
  }
  abrirAmbulancia(x?: Ambulancia): void {
    this.amb = { ambulancia_id: null, fk_vehiculo_id: null, ambulancia_numero: null, ambulancia_unicodigo: null, ambulancia_tipologia: null, ambulancia_zona: null, ambulancia_estado: 'ACTIVO', ...x };
  }
  abrirEstablecimiento(x?: Establecimiento): void { this.est = { establecimiento_id: null, establecimiento_nombre: '', establecimiento_unicodigo: null, establecimiento_estado: 'ACTIVO', ...x }; }
  guardar(tipo: 'ambulancia' | 'establecimiento', datos: object): void {
    this.guardando = true;
    this.servicio.guardarCatalogo(tipo, datos).subscribe({
      next: (r) => { this.guardando = false; this.amb = this.est = null; Swal.fire('Listo', r.msg, 'success'); this.cargar(); },
      error: (e) => { this.guardando = false; Swal.fire('Atención', e.error?.msg ?? 'No se pudo guardar', 'warning'); },
    });
  }
}
