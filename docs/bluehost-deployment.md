# Publicación en Bluehost / cPanel

## Antes de subir archivos

1. Decide si el dominio usará la app en la raíz (`https://tudominio.com/`) o en un subdominio dedicado (`https://festivos.tudominio.com/`).
2. Comprueba si cPanel ofrece **Application Manager** o **Setup Node.js App**.
3. Genera la salida web:

```bash
node scripts/build-web.mjs
```

## Si publicas solo frontend estático

Sube el contenido de `www/` al document root del dominio:

- dominio principal: normalmente `public_html/`
- subdominio: la carpeta asignada al crear ese subdominio

Incluye también el archivo oculto `.htaccess`.

> Importante: esta opción no sirve por sí sola para la app actual, porque `/api/provider/...` necesita backend.

## Si cPanel permite Node.js

Usa el paquete de despliegue preparado:

```bash
node scripts/build-bluehost-package.mjs
```

Esto genera `deploy/bluehost-app/` con solo los archivos necesarios para ejecutar la app. Súbelo a una carpeta fuera de `public_html`, por ejemplo `festivos-espana/` dentro de tu home.

El paquete incluye `app.js`, que arranca `server.mjs`. Esto evita configurar un startup file personalizado, ya que Passenger busca `app.js` por defecto.

Después registra la app Node en Application Manager y apunta el dominio a esa aplicación para que frontend y `/api/provider/...` compartan origen.

## Verificaciones posteriores

- `https://tudominio.com/`
- `https://tudominio.com/manifest.webmanifest`
- `https://tudominio.com/sw.js`
- `https://tudominio.com/assets/app-icon-192.png`
- `https://tudominio.com/api/provider/2026/comunidades.json`

## Recomendación

Si tu hosting no ofrece Node.js, conserva Bluehost para el frontend y despliega el proxy en un servicio separado; después cambia el proveedor del frontend para consultar esa API pública.
