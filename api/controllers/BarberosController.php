<?php
final class BarberosController
{
    /** Lista pública de barberos activos (la usa el cliente para elegir). */
    public static function listar(): void
    {
        $filas = Database::conexion()->query(
            "SELECT u.id, u.nombre, b.especialidad, b.descripcion, b.foto_url
               FROM usuarios u JOIN barberos b ON b.usuario_id = u.id
              WHERE u.rol = 'barbero' AND u.activo = 1
              ORDER BY u.nombre"
        )->fetchAll();
        foreach ($filas as &$f) {
            $f['id'] = (int) $f['id'];
        }
        Respuesta::json(['barberos' => $filas]);
    }

    /** GET /barberos/{id}/mes?anio=2026&mes=12&servicio_id=1 */
    public static function mes(array $p): void
    {
        $id = self::barberoActivo($p['id']);
        $anio = (int) ($_GET['anio'] ?? date('Y'));
        $mes  = (int) ($_GET['mes'] ?? date('n'));
        if ($mes < 1 || $mes > 12 || $anio < 2000 || $anio > 2100) {
            Respuesta::error('Mes no válido', 422);
        }
        $servicio = ServiciosController::paraReservar($_GET['servicio_id'] ?? null);
        Respuesta::json([
            'anio'         => $anio,
            'mes'          => $mes,
            'fecha_limite' => Agenda::fechaLimite(),
            'dias'         => Agenda::mes($id, $anio, $mes, $servicio['duracion_min']),
        ]);
    }

    /** GET /barberos/{id}/dia?fecha=2026-12-22&servicio_id=1 */
    public static function dia(array $p): void
    {
        $id = self::barberoActivo($p['id']);
        $fecha = Agenda::validarFecha($_GET['fecha'] ?? null);
        $servicio = ServiciosController::paraReservar($_GET['servicio_id'] ?? null);
        $u = Auth::usuario();
        $horas = Agenda::dia($id, $fecha, $servicio['duracion_min'], $u ? (int) $u['id'] : null);
        // Al cliente no se le dice a qué cita pertenece cada intervalo
        foreach ($horas as &$h) {
            unset($h['cita_id'], $h['inicio_cita']);
        }
        Respuesta::json(['fecha' => $fecha, 'intervalo' => Agenda::intervalo(), 'horas' => $horas]);
    }

    public static function barberoActivo(mixed $id): int
    {
        $st = Database::conexion()->prepare(
            "SELECT u.id FROM usuarios u JOIN barberos b ON b.usuario_id = u.id
              WHERE u.id = ? AND u.rol = 'barbero' AND u.activo = 1"
        );
        $st->execute([(int) $id]);
        $encontrado = $st->fetchColumn();
        if (!$encontrado) {
            Respuesta::error('Barbero no encontrado', 404);
        }
        return (int) $encontrado;
    }
}
