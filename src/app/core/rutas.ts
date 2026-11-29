/* eslint-disable @typescript-eslint/no-explicit-any */
/** Utilidades para leer/escribir valores anidados con rutas tipo "darse_cuenta.migajas_max". */
export function obtener(obj: any, ruta: string): any {
  return ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

export function tiene(obj: any, ruta: string): boolean {
  const partes = ruta.split('.');
  let o = obj;
  for (const k of partes) {
    if (o == null || typeof o !== 'object' || !(k in o)) return false;
    o = o[k];
  }
  return true;
}

export function asignar(obj: any, ruta: string, valor: any): void {
  const partes = ruta.split('.');
  let o = obj;
  partes.slice(0, -1).forEach((k) => {
    if (o[k] == null || typeof o[k] !== 'object') o[k] = {};
    o = o[k];
  });
  o[partes[partes.length - 1]] = valor;
}

export function borrar(obj: any, ruta: string): void {
  const partes = ruta.split('.');
  const pila: any[] = [obj];
  let o = obj;
  for (const k of partes.slice(0, -1)) {
    if (o[k] == null) return;
    o = o[k];
    pila.push(o);
  }
  delete o[partes[partes.length - 1]];
  // limpia objetos vacíos que quedaron
  for (let i = partes.length - 2; i >= 0; i--) {
    const padre = pila[i];
    const k = partes[i];
    if (padre[k] && typeof padre[k] === 'object' && Object.keys(padre[k]).length === 0) delete padre[k];
  }
}

/** Mezcla profunda igual a la de Python: la variante pisa solo lo que define. */
export function mezclar(base: any, cambios: any): any {
  const salida = structuredClone(base ?? {});
  for (const [k, v] of Object.entries(cambios ?? {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && salida[k] && typeof salida[k] === 'object' && !Array.isArray(salida[k])) {
      salida[k] = mezclar(salida[k], v);
    } else {
      salida[k] = structuredClone(v);
    }
  }
  return salida;
}

export function iguales(a: any, b: any): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
