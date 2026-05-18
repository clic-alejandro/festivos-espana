# Despliegue en Vercel

## Qué cambia respecto de Bluehost

- La PWA sigue siendo estática.
- El proxy de datos se mueve a una función serverless de Vercel bajo la misma ruta pública:
  - `/api/provider/...`
- Ya no se usa `server.mjs` en producción sobre Vercel.

## Archivos clave

- `api/provider/[...path]/index.js`
- `vercel.json`
- `manifest.webmanifest`
- `sw.js`

## Publicación recomendada

1. Crear un proyecto en Vercel conectado al repositorio.
2. Mantener el root del proyecto en la raíz del repo.
3. Framework preset: `Other`.
4. Build command: dejar vacío.
5. Output directory: dejar vacío.
6. Deploy.

Vercel servirá los archivos estáticos del repositorio y convertirá `api/...` en funciones serverless.

## Dominio `festivos.otero.pro`

1. Añadir `festivos.otero.pro` al proyecto en Vercel.
2. Vercel indicará el registro DNS exacto requerido.
3. Para un subdominio, normalmente se configura un `CNAME` hacia el destino indicado por Vercel.
4. Eliminar o reemplazar el registro actual que apunta a Bluehost para ese subdominio.
5. Esperar propagación y verificar desde Vercel que el dominio quede activo.

## Verificaciones posteriores

- `/`
- `/manifest.webmanifest`
- `/sw.js`
- `/api/provider/2026/comunidades.json`
