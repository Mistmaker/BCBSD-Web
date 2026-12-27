import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../auth/auth.guard';
import { permisoGuard } from '../auth/permiso.guard';

// Inventario (/inventario). Privilegios en BCBSD-Api: migrations/inventario/01-inventario.sql
const canActivate = [AuthGuard, permisoGuard];
const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'existencias' },
  {
    path: 'existencias', loadComponent: () => import('./existencias/existencias.component').then(m => m.ExistenciasComponent),
    data: { permiso: 'INV_EXISTENCIAS', title: 'Existencias' }, canActivate
  },
  {
    path: 'movimientos', loadComponent: () => import('./movimientos-lista/movimientos-lista.component').then(m => m.MovimientosListaComponent),
    data: { permiso: 'INV_MOVIMIENTOS', title: 'Ingresos y egresos' }, canActivate
  },
  {
    path: 'movimientos/:id', loadComponent: () => import('./movimiento-form/movimiento-form.component').then(m => m.MovimientoFormComponent),
    data: { permiso: 'INV_MOVIMIENTOS', title: 'Movimiento de inventario' }, canActivate
  },
  {
    path: 'egresos-generales', loadComponent: () => import('./egresos-generales/egresos-generales.component').then(m => m.EgresosGeneralesComponent),
    data: { permiso: 'INV_EGRESO_IMPORTAR', title: 'Egresos de la bodega general' }, canActivate
  },
  { path: 'kardex', loadComponent: () => import('./kardex/kardex.component').then(m => m.KardexComponent), data: { permiso: 'INV_KARDEX', title: 'Kardex' }, canActivate },
  {
    path: 'productos', loadComponent: () => import('./productos/productos.component').then(m => m.ProductosComponent),
    data: { permiso: 'INV_PRODUCTOS', title: 'Productos' }, canActivate
  },
  { path: 'bodegas', loadComponent: () => import('./bodegas/bodegas.component').then(m => m.BodegasComponent), data: { permiso: 'INV_BODEGAS', title: 'Bodegas' }, canActivate },
];

@NgModule({ imports: [RouterModule.forChild(routes)], exports: [RouterModule] })
export class InventarioRoutingModule { }
