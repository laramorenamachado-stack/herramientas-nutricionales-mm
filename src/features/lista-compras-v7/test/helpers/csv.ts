import fs from 'fs';
import path from 'path';

export function parseCsv(texto: string): Array<Record<string, string>> {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = '';
  let enComillas = false;

  for (let i = 0; i < texto.length; i += 1) {
    const ch = texto[i];
    if (enComillas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') {
          campo += '"';
          i += 1;
        } else {
          enComillas = false;
        }
      } else {
        campo += ch;
      }
    } else if (ch === '"') {
      enComillas = true;
    } else if (ch === ',') {
      fila.push(campo);
      campo = '';
    } else if (ch === '\r') {
      // ignorar CR
    } else if (ch === '\n') {
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = '';
    } else {
      campo += ch;
    }
  }

  if (campo.length > 0 || fila.length > 0) {
    fila.push(campo);
    filas.push(fila);
  }

  if (filas.length === 0) return [];
  const headers = filas[0];
  return filas.slice(1).map((vals) => {
    const obj: Record<string, string> = {};
    for (let i = 0; i < headers.length; i += 1) {
      obj[headers[i]] = vals[i] ?? '';
    }
    return obj;
  });
}

export function leerCsvDatosV6(
  nombreArchivo: string
): Array<Record<string, string>> {
  const ruta = path.resolve(import.meta.dirname, '../../datos_v6', nombreArchivo);
  return parseCsv(fs.readFileSync(ruta, 'utf8'));
}

export function leerCsvFixture(
  nombreArchivo: string
): Array<Record<string, string>> {
  const ruta = path.resolve(import.meta.dirname, '../fixtures', nombreArchivo);
  return parseCsv(fs.readFileSync(ruta, 'utf8'));
}
