<?php
/** Panel del dueño: resumen del mes, agenda de todos los barberos y clientes. Solo administrador. */
final class ReportesController
{
    /** GET /admin/resumen?anio=&mes= */
    public static function resumen(): void
    {
        Auth::requerir('admin');
        $anio = (int) ($_GET['anio'] ?? date('Y'));
        $mes  = (int) ($_GET['mes'] ?? date('n'));
        if ($mes < 1 || $mes > 12 || $anio < 2000 || $anio > 2100) {
            Respuesta::error('Mes no válido', 422);
        }
        $desde = sprintf('%04d-%02d-01', $anio, $mes);
        $hasta = date('Y-m-t', strtotime($desde));
        $db = Database::conexion();

        $conteos = "COUNT(c.id) AS total,
                    COALESCE(SUM(c.estado = 'completada'), 0) AS completadas,
                    COALESCE(SUM(c.estado = 'reservada'), 0)  AS reservadas,
                    COALESCE(SUM(c.estado = 'cancelada'), 0)  AS canceladas,
                    COALESCE(SUM(c.estado = 'no_asistio'), 0) AS no_asistio,
                    COALESCE(SUM(CASE WHEN c.estado = 'completada' THEN c.precio END), 0) AS ingresos,
                    COALESCE(SUM(CASE WHEN c.estado = 'reservada' THEN c.precio END), 0)  AS por_cobrar";

        $st = $db->prepare("SELECT $conteos FROM citas c WHERE c.fecha BETWEEN ? AND ?");
        $st->execute([$desde, $hasta]);
        $totales = self::enteros($st->fetch());

        $st = $db->prepare("SELECT u.id, u.nombre, u.activo, b.foto_url, $conteos
                              FROM usuarios u JOIN barberos b ON b.usuario_id = u.id
                              LEFT JOIN citas c ON c.barbero_id = u.id AND c.fecha BETWEEN ? AND ?
                             WHERE u.rol = 'barbero'
                             GROUP BY u.id, u.nombre, u.activo, b.foto_url
                             ORDER BY ingresos DESC, u.nombre");
        $st->execute([$desde, $hasta]);
        $porBarbero = array_map(fn($f) => self::enteros($f, ['nombre', 'foto_url']), $st->fetchAll());

        $st = $db->prepare("SELECT COALESCE(s.nombre, 'Corte (citas antiguas)') AS nombre, COUNT(*) AS citas,
                                   COALESCE(SUM(CASE WHEN c.estado = 'completada' THEN c.precio END), 0) AS ingresos
                              FROM citas c LEFT JOIN servicios s ON s.id = c.servicio_id
                             WHERE c.fecha BETWEEN ? AND ? AND c.estado <> 'cancelada'
                             GROUP BY s.id, s.nombre ORDER BY citas DESC");
        $st->execute([$desde, $hasta]);
        $porServicio = array_map(fn($f) => self::enteros($f, ['nombre']), $st->fetchAll());

        // Citas por día del mes (para la gráfica)
        $st = $db->prepare("SELECT fecha, COUNT(*) AS citas FROM citas
                             WHERE fecha BETWEEN ? AND ? AND estado <> 'cancelada' GROUP BY fecha");
        $st->execute([$desde, $hasta]);
        $porFecha = $st->fetchAll(PDO::FETCH_KEY_PAIR);
        $porDia = [];
        for ($t = strtotime($desde); $t <= strtotime($hasta); $t = strtotime('+1 day', $t)) {
            $f = date('Y-m-d', $t);
            $porDia[] = ['fecha' => $f, 'citas' => (int) ($porFecha[$f] ?? 0)];
        }

        $st = $db->prepare("SELECT COUNT(*) FROM usuarios WHERE rol = 'cliente' AND creado_en BETWEEN ? AND ?");
        $st->execute([$desde . ' 00:00:00', $hasta . ' 23:59:59']);

        Respuesta::json([
            'anio'            => $anio,
            'mes'             => $mes,
            'totales'         => $totales,
            'clientes_nuevos' => (int) $st->fetchColumn(),
            'por_barbero'     => $porBarbero,
            'por_servicio'    => $porServicio,
            'por_dia'         => $porDia,
        ]);
    }

    /** GET /admin/agenda?fecha=  Citas del día de todos los barberos. */
    public static function agenda(): void
    {
        Auth::requerir('admin');
        $fecha = isset($_GET['fecha']) ? Agenda::validarFecha($_GET['fecha']) : date('Y-m-d');
        $st = Database::conexion()->prepare(Citas::SELECT . "
              WHERE c.fecha = ? AND c.estado <> 'cancelada' ORDER BY c.hora, b.nombre");
        $st->execute([$fecha]);
        $citas = array_map([Citas::class, 'normalizar'], $st->fetchAll());

        $barberos = Database::conexion()->query(
            "SELECT u.id, u.nombre, b.foto_url FROM usuarios u JOIN barberos b ON b.usuario_id = u.id
              WHERE u.rol = 'barbero' AND u.activo = 1 ORDER BY u.nombre"
        )->fetchAll();
        foreach ($barberos as &$b) {
            $b['id'] = (int) $b['id'];
        }
        Respuesta::json(['fecha' => $fecha, 'barberos' => $barberos, 'citas' => $citas]);
    }

    /** GET /admin/clientes?q=&orden=visitas|inasistencias|recientes */
    public static function clientes(): void
    {
        Auth::requerir('admin');
        $q = trim((string) ($_GET['q'] ?? ''));
        $orden = [
            'visitas'       => 'visitas DESC, u.nombre',
            'inasistencias' => 'inasistencias DESC, u.nombre',
            'recientes'     => 'u.creado_en DESC',
        ][$_GET['orden'] ?? 'visitas'] ?? 'visitas DESC, u.nombre';

        $where = "u.rol = 'cliente'";
        $params = [];
        if ($q !== '') {
            $like = '%' . addcslashes($q, '%_\\') . '%';
            $where .= ' AND (u.nombre LIKE ? OR u.email LIKE ? OR u.telefono LIKE ?)';
            $params = [$like, $like, $like];
        }
        $st = Database::conexion()->prepare(
            "SELECT u.id, u.nombre, u.email, u.telefono, u.activo, u.creado_en,
                    COALESCE(SUM(c.estado = 'completada'), 0) AS visitas,
                    COALESCE(SUM(c.estado = 'no_asistio'), 0) AS inasistencias,
                    COALESCE(SUM(c.estado = 'cancelada'), 0)  AS canceladas,
                    COALESCE(SUM(CASE WHEN c.estado = 'completada' THEN c.precio END), 0) AS gastado,
                    MAX(CASE WHEN c.estado = 'completada' THEN c.fecha END) AS ultima_visita,
                    MIN(CASE WHEN c.estado = 'reservada' AND TIMESTAMP(c.fecha, c.hora) > NOW() THEN TIMESTAMP(c.fecha, c.hora) END) AS proxima_cita
               FROM usuarios u LEFT JOIN citas c ON c.cliente_id = u.id
              WHERE $where
              GROUP BY u.id, u.nombre, u.email, u.telefono, u.activo, u.creado_en
              ORDER BY $orden LIMIT 200"
        );
        $st->execute($params);
        $max = (int) Config::get('max_inasistencias', 3);
        $filas = array_map(function ($f) use ($max) {
            $f = self::enteros($f, ['nombre', 'email', 'telefono', 'creado_en', 'ultima_visita', 'proxima_cita']);
            $f['activo'] = (bool) $f['activo'];
            $f['bloqueado_reservas'] = $max > 0 && Citas::inasistenciasRecientes($f['id']) >= $max;
            return $f;
        }, $st->fetchAll());
        Respuesta::json(['clientes' => $filas, 'max_inasistencias' => $max]);
    }

    /** POST /admin/recordatorios  Envía ya los recordatorios de mañana que falten. */
    public static function enviarRecordatorios(): void
    {
        Auth::requerir('admin');
        Respuesta::json(Recordatorios::enviarParaManana());
    }

    private static function enteros(array $fila, array $textos = []): array
    {
        foreach ($fila as $k => $v) {
            if (!in_array($k, $textos, true) && $v !== null && is_numeric($v)) {
                $fila[$k] = (int) $v;
            }
        }
        return $fila;
    }
}
