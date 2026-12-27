<?php
declare(strict_types=1);

// Carga todas las clases de la API. Lo usan index.php y las tareas de consola (carpeta tareas/).
require __DIR__ . '/core/Respuesta.php';
require __DIR__ . '/core/Config.php';
require __DIR__ . '/core/Database.php';
require __DIR__ . '/core/Router.php';
require __DIR__ . '/core/Peticion.php';
require __DIR__ . '/core/Auth.php';
require __DIR__ . '/servicios/Agenda.php';
require __DIR__ . '/servicios/Citas.php';
require __DIR__ . '/servicios/Correo.php';
require __DIR__ . '/servicios/Avisos.php';
require __DIR__ . '/servicios/Fotos.php';
require __DIR__ . '/servicios/Recordatorios.php';
require __DIR__ . '/controllers/AuthController.php';
require __DIR__ . '/controllers/AdminController.php';
require __DIR__ . '/controllers/BarberosController.php';
require __DIR__ . '/controllers/CitasController.php';
require __DIR__ . '/controllers/PanelBarberoController.php';
require __DIR__ . '/controllers/ServiciosController.php';
require __DIR__ . '/controllers/ReportesController.php';

date_default_timezone_set(Config::get('zona_horaria', 'America/Bogota'));
