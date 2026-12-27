<?php
// Copia este archivo como config.php y ajusta los valores.
// config.php no debe subirse a GitHub (tiene contraseñas).
return [
    'db' => [
        'host'     => '127.0.0.1',
        'port'     => 3306,
        'nombre'   => 'barberia',
        'usuario'  => 'root',
        'password' => '',          // XAMPP trae root sin contraseña
    ],
    // Orígenes que pueden llamar a la API (el frontend de React)
    'cors_origenes' => ['http://localhost:5173'],
    'zona_horaria'  => 'America/Bogota',
    'debug'         => true,       // en producción: false
    'cookie_segura' => false,      // en producción con HTTPS: true

    // Dirección pública del frontend (se usa en los enlaces de los correos)
    'app_url' => 'http://localhost:5173',

    // Envío de correos.
    //  'archivo': no envía nada, guarda cada correo como .html en api/storage/correos (para probar en local)
    //  'smtp':    envía de verdad. Con Gmail: activa la verificación en 2 pasos y crea una
    //             "contraseña de aplicación" en https://myaccount.google.com/apppasswords
    'correo' => [
        'modo'             => 'archivo',
        'host'             => 'smtp.gmail.com',
        'puerto'           => 587,
        'usuario'          => '',      // tu correo de Gmail
        'password'         => '',      // la contraseña de aplicación (16 letras)
        'remitente'        => '',      // normalmente el mismo correo
        'nombre_remitente' => 'Kortex Barbería',
    ],

    // Reglas de la agenda
    'dias_maximos_reserva'      => 60, // hasta cuántos días adelante se puede reservar
    'max_citas_activas'         => 3,  // citas pendientes que puede tener un cliente a la vez
    'horas_minimas_cancelacion' => 1,  // el cliente puede cancelar hasta X horas antes
    'dias_historial_cliente'    => 7,  // las citas pasadas o canceladas se dejan de mostrar al cliente tras X días
    'intervalo_min'             => 30, // cada cuántos minutos puede empezar una cita (15, 20, 30 o 60)
    'max_inasistencias'         => 3,  // con esta cantidad de "No asistió" el cliente ya no puede reservar en línea (0 = sin límite)
    'dias_inasistencias'        => 90, // ... contando solo los últimos X días
    'recordatorios_hora'        => 18, // desde esta hora se envían solos los recordatorios de mañana (false = solo con la tarea programada)
];
