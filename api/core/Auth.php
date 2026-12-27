<?php
final class Auth
{
    public static function iniciarSesionPhp(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        session_name('barberia_sesion');
        session_set_cookie_params([
            'lifetime' => 0,
            'path'     => '/',
            'secure'   => (bool) Config::get('cookie_segura', false),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }

    /** Guarda al usuario en la sesión tras un login o registro correcto. */
    public static function entrar(array $usuario): void
    {
        self::iniciarSesionPhp();
        session_regenerate_id(true);
        $_SESSION['usuario_id'] = (int) $usuario['id'];
        $_SESSION['version'] = self::versionActual((int) $usuario['id']);
    }

    public static function salir(): void
    {
        self::iniciarSesionPhp();
        $_SESSION = [];
        $p = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires'  => time() - 3600,
            'path'     => $p['path'],
            'secure'   => $p['secure'],
            'httponly' => $p['httponly'],
            'samesite' => $p['samesite'],
        ]);
        session_destroy();
    }

    /** Usuario con sesión activa, o null. Se relee de la BD para respetar cambios de rol o bajas. */
    public static function usuario(): ?array
    {
        static $cache = false;
        if ($cache !== false) {
            return $cache;
        }
        self::iniciarSesionPhp();
        $id = $_SESSION['usuario_id'] ?? null;
        $cache = null;
        if ($id) {
            $st = Database::conexion()->prepare(
                'SELECT id, nombre, email, telefono, rol, version_sesion FROM usuarios WHERE id = ? AND activo = 1'
            );
            $st->execute([$id]);
            $fila = $st->fetch() ?: null;
            // Si la contraseña cambió desde que se abrió esta sesión, la sesión deja de valer
            if ($fila && (int) $fila['version_sesion'] === (int) ($_SESSION['version'] ?? 0)) {
                unset($fila['version_sesion']);
                $cache = $fila;
            }
        }
        return $cache;
    }

    /**
     * Invalida todas las sesiones abiertas del usuario (por ejemplo al cambiar la contraseña).
     * Si $mantenerActual es true, la sesión de esta petición sigue abierta.
     */
    public static function cerrarOtrasSesiones(int $usuarioId, bool $mantenerActual = false): void
    {
        Database::conexion()->prepare('UPDATE usuarios SET version_sesion = version_sesion + 1 WHERE id = ?')
            ->execute([$usuarioId]);
        if ($mantenerActual) {
            self::iniciarSesionPhp();
            session_regenerate_id(true);
            $_SESSION['version'] = self::versionActual($usuarioId);
        }
    }

    private static function versionActual(int $usuarioId): int
    {
        $st = Database::conexion()->prepare('SELECT version_sesion FROM usuarios WHERE id = ?');
        $st->execute([$usuarioId]);
        return (int) $st->fetchColumn();
    }

    // ---------- Límite de intentos de inicio de sesión ----------

    private const MAX_FALLOS_EMAIL = 5;   // por correo, en la ventana
    private const MAX_FALLOS_IP    = 20;  // por dirección IP, en la ventana
    private const VENTANA_MIN      = 15;

    /** Corta con 429 si ese correo o esa IP tienen demasiados intentos fallidos recientes. */
    public static function verificarBloqueo(string $email): void
    {
        $db = Database::conexion();
        $ventana = self::VENTANA_MIN;
        $st = $db->prepare("SELECT COUNT(*), MIN(creado_en) FROM intentos_login
                             WHERE email = ? AND creado_en > NOW() - INTERVAL $ventana MINUTE");
        $st->execute([$email]);
        [$porEmail, $primero] = $st->fetch(PDO::FETCH_NUM);

        $st = $db->prepare("SELECT COUNT(*) FROM intentos_login WHERE ip = ? AND creado_en > NOW() - INTERVAL $ventana MINUTE");
        $st->execute([self::ip()]);
        $porIp = (int) $st->fetchColumn();

        if ((int) $porEmail >= self::MAX_FALLOS_EMAIL || $porIp >= self::MAX_FALLOS_IP) {
            $restante = $primero ? max(1, (int) ceil((strtotime($primero) + $ventana * 60 - time()) / 60)) : $ventana;
            Respuesta::error("Demasiados intentos fallidos. Espera $restante minuto(s) o recupera tu contraseña.", 429);
        }
    }

    public static function registrarFallo(string $email): void
    {
        $db = Database::conexion();
        $db->prepare('INSERT INTO intentos_login (email, ip) VALUES (?, ?)')->execute([$email, self::ip()]);
        // Limpieza de registros viejos para que la tabla no crezca sin fin
        if (random_int(1, 50) === 1) {
            $db->exec('DELETE FROM intentos_login WHERE creado_en < NOW() - INTERVAL 1 DAY');
        }
    }

    public static function limpiarFallos(string $email): void
    {
        Database::conexion()->prepare('DELETE FROM intentos_login WHERE email = ?')->execute([$email]);
    }

    /** Intentos que le quedan a ese correo antes del bloqueo. */
    public static function intentosRestantes(string $email): int
    {
        $st = Database::conexion()->prepare('SELECT COUNT(*) FROM intentos_login
                                              WHERE email = ? AND creado_en > NOW() - INTERVAL ' . self::VENTANA_MIN . ' MINUTE');
        $st->execute([$email]);
        return max(0, self::MAX_FALLOS_EMAIL - (int) $st->fetchColumn());
    }

    private static function ip(): string
    {
        return substr((string) ($_SERVER['REMOTE_ADDR'] ?? '0.0.0.0'), 0, 45);
    }

    /** Corta la petición con 401/403 si no hay sesión o el rol no coincide. */
    public static function requerir(string ...$roles): array
    {
        $u = self::usuario();
        if (!$u) {
            Respuesta::error('Debes iniciar sesión', 401);
        }
        if ($roles && !in_array($u['rol'], $roles, true)) {
            Respuesta::error('No tienes permiso para esto', 403);
        }
        return $u;
    }
}
