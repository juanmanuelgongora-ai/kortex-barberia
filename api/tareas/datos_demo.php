<?php
/**
 * Llena la base de datos con datos de ejemplo para mostrar el proyecto (portafolio o demo).
 * Crea 3 barberos, 8 clientes y citas del último mes y de los próximos días.
 *
 *   Windows (XAMPP):  C:\xampp\php\php.exe api\tareas\datos_demo.php --si
 *   Linux / hosting:  php api/tareas/datos_demo.php --si
 *
 * Úsalo solo en una base de datos de prueba o de demostración, no en la de la barbería real.
 * Todas las cuentas de ejemplo tienen la contraseña: demo1234
 */
if (PHP_SAPI !== 'cli') {
    http_response_code(403);
    exit('Solo desde la consola');
}
if (!in_array('--si', $argv, true)) {
    exit("Este script agrega datos de ejemplo a la base de datos configurada en api/config/config.php.\n"
       . "Si estás seguro, ejecútalo otra vez agregando --si al final.\n");
}
require __DIR__ . '/../bootstrap.php';

$db = Database::conexion();
$st = $db->prepare('SELECT COUNT(*) FROM usuarios WHERE email LIKE ?');
$st->execute(['%@demo.barberia']);
if ((int) $st->fetchColumn() > 0) {
    exit("Los datos de ejemplo ya estaban creados. No se hizo nada.\n");
}

mt_srand(2026); // siempre los mismos datos
$hash = password_hash('demo1234', PASSWORD_DEFAULT);
$servicios = $db->query('SELECT id, nombre, precio, duracion_min FROM servicios WHERE activo = 1 ORDER BY orden, id')->fetchAll();
if (!$servicios) {
    exit("No hay servicios. Ejecuta primero database/migracion_005_servicios_y_mas.sql.\n");
}

$db->beginTransaction();

// ---------- Barberos ----------
$barberos = [
    ['Carlos Ramírez', 'carlos@demo.barberia', '310 555 0101', 'Fades y diseños', 'Más de 8 años perfeccionando degradados y líneas.'],
    ['Andrés Mejía',   'andres@demo.barberia', '311 555 0202', 'Barba y toalla caliente', 'Especialista en perfilado de barba y afeitado clásico.'],
    ['Julián Torres',  'julian@demo.barberia', '312 555 0303', 'Cortes clásicos', 'Tijera, estilo y asesoría de imagen.'],
];
$idsBarberos = [];
foreach ($barberos as [$nombre, $email, $tel, $esp, $desc]) {
    $db->prepare("INSERT INTO usuarios (nombre, email, telefono, password_hash, rol) VALUES (?, ?, ?, ?, 'barbero')")
        ->execute([$nombre, $email, $tel, $hash]);
    $id = (int) $db->lastInsertId();
    $idsBarberos[] = $id;
    $db->prepare('INSERT INTO barberos (usuario_id, especialidad, descripcion) VALUES (?, ?, ?)')->execute([$id, $esp, $desc]);
    $h = $db->prepare('INSERT INTO horarios_barbero (barbero_id, dia_semana, hora_inicio, hora_fin) VALUES (?, ?, ?, ?)');
    foreach (range(1, 6) as $dia) {
        $h->execute([$id, $dia, '09:00', '12:00']);
        $h->execute([$id, $dia, '14:00', $dia === 6 ? '17:00' : '19:00']);
    }
}

// ---------- Clientes ----------
$clientes = [
    ['Santiago López', '300 555 1001'], ['Mateo Gómez', '301 555 1002'], ['Daniel Rojas', '302 555 1003'],
    ['Felipe Castro', '304 555 1004'], ['Sebastián Díaz', '305 555 1005'], ['Camilo Herrera', '313 555 1006'],
    ['Nicolás Vargas', '314 555 1007'], ['Valentina Ruiz', '315 555 1008'],
];
$idsClientes = [];
foreach ($clientes as $i => [$nombre, $tel]) {
    $email = strtolower(strtr(explode(' ', $nombre)[0], ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u'])) . '@demo.barberia';
    $db->prepare("INSERT INTO usuarios (nombre, email, telefono, password_hash, rol, acepto_politica_en, creado_en)
                  VALUES (?, ?, ?, ?, 'cliente', NOW(), NOW() - INTERVAL ? DAY)")
        ->execute([$nombre, $email, $tel, $hash, 60 - $i * 6]);
    $idsClientes[] = (int) $db->lastInsertId();
}

// ---------- Citas ----------
$horas = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
$ins = $db->prepare('INSERT INTO citas (barbero_id, cliente_id, servicio_id, invitado_nombre, invitado_telefono, fecha, hora,
                                       duracion_min, precio, estado, creada_por, cancelada_en, recordatorio_enviado_en)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
$total = 0;
for ($d = -30; $d <= 10; $d++) {
    $t = strtotime("$d days");
    if ((int) date('N', $t) === 7) {
        continue; // domingo no se atiende
    }
    $fecha = date('Y-m-d', $t);
    $esSabado = (int) date('N', $t) === 6;
    foreach ($idsBarberos as $b) {
        $libres = $esSabado ? array_values(array_diff($horas, ['17:00'])) : $horas;
        shuffle($libres);
        $elegidas = array_slice($libres, 0, $d < 0 ? mt_rand(2, 4) : mt_rand(1, 3));
        foreach ($elegidas as $hora) {
            $s = $servicios[mt_rand(0, count($servicios) - 1)];
            // Un servicio de más de 1 hora solo si no choca con la siguiente cita ni con el cierre
            $siguiente = sprintf('%02d:00', (int) $hora + 1);
            $cierre = in_array($siguiente, ['12:00', $esSabado ? '17:00' : '19:00'], true);
            if ((int) $s['duracion_min'] > 60 && ($cierre || in_array($siguiente, $elegidas, true))) {
                $s = $servicios[0];
            }
            $yaPaso = strtotime("$fecha $hora") < time();
            $invitado = mt_rand(1, 6) === 1;
            $cliente = $invitado ? null : $idsClientes[mt_rand(0, count($idsClientes) - 1)];
            $r = mt_rand(1, 100);
            $estado = $yaPaso ? ($r <= 80 ? 'completada' : ($r <= 90 ? 'no_asistio' : 'cancelada')) : ($r <= 92 ? 'reservada' : 'cancelada');
            $ins->execute([
                $b, $cliente, $s['id'],
                $invitado ? ['Don Jorge', 'Luis Pérez', 'Óscar Medina'][mt_rand(0, 2)] : null,
                $invitado ? '320 555 ' . mt_rand(1000, 9999) : null,
                $fecha, $hora . ':00', $s['duracion_min'], $s['precio'], $estado,
                $invitado ? 'barbero' : 'cliente',
                $estado === 'cancelada' ? date('Y-m-d H:i:s', strtotime("$fecha $hora") - 86400) : null,
                $yaPaso ? date('Y-m-d H:i:s', strtotime("$fecha 18:00") - 86400) : null,
            ]);
            $total++;
        }
    }
}
$db->commit();

echo "Listo: 3 barberos, " . count($idsClientes) . " clientes y $total citas de ejemplo.\n";
echo "Cuentas (contraseña demo1234): carlos@demo.barberia (barbero), santiago@demo.barberia (cliente).\n";
