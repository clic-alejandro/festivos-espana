# Checklist PWA para producción

## Hosting y seguridad

- Publicar en un dominio propio con HTTPS.
- Redirigir HTTP a HTTPS.
- Mantener estable la URL raíz usada por `start_url`.
- Configurar cabeceras de caché diferenciadas:
  - assets versionados: caché larga,
  - `sw.js` y `manifest.webmanifest`: caché corta o revalidación.

## Instalabilidad

- Manifest accesible y válido.
- Iconos 192x192, 512x512 y `maskable` disponibles.
- `apple-touch-icon` disponible.
- Service worker registrado y controlando el `start_url`.
- Verificar instalación en:
  - Chrome Android,
  - Safari iOS,
  - escritorio Chromium.

## Calidad de producto

- Probar la app sin conexión después de una primera visita.
- Verificar carga, navegación mensual y filtros en 3G / red inestable.
- Confirmar comportamiento standalone tras instalación.
- Revisar textos legales:
  - política de privacidad,
  - términos si aplican,
  - atribución / fuentes de datos.

## Operación

- Definir analítica mínima respetuosa con privacidad.
- Monitorizar errores de frontend y disponibilidad del proxy de datos.
- Documentar estrategia de actualización del service worker.
