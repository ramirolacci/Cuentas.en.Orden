# Guía de publicación — Google Play Store y Apple App Store

**Cuentas en Orden** está empaquetada con **Capacitor** (`capacitor.config.ts`) sobre la misma base de código web.

## Requisitos previos

- **Web publicada en Netlify** (para tener la URL pública de privacidad `https://TU-DOMINIO.netlify.app/privacidad`).
- **Android (Play Store):** [Android Studio](https://developer.android.com/studio) instalado en Windows + cuenta de Google Play Console (US$ 25 pago único).
- **iOS (App Store):** Mac con Xcode + cuenta de Apple Developer Program (US$ 99/año).

---

## 1. Sincronizar cambios web → apps nativas

Cada vez que actualices la app web y quieras llevar los cambios a Android/iOS:

```bash
pnpm run cap:sync
```

Esto ejecuta `pnpm run build` y copia `dist/` dentro de los proyectos nativos (`android/` e `ios/`).

---

## 2. Publicar en Google Play Store (Android)

1. Abrir el proyecto Android en Android Studio:
   ```bash
   pnpm run cap:android
   ```
2. En Android Studio: **Build → Generate Signed App Bundle / APK → Android App Bundle (.aab)**.
   - Crear un keystore nuevo (guardá el archivo `.jks` y las contraseñas en un lugar seguro; sin eso no podés subir actualizaciones).
3. En **Google Play Console**:
   - Crear app → **Cuentas en Orden** (Categoría: *Finanzas*, Gratis).
   - **Política de privacidad:** `https://TU-DOMINIO.netlify.app/privacidad`
   - **Seguridad de los datos:** declarar email y datos financieros ingresados por el usuario, encriptados en tránsito, sin publicidad ni venta a terceros.
   - Subir ícono `512×512`, gráfico de funciones `1024×500` y 2–4 capturas móviles.
   - Subir el `.aab` en **Prueba cerrada** (o Producción) y enviar a revisión.

---

## 3. Publicar en Apple App Store (iOS)

Desde una Mac con Xcode instalado:

1. Generar el proyecto iOS (una sola vez):
   ```bash
   pnpm exec cap add ios
   pnpm run cap:sync
   ```
2. Abrir en Xcode:
   ```bash
   pnpm run cap:ios
   ```
3. Seleccionar tu Team en **Signing & Capabilities**, verificar el Bundle ID `app.cuentasenorden.mobile`.
4. **Product → Archive → Distribute App → App Store Connect**.
5. En **App Store Connect**, completar ficha, capturas, URL de privacidad (`/privacidad`) y enviar a revisión.
