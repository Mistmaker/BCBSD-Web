import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/auth.guard';
import { permisoGuard } from '../auth/permiso.guard';

// Atención prehospitalaria (/aph). Privilegios en BCBSD-Api: migrations/aph/
const canActivate = [AuthGuard, permisoGuard];
const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'atenciones' },
  { path: 'atenciones', loadComponent: () => import('./atenciones-listado/atenciones-listado.component').then(m => m.AtencionesListadoComponent), data: { permiso: 'APH_ATENCIONES', title: 'Hojas 002' }, canActivate },
  { path: 'atenciones/:id', loadComponent: () => import('./atencion-form/atencion-form.component').then(m => m.AtencionFormComponent), data: { permiso: 'APH_ATENCIONES', title: 'Hoja 002' }, canActivate },
  { path: 'catalogos', loadComponent: () => import('./catalogos/catalogos.component').then(m => m.AphCatalogosComponent), data: { permiso: 'APH_CATALOGOS', title: 'Ambulancias y establecimientos' }, canActivate },
  { path: 'sppat', loadComponent: () => import('./sppat/sppat.component').then(m => m.SppatComponent), data: { permiso: 'APH_SPPAT', title: 'Planillas SPPAT' }, canActivate },
  { path: 'sppat/tarifas', loadComponent: () => import('./tarifas/tarifas.component').then(m => m.TarifasComponent), data: { permiso: 'APH_SPPAT', title: 'Tarifas SPPAT' }, canActivate },
  { path: 'sppat/:id', loadComponent: () => import('./planilla-form/planilla-form.component').then(m => m.PlanillaFormComponent), data: { permiso: 'APH_SPPAT', title: 'Planilla SPPAT' }, canActivate },
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class AphRoutingModule { }
