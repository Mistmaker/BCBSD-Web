import { Component, ViewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormsModule, NgForm } from '@angular/forms';

import { IdentificacionDirective } from './identificacion.directive';

@Component({
  standalone: true,
  imports: [FormsModule, IdentificacionDirective],
  template: `<form #f="ngForm"><input name="ruc" [(ngModel)]="valor" appIdentificacion [tipoDoc]="'RUC'" [permitidos]="['RUC']" #id="identificacion" /></form>`,
})
class AnfitrionComponent {
  valor = '';
  @ViewChild('f') form!: NgForm;
  @ViewChild('id') id!: IdentificacionDirective;
}

describe('IdentificacionDirective', () => {
  async function crear(valor: string) {
    const f = TestBed.configureTestingModule({ imports: [AnfitrionComponent] }).createComponent(AnfitrionComponent);
    f.componentInstance.valor = valor;
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    return f;
  }

  it('marca el campo y el formulario con un RUC no válido, y muestra el motivo', async () => {
    const f = await crear('1790011675001');
    expect(f.componentInstance.form.invalid).toBeTrue();
    expect(f.componentInstance.id.error).toContain('verificador');
    expect((f.nativeElement as HTMLElement).querySelector('input')!.classList).toContain('is-invalid');
  });

  it('acepta un RUC válido y deja pasar el vacío (lo resuelve required)', async () => {
    expect((await crear('1790011674001')).componentInstance.form.valid).toBeTrue();
    TestBed.resetTestingModule();
    expect((await crear('')).componentInstance.form.valid).toBeTrue();
  });
});
