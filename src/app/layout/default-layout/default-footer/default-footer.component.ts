import { Component, inject } from '@angular/core';
import { FooterComponent } from '@coreui/angular';
import { MarcaService } from '../../../core/marca.service';

@Component({
    selector: 'app-default-footer',
    templateUrl: './default-footer.component.html',
    styleUrls: ['./default-footer.component.scss']
})
export class DefaultFooterComponent extends FooterComponent {
  readonly marca = inject(MarcaService);
  readonly anio = new Date().getFullYear();
  constructor() {
    super();
  }
}
