# Festivos España

Web app mobile-first para consultar festivos por comunidad autónoma, provincia y municipio.

## Qué incluye

- Vista mensual con navegación por flechas.
- Botón de retorno rápido al mes actual.
- Filtros flotantes para año, comunidad, provincia, ciudad/ayuntamiento e idioma.
- Búsqueda rápida de ciudad/ayuntamiento y ubicaciones recientes.
- Interfaz en castellano, catalán, valenciano, gallego, vasco, inglés, italiano, francés y alemán.
- Leyenda por color y detalle del festivo al tocar una fecha.
- Manifest PWA, iconos instalables y service worker con caché básica para uso offline.
- Datos cargados automáticamente desde un proveedor público normalizado.

## Datos

La primera versión usa **Calendarios Nacionales** como proveedor agregado de cobertura amplia. El frontend consume una ruta propia (`/api/provider/...`) servida por `server.mjs`, que actúa como proxy de lectura y caché para evitar problemas de CORS y mantener la interfaz desacoplada del proveedor externo. La capa de datos sigue encapsulada en `src/provider.js`, de modo que se puedan añadir o priorizar nuevas fuentes oficiales sin cambiar la interfaz.

## Desarrollo local

```bash
npm test
npm start
```

Después abre `http://localhost:4173`.

Si no usas `npm`, los comandos equivalentes son:

```bash
node --test tests/*.test.mjs
node server.mjs
```


## Producción y apps móviles

- Checklist PWA: `docs/pwa-production-checklist.md`
- Ruta de encapsulación: `docs/capacitor-roadmap.md`
- Guía de tiendas: `docs/store-distribution.md`
- Despliegue Vercel: `docs/vercel-deployment.md`

- Despliegue Vercel: `docs/vercel-deployment.md`
