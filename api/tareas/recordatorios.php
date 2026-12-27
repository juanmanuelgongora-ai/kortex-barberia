<?php
/**
 * Envía el recordatorio de las citas de mañana. Pensado para ejecutarse una vez al día:
 *   Windows (XAMPP):  C:\xampp\php\php.exe C:\xampp\htdocs\barberia\api\tareas\recordatorios.php
 *   Hosting (cron):   0 18 * * *  php /ruta/a/api/tareas/recordatorios.php
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Solo desde la consola');
}
require __DIR__ . '/../bootstrap.php';

$r = Recordatorios::enviarParaManana();
echo date('Y-m-d H:i') . " - Recordatorios para {$r['fecha']}: {$r['enviados']} enviados, {$r['sin_correo']} sin correo\n";
