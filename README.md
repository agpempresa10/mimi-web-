# MiMi moda y complementos (MYC)

Tienda online de ropa. Angular 21 + Tailwind (frontend) y Spring Boot 3.5 (backend, Java 21, sin base de datos: el catálogo está en `Catalogo.java`). Pagos con **Stripe Checkout**.

Pantallas: inicio, tienda (categorías y subcategorías, novedades, ofertas, buscador, filtros y orden), ficha de producto (color, talla, stock y relacionados), favoritos, bolsa, pago, pedido confirmado, sobre nosotras, envíos y devoluciones, condiciones de venta, aviso legal, privacidad, cookies y página 404.

Categorías: Ropa (Conjuntos, Abrigos y chaquetas, Pantalones, Blusas y camisetas), Calzado (Botas, Bailarinas, Sandalias), Bolsos, Complementos y MiMi Kids (Ropa, Calzado, Complementos). Tallas: mujer talla única y XS a XL, calzado 36 a 41; MiMi Kids de la 00 a 14 años y calzado del 19 al 36.

## Arrancar en local

Terminal 1 (backend, puerto 8090):

    cd backend
    ./mvnw spring-boot:run

Terminal 2 (frontend, puerto 4210):

    cd frontend
    npm install
    npm start

Abre http://localhost:4210. En desarrollo, el frontend redirige `/api` al backend (`frontend/proxy.conf.js`). Si el puerto 8090 está ocupado, arranca el backend con `PORT=8091` y el frontend con `BACKEND_URL=http://localhost:8091`.

Tests del backend: `cd backend && ./mvnw test`

## Cuentas de usuario

- Icono de usuario arriba a la derecha: abre una ventana para **iniciar sesión** o **crear cuenta**. La zona privada es `/cuenta` (datos, pedidos, direcciones y contraseña, con opción de borrar la cuenta).
- Las cuentas, direcciones y pedidos se guardan en una base de datos. Por defecto es un archivo local (`backend/data/`, H2, no hay que instalar nada y no se sube a git). Para PostgreSQL arranca con `DB_URL`, `DB_USER` y `DB_PASSWORD` (p. ej. `DB_URL=jdbc:postgresql://localhost:5432/mimi`).
- Las contraseñas se guardan con BCrypt y la sesión es un token aleatorio que caduca a los 30 días.
- **Panel de administración (`/admin`):** resumen de ventas, pedidos (con cambio de estado) y usuarias (buscar, cambiar rol, eliminar). Las cuentas administradoras se definen con el email en `admin.emails` de `application.properties` o con la variable `ADMIN_EMAILS` (varios separados por comas). Hay que reiniciar el backend para que surta efecto.
- **Recuperar contraseña:** todavía no hay servicio de email, así que el enlace sale en la consola del backend (línea `RECUPERAR CONTRASEÑA`). Cuando haya correo, solo hay que enviarlo desde `CuentaService.recuperar`.

## Pasarela de pago (Stripe)

Sin configurar nada, la tienda funciona en **modo demo**: el botón de pagar simula el pago (no cobra nada) y en el carrito se ve un aviso. Así se puede probar todo el recorrido.

Para cobrar de verdad:

1. Crea una cuenta en https://dashboard.stripe.com y copia la clave secreta (`sk_test_...` para pruebas, `sk_live_...` para cobrar).
2. Arranca el backend con la clave como variable de entorno (nunca la escribas en el código ni la subas a git):

       STRIPE_SECRET_KEY=sk_test_xxx ./mvnw spring-boot:run

3. Prueba un pago con la tarjeta de test `4242 4242 4242 4242`, cualquier fecha futura y cualquier CVC.
4. **Webhook** (confirmación fiable del pago, aunque el cliente cierre el navegador): en Stripe › Desarrolladores › Webhooks, añade `https://TU-DOMINIO/api/pagos/webhook` con los eventos `checkout.session.completed`, `checkout.session.async_payment_succeeded` y `checkout.session.async_payment_failed`, y pon su secreto en `STRIPE_WEBHOOK_SECRET`. En local: `stripe listen --forward-to localhost:8090/api/pagos/webhook`.
5. En Stripe › Configuración › Métodos de pago activa los que quieras (tarjeta, Apple Pay, Google Pay, Klarna, PayPal...). En Configuración › Emails activa los recibos para clientes y los avisos de pago nuevo para ti.

Cómo funciona: el carrito solo manda ids, talla, color y cantidad; el backend recalcula los precios con el catálogo (no se pueden manipular desde el navegador), crea la sesión de Stripe con envío fijo y recogida de dirección y teléfono, y el cliente paga en la página segura de Stripe. Los pedidos se ven en el panel de Stripe (Pagos), con talla y color de cada artículo, y quedan registrados en el log del backend (`PEDIDO PAGADO ...`).

## Antes de publicar

- Rellena en `backend/src/main/resources/application.properties` el titular, NIF, dirección y email: salen en el aviso legal, la privacidad y las condiciones de venta (mientras falten se ven resaltados en amarillo). Conviene que un asesor revise los textos legales.
- Precios reales en `backend/src/main/java/com/tienda/ropa/Catalogo.java`.
- Variables de entorno del backend en producción: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `TIENDA_URL_PUBLICA` (p. ej. `https://mimimoda.es`, a donde vuelve el cliente al pagar) y `TIENDA_CORS_ORIGINS` si frontend y backend van en dominios distintos.
- Frontend: `npm run build` genera `frontend/dist/tienda-frontend/browser`. Lo ideal es servirlo en el mismo dominio que el backend (por ejemplo con nginx: `/api` al backend y el resto a `index.html`). Si el backend va en otro dominio, pon su URL en `frontend/src/environments/environment.ts`.

## Dónde cambiar cosas

- Datos de la tienda (dirección, horario, teléfono/WhatsApp), coste de envío y envío gratis a partir de X €: `backend/src/main/resources/application.properties`. Ese archivo se lee como ISO-8859-1: escribe la ñ y las tildes con su código (`\u00f1`, `\u00e1`...). Dirección, horario y WhatsApp están también en `TIENDA_FISICA` de `frontend/src/app/services/tienda.service.ts` y en `frontend/src/environments/environment.ts` (botón flotante).
- Categorías y subcategorías: en `Catalogo.java` (campos categoría y tipo de cada producto) y en `CATEGORIAS` / `TIPOS_*` de `tienda.service.ts` (menús).
- Texto de "Sobre nosotras": `frontend/src/app/pages/sobre-nosotras/sobre-nosotras.ts`
- Logo: `frontend/public/img/logo-mimi.webp` (web), `logo-mimi-grande.jpg` (al compartir enlaces) y `frontend/public/apple-touch-icon.png`
- Productos (precios, colores, tallas, stock, fotos): `backend/src/main/java/com/tienda/ropa/Catalogo.java`. **El stock limita las compras**: no se pueden pedir más unidades de un producto (sumando tallas y colores) que las que indica, así que mantenlo al día; con stock 0 sale como agotado.
- Colores de marca: `frontend/tailwind.config.js` (`pine` es el rosa frambuesa del logo; cumple contraste AA con texto blanco)
- Fotos: `frontend/public/img/productos/<id>.jpg` (vertical 3:4). Si falta, se ve un degradado.
- Tipografías: `frontend/src/index.html`
- Textos legales: `frontend/src/app/pages/legal/legal.ts`
- Iconos: si usas uno nuevo de Material Symbols, añádelo a `icon_names` en `frontend/src/index.html` (en orden alfabético).
