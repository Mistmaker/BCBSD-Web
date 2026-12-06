export class EstacionesModel {
    estacion_id!: number;
    fk_jornada_id!: number;
    estacion_nombre!: string;
    estacion_tipo!: string;
    estacion_subtipo!: string;
    estacion_jornada!: string;
    estacion_ubicacion!: string;
    estacion_ubicacion_x!: string;
    estacion_ubicacion_y!: string;
    estacion_estado!: string;
    /** Nombre del lugar que se imprime con el código (X-1 Santa Martha) */
    estacion_descripcion?: string | null;
    /** Registra partes de servicio (estaciones y grupos operativos) */
    estacion_atiende_partes?: boolean | null;
}

/** Tipos de unidad: las que atienden emergencias y las que reciben apoyo de personal operativo */
export const TIPOS_UNIDAD: { valor: string; etiqueta: string }[] = [
    { valor: 'ESTACION', etiqueta: 'Estación' },
    { valor: 'GRUPO', etiqueta: 'Grupo operativo (canes, drones...)' },
    { valor: 'ESCUELA', etiqueta: 'Escuela de formación' },
    { valor: 'UNIDAD', etiqueta: 'Unidad (bomberos voluntarios)' },
    { valor: 'APOYO', etiqueta: 'Área administrativa que recibe apoyo' },
    { valor: 'DIRECCION', etiqueta: 'Dirección (registro anterior)' },
];