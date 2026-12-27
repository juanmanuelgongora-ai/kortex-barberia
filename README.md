# Kortex · Barbería con reservas en línea

Aplicación web para una barbería real. Los clientes eligen barbero, servicio, día y hora; los barberos manejan su agenda; y el dueño ve cómo va el negocio.

**Stack:** React 19 + Vite · PHP 8 (API REST sin framework) · MySQL / MariaDB · Apache

![Portada](docs/capturas/inicio.jpg)

## Funciones

### Cliente
- Registro e inicio de sesión, recuperación de contraseña por correo.
- Reserva en 5 pasos: **barbero → servicio → día → hora → confirmar**.
- Calendario del mes con los días libres, llenos o de descanso, y horas en intervalos de 30 minutos.
- La agenda sabe cuánto dura cada servicio: si no alcanza antes de la siguiente cita o del cierre, la hora aparece como *"No alcanza"*.
- Ver, cancelar y limpiar su historial de citas. Correo de confirmación y recordatorio el día anterior.

### Barbero
- Calendario mensual con todas sus citas y el detalle de cada día.
- **Agenda clientes por teléfono o que llegan en persona**, con o sin cuenta.
- Marca citas como atendidas o *"No asistió"*; ve cuántas veces lo ha visitado o le ha faltado cada cliente.
- Botón de **WhatsApp** para escribirle al cliente.
- Define su horario semanal, descansos y días libres, y edita su foto y presentación.

### Administrador (dueño)
- **Resumen del mes:** ingresos, citas, inasistencias, clientes nuevos, gráfica por día, rendimiento por barbero y servicios más pedidos.
- Agenda del día de todos los barberos en columnas.
- Crear, editar y desactivar barberos (al desactivar, se cancelan sus citas y se avisa a los clientes).
- Servicios con precio y duración.
- Clientes frecuentes y los que más faltan.

| Reserva | Panel del barbero |
|---|---|
| ![Reserva](docs/capturas/reservar.jpg) | ![Barbero](docs/capturas/barbero.jpg) |

| Resumen del negocio | Agenda de todos los barberos |
|---|---|
| ![Administrador](docs/capturas/admin.jpg) | ![Agenda](docs/capturas/agenda.jpg) |

<p align="center">
  <img src="docs/capturas/movil-cliente.jpg" width="260" alt="Menú del cliente en el celular" />
  <img src="docs/capturas/movil-reservar.jpg" width="260" alt="Reserva desde el celular" />
</p>

## Detalles técnicos destacados

- **Sin reservas dobles:** cada reserva se valida dentro de una transacción que bloquea la agenda del barbero (`SELECT … FOR UPDATE`), además de un índice único en la base de datos.
- **Agenda con duración variable:** el cálculo de disponibilidad (`api/servicios/Agenda.php`) cruza el horario semanal, los descansos y la duración de cada cita.
- **Seguridad:**
  - contraseñas con `password_hash`
  - bloqueo temporal tras varios intentos fallidos (por correo y por IP)
  - sesiones que se cierran en otros dispositivos al cambiar la contraseña
  - cookies `HttpOnly` / `SameSite`
  - consultas preparadas con PDO
  - subida de fotos validada y sin ejecución de PHP en la carpeta
- **Recordatorios automáticos** por tarea programada (cron) o, sin configurar nada, en la primera visita después de las 6 p. m.
- **Responsive:** probado en celular, tablet e iPad.
- **Ley 1581 de 2012:** política de tratamiento de datos y aceptación en el registro.

## Estructura

```
api/            API en PHP (index.php = rutas)
  core/         Router, base de datos, autenticación, validación
  controllers/  Lógica de cada grupo de rutas
  servicios/    Agenda, citas, correos (PHPMailer), recordatorios, fotos
  tareas/       Scripts de consola: recordatorios y datos de demostración
database/       schema.sql (instalación nueva) y migraciones
frontend/       React + Vite
  src/paginas/  Pantallas
  src/agenda/   Calendario y selección de horas del cliente
  src/barbero/  Panel del barbero
  src/admin/    Panel del administrador
docs/           Capturas y guía de producción
```

## Probarlo en tu computador

Requisitos: [XAMPP](https://www.apachefriends.org/) (PHP 8.1+ y MySQL/MariaDB) y [Node.js](https://nodejs.org/) 20+.

1. Copia la carpeta en `C:\xampp\htdocs\barberia` e inicia **Apache** y **MySQL**.
2. Importa `database/schema.sql` (HeidiSQL o phpMyAdmin).
3. Copia `api/config/config.example.php` como `api/config/config.php`.
4. (Opcional) Carga datos de ejemplo:
   ```
   C:\xampp\php\php.exe api\tareas\datos_demo.php --si
   ```
5. Inicia el frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```
6. Abre http://localhost:5173

**Cuentas de prueba**

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@barberia.local` | `Admin-61b96e2b` |
| Barbero (datos demo) | `carlos@demo.barberia` | `demo1234` |
| Cliente (datos demo) | `santiago@demo.barberia` | `demo1234` |

Los correos, en modo de prueba, se guardan como archivos `.html` en `api/storage/correos/`.

Más detalles (rutas de la API, reglas de la agenda, correos) en [LEEME.md](LEEME.md). Para publicarlo en un hosting, mira [docs/PRODUCCION.md](docs/PRODUCCION.md).

## Autor

**Juan Manuel Góngora** · [GitHub](https://github.com/juanmanuelgongora-ai)

Este código se publica como portafolio. Todos los derechos reservados: ver [LICENSE](LICENSE).
