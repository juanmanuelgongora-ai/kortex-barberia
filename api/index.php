<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

// ----- CORS (para el frontend de React en desarrollo) -----
$origen = $_SERVER['HTTP_ORIGIN'] ?? '';
if (in_array($origen, Config::get('cors_origenes', []), true)) {
    header("Access-Control-Allow-Origin: $origen");
    header('Access-Control-Allow-Credentials: true');
    header('Access-Control-Allow-Headers: Content-Type');
    header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
}
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

set_exception_handler(function (Throwable $e) {
    $msg = Config::get('debug') ? $e->getMessage() : 'Error interno del servidor';
    Respuesta::error($msg, 500);
});

// ----- Ruta pedida, relativa a la carpeta /api -----
$base = rtrim(dirname($_SERVER['SCRIPT_NAME']), '/');
$ruta = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$ruta = substr($ruta, strlen($base));
$ruta = preg_replace('#^/index\.php#', '', $ruta);   // por si no hay mod_rewrite
$ruta = '/' . trim($ruta, '/');

$router = new Router();

// Comprueba que la API y la base de datos responden
$router->agregar('GET', '/salud', function () {
    $db = Database::conexion();
    $barberos = (int) $db->query("SELECT COUNT(*) FROM usuarios WHERE rol = 'barbero'")->fetchColumn();
    Respuesta::json([
        'api'           => 'ok',
        'base_de_datos' => 'ok',
        'barberos'      => $barberos,
        'hora_servidor' => date('Y-m-d H:i:s'),
    ]);
});

// ----- Autenticación -----
$router->agregar('POST', '/auth/registro', [AuthController::class, 'registro']);
$router->agregar('POST', '/auth/login',    [AuthController::class, 'login']);
$router->agregar('POST', '/auth/logout',   [AuthController::class, 'logout']);
$router->agregar('GET',  '/auth/yo',       [AuthController::class, 'yo']);
$router->agregar('PUT',  '/auth/password', [AuthController::class, 'cambiarPassword']);
$router->agregar('PUT',  '/auth/perfil',   [AuthController::class, 'editarPerfil']);
$router->agregar('POST', '/auth/olvide',   [AuthController::class, 'olvide']);
$router->agregar('POST', '/auth/restablecer', [AuthController::class, 'restablecer']);

// ----- Público -----
// Ojo: no usar /servicios porque existe la carpeta api/servicios y Apache no la reescribe
$router->agregar('GET', '/catalogo',          [ServiciosController::class, 'listar']);
$router->agregar('GET', '/barberos',          [BarberosController::class, 'listar']);
$router->agregar('GET', '/barberos/{id}/mes', [BarberosController::class, 'mes']);
$router->agregar('GET', '/barberos/{id}/dia', [BarberosController::class, 'dia']);

// ----- Citas del cliente -----
$router->agregar('POST', '/citas',               [CitasController::class, 'crear']);
$router->agregar('GET',  '/citas/mias',          [CitasController::class, 'mias']);
$router->agregar('POST', '/citas/{id}/cancelar', [CitasController::class, 'cancelar']);
$router->agregar('POST', '/citas/{id}/ocultar',  [CitasController::class, 'ocultar']);
$router->agregar('POST', '/citas/limpiar-historial', [CitasController::class, 'limpiarHistorial']);

// ----- Panel del barbero -----
$router->agregar('GET',    '/barbero/horario',                [PanelBarberoController::class, 'horario']);
$router->agregar('PUT',    '/barbero/horario',                [PanelBarberoController::class, 'guardarHorario']);
$router->agregar('GET',    '/barbero/bloqueos',               [PanelBarberoController::class, 'bloqueos']);
$router->agregar('POST',   '/barbero/bloqueos',               [PanelBarberoController::class, 'crearBloqueo']);
$router->agregar('DELETE', '/barbero/bloqueos/{id}',          [PanelBarberoController::class, 'borrarBloqueo']);
$router->agregar('GET',    '/barbero/perfil',                 [PanelBarberoController::class, 'perfil']);
$router->agregar('PUT',    '/barbero/perfil',                 [PanelBarberoController::class, 'guardarPerfil']);
$router->agregar('POST',   '/barbero/foto',                   [PanelBarberoController::class, 'subirFoto']);
$router->agregar('GET',    '/barbero/calendario',             [PanelBarberoController::class, 'calendario']);
$router->agregar('GET',    '/barbero/dia',                    [PanelBarberoController::class, 'dia']);
$router->agregar('GET',    '/barbero/citas',                  [PanelBarberoController::class, 'citas']);
$router->agregar('POST',   '/barbero/citas',                  [PanelBarberoController::class, 'agendar']);
$router->agregar('GET',    '/barbero/clientes',               [PanelBarberoController::class, 'buscarClientes']);
$router->agregar('POST',   '/barbero/citas/{id}/{accion}',    [PanelBarberoController::class, 'cambiarEstadoCita']);

// ----- Administrador -----
$router->agregar('GET',  '/admin/barberos',      [AdminController::class, 'listarBarberos']);
$router->agregar('POST', '/admin/barberos',      [AdminController::class, 'crearBarbero']);
$router->agregar('POST', '/admin/barberos/{id}/foto', [AdminController::class, 'subirFoto']);
$router->agregar('PUT',  '/admin/barberos/{id}', [AdminController::class, 'editarBarbero']);
$router->agregar('GET',  '/admin/servicios',      [ServiciosController::class, 'listarAdmin']);
$router->agregar('POST', '/admin/servicios',      [ServiciosController::class, 'crear']);
$router->agregar('PUT',  '/admin/servicios/{id}', [ServiciosController::class, 'editar']);
$router->agregar('GET',  '/admin/resumen',        [ReportesController::class, 'resumen']);
$router->agregar('GET',  '/admin/agenda',         [ReportesController::class, 'agenda']);
$router->agregar('GET',  '/admin/clientes',       [ReportesController::class, 'clientes']);
$router->agregar('POST', '/admin/recordatorios',  [ReportesController::class, 'enviarRecordatorios']);

// Recordatorios automáticos: si ya pasó la hora configurada, se envían los de mañana (una vez al día)
register_shutdown_function(function () {
    if (function_exists('fastcgi_finish_request')) {
        fastcgi_finish_request();
    }
    Recordatorios::automaticoSiToca();
});

$router->despachar($_SERVER['REQUEST_METHOD'], $ruta);
