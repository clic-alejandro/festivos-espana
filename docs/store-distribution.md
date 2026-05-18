# Distribución en tiendas

## Estado actual

La app ya dispone de:

- manifest PWA,
- iconos 192/512 y variante maskable,
- `apple-touch-icon`,
- `service worker`,
- caché básica de app shell y datos consultados.

## Ruta recomendada

### Web / PWA

1. Publicar en un dominio propio con HTTPS.
2. Verificar instalación y caché desde navegador.
3. Mantener un dominio estable, porque la ruta Android con TWA depende de la relación entre la app y el sitio.

### Android

Hay dos caminos razonables:

1. **Trusted Web Activity (TWA)** si se quiere distribuir la PWA casi tal cual desde Google Play.
2. **Capacitor** si se prevén plugins nativos, más control sobre la shell o una estrategia homogénea con iOS.

### iOS

La App Store no recibe una PWA directamente. Para distribuir en la tienda hace falta una app nativa, normalmente:

1. una shell con `WKWebView` / Capacitor, o
2. una implementación nativa completa.

Para tener mejor encaje con revisión de Apple conviene añadir valor de app real más allá de un sitio envuelto: por ejemplo integración con calendario, recordatorios, geolocalización, notificaciones o widgets.
