/**
 * The domain model for Persona Q.
 *
 * The committed JSON in `public/data/pq/` matches these interfaces exactly —
 * every packed resist string, inherit mask, chart half and fractional learn level upstream
 * uses is decoded during import (`scripts/import/pq/`), never in the app.
 */
export * from './ids';
export * from './persona';
export * from './skill';
export * from './fusion';
export * from './user-data';
export * from './meta';
