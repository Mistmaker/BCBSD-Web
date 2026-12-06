import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/auth.guard';
import { permisoGuard } from '../auth/permiso.guard';

// Gestión documental (/documental). Privilegios en BCBSD-Api: migrations/documental/01-gestion-documental.sql
const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'bandeja' },
  {
    path: 'bandeja',
    loadComponent: () => import('./components/bandeja/bandeja.component').then(m => m.BandejaComponent),
    data: { permiso: 'DOC_BANDEJA', title: 'Bandejas de documentos' }, canActivate: [AuthGuard, permisoGuard]
  },
  {
    path: 'documento/:id',
    loadComponent: () => import('./components/documento/documento.component').then(m => m.DocumentoComponent),
    data: { permiso: ['DOC_BANDEJA', 'DOC_VENTANILLA'], title: 'Documento' }, canActivate: [AuthGuard, permisoGuard]
  },
  {
    path: 'redactar/:id',
    loadComponent: () => import('./components/redactar/redactar.component').then(m => m.RedactarComponent),
    data: { permiso: 'DOC_REDACTAR', title: 'Redactar documento' }, canActivate: [AuthGuard, permisoGuard]
  },
  {
    path: 'ventanilla',
    loadComponent: () => import('./components/ventanilla/ventanilla.component').then(m => m.VentanillaComponent),
    data: { permiso: 'DOC_VENTANILLA', title: 'Ventanilla' }, canActivate: [AuthGuard, permisoGuard]
  },
  {
    path: 'tipos',
    loadComponent: () => import('./components/tipos-numeracion/tipos-numeracion.component').then(m => m.TiposNumeracionComponent),
    data: { permiso: 'DOC_TIPOS', title: 'Tipos y numeración' }, canActivate: [AuthGuard, permisoGuard]
  },
  {
    path: 'organigrama',
    loadComponent: () => import('./components/organigrama/organigrama.component').then(m => m.OrganigramaComponent),
    data: { permiso: 'DOC_ORGANIGRAMA', title: 'Organigrama' }, canActivate: [AuthGuard, permisoGuard]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DocumentalRoutingModule { }
