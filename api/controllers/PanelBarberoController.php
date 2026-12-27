<?php
/** Rutas del barbero con sesión: su horario, sus descansos y sus citas. */
final class PanelBarberoController
{
    // ---------------- Horario semanal ----------------

    public static function horario(): void
    {
        $u = Auth::requerir('barbero');
        Respuesta::json(['bloques' => self::bloques((int) $u['id'])]);
    }

    /** PUT /barbero/horario  { bloques: [{dia_semana, hora_inicio, hora_fin}, ...] } reemplaza todo el horario */
    public static function guardarHorario(): void
    {
        $u = Auth::requerir('barbero');
        $id = (int) $u['id'];
        $entrada = Peticion::json()['bloques'] ?? null;
        if (!is_array($entrada)) {
            Respuesta::error("Falta la lista 'bloques'", 422);
        }

        $porDia = [];
        foreach ($entrada as $b) {
            $dia = (int) ($b['dia_semana'] ?? 0);
            $ini = (string) ($b['hora_inicio'] ?? '');
            $fin = (string) ($b['hora_fin'] ?? '');
            if ($dia < 1 || $dia > 7) {
                Respuesta::error('Día de la semana no válido', 422);
            }
            if (!self::horaValida($ini) || !self::horaValida($fin)) {
                Respuesta::error('Las horas deben ir en intervalos de ' . Agenda::intervalo() . ' minutos (por ejemplo 09:00 o 09:30)', 422);
            }
            if (Agenda::minutos($fin) - Agenda::minutos($ini) < Agenda::intervalo()) {
                Respuesta::error("El bloque $ini - $fin es demasiado corto", 422);
            }
            $porDia[$dia][] = [$ini, $fin];
        }
        foreach ($porDia as $dia => $lista) {
            usort($lista, fn($a, $b) => strcmp($a[0], $b[0]));
            for ($i = 1; $i < count($lista); $i++) {
                if ($lista[$i][0] < $lista[$i - 1][1]) {
                    Respuesta::error('Hay bloques que se cruzan el mismo día', 422);
                }
            }
            $porDia[$dia] = $lista;
        }

        $db = Database::conexion();
        $db->beginTransaction();
        $db->prepare('DELETE FROM horarios_barbero WHERE barbero_id = ?')->execute([$id]);
        $ins = $db->prepare('INSERT INTO horarios_barbero (barbero_id, dia_semana, hora_inicio, hora_fin) VALUES (?, ?, ?, ?)');
        foreach ($porDia as $dia => $lista) {
            foreach ($lista as [$ini, $fin]) {
                $ins->execute([$id, $dia, $ini, $fin]);
            }
        }
        $db->commit();

        // Citas ya reservadas que quedaron fuera del nuevo horario (no se borran: el barbero decide)
        $fuera = [];
        foreach (self::citasFuturas($id) as $c) {
            $horas = Agenda::horasDeTrabajo(array_map(
                fn($p) => ['hora_inicio' => $p[0], 'hora_fin' => $p[1]],
                $porDia[(int) date('N', strtotime($c['fecha']))] ?? []
            ));
            // La cita entera debe caber en las horas de trabajo
            for ($m = Agenda::minutos($c['hora']); $m < Agenda::minutos($c['hora']) + $c['duracion_min']; $m += Agenda::intervalo()) {
                if (!isset($horas[$m])) {
                    $fuera[] = $c;
                    break;
                }
            }
        }

        Respuesta::json(['bloques' => self::bloques($id), 'citas_afectadas' => $fuera]);
    }

    // ---------------- Descansos y días libres ----------------

    public static function bloqueos(): void
    {
        $u = Auth::requerir('barbero');
        $st = Database::conexion()->prepare(
            "SELECT id, fecha, TIME_FORMAT(hora_inicio, '%H:%i') AS hora_inicio,
                    TIME_FORMAT(hora_fin, '%H:%i') AS hora_fin, motivo
               FROM bloqueos WHERE barbero_id = ? AND fecha >= CURDATE()
              ORDER BY fecha, hora_inicio"
        );
        $st->execute([$u['id']]);
        $filas = $st->fetchAll();
        foreach ($filas as &$f) {
            $f['id'] = (int) $f['id'];
        }
        Respuesta::json(['bloqueos' => $filas]);
    }

    /** POST /barbero/bloqueos  { fecha, hora_inicio?, hora_fin?, motivo? }  sin horas = día completo */
    public static function crearBloqueo(): void
    {
        $u = Auth::requerir('barbero');
        $id = (int) $u['id'];
        $fecha  = Agenda::validarFecha(Peticion::texto('fecha', true, 10));
        $ini    = Peticion::texto('hora_inicio', false, 5);
        $fin    = Peticion::texto('hora_fin', false, 5);
        $motivo = Peticion::texto('motivo', false, 150);

        if ($fecha < date('Y-m-d')) {
            Respuesta::error('No puedes poner descansos en fechas pasadas', 422);
        }
        if (($ini === null) !== ($fin === null)) {
            Respuesta::error('Indica hora de inicio y de fin, o ninguna para el día completo', 422);
        }
        if ($ini !== null) {
            if (!self::horaValida($ini) || !self::horaValida($fin)) {
                Respuesta::error('Las horas deben ir en intervalos de ' . Agenda::intervalo() . ' minutos (por ejemplo 13:00 o 13:30)', 422);
            }
            if ($fin <= $ini) {
                Respuesta::error('La hora final debe ser después de la inicial', 422);
            }
        }

        $db = Database::conexion();
        $db->prepare('INSERT INTO bloqueos (barbero_id, fecha, hora_inicio, hora_fin, motivo) VALUES (?, ?, ?, ?, ?)')
            ->execute([$id, $fecha, $ini, $fin, $motivo]);
        $nuevoId = (int) $db->lastInsertId();

        // Citas que ya estaban reservadas dentro del descanso: se avisan, no se cancelan solas
        $afectadas = array_values(array_filter(
            self::citasFuturas($id, $fecha, $fecha),
            fn($c) => $ini === null
                || (Agenda::minutos($c['hora']) < Agenda::minutos($fin)
                    && Agenda::minutos($c['hora']) + $c['duracion_min'] > Agenda::minutos($ini))
        ));

        Respuesta::json(['id' => $nuevoId, 'citas_afectadas' => $afectadas], 201);
    }

    public static function borrarBloqueo(array $p): void
    {
        $u = Auth::requerir('barbero');
        $st = Database::conexion()->prepare('DELETE FROM bloqueos WHERE id = ? AND barbero_id = ?');
        $st->execute([(int) $p['id'], $u['id']]);
        if ($st->rowCount() === 0) {
            Respuesta::error('Descanso no encontrado', 404);
        }
        Respuesta::json(['ok' => true]);
    }

    // ---------------- Citas ----------------

    /** GET /barbero/citas?desde=AAAA-MM-DD&hasta=AAAA-MM-DD (por defecto: hoy y los próximos 30 días) */
    public static function citas(): void
    {
        $u = Auth::requerir('barbero');
        $desde = isset($_GET['desde']) ? Agenda::validarFecha($_GET['desde']) : date('Y-m-d');
        $hasta = isset($_GET['hasta']) ? Agenda::validarFecha($_GET['hasta']) : date('Y-m-d', strtotime('+30 days'));
        $st = Database::conexion()->prepare(Citas::SELECT . '
              WHERE c.barbero_id = ? AND c.fecha BETWEEN ? AND ?
              ORDER BY c.fecha, c.hora');
        $st->execute([$u['id'], $desde, $hasta]);
        Respuesta::json(['desde' => $desde, 'hasta' => $hasta, 'citas' => array_map([self::class, 'normalizar'], $st->fetchAll())]);
    }

    /** POST /barbero/citas/{id}/completar | /no_asistio | /cancelar */
    public static function cambiarEstadoCita(array $p): void
    {
        $u = Auth::requerir('barbero');
        $accion = $p['accion'];
        $db = Database::conexion();
        $cita = Citas::buscar((int) $p['id']);
        if (!$cita || $cita['barbero_id'] !== (int) $u['id']) {
            Respuesta::error('Cita no encontrada', 404);
        }
        if ($cita['estado'] !== 'reservada') {
            Respuesta::error('Esta cita ya no está activa', 409);
        }
        if ($accion === 'completar' || $accion === 'no_asistio') {
            if (!$cita['ya_empezo']) {
                Respuesta::error($accion === 'completar'
                    ? 'Solo puedes marcar como atendida una cita que ya empezó'
                    : 'Solo puedes marcar que no asistió cuando ya pasó la hora de la cita', 409);
            }
            $db->prepare('UPDATE citas SET estado = ? WHERE id = ?')
                ->execute([$accion === 'completar' ? 'completada' : 'no_asistio', $cita['id']]);
        } elseif ($accion === 'cancelar') {
            $motivo = Peticion::texto('motivo', false, 200);
            $db->prepare("UPDATE citas SET estado = 'cancelada', cancelada_en = NOW() WHERE id = ?")->execute([$cita['id']]);
            // Solo se avisa si la cita aún no había pasado y el cliente tiene cuenta (correo)
            if ($cita['es_futura'] && $cita['cliente_email'] && ($datosCorreo = Avisos::datosCita($cita['id']))) {
                Avisos::canceladaPorBarbero($datosCorreo, $motivo);
            }
        } else {
            Respuesta::error('Acción no válida', 404);
        }
        Respuesta::json(['ok' => true]);
    }

    /**
     * POST /barbero/citas  El barbero agenda a alguien que llamó o llegó en persona.
     * { fecha, hora, servicio_id, cliente_id }  o  { fecha, hora, servicio_id, invitado_nombre, invitado_telefono? }
     */
    public static function agendar(): void
    {
        $u = Auth::requerir('barbero');
        $id = (int) $u['id'];
        $datos = Peticion::json();
        $servicio = ServiciosController::paraReservar($datos['servicio_id'] ?? null);
        $fecha = Agenda::validarFecha(Peticion::texto('fecha', true, 10));
        $hora  = Agenda::validarHora(Peticion::texto('hora', true, 5));

        $clienteId = null;
        $nombre = null;
        $telefono = null;
        if (!empty($datos['cliente_id'])) {
            $st = Database::conexion()->prepare("SELECT id FROM usuarios WHERE id = ? AND rol = 'cliente' AND activo = 1");
            $st->execute([(int) $datos['cliente_id']]);
            $clienteId = (int) $st->fetchColumn() ?: null;
            if (!$clienteId) {
                Respuesta::error('Cliente no encontrado', 404);
            }
        } else {
            $nombre = Peticion::texto('invitado_nombre', true, 100);
            $telefono = Peticion::telefono('invitado_telefono');
        }

        $citaId = Citas::crear([
            'barbero_id'        => $id,
            'cliente_id'        => $clienteId,
            'servicio_id'       => $servicio['id'],
            'invitado_nombre'   => $nombre,
            'invitado_telefono' => $telefono,
            'fecha'             => $fecha,
            'hora'              => $hora,
            'duracion_min'      => $servicio['duracion_min'],
            'precio'            => $servicio['precio'],
            'notas'             => Peticion::texto('notas', false, 255),
        ], true);

        // Si el cliente tiene cuenta, le llega la confirmación por correo
        if ($clienteId && ($datosCorreo = Avisos::datosCita($citaId))) {
            Avisos::citaReservadaPorBarbero($datosCorreo);
        }
        Respuesta::json(['cita' => self::normalizar(Citas::buscar($citaId))], 201);
    }

    /** GET /barbero/clientes?q=ana  Busca clientes registrados por nombre, teléfono o correo. */
    public static function buscarClientes(): void
    {
        Auth::requerir('barbero');
        $q = trim((string) ($_GET['q'] ?? ''));
        if (mb_strlen($q) < 2) {
            Respuesta::json(['clientes' => []]);
        }
        $like = '%' . addcslashes($q, '%_\\') . '%';
        $st = Database::conexion()->prepare(
            "SELECT u.id, u.nombre, u.telefono, u.email,
                    (SELECT COUNT(*) FROM citas c WHERE c.cliente_id = u.id AND c.estado = 'no_asistio') AS inasistencias
               FROM usuarios u
              WHERE u.rol = 'cliente' AND u.activo = 1 AND (u.nombre LIKE ? OR u.telefono LIKE ? OR u.email LIKE ?)
              ORDER BY u.nombre LIMIT 8"
        );
        $st->execute([$like, $like, $like]);
        $filas = $st->fetchAll();
        foreach ($filas as &$f) {
            $f['id'] = (int) $f['id'];
            $f['inasistencias'] = (int) $f['inasistencias'];
        }
        Respuesta::json(['clientes' => $filas]);
    }

    /** GET /barbero/calendario?anio=&mes=  Citas del mes agrupadas por día + disponibilidad. */
    public static function calendario(): void
    {
        $u = Auth::requerir('barbero');
        $id = (int) $u['id'];
        $anio = (int) ($_GET['anio'] ?? date('Y'));
        $mes  = (int) ($_GET['mes'] ?? date('n'));
        if ($mes < 1 || $mes > 12 || $anio < 2000 || $anio > 2100) {
            Respuesta::error('Mes no válido', 422);
        }
        $primero = sprintf('%04d-%02d-01', $anio, $mes);
        $ultimo  = date('Y-m-t', strtotime($primero));

        $st = Database::conexion()->prepare(Citas::SELECT . "
              WHERE c.barbero_id = ? AND c.fecha BETWEEN ? AND ? AND c.estado <> 'cancelada'
              ORDER BY c.fecha, c.hora");
        $st->execute([$id, $primero, $ultimo]);
        $citasPorDia = [];
        foreach ($st->fetchAll() as $c) {
            $citasPorDia[$c['fecha']][] = self::normalizar($c);
        }

        $dias = [];
        foreach (Agenda::mes($id, $anio, $mes, Agenda::intervalo()) as $d) {
            $lista = $citasPorDia[$d['fecha']] ?? [];
            $dias[] = $d + ['citas' => $lista];
        }
        Respuesta::json(['anio' => $anio, 'mes' => $mes, 'dias' => $dias]);
    }

    /**
     * GET /barbero/dia?fecha=  Cada intervalo del día. La cita aparece en el intervalo donde empieza;
     * los intervalos siguientes que ocupa vienen como 'continua'.
     */
    public static function dia(): void
    {
        $u = Auth::requerir('barbero');
        $id = (int) $u['id'];
        $fecha = Agenda::validarFecha($_GET['fecha'] ?? null);
        $db = Database::conexion();

        $st = $db->prepare(Citas::SELECT . ' WHERE c.barbero_id = ? AND c.fecha = ? ORDER BY c.hora, c.id');
        $st->execute([$id, $fecha]);
        $citas = array_map([self::class, 'normalizar'], $st->fetchAll());

        $activas = [];
        foreach ($citas as $c) {
            if ($c['estado'] !== 'cancelada') {
                $activas[$c['id']] = $c;
            }
        }
        $horas = [];
        foreach (Agenda::dia($id, $fecha, Agenda::intervalo(), null, true) as $h) {
            $citaId = $h['cita_id'] ?? null;
            unset($h['cita_id']);
            if ($citaId && !empty($h['inicio_cita']) && isset($activas[$citaId])) {
                $h['cita'] = $activas[$citaId];
                unset($activas[$citaId]);
            } elseif ($citaId) {
                $h['estado'] = 'continua';
                $h['cita'] = null;
            } else {
                $h['cita'] = null;
            }
            unset($h['inicio_cita']);
            $horas[] = $h;
        }
        // Citas activas que quedaron fuera del horario actual (por un cambio de horario)
        foreach ($activas as $c) {
            $horas[] = ['hora' => $c['hora'], 'estado' => 'fuera_de_horario', 'cita' => $c];
        }
        usort($horas, fn($a, $b) => strcmp($a['hora'], $b['hora']));

        $st = $db->prepare("SELECT id, TIME_FORMAT(hora_inicio, '%H:%i') AS hora_inicio,
                                   TIME_FORMAT(hora_fin, '%H:%i') AS hora_fin, motivo
                              FROM bloqueos WHERE barbero_id = ? AND fecha = ? ORDER BY hora_inicio");
        $st->execute([$id, $fecha]);

        Respuesta::json([
            'fecha'      => $fecha,
            'intervalo'  => Agenda::intervalo(),
            'horas'      => $horas,
            'canceladas' => array_values(array_filter($citas, fn($c) => $c['estado'] === 'cancelada')),
            'bloqueos'   => $st->fetchAll(),
        ]);
    }

    /** GET /barbero/perfil  y  POST /barbero/foto  (el barbero cambia su propia foto y presentación) */
    public static function perfil(): void
    {
        $u = Auth::requerir('barbero');
        $st = Database::conexion()->prepare('SELECT especialidad, descripcion, foto_url FROM barberos WHERE usuario_id = ?');
        $st->execute([$u['id']]);
        Respuesta::json(['perfil' => $st->fetch()]);
    }

    public static function subirFoto(): void
    {
        $u = Auth::requerir('barbero');
        Respuesta::json(['foto_url' => Fotos::guardarFotoBarbero((int) $u['id'])]);
    }

    public static function guardarPerfil(): void
    {
        $u = Auth::requerir('barbero');
        Database::conexion()->prepare('UPDATE barberos SET especialidad = ?, descripcion = ? WHERE usuario_id = ?')
            ->execute([Peticion::texto('especialidad', false, 120), Peticion::texto('descripcion', false, 1000), $u['id']]);
        self::perfil();
    }

    // ---------------- Ayudantes ----------------

    /** Agrega a la cita el historial del cliente con este barbero (visitas e inasistencias). */
    private static function normalizar(array $c): array
    {
        static $cache = [];
        $c = isset($c['es_invitado']) ? $c : Citas::normalizar($c);
        $clave = ($c['cliente_id'] ?? 0) . '-' . $c['barbero_id'];
        $cache[$clave] ??= Citas::historialCliente($c['cliente_id'], $c['barbero_id']);
        return $c + $cache[$clave];
    }

    private static function citasFuturas(int $barberoId, ?string $desde = null, ?string $hasta = null): array
    {
        $st = Database::conexion()->prepare(Citas::SELECT . "
              WHERE c.barbero_id = ? AND c.estado = 'reservada' AND TIMESTAMP(c.fecha, c.hora) > NOW()
                AND c.fecha BETWEEN ? AND ?
              ORDER BY c.fecha, c.hora");
        $st->execute([$barberoId, $desde ?? date('Y-m-d'), $hasta ?? '9999-12-31']);
        return array_map([self::class, 'normalizar'], $st->fetchAll());
    }

    private static function bloques(int $id): array
    {
        $st = Database::conexion()->prepare(
            "SELECT dia_semana, TIME_FORMAT(hora_inicio, '%H:%i') AS hora_inicio, TIME_FORMAT(hora_fin, '%H:%i') AS hora_fin
               FROM horarios_barbero WHERE barbero_id = ? ORDER BY dia_semana, hora_inicio"
        );
        $st->execute([$id]);
        $filas = $st->fetchAll();
        foreach ($filas as &$f) {
            $f['dia_semana'] = (int) $f['dia_semana'];
        }
        return $filas;
    }

    /** HH:MM en un múltiplo del intervalo (o 24:00 como fin del día). */
    private static function horaValida(?string $h): bool
    {
        if ($h === '24:00') {
            return true;
        }
        if ($h === null || !preg_match('/^([01]\d|2[0-3]):([0-5]\d)$/', $h, $m)) {
            return false;
        }
        return (int) $m[2] % Agenda::intervalo() === 0;
    }
}
