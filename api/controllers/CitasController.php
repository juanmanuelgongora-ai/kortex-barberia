<?php
final class CitasController
{
    /** POST /citas  { barbero_id, servicio_id, fecha, hora }  (solo clientes) */
    public static function crear(): void
    {
        $u = Auth::requerir('cliente');
        $datos = Peticion::json();
        $barberoId = BarberosController::barberoActivo($datos['barbero_id'] ?? 0);
        $servicio = ServiciosController::paraReservar($datos['servicio_id'] ?? null);
        $fecha = Agenda::validarFecha(Peticion::texto('fecha', true, 10));
        $hora  = Agenda::validarHora(Peticion::texto('hora', true, 5));

        // Clientes que faltan mucho sin avisar no pueden reservar en línea
        $maxFaltas = (int) Config::get('max_inasistencias', 3);
        if ($maxFaltas > 0 && Citas::inasistenciasRecientes((int) $u['id']) >= $maxFaltas) {
            Respuesta::error('Tienes varias citas a las que no asististe. Para reservar, comunícate directamente con la barbería.', 403);
        }

        $max = (int) Config::get('max_citas_activas', 3);
        $st = Database::conexion()->prepare("SELECT COUNT(*) FROM citas
                             WHERE cliente_id = ? AND estado = 'reservada' AND TIMESTAMP(fecha, hora) > NOW()");
        $st->execute([$u['id']]);
        if ((int) $st->fetchColumn() >= $max) {
            Respuesta::error("Puedes tener máximo $max citas pendientes a la vez", 409);
        }

        $citaId = Citas::crear([
            'barbero_id'   => $barberoId,
            'cliente_id'   => (int) $u['id'],
            'servicio_id'  => $servicio['id'],
            'fecha'        => $fecha,
            'hora'         => $hora,
            'duracion_min' => $servicio['duracion_min'],
            'precio'       => $servicio['precio'],
        ], false);

        if ($datosCorreo = Avisos::datosCita($citaId)) {
            Avisos::citaReservada($datosCorreo);
        }
        Respuesta::json(['cita' => self::buscar($citaId)], 201);
    }

    /** GET /citas/mias  (citas del cliente con sesión) */
    public static function mias(): void
    {
        $u = Auth::requerir('cliente');
        // Las citas pasadas o canceladas hace más de X días ya no se muestran (limpieza automática)
        $dias = max(1, (int) Config::get('dias_historial_cliente', 7));
        $st = Database::conexion()->prepare(Citas::SELECT . "
             WHERE c.cliente_id = ? AND c.oculta_cliente = 0
               AND TIMESTAMP(c.fecha, c.hora) >= NOW() - INTERVAL $dias DAY
               AND NOT (c.estado = 'cancelada' AND c.cancelada_en < NOW() - INTERVAL $dias DAY)
             ORDER BY c.fecha DESC, c.hora DESC LIMIT 100");
        $st->execute([$u['id']]);
        Respuesta::json(['citas' => array_map(fn($c) => self::normalizar(Citas::normalizar($c)), $st->fetchAll())]);
    }

    /** POST /citas/{id}/cancelar  (el cliente cancela su propia cita) */
    public static function cancelar(array $p): void
    {
        $u = Auth::requerir('cliente');
        $cita = self::buscar((int) $p['id']);
        if (!$cita || $cita['cliente_id'] !== (int) $u['id']) {
            Respuesta::error('Cita no encontrada', 404);
        }
        if ($cita['estado'] !== 'reservada') {
            Respuesta::error('Esta cita ya no está activa', 409);
        }
        if (!$cita['se_puede_cancelar']) {
            $h = (int) Config::get('horas_minimas_cancelacion', 1);
            Respuesta::error("Solo puedes cancelar hasta $h hora(s) antes de la cita", 409);
        }
        Database::conexion()->prepare("UPDATE citas SET estado = 'cancelada', cancelada_en = NOW() WHERE id = ?")
            ->execute([$cita['id']]);
        if ($datosCorreo = Avisos::datosCita($cita['id'])) {
            Avisos::canceladaPorCliente($datosCorreo);
        }
        Respuesta::json(['cita' => self::buscar($cita['id'])]);
    }

    /** POST /citas/{id}/ocultar  El cliente quita del historial una cita ya terminada o cancelada. */
    public static function ocultar(array $p): void
    {
        $u = Auth::requerir('cliente');
        $cita = self::buscar((int) $p['id']);
        if (!$cita || $cita['cliente_id'] !== (int) $u['id']) {
            Respuesta::error('Cita no encontrada', 404);
        }
        if (!$cita['se_puede_ocultar']) {
            Respuesta::error('Solo puedes quitar citas que ya pasaron, atendidas o canceladas', 409);
        }
        Database::conexion()->prepare('UPDATE citas SET oculta_cliente = 1 WHERE id = ?')->execute([$cita['id']]);
        Respuesta::json(['ok' => true]);
    }

    /** POST /citas/limpiar-historial  Quita todas las citas terminadas o canceladas del cliente. */
    public static function limpiarHistorial(): void
    {
        $u = Auth::requerir('cliente');
        $st = Database::conexion()->prepare(
            "UPDATE citas SET oculta_cliente = 1
              WHERE cliente_id = ? AND oculta_cliente = 0
                AND (estado IN ('cancelada', 'completada', 'no_asistio') OR TIMESTAMP(fecha, hora) + INTERVAL duracion_min MINUTE <= NOW())"
        );
        $st->execute([$u['id']]);
        Respuesta::json(['ok' => true, 'quitadas' => $st->rowCount()]);
    }

    private static function buscar(int $id): ?array
    {
        $c = Citas::buscar($id);
        return $c ? self::normalizar($c) : null;
    }

    private static function normalizar(array $c): array
    {
        $inicio = strtotime("{$c['fecha']} {$c['hora']}");
        $margen = (int) Config::get('horas_minimas_cancelacion', 1) * 3600;
        $c['se_puede_cancelar'] = $c['estado'] === 'reservada' && $inicio - time() >= $margen;
        // Se puede quitar del historial si fue cancelada, atendida, no asistió o el servicio ya terminó
        $c['se_puede_ocultar'] = in_array($c['estado'], ['cancelada', 'completada', 'no_asistio'], true)
            || $inicio + $c['duracion_min'] * 60 <= time();
        return $c;
    }
}
