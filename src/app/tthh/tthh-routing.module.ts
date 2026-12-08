import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/auth.guard';
import { permisoGuard } from '../auth/permiso.guard';

const routes: Routes = [
  {
    path: 'personal',
    loadComponent: () => import('./personal/panel/personal-contratos.component').then(m => m.PersonalContratosComponent),
    data: {
      permiso: 'TTHH_PERSONAL',
      title: 'Contratos y puestos del personal'
    }, canActivate: [AuthGuard, permisoGuard]
  },
  {
    path: 'personal/:id',
    loadComponent: () => import('./personal/historial/historial-personal.component').then(m => m.HistorialPersonalComponent),
    data: {
      permiso: 'TTHH_PERSONAL',
      title: 'Historial del funcionario'
    }, canActivate: [AuthGuard, permisoGuard]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TthhRoutingModule { }
