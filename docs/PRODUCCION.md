# Publicar la barbería en internet

Guía paso a paso para subir la aplicación a un hosting compartido con **cPanel**, que es lo más común y económico en Colombia: Hostinger, Banahosting, Colombia Hosting, etc.

## 0. Lo que necesitas

- Un hosting con **PHP 8.1 o superior**, **MySQL/MariaDB**, Apache con `.htaccess` y **SSL gratis** (Let's Encrypt / AutoSSL). Casi todos los planes de cPanel lo traen.
- Un dominio, por ejemplo `mibarberia.com`.
- Un correo para enviar las notificaciones: el del hosting (`reservas@mibarberia.com`) o Gmail con contraseña de aplicación.

La aplicación va en la **raíz del dominio**: `https://mibarberia.com` para la página y `https://mibarberia.com/api` para la API.

## 1. Datos del negocio

Antes de compilar, edita `frontend/src/config/negocio.js`:

- nombre, eslogan, dirección, teléfono y WhatsApp
- Instagram
- horario
- **correo y NIT**, que aparecen en la política de datos

Revisa también el texto de `frontend/src/paginas/Privacidad.jsx`. Lo ideal es que un abogado le dé una mirada.

## 2. Compilar el frontend

En tu computador:

```
cd C:\xampp\htdocs\barberia\frontend
npm install
npm run build
```

Se crea la carpeta `frontend/dist`. Esa es la versión de producción.

Si quieres probarla antes de subirla, con XAMPP encendido ejecuta `npm run preview` y abre la dirección que muestra.

## 3. Base de datos

1. En cPanel, entra a **Bases de datos MySQL**:
   1. crea una base (queda como `usuario_barberia`);
   2. crea un usuario con una contraseña fuerte;
   3. agrégalo a la base con **todos los privilegios**.
2. Abre **phpMyAdmin**, selecciona esa base y ve a **Importar**.
3. Abre `database/schema.sql` en un editor y **borra estas líneas del principio**, porque en el hosting la base ya existe con otro nombre:
   ```sql
   CREATE DATABASE IF NOT EXISTS barberia
     CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   USE barberia;
   ```
4. Importa el archivo.

No cargues los datos de demostración en la base de la barbería real.

## 4. Subir los archivos

Con el **Administrador de archivos** de cPanel o con FileZilla (FTP), dentro de `public_html/`:

| De tu computador | Al hosting |
|---|---|
| Todo lo que hay **dentro** de `frontend/dist/`, incluido el archivo oculto `.htaccess` | `public_html/` |
| La carpeta `api/` completa | `public_html/api/` |

Al final debe verse así:

```
public_html/
  .htaccess        ← viene de dist (rutas de React y https)
  index.html
  assets/
  img/
  favicon.svg
  api/
    .htaccess
    index.php
    config/  core/  controllers/  servicios/  lib/  tareas/  storage/  uploads/
```

Si el Administrador de archivos no muestra el `.htaccess`, activa **Configuración > Mostrar archivos ocultos**.

Dale permisos de escritura (755 o 775) a `api/storage/` y `api/uploads/barberos/`.

## 5. Configuración (`api/config/config.php`)

Copia `config.example.php` como `config.php` dentro de `public_html/api/config/` y cambia:

```php
'db' => [
    'host'     => 'localhost',
    'port'     => 3306,
    'nombre'   => 'usuario_barberia',     // la base que creaste
    'usuario'  => 'usuario_barbero',      // el usuario que creaste
    'password' => 'la-contraseña-fuerte',
],
'cors_origenes' => [],                    // la página y la API están en el mismo dominio
'debug'         => false,                 // no mostrar errores internos
'cookie_segura' => true,                  // la sesión solo viaja por https
'app_url'       => 'https://mibarberia.com',
```

### Correo real

**Opción A: correo del hosting.** Crea la cuenta en cPanel, en **Cuentas de correo**:

```php
'correo' => [
    'modo'             => 'smtp',
    'host'             => 'mail.mibarberia.com',   // cPanel lo muestra en "Conectar dispositivos"
    'puerto'           => 465,
    'usuario'          => 'reservas@mibarberia.com',
    'password'         => 'contraseña-del-correo',
    'remitente'        => 'reservas@mibarberia.com',
    'nombre_remitente' => 'Kortex Barbería',
],
```

**Opción B: Gmail.**
1. Activa la verificación en 2 pasos.
2. Crea una contraseña de aplicación en https://myaccount.google.com/apppasswords.
3. Configura:
   - `'host' => 'smtp.gmail.com'`
   - `'puerto' => 587`
   - tu correo como usuario
   - la contraseña de aplicación

La opción A llega mejor a la bandeja de entrada, porque el correo sale del mismo dominio.

## 6. HTTPS

En cPanel, entra a **SSL/TLS Status** y ejecuta **Run AutoSSL**. Puede tardar unos minutos.

El `.htaccess` ya manda automáticamente de `http://` a `https://`.

## 7. Primer ingreso

1. Abre `https://mibarberia.com/api/salud`. Debe responder `"api":"ok","base_de_datos":"ok"`.
2. Entra con `admin@barberia.local` / `Admin-61b96e2b`.
3. **Cambia la contraseña en Mi cuenta de inmediato.** El panel muestra un aviso mientras no lo hagas.
4. Si quieres, cambia también el correo del administrador por uno real.
5. Crea los barberos y revisa los servicios y precios.
6. Haz una reserva de prueba con una cuenta de cliente y verifica que llegue el correo.

## 8. Recordatorios del día anterior (cron)

En cPanel, entra a **Trabajos de Cron** y agrega uno que se ejecute **todos los días a las 6:00 p. m.**:

```
/usr/local/bin/php /home/TU_USUARIO/public_html/api/tareas/recordatorios.php
```

Para saber la ruta exacta de PHP, cPanel la muestra en "Trabajos de Cron". La hora del servidor puede no ser la de Colombia, así que revísala.

Con el cron funcionando, en `config.php` pon `'recordatorios_hora' => false` para desactivar el envío automático por visitas.

## 9. Copias de seguridad

1. **Automáticas del hosting:** la mayoría de planes guarda copias diarias. Revisa en cPanel la sección **Copias de seguridad** o **JetBackup**.
2. **Copia propia de la base de datos (recomendado):** agrega otro trabajo de cron diario, por ejemplo a las 2:00 a. m.:
   ```
   mkdir -p ~/respaldos && mysqldump -u usuario_barbero -p'la-contraseña-fuerte' usuario_barberia | gzip > ~/respaldos/barberia-$(date +\%F).sql.gz && find ~/respaldos -name "*.sql.gz" -mtime +30 -delete
   ```
   Guarda una copia diaria fuera de `public_html` y borra las de más de 30 días. El `\%` es necesario dentro del cron.
3. **Una vez al mes**, descarga un respaldo a tu computador o a Google Drive.
4. Respalda también `public_html/api/uploads/`, donde están las fotos de los barberos.

## 10. Actualizar la aplicación más adelante

1. Si hay una migración nueva en `database/`, impórtala en phpMyAdmin. Si la migración tiene la línea `USE barberia;`, bórrala antes de importarla.
2. Ejecuta `npm run build` de nuevo y reemplaza en `public_html/` el `index.html` y la carpeta `assets/`.
3. Sube los archivos de `api/` que cambiaron, **sin reemplazar `config/config.php`**.

## Lista final

- [ ] Datos reales en `negocio.js` y política de datos revisada
- [ ] `debug => false`, `cookie_segura => true`, `app_url` con https
- [ ] Contraseña del administrador cambiada
- [ ] Correo real probado (reserva, cancelación y recuperación de contraseña)
- [ ] HTTPS activo
- [ ] Cron de recordatorios y de respaldos creados
- [ ] `api/config/config.php` **no** está en GitHub
