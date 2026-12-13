import { Directive, HostBinding, Input } from '@angular/core';
import { AbstractControl, NG_VALIDATORS, ValidationErrors, Validator } from '@angular/forms';

import { errorIdentificacion, TipoIdentificacion } from './identificacion';

/**
 * Valida una cédula, RUC o pasaporte ecuatoriano en un input con ngModel (core/identificacion.ts).
 *   <input cFormControl [(ngModel)]="x" appIdentificacion [tipoDoc]="'CEDULA'" #id="identificacion" />
 *   <div class="invalid-feedback d-block" *ngIf="id.error">{{ id.error }}</div>
 * Marca el campo (is-invalid) en cuanto hay un número escrito que no es válido; el "obligatorio" vacío lo marca
 * el formulario al guardar.
 */
@Directive({
  selector: '[appIdentificacion]',
  exportAs: 'identificacion',
  standalone: true,
  providers: [{ provide: NG_VALIDATORS, useExisting: IdentificacionDirective, multi: true }],
})
export class IdentificacionDirective implements Validator {
  @Input() tipoDoc: string | null | undefined = null;
  @Input() permitidos: TipoIdentificacion[] | undefined;
  @Input() verificarSociedades = true;
  error: string | null = null;

  @HostBinding('class.is-invalid') get invalido(): boolean { return !!this.error; }

  validate(control: AbstractControl): ValidationErrors | null {
    const valor = control.value as string | null;
    // Vacío: lo resuelve "required"; aquí solo se marca un número que no es válido
    this.error = valor && String(valor).trim()
      ? errorIdentificacion(String(valor), { tipo: this.tipoDoc, permitidos: this.permitidos, verificarSociedades: this.verificarSociedades })
      : null;
    return this.error ? { identificacion: this.error } : null;
  }
}
