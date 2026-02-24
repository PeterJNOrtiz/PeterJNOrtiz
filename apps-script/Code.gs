/**
 * API de control de acceso para Google Sheets.
 * Hoja esperada: Clientes
 * Columnas: codigo, nombre, estado, fecha_vencimiento, foto_url, ultimo_acceso, accesos_hoy
 */

const SHEET_NAME = 'Clientes';

/**
 * Endpoint principal.
 * Recibe ?codigo=XXXX y devuelve JSON con datos del cliente.
 */
function doGet(e) {
  try {
    const codigo = (e && e.parameter && e.parameter.codigo ? e.parameter.codigo : '').trim();

    if (!codigo) {
      return jsonResponse({ error: 'CODIGO_REQUERIDO' });
    }

    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonResponse({ error: 'HOJA_NO_ENCONTRADA' });
    }

    const dataRange = sheet.getDataRange();
    const rows = dataRange.getValues();

    if (rows.length < 2) {
      return jsonResponse({ error: 'NO_ENCONTRADO' });
    }

    const headers = rows[0].map(String);
    const index = buildColumnIndex(headers);
    const now = new Date();
    const todayIso = Utilities.formatDate(now, Session.getScriptTimeZone(), 'yyyy-MM-dd');

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      const rowCodigo = String(row[index.codigo] || '').trim();

      if (rowCodigo !== codigo) {
        continue;
      }

      updateAccessTracking(sheet, i + 1, row, index, now, todayIso);

      return jsonResponse({
        codigo: rowCodigo,
        nombre: String(row[index.nombre] || '').trim(),
        estado: String(row[index.estado] || '').trim(),
        fecha_vencimiento: normalizeDate(row[index.fecha_vencimiento]),
        foto: String(row[index.foto_url] || '').trim()
      });
    }

    return jsonResponse({ error: 'NO_ENCONTRADO' });
  } catch (error) {
    return jsonResponse({
      error: 'ERROR_INTERNO',
      detalle: String(error)
    });
  }
}

/**
 * Crea índices para columnas esperadas.
 */
function buildColumnIndex(headers) {
  const find = name => headers.findIndex(h => h.toLowerCase() === name);

  return {
    codigo: find('codigo'),
    nombre: find('nombre'),
    estado: find('estado'),
    fecha_vencimiento: find('fecha_vencimiento'),
    foto_url: find('foto_url'),
    ultimo_acceso: find('ultimo_acceso'),
    accesos_hoy: find('accesos_hoy')
  };
}

/**
 * Normaliza fechas de Sheets a formato YYYY-MM-DD.
 */
function normalizeDate(value) {
  if (!value) {
    return '';
  }

  if (Object.prototype.toString.call(value) === '[object Date]' && !isNaN(value)) {
    return Utilities.formatDate(value, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }

  const text = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    return text;
  }

  const parsed = new Date(text);
  if (!isNaN(parsed)) {
    return Utilities.formatDate(parsed, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }

  return text;
}

/**
 * Actualiza ultimo_acceso y accesos_hoy en la fila del cliente.
 */
function updateAccessTracking(sheet, rowNumber, rowData, index, now, todayIso) {
  if (index.ultimo_acceso < 0 || index.accesos_hoy < 0) {
    return;
  }

  const lastAccessRaw = rowData[index.ultimo_acceso];
  const accessCountRaw = rowData[index.accesos_hoy];

  let previousDate = '';
  if (lastAccessRaw) {
    if (Object.prototype.toString.call(lastAccessRaw) === '[object Date]' && !isNaN(lastAccessRaw)) {
      previousDate = Utilities.formatDate(lastAccessRaw, Session.getScriptTimeZone(), 'yyyy-MM-dd');
    } else {
      const parsed = new Date(lastAccessRaw);
      if (!isNaN(parsed)) {
        previousDate = Utilities.formatDate(parsed, Session.getScriptTimeZone(), 'yyyy-MM-dd');
      }
    }
  }

  const currentCount = Number(accessCountRaw) || 0;
  const nextCount = previousDate === todayIso ? currentCount + 1 : 1;

  sheet.getRange(rowNumber, index.ultimo_acceso + 1).setValue(now);
  sheet.getRange(rowNumber, index.accesos_hoy + 1).setValue(nextCount);
}

/**
 * Respuesta JSON (TextOutput no soporta setHeader en Apps Script Web App).
 */
function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * Opcional para preflight CORS.
 */
function doOptions() {
  return jsonResponse({ ok: true });
}
