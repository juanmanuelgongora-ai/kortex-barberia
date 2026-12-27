<?php
/** Consultas y reglas de citas que comparten el cliente, el barbero y el administrador. */
final class Citas
{
    /** Datos de una cita con el nombre del cliente (con cuenta o invitado), el barbero y el servicio. */
    public const SELECT = "SELECT c.id, c.barbero_id, c.cliente_id, c.fecha, TIME_FORMAT(c.hora, '%H:%i') AS hora,
               c.duracion_min, c.precio, c.estado, c.creada_por, c.creado_en, c.cancelada_en,
               COALESCE(cl.nombre, c.invitado_nombre, 'Cliente') AS cliente_nombre,
               COALESCE(cl.telefono, c.invitado_telefono) AS cliente_telefono,
               cl.email AS cliente_email,
               b.nombre AS barbero_nombre,
               s.nombre AS servicio_nombre
          FROM citas c
          JOIN usuarios b       ON b.id = c.barbero_id
          LEFT JOIN usuarios cl ON cl.id = c.cliente_id
          LEFT JOIN servicios s ON s.id = c.servicio_id";

    public static function buscar(int $id): ?array
    {
        $st = Database::conexion()->prepare(self::SELECT . ' WHERE c.id = ?');
        $st->execute([$id]);
        $f = $st->fetch();
        return $f ? self::normalizar($f) : null;
    }

    public static function normalizar(array $c): array
    {
        foreach (['id', 'barbero_id', 'duracion_min'] as $k) {
            $c[$k] = (int) $c[$k];
        }
        $c['cliente_id'] = $c['cliente_id'] === null ? null : (int) $c['cliente_id'];
        $c['precio'] = $c['precio'] === null ? null : (int) $c['precio'];
        $c['servicio_nombre'] = $c['servicio_nombre'] ?? 'Corte';
        $inicio = strtotime("{$c['fecha']} {$c['hora']}");
        $c['hora_fin'] = date('H:i', $inicio + $c['duracion_min'] * 60);
        $c['ya_empezo'] = $inicio <= time();
        $c['es_futura'] = $inicio > time();
        $c['es_invitado'] = $c['cliente_id'] === null;
        return $c;
    }

    /** Historial del cliente con ese barbero: visitas atendidas e inasistencias. */
    public static function historialCliente(?int $clienteId, int $barberoId): array
    {
        if (!$clienteId) {
            return ['visitas_atendidas' => 0, 'inasistencias' => 0];
        }
        $st = Database::conexion()->prepare(
            "SELECT SUM(estado = 'completada' AND barbero_id = ?) AS visitas,
                    SUM(estado = 'no_asistio') AS faltas
               FROM citas WHERE cliente_id = ?"
        );
        $st->execute([$barberoId, $clienteId]);
        $r = $st->fetch();
        return ['visitas_atendidas' => (int) $r['visitas'], 'inasistencias' => (int) $r['faltas']];
    }

    /** Inasistencias recientes de un cliente (para limitar sus reservas en línea). */
    public static function inasistenciasRecientes(int $clienteId): int
    {
        $dias = (int) Config::get('dias_inasistencias', 90);
        $st = Database::conexion()->prepare(
            "SELECT COUNT(*) FROM citas WHERE cliente_id = ? AND estado = 'no_asistio' AND fecha >= CURDATE() - INTERVAL $dias DAY"
        );
        $st->execute([$clienteId]);
        return (int) $st->fetchColumn();
    }

    /**
     * Crea una cita revisando la disponibilidad dentro de una transacción con bloqueo por barbero,
     * para que dos reservas simultáneas no se crucen.
     */
    public static function crear(array $d, bool $paraBarbero): int
    {
        $db = Database::conexion();
        $db->beginTransaction();
        try {
            // Bloquea al barbero mientras se revisa y se guarda (las demás reservas a él esperan)
            $db->prepare('SELECT usuario_id FROM barberos WHERE usuario_id = ? FOR UPDATE')->execute([$d['barbero_id']]);

            $estado = Agenda::estadoDe($d['barbero_id'], $d['fecha'], $d['hora'], $d['duracion_min'], $paraBarbero);
            if ($estado !== 'libre') {
                $db->rollBack();
                Respuesta::error([
                    null            => 'El barbero no atiende a esa hora',
                    'ocupado'       => 'Esa hora ya está ocupada',
                    'descanso'      => 'El barbero está en descanso a esa hora',
                    'no_disponible' => 'Esa hora ya no se puede reservar',
                    'no_alcanza'    => 'El servicio no alcanza a terminar antes de la siguiente cita o del cierre',
                ][$estado] ?? 'Esa hora no está disponible', 409);
            }

            $db->prepare('INSERT INTO citas (barbero_id, cliente_id, servicio_id, invitado_nombre, invitado_telefono,
                                             fecha, hora, duracion_min, precio, notas, creada_por)
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
                ->execute([
                    $d['barbero_id'], $d['cliente_id'] ?? null, $d['servicio_id'] ?? null,
                    $d['invitado_nombre'] ?? null, $d['invitado_telefono'] ?? null,
                    $d['fecha'], $d['hora'] . ':00', $d['duracion_min'], $d['precio'] ?? null,
                    $d['notas'] ?? null, $paraBarbero ? 'barbero' : 'cliente',
                ]);
            $id = (int) $db->lastInsertId();
            $db->commit();
            return $id;
        } catch (PDOException $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            if (($e->errorInfo[1] ?? 0) === 1062) {
                Respuesta::error('Esa hora ya fue reservada por otra persona', 409);
            }
            throw $e;
        }
    }
}
