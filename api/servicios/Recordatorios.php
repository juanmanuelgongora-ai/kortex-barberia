<?php
/** Envía por correo el recordatorio de las citas de mañana (una sola vez por cita). */
final class Recordatorios
{
    /** @return array{enviados:int, sin_correo:int, fecha:string} */
    public static function enviarParaManana(): array
    {
        $db = Database::conexion();
        $manana = date('Y-m-d', strtotime('+1 day'));
        $st = $db->prepare("SELECT id FROM citas
                             WHERE fecha = ? AND estado = 'reservada' AND recordatorio_enviado_en IS NULL
                             ORDER BY hora");
        $st->execute([$manana]);
        $enviados = 0;
        $sinCorreo = 0;
        foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $id) {
            // Se "aparta" la cita antes de enviar, así dos ejecuciones al tiempo no mandan el correo dos veces
            $marca = $db->prepare('UPDATE citas SET recordatorio_enviado_en = NOW() WHERE id = ? AND recordatorio_enviado_en IS NULL');
            $marca->execute([$id]);
            if ($marca->rowCount() === 0) {
                continue;
            }
            $datos = Avisos::datosCita((int) $id);
            if ($datos && Avisos::recordatorio($datos)) {
                $enviados++;
            } else {
                $sinCorreo++; // cliente sin cuenta (agendado por el barbero) o fallo de envío
            }
        }
        self::guardarUltimaEjecucion();
        return ['enviados' => $enviados, 'sin_correo' => $sinCorreo, 'fecha' => $manana];
    }

    /**
     * Envío automático sin programador de tareas: la primera petición a la API después de la hora
     * configurada (recordatorios_hora, 18 por defecto) envía los de mañana. Una vez al día.
     */
    public static function automaticoSiToca(): void
    {
        $hora = Config::get('recordatorios_hora', 18);
        if ($hora === false || $hora === null || (int) date('G') < (int) $hora) {
            return;
        }
        $ultima = @file_get_contents(self::archivoMarca());
        if ($ultima === date('Y-m-d')) {
            return;
        }
        self::guardarUltimaEjecucion();
        try {
            self::enviarParaManana();
        } catch (Throwable $e) {
            error_log('Recordatorios: ' . $e->getMessage());
        }
    }

    private static function guardarUltimaEjecucion(): void
    {
        @file_put_contents(self::archivoMarca(), date('Y-m-d'), LOCK_EX);
    }

    private static function archivoMarca(): string
    {
        $dir = __DIR__ . '/../storage';
        if (!is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        return $dir . '/ultimo_recordatorio.txt';
    }
}
