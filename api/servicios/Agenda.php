<?php
/**
 * Calcula la disponibilidad de un barbero.
 *
 * La agenda se divide en intervalos (30 min por defecto). Cada cita dura lo que dura su servicio
 * (múltiplo del intervalo) y puede empezar en cualquier intervalo libre, siempre que todo el
 * servicio quepa dentro de un mismo bloque de trabajo, sin chocar con otra cita ni con un descanso.
 */
final class Agenda
{
    public static function intervalo(): int
    {
        $i = (int) Config::get('intervalo_min', 30);
        return in_array($i, [15, 20, 30, 60], true) ? $i : 30;
    }

    /** Duración válida: múltiplo del intervalo, entre 1 intervalo y 4 horas. */
    public static function normalizarDuracion(int $min): int
    {
        $i = self::intervalo();
        return max($i, min(240, (int) (ceil($min / $i) * $i)));
    }

    // ------------------------------------------------------------------
    //  Consultas públicas
    // ------------------------------------------------------------------

    /**
     * Estado de cada intervalo del día.
     * $duracion: lo que dura el servicio que se quiere reservar (para saber si "alcanza").
     * $paraBarbero: el barbero puede agendar en el intervalo que está en curso y más allá del límite de días.
     * Devuelve [['hora' => '09:30', 'estado' => libre|ocupado|descanso|no_disponible|no_alcanza, 'cita_id'?, 'inicio_cita'?, 'mia'?], ...]
     */
    public static function dia(int $barberoId, string $fecha, int $duracion, ?int $clienteId = null, bool $paraBarbero = false): array
    {
        $datos = self::cargar($barberoId, $fecha, $fecha);
        return self::calcularDia($fecha, $datos, $duracion, $clienteId, $paraBarbero);
    }

    /** Resumen de cada día del mes: cuántos horarios de inicio libres hay para esa duración. */
    public static function mes(int $barberoId, int $anio, int $mes, int $duracion): array
    {
        $primero = sprintf('%04d-%02d-01', $anio, $mes);
        $ultimo  = date('Y-m-t', strtotime($primero));
        $datos = self::cargar($barberoId, $primero, $ultimo);

        $hoy = date('Y-m-d');
        $limite = self::fechaLimite();
        $dias = [];
        for ($t = strtotime($primero); $t <= strtotime($ultimo); $t = strtotime('+1 day', $t)) {
            $fecha = date('Y-m-d', $t);
            $trabaja = !empty($datos['trabajo'][(int) date('N', $t)]);
            $libres = 0;
            foreach (self::calcularDia($fecha, $datos, $duracion) as $s) {
                $libres += $s['estado'] === 'libre' ? 1 : 0;
            }
            if ($fecha < $hoy || $fecha > $limite) {
                $estado = 'no_disponible';
            } elseif (!$trabaja) {
                $estado = 'no_trabaja';
            } elseif (self::diaCompletoBloqueado($datos['bloqueos'][$fecha] ?? [])) {
                $estado = 'descanso';
            } elseif ($libres === 0) {
                $estado = 'lleno';
            } else {
                $estado = 'disponible';
            }
            $dias[] = ['fecha' => $fecha, 'estado' => $estado, 'libres' => $estado === 'disponible' ? $libres : 0];
        }
        return $dias;
    }

    /** Estado del horario de inicio pedido (o null si el barbero no atiende a esa hora). */
    public static function estadoDe(int $barberoId, string $fecha, string $hora, int $duracion, bool $paraBarbero = false): ?string
    {
        foreach (self::dia($barberoId, $fecha, $duracion, null, $paraBarbero) as $s) {
            if ($s['hora'] === $hora) {
                return $s['estado'];
            }
        }
        return null;
    }

    /** Último día en que un cliente puede reservar. */
    public static function fechaLimite(): string
    {
        $dias = (int) Config::get('dias_maximos_reserva', 60);
        return date('Y-m-d', strtotime("+$dias days"));
    }

    // ------------------------------------------------------------------
    //  Cálculo
    // ------------------------------------------------------------------

    private static function calcularDia(string $fecha, array $datos, int $duracion, ?int $clienteId = null, bool $paraBarbero = false): array
    {
        $int = self::intervalo();
        $duracion = self::normalizarDuracion($duracion);
        $trabajo = $datos['trabajo'][(int) date('N', strtotime($fecha))] ?? []; // [min => true]
        $citas = $datos['citas'][$fecha] ?? [];
        $bloqueos = $datos['bloqueos'][$fecha] ?? [];
        $ahora = time();
        $fueraDeLimite = !$paraBarbero && $fecha > self::fechaLimite();

        // ¿Qué cita ocupa cada intervalo?
        $ocupado = [];
        foreach ($citas as $c) {
            for ($m = $c['inicio']; $m < $c['fin']; $m += $int) {
                $ocupado[$m] = $c;
            }
        }

        $libreEn = function (int $m) use ($trabajo, $ocupado, $bloqueos, $int): bool {
            return isset($trabajo[$m]) && !isset($ocupado[$m]) && !self::bloqueada($m, $m + $int, $bloqueos);
        };

        $res = [];
        foreach (array_keys($trabajo) as $m) {
            $fila = ['hora' => self::hhmm($m)];
            $inicioTs = strtotime($fecha . ' ' . self::hhmm($m));
            $pasado = $paraBarbero ? $inicioTs + $int * 60 <= $ahora : $inicioTs <= $ahora;

            if (isset($ocupado[$m])) {
                $c = $ocupado[$m];
                $fila['estado'] = 'ocupado';
                $fila['cita_id'] = $c['id'];
                $fila['inicio_cita'] = $c['inicio'] === $m;
                if ($clienteId && $c['cliente_id'] === $clienteId) {
                    $fila['mia'] = true;
                }
            } elseif (self::bloqueada($m, $m + $int, $bloqueos)) {
                $fila['estado'] = 'descanso';
            } elseif ($pasado || $fueraDeLimite) {
                $fila['estado'] = 'no_disponible';
            } else {
                $alcanza = true;
                for ($x = $m; $x < $m + $duracion; $x += $int) {
                    if (!$libreEn($x)) {
                        $alcanza = false;
                        break;
                    }
                }
                $fila['estado'] = $alcanza ? 'libre' : 'no_alcanza';
            }
            $res[] = $fila;
        }
        return $res;
    }

    /** Carga horario, citas activas y descansos de un rango de fechas. */
    private static function cargar(int $barberoId, string $desde, string $hasta): array
    {
        $db = Database::conexion();
        $int = self::intervalo();

        $st = $db->prepare('SELECT dia_semana, hora_inicio, hora_fin FROM horarios_barbero WHERE barbero_id = ?');
        $st->execute([$barberoId]);
        $trabajo = [];
        foreach ($st->fetchAll() as $b) {
            $t = self::minutos($b['hora_inicio']);
            $fin = self::minutos($b['hora_fin']);
            for (; $t + $int <= $fin; $t += $int) {
                $trabajo[(int) $b['dia_semana']][$t] = true;
            }
        }
        foreach ($trabajo as &$dia) {
            ksort($dia);
        }
        unset($dia);

        $st = $db->prepare("SELECT id, cliente_id, fecha, hora, duracion_min FROM citas
                             WHERE barbero_id = ? AND fecha BETWEEN ? AND ? AND estado <> 'cancelada'");
        $st->execute([$barberoId, $desde, $hasta]);
        $citas = [];
        foreach ($st->fetchAll() as $c) {
            $ini = self::minutos($c['hora']);
            $citas[$c['fecha']][] = [
                'id' => (int) $c['id'],
                'cliente_id' => $c['cliente_id'] === null ? null : (int) $c['cliente_id'],
                'inicio' => $ini,
                'fin' => $ini + max($int, (int) $c['duracion_min']),
            ];
        }

        $st = $db->prepare('SELECT fecha, hora_inicio, hora_fin FROM bloqueos WHERE barbero_id = ? AND fecha BETWEEN ? AND ?');
        $st->execute([$barberoId, $desde, $hasta]);
        $bloqueos = [];
        foreach ($st->fetchAll() as $b) {
            $bloqueos[$b['fecha']][] = $b;
        }

        return ['trabajo' => $trabajo, 'citas' => $citas, 'bloqueos' => $bloqueos];
    }

    private static function bloqueada(int $ini, int $fin, array $bloqueos): bool
    {
        foreach ($bloqueos as $b) {
            if ($b['hora_inicio'] === null || $b['hora_fin'] === null) {
                return true; // día completo
            }
            if (self::minutos($b['hora_inicio']) < $fin && self::minutos($b['hora_fin']) > $ini) {
                return true;
            }
        }
        return false;
    }

    private static function diaCompletoBloqueado(array $bloqueos): bool
    {
        foreach ($bloqueos as $b) {
            if ($b['hora_inicio'] === null || $b['hora_fin'] === null) {
                return true;
            }
        }
        return false;
    }

    // ------------------------------------------------------------------
    //  Utilidades
    // ------------------------------------------------------------------

    /** Horas de inicio de los intervalos de trabajo según una lista de bloques [['hora_inicio','hora_fin'],...]. */
    public static function horasDeTrabajo(array $bloquesDelDia): array
    {
        $int = self::intervalo();
        $horas = [];
        foreach ($bloquesDelDia as $b) {
            for ($t = self::minutos($b['hora_inicio']), $fin = self::minutos($b['hora_fin']); $t + $int <= $fin; $t += $int) {
                $horas[$t] = self::hhmm($t);
            }
        }
        ksort($horas);
        return $horas;
    }

    public static function minutos(string $hora): int
    {
        [$h, $m] = array_map('intval', explode(':', $hora));
        return $h * 60 + $m;
    }

    public static function hhmm(int $min): string
    {
        return sprintf('%02d:%02d', intdiv($min, 60), $min % 60);
    }

    public static function validarFecha(?string $fecha): string
    {
        $d = $fecha ? DateTime::createFromFormat('!Y-m-d', $fecha) : false;
        if (!$d || $d->format('Y-m-d') !== $fecha) {
            Respuesta::error('Fecha no válida (usa AAAA-MM-DD)', 422);
        }
        return $fecha;
    }

    public static function validarHora(?string $hora): string
    {
        if (!$hora || !preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $hora)) {
            Respuesta::error('Hora no válida (usa HH:MM)', 422);
        }
        return $hora;
    }
}
