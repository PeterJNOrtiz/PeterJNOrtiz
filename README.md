# Sistema de Control de Acceso para Gimnasio

Este proyecto implementa un control de acceso local con:

- `index.html` (interfaz fullscreen para recepción)
- `apps-script/Code.gs` (API sobre Google Sheets vía Google Apps Script)

---

## 1) Estructura requerida en Google Sheets

Crea una hoja de cálculo de Google Sheets y una pestaña llamada **exactamente**:

- `Clientes`

Encabezados (fila 1), en este orden recomendado:

1. `codigo`
2. `nombre`
3. `estado` (`ACTIVO` o `BLOQUEADO`)
4. `fecha_vencimiento` (`YYYY-MM-DD`)
5. `foto_url`
6. `ultimo_acceso`
7. `accesos_hoy`

Ejemplo:

| codigo | nombre | estado | fecha_vencimiento | foto_url | ultimo_acceso | accesos_hoy |
|---|---|---|---|---|---|---|
| 123456 | Ana Pérez | ACTIVO | 2026-12-31 | https://... |  | 0 |

---

## 2) Despliegue de Google Apps Script (API)

1. Abre tu Google Sheet.
2. Ve a **Extensiones > Apps Script**.
3. Borra el contenido de `Code.gs` y pega el archivo `apps-script/Code.gs` de este repo.
4. Guarda el proyecto.
5. Ve a **Deploy > New deployment**.
6. Tipo: **Web app**.
7. Ejecutar como: **Me**.
8. Quién tiene acceso: **Anyone** (o Anyone with link).
9. Deploy y copia la URL terminada en `/exec`.

### Prueba rápida de API

En navegador:

```txt
https://script.google.com/macros/s/TU_DEPLOY_ID/exec?codigo=123456
```

Debe responder JSON con:

- `codigo`
- `nombre`
- `estado`
- `fecha_vencimiento`
- `foto`

Si no existe: `{ "error": "NO_ENCONTRADO" }`

> Importante para `foto_url`: usa enlaces públicos y directos a imagen.
> - Google Drive soportado: `.../file/d/ID/view` o `...open?id=ID`.
> - Dropbox soportado: enlace compartido (el frontend lo transforma a formato directo).
> - Si la imagen sigue fallando, verifica permisos de compartición pública del archivo.

> Nota: en Google Apps Script `ContentService.TextOutput` no soporta `.setHeader(...)`.
> Si copias versiones antiguas con ese método, verás el error `setHeader is not a function`.

---

## 3) Configurar el frontend local

1. Abre `index.html`.
2. Busca esta línea:

```js
const API_URL = "https://script.google.com/macros/s/TU_DEPLOY_ID/exec";
```

3. Reemplaza por tu URL real del Apps Script.

---

## 4) Ejecutar en Windows (servidor local)

### Opción A: Python (recomendada)

En la carpeta del proyecto:

```bash
py -m http.server 8080
```

Abre en Chrome:

```txt
http://localhost:8080
```

### Opción B: VS Code Live Server

- Instala extensión **Live Server**.
- Clic derecho en `index.html` > **Open with Live Server**.

---

## 5) Integración con escáner USB (HID)

- El escáner debe estar configurado en modo teclado.
- Debe enviar el código seguido de **ENTER**.
- La app mantiene foco automáticamente en un input oculto para capturar escaneos.
- Si el escáner no está disponible, usa el campo visible de **ingreso manual** (solo numérico) y pulsa **Validar acceso** o **ENTER**.

---

## 6) Lógica implementada

### Validación de acceso

Permite acceso solo si:

- `estado === "ACTIVO"`
- `fecha_vencimiento >= fecha actual`

Caso contrario: acceso bloqueado.

### Detección de acceso sospechoso

- Si el mismo `codigo` se usa **3 veces en menos de 10 minutos**:
  - Muestra: `ACCESO SOSPECHOSO`
  - Registra advertencia en consola.
  - **No bloquea automáticamente**.

### Seguridad operativa básica

- Protección contra doble escaneo muy rápido (`SCAN_GUARD_MS`).
- Manejo de errores de red/API con mensaje visible en pantalla.
- Pantalla de carga durante la consulta de API para feedback visual inmediato.
- Auto-reset visual a estado inicial después de 3 segundos.

---

## 7) Recomendaciones para producción

- Usa una cuenta Google dedicada al gimnasio.
- Restringe permisos de edición del Sheet.
- Protege físicamente el PC de recepción.
- Configura Chrome en modo pantalla completa (`F11`) y arranque automático con Windows.
- Mantén copias de seguridad del Google Sheet.
