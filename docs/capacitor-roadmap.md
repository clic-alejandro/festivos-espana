# Ruta de encapsulación con Capacitor

## Lo que ya queda preparado en este repositorio

- `capacitor.config.json`
- `scripts/build-web.mjs`
- directorio de salida `www/`
- assets PWA compatibles con la futura shell móvil

## Antes de generar iOS y Android

Definir los identificadores finales:

- `appId` / bundle id, por ejemplo: `com.tuempresa.festivosespana`
- nombre legal del publisher
- dominio de producción

> Importante: no conviene publicar con `com.example.festivosespana`.

## Pasos previstos en una máquina con Node + npm

```bash
npm install @capacitor/cli @capacitor/core
npm install @capacitor/ios @capacitor/android
node scripts/build-web.mjs
npx cap add ios
npx cap add android
npx cap sync
```

## Después

### iOS

- Abrir el proyecto en Xcode.
- Configurar signing, bundle id, iconos, permisos y deployment target.
- Probar en iPhone real.
- Preparar ficha y screenshots para App Store Connect.

### Android

- Abrir el proyecto en Android Studio.
- Configurar application id, firma y build release.
- Generar Android App Bundle (`.aab`).
- Subirlo a Google Play Console.

## Funciones nativas recomendadas antes de App Store

Para que la app no sea solo una web envuelta:

- geolocalización para sugerir municipio,
- exportación al calendario del dispositivo,
- recordatorios / notificaciones,
- widgets o accesos rápidos.
