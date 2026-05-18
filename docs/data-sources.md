# Fuentes de datos

## Estrategia elegida

La aplicación sigue la **Ruta B**: prioriza cobertura nacional amplia desde el primer día mediante un proveedor agregado y conserva una interfaz de datos desacoplada para poder sustituir o priorizar fuentes oficiales en el futuro.

## Proveedor actual

- **Calendarios Nacionales**
- Uso en la app: `server.mjs` actúa como proxy de lectura y caché; `src/provider.js` expone la interfaz consumida por el frontend.
- Motivo de elección: publica endpoints por comunidad, provincia, localidad y municipio con una estructura normalizada y cobertura amplia.

## Estructura preparada para evolucionar

La app separa:

1. **UI** (`index.html`, `styles.css`, `src/app.js`)
2. **Normalización de calendario** (`src/calendar.js`)
3. **Proveedor externo** (`src/provider.js`)
4. **Proxy/cache de lectura** (`server.mjs`)

Así se pueden incorporar más adelante:

- prioridad por fuente oficial cuando exista un dataset territorial mejor,
- reconciliación entre proveedores,
- caché persistente,
- trazabilidad por festivo y por jurisdicción.
