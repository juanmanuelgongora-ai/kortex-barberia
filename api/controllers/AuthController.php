<?php
final class AuthController
{
    public static function registro(): void
    {
        $nombre   = Peticion::texto('nombre', true, 100);
        $email    = Peticion::email();
        $telefono = Peticion::telefono();
        $password = Peticion::password();
        if (empty(Peticion::json()['acepta_politica'])) {
            Respuesta::error('Debes aceptar la política de tratamiento de datos para crear la cuenta', 422);
        }

        $db = Database::conexion();
        $st = $db->prepare('SELECT 1 FROM usuarios WHERE email = ?');
        $st->execute([$email]);
        if ($st->fetchColumn()) {
            Respuesta::error('Ya existe una cuenta con ese correo', 409);
        }

        $db->prepare(
            "INSERT INTO usuarios (nombre, email, telefono, password_hash, rol, acepto_politica_en)
             VALUES (?, ?, ?, ?, 'cliente', NOW())"
        )->execute([$nombre, $email, $telefono, password_hash($password, PASSWORD_DEFAULT)]);

        $usuario = ['id' => (int) $db->lastInsertId()];
        Auth::entrar($usuario);
        Respuesta::json(['usuario' => Auth::usuario()], 201);
    }

    public static function login(): void
    {
        $email    = mb_strtolower(Peticion::texto('email', true, 150));
        $password = (string) (Peticion::json()['password'] ?? '');
        Auth::verificarBloqueo($email);

        $st = Database::conexion()->prepare(
            'SELECT id, password_hash, activo FROM usuarios WHERE email = ?'
        );
        $st->execute([$email]);
        $u = $st->fetch();

        if (!$u || !password_verify($password, $u['password_hash'])) {
            usleep(400000); // frena intentos de adivinar contraseñas
            Auth::registrarFallo($email);
            $quedan = Auth::intentosRestantes($email);
            $aviso = $quedan > 0 && $quedan <= 2 ? " Te quedan $quedan intento(s) antes de un bloqueo temporal." : '';
            if ($quedan === 0) {
                Auth::verificarBloqueo($email); // responde con el mensaje de bloqueo
            }
            Respuesta::error('Correo o contraseña incorrectos.' . $aviso, 401);
        }
        Auth::limpiarFallos($email);
        if (!$u['activo']) {
            Respuesta::error('Esta cuenta está desactivada', 403);
        }
        if (password_needs_rehash($u['password_hash'], PASSWORD_DEFAULT)) {
            Database::conexion()->prepare('UPDATE usuarios SET password_hash = ? WHERE id = ?')
                ->execute([password_hash($password, PASSWORD_DEFAULT), $u['id']]);
        }

        Auth::entrar($u);
        // El administrador que sigue con la contraseña que viene en la instalación recibe un aviso
        $_SESSION['password_inicial'] = $password === self::PASSWORD_INICIAL_ADMIN;
        Respuesta::json(['usuario' => self::conAvisos(Auth::usuario())]);
    }

    /** Contraseña con la que se instala el administrador (database/schema.sql). Se debe cambiar. */
    private const PASSWORD_INICIAL_ADMIN = 'Admin-61b96e2b';

    private static function conAvisos(?array $u): ?array
    {
        if ($u && $u['rol'] === 'admin' && !empty($_SESSION['password_inicial'])) {
            $u['password_inicial'] = true;
        }
        return $u;
    }

    public static function logout(): void
    {
        Auth::salir();
        Respuesta::json(['ok' => true]);
    }

    public static function yo(): void
    {
        Respuesta::json(['usuario' => self::conAvisos(Auth::usuario())]);
    }

    public static function cambiarPassword(): void
    {
        $u = Auth::requerir();
        $actual = (string) (Peticion::json()['actual'] ?? '');
        $nueva  = Peticion::password('nueva');

        $db = Database::conexion();
        $st = $db->prepare('SELECT password_hash FROM usuarios WHERE id = ?');
        $st->execute([$u['id']]);
        if (!password_verify($actual, (string) $st->fetchColumn())) {
            Respuesta::error('La contraseña actual no es correcta', 422);
        }
        $db->prepare('UPDATE usuarios SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($nueva, PASSWORD_DEFAULT), $u['id']]);
        // Cierra la sesión en los demás dispositivos; esta sigue abierta
        Auth::cerrarOtrasSesiones((int) $u['id'], true);
        unset($_SESSION['password_inicial']);
        Respuesta::json(['ok' => true]);
    }

    /** PUT /auth/perfil  { nombre, telefono, email?, password_actual? }  (cambiar el correo pide la contraseña) */
    public static function editarPerfil(): void
    {
        $u = Auth::requerir();
        $nombre   = Peticion::texto('nombre', true, 100);
        $telefono = Peticion::telefono();
        $email    = Peticion::email();

        $db = Database::conexion();
        if ($email !== $u['email']) {
            $st = $db->prepare('SELECT password_hash FROM usuarios WHERE id = ?');
            $st->execute([$u['id']]);
            if (!password_verify((string) (Peticion::json()['password_actual'] ?? ''), (string) $st->fetchColumn())) {
                Respuesta::error('Para cambiar el correo escribe tu contraseña actual', 422);
            }
            $st = $db->prepare('SELECT 1 FROM usuarios WHERE email = ? AND id <> ?');
            $st->execute([$email, $u['id']]);
            if ($st->fetchColumn()) {
                Respuesta::error('Ya existe una cuenta con ese correo', 409);
            }
        }
        $db->prepare('UPDATE usuarios SET nombre = ?, telefono = ?, email = ? WHERE id = ?')
            ->execute([$nombre, $telefono, $email, $u['id']]);

        $st = $db->prepare('SELECT id, nombre, email, telefono, rol FROM usuarios WHERE id = ?');
        $st->execute([$u['id']]);
        Respuesta::json(['usuario' => $st->fetch()]);
    }

    private const MINUTOS_ENLACE = 60;

    /** POST /auth/olvide  { email }  Siempre responde lo mismo, exista o no la cuenta. */
    public static function olvide(): void
    {
        $email = mb_strtolower(Peticion::texto('email', true, 150));
        $db = Database::conexion();
        $st = $db->prepare('SELECT id, nombre, email FROM usuarios WHERE email = ? AND activo = 1');
        $st->execute([$email]);
        $u = $st->fetch();

        if ($u) {
            // Máximo 3 solicitudes por hora para no llenar el correo de nadie
            $st = $db->prepare('SELECT COUNT(*) FROM recuperaciones_password
                                 WHERE usuario_id = ? AND creado_en > NOW() - INTERVAL 1 HOUR');
            $st->execute([$u['id']]);
            if ((int) $st->fetchColumn() < 3) {
                $token = bin2hex(random_bytes(32));
                $db->prepare('INSERT INTO recuperaciones_password (usuario_id, token_hash, expira_en)
                              VALUES (?, ?, NOW() + INTERVAL ' . self::MINUTOS_ENLACE . ' MINUTE)')
                    ->execute([$u['id'], hash('sha256', $token)]);
                Avisos::recuperarPassword($u['email'], $u['nombre'],
                    Correo::url('/restablecer?token=' . $token), self::MINUTOS_ENLACE);
            }
        } else {
            usleep(300000);
        }
        Respuesta::json(['ok' => true, 'mensaje' => 'Si el correo está registrado, te llegará un enlace para crear una nueva contraseña.']);
    }

    /** POST /auth/restablecer  { token, password } */
    public static function restablecer(): void
    {
        $token = Peticion::texto('token', true, 64);
        $password = Peticion::password();
        $db = Database::conexion();
        $st = $db->prepare('SELECT id, usuario_id FROM recuperaciones_password
                             WHERE token_hash = ? AND usado_en IS NULL AND expira_en > NOW()');
        $st->execute([hash('sha256', $token)]);
        $r = $st->fetch();
        if (!$r) {
            Respuesta::error('El enlace no es válido o ya venció. Pide uno nuevo.', 410);
        }
        $db->beginTransaction();
        $db->prepare('UPDATE usuarios SET password_hash = ? WHERE id = ?')
            ->execute([password_hash($password, PASSWORD_DEFAULT), $r['usuario_id']]);
        // Invalida este y cualquier otro enlace pendiente del usuario
        $db->prepare('UPDATE recuperaciones_password SET usado_en = NOW() WHERE usuario_id = ? AND usado_en IS NULL')
            ->execute([$r['usuario_id']]);
        $db->commit();
        // Cierra todas las sesiones abiertas (por si alguien más tenía acceso) y quita el bloqueo de login
        Auth::cerrarOtrasSesiones((int) $r['usuario_id']);
        $st = $db->prepare('SELECT email FROM usuarios WHERE id = ?');
        $st->execute([$r['usuario_id']]);
        Auth::limpiarFallos((string) $st->fetchColumn());
        Respuesta::json(['ok' => true]);
    }
}
