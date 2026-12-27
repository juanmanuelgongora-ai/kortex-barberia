<?php
/** Correos que se envían cuando pasa algo con una cita. */
final class Avisos
{
    /** $cita debe traer: fecha, hora, cliente_nombre, cliente_email, barbero_nombre, barbero_email */
    public static function citaReservada(array $c): void
    {
        $cuando = self::cuando($c);
        Correo::enviar($c['cliente_email'], $c['cliente_nombre'], 'Tu cita quedó reservada',
            '<p>Hola ' . Correo::e($c['cliente_nombre']) . ',</p>'
            . '<p>Tu cita ' . self::servicio($c, 'de ') . 'con <b>' . Correo::e($c['barbero_nombre']) . '</b> quedó reservada para el <b>' . $cuando . '</b>.</p>'
            . '<p>Si no puedes asistir, cancélala desde tu menú para liberar el turno.</p>',
            ['Ver mis citas', Correo::url('/cliente')]);

        Correo::enviar($c['barbero_email'], $c['barbero_nombre'], 'Nueva cita: ' . $c['cliente_nombre'],
            '<p>' . Correo::e($c['cliente_nombre']) . ' reservó contigo ' . self::servicio($c) . 'el <b>' . $cuando . '</b>.</p>'
            . self::contacto($c),
            ['Ver mi agenda', Correo::url('/barbero')]);
    }

    /** El barbero agendó la cita por el cliente (llamada o en persona). */
    public static function citaReservadaPorBarbero(array $c): void
    {
        if (!$c['cliente_email']) {
            return;
        }
        Correo::enviar($c['cliente_email'], $c['cliente_nombre'], 'Te agendamos una cita',
            '<p>Hola ' . Correo::e($c['cliente_nombre']) . ',</p>'
            . '<p><b>' . Correo::e($c['barbero_nombre']) . '</b> te agendó ' . self::servicio($c) . 'para el <b>'
            . self::cuando($c) . '</b>.</p>'
            . '<p>Puedes ver o cancelar la cita desde tu menú.</p>',
            ['Ver mis citas', Correo::url('/cliente')]);
    }

    /** Recordatorio que se envía el día anterior. */
    public static function recordatorio(array $c): bool
    {
        if (!$c['cliente_email']) {
            return false;
        }
        return Correo::enviar($c['cliente_email'], $c['cliente_nombre'], 'Recordatorio: mañana tienes cita',
            '<p>Hola ' . Correo::e($c['cliente_nombre']) . ',</p>'
            . '<p>Te recordamos tu cita ' . self::servicio($c, 'de ') . 'con <b>' . Correo::e($c['barbero_nombre']) . '</b> el <b>'
            . self::cuando($c) . '</b>.</p>'
            . '<p>Si ya no puedes asistir, cancélala desde tu menú para que otra persona pueda usar el turno.</p>',
            ['Ver mis citas', Correo::url('/cliente')]);
    }

    public static function canceladaPorCliente(array $c): void
    {
        Correo::enviar($c['barbero_email'], $c['barbero_nombre'], 'Cita cancelada por el cliente',
            '<p>' . Correo::e($c['cliente_nombre']) . ' canceló su cita del <b>' . self::cuando($c) . '</b>.</p>'
            . '<p>Ese turno quedó libre otra vez para otros clientes.</p>',
            ['Ver mi agenda', Correo::url('/barbero')]);
    }

    public static function canceladaPorBarbero(array $c, ?string $motivo): void
    {
        $txtMotivo = $motivo ? '<p>Motivo: <i>' . Correo::e($motivo) . '</i></p>' : '';
        Correo::enviar($c['cliente_email'], $c['cliente_nombre'], 'Tu cita fue cancelada',
            '<p>Hola ' . Correo::e($c['cliente_nombre']) . ',</p>'
            . '<p>Lo sentimos: <b>' . Correo::e($c['barbero_nombre']) . '</b> tuvo que cancelar tu cita del <b>'
            . self::cuando($c) . '</b>.</p>' . $txtMotivo
            . '<p>Puedes reservar otro turno cuando quieras.</p>',
            ['Reservar otro turno', Correo::url('/cliente/reservar')]);
    }

    public static function recuperarPassword(string $email, string $nombre, string $enlace, int $minutos): void
    {
        Correo::enviar($email, $nombre, 'Restablece tu contraseña',
            '<p>Hola ' . Correo::e($nombre) . ',</p>'
            . '<p>Recibimos una solicitud para cambiar la contraseña de tu cuenta. El enlace sirve una sola vez y vence en '
            . $minutos . ' minutos.</p>'
            . '<p>Si no fuiste tú, ignora este correo: tu contraseña sigue igual.</p>',
            ['Crear nueva contraseña', $enlace]);
    }

    /** Datos completos de una cita para los correos (el cliente puede no tener cuenta). */
    public static function datosCita(int $citaId): ?array
    {
        $st = Database::conexion()->prepare(
            "SELECT c.id, c.fecha, TIME_FORMAT(c.hora, '%H:%i') AS hora, c.duracion_min,
                    COALESCE(cl.nombre, c.invitado_nombre, 'Cliente') AS cliente_nombre, cl.email AS cliente_email,
                    COALESCE(cl.telefono, c.invitado_telefono) AS cliente_telefono,
                    b.nombre AS barbero_nombre, b.email AS barbero_email, s.nombre AS servicio_nombre
               FROM citas c
               JOIN usuarios b       ON b.id  = c.barbero_id
               LEFT JOIN usuarios cl ON cl.id = c.cliente_id
               LEFT JOIN servicios s ON s.id  = c.servicio_id
              WHERE c.id = ?"
        );
        $st->execute([$citaId]);
        return $st->fetch() ?: null;
    }

    private static function servicio(array $c, string $prefijo = 'una cita de '): string
    {
        return empty($c['servicio_nombre']) ? '' : $prefijo . '<b>' . Correo::e($c['servicio_nombre']) . '</b> ';
    }

    private static function cuando(array $c): string
    {
        $dias  = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
        $meses = ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
                  'septiembre', 'octubre', 'noviembre', 'diciembre'];
        $t = strtotime("{$c['fecha']} {$c['hora']}");
        $fin = $t + (int) ($c['duracion_min'] ?? 60) * 60;
        $fmt = fn($ts) => date('g:i', $ts) . ' ' . (date('G', $ts) < 12 ? 'a. m.' : 'p. m.');
        return $dias[(int) date('N', $t)] . ' ' . date('j', $t) . ' de ' . $meses[(int) date('n', $t)]
             . ', de ' . $fmt($t) . ' a ' . $fmt($fin);
    }

    private static function contacto(array $c): string
    {
        $tel = $c['cliente_telefono'] ? 'Tel: ' . Correo::e($c['cliente_telefono']) . ' · ' : '';
        return '<p style="color:#555">' . $tel . 'Correo: ' . Correo::e((string) $c['cliente_email']) . '</p>';
    }
}
