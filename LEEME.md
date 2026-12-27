# Kortex · Barbería

Página web de reservas para una barbería: API en PHP + MySQL y frontend en React (Vite).

## Estructura

```
barberia/
├── api/            API en PHP (la sirve Apache de XAMPP)
│   ├── config/     config.php (contraseñas, no subir a GitHub)
│   ├── controllers/ lógica de cada grupo de rutas
│   ├── core/       conexión a BD, router, sesión y respuestas JSON
│   └── index.php   punto de entrada y rutas
├── database/
│   └── schema.sql  tablas + usuario administrador inicial
└── frontend/       React + Vite
```

> Presentación del proyecto y capturas: [README.md](README.md). Publicarlo en un hosting: [docs/PRODUCCION.md](docs/PRODUCCION.md).

## Puesta en marcha

1. En XAMPP, inicia **Apache** y **MySQL**.
2. En HeidiSQL, conéctate a tu MySQL local y abre **Archivo > Ejecutar archivo SQL…** con `database/schema.sql`.
3. Abre http://localhost/barberia/api/salud . Debe responder `"api":"ok"`.
4. En una terminal (vuelve a correr `npm install` cada vez que cambie `package.json`):
   ```
   cd C:\xampp\htdocs\barberia\frontend
   npm install
   npm run dev
   ```
5. Abre http://localhost:5173 . La tarjeta "Estado del sistema" debe mostrar todo en ok.

## Administrador inicial

- Email: `admin@barberia.local`
- Contraseña: `Admin-61b96e2b` (cámbiala cuando exista la opción)

## Roles

- **Administrador**: en `/admin` ve el resumen del mes (ingresos, citas, faltas), la agenda del día de todos
  los barberos, maneja barberos y servicios, y consulta clientes frecuentes y los que más faltan.
- **Barbero**: lo crea el administrador; entra con el correo y la contraseña que este le asigne.
- **Cliente**: se registra solo en `/registro`.

Cualquiera puede cambiar su contraseña en `/cuenta`.

## Rutas de la API

| Método | Ruta | Quién |
|---|---|---|
| POST | /api/auth/registro | público (crea cliente; exige `acepta_politica: true`) |
| POST | /api/auth/login | público |
| POST | /api/auth/logout | con sesión |
| PUT | /api/auth/perfil | con sesión (nombre, teléfono, correo) |
| POST | /api/auth/olvide | público (envía enlace de recuperación) |
| POST | /api/auth/restablecer | público (token del correo + nueva contraseña) |
| GET | /api/auth/yo | público (usuario actual o null) |
| PUT | /api/auth/password | con sesión |
| GET | /api/catalogo | público (servicios activos con precio y duración) |
| GET | /api/barberos | público (barberos activos) |
| GET | /api/barberos/{id}/mes?anio=&mes=&servicio_id= | público (resumen del mes) |
| GET | /api/barberos/{id}/dia?fecha=&servicio_id= | público (horas del día) |
| POST | /api/citas | cliente (reservar) |
| GET | /api/citas/mias | cliente |
| POST | /api/citas/{id}/cancelar | cliente |
| GET/PUT | /api/barbero/horario | barbero (horario semanal) |
| GET/POST | /api/barbero/bloqueos | barbero (descansos) |
| DELETE | /api/barbero/bloqueos/{id} | barbero |
| GET | /api/barbero/calendario?anio=&mes= | barbero (citas del mes) |
| GET | /api/barbero/dia?fecha= | barbero (detalle del día) |
| GET | /api/barbero/citas?desde=&hasta= | barbero |
| POST | /api/barbero/citas | barbero (agendar a un cliente con o sin cuenta) |
| GET | /api/barbero/clientes?q= | barbero (buscar clientes registrados) |
| POST | /api/barbero/citas/{id}/completar, /no_asistio o /cancelar | barbero |
| GET/POST | /api/admin/barberos | admin |
| PUT | /api/admin/barberos/{id} | admin |
| GET/POST | /api/admin/servicios | admin |
| PUT | /api/admin/servicios/{id} | admin |
| GET | /api/admin/resumen?anio=&mes= | admin (estadísticas del mes) |
| GET | /api/admin/agenda?fecha= | admin (citas del día de todos) |
| GET | /api/admin/clientes?q=&orden= | admin |
| POST | /api/admin/recordatorios | admin (enviar ya los recordatorios de mañana) |

## Agenda

- La agenda va en intervalos de 30 minutos (`intervalo_min`). Cada cita dura lo que dura su **servicio**
  (Corte 1 h, Barba 30 min, Corte + barba 1 h 30…) y solo se puede reservar si cabe completa antes
  de la siguiente cita, de un descanso o del cierre. Si no cabe, el cliente ve la hora como "No alcanza".
- Los servicios, sus precios y duraciones se manejan en `/admin` > Servicios.
- El barbero puede agendar desde su calendario (botón "Agendar" en una hora libre) a un cliente
  registrado o a alguien sin cuenta (solo nombre y teléfono).
- **Faltas:** cuando pasa la hora, el barbero puede marcar "No asistió". Con `max_inasistencias` (3)
  faltas en `dias_inasistencias` (90) días el cliente ya no puede reservar en línea; el barbero sí puede agendarlo.
- Al crear un barbero se le da un horario inicial: lunes a sábado, 9:00-12:00 y 14:00-19:00.
  Para barberos creados antes, ejecuta una vez `database/horario_por_defecto.sql` en HeidiSQL.
- Reglas configurables en `api/config/config.php` (ver `config.example.php`):
  días máximos para reservar (60), citas pendientes por cliente (3) y horas mínimas para cancelar (1).

## Correos

La API envía correos al reservar, al cancelar (cliente o barbero) y para recuperar la contraseña.

- **Modo de prueba (por defecto):** no se envía nada; cada correo se guarda como `.html` en
  `api/storage/correos/`. Ábrelo con doble clic para verlo, y usa su botón para probar el enlace.
- **Envío real con Gmail:** en `api/config/config.php` agrega el bloque `'correo'` de
  `config.example.php` con `'modo' => 'smtp'`, tu correo y una *contraseña de aplicación*
  (https://myaccount.google.com/apppasswords, requiere verificación en 2 pasos).
- La librería PHPMailer va incluida en `api/lib/PHPMailer` (no hace falta Composer).
- Para la base de datos existente, ejecuta una vez `database/migracion_002_recuperar_password.sql`.

### Recordatorio del día anterior

A cada cliente con cuenta le llega un correo el día antes de su cita (una sola vez por cita). Hay tres formas:

1. **Automático (por defecto):** desde las 6 p. m. (`recordatorios_hora`), la primera visita a la página
   envía los recordatorios de mañana. No hay que instalar nada, pero necesita que alguien abra la página.
2. **Botón** en `/admin` > Resumen: "Enviar recordatorios de mañana".
3. **Tarea programada** (lo más confiable, sobre todo en producción):
   - Windows: Programador de tareas > Crear tarea básica > Diariamente 6:00 p. m. > Iniciar un programa:
     `C:\xampp\php\php.exe` con argumento `C:\xampp\htdocs\barberia\api\tareas\recordatorios.php`
   - Hosting con cron: `0 18 * * * php /ruta/a/api/tareas/recordatorios.php`

## Actualizar una base de datos existente

Ejecuta en HeidiSQL, en orden, las migraciones que no hayas corrido: `migracion_002…`, `migracion_003…`,
`migracion_004…`, `migracion_005_servicios_y_mas.sql` (servicios, duración, clientes sin cuenta,
"No asistió" y recordatorios) y `migracion_006_politica_datos.sql` (aceptación de la política de datos). Todas se pueden correr más de una vez sin dañar nada.

## Diseño e imágenes

- Datos de la barbería (nombre, dirección, teléfono, WhatsApp, Instagram, horario y servicios):
  edítalos en `frontend/src/config/negocio.js`.
- Fotos de la portada, servicios, galería y login: `frontend/public/img/`. Son fotos libres de uso
  (ver `CREDITOS.txt`); reemplázalas por fotos reales con el mismo nombre de archivo.
- Fotos de los barberos: las sube el administrador (clic en la foto en su panel) o cada barbero en
  *Mi perfil*. Se guardan en `api/uploads/barberos/`.

## Datos de demostración

Para mostrar el proyecto con información de ejemplo (3 barberos, 8 clientes y unas 280 citas del último mes
y los próximos días), ejecuta en una base de **prueba**:

```
C:\xampp\php\php.exe api\tareas\datos_demo.php --si
```

Todas las cuentas de ejemplo usan la contraseña `demo1234` (por ejemplo `carlos@demo.barberia` y `santiago@demo.barberia`).
