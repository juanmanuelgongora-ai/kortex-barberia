<?php
final class AdminController
{
    private const CAMPOS_BARBERO = "u.id, u.nombre, u.email, u.telefono, u.activo, u.creado_en,
                                    b.especialidad, b.descripcion, b.foto_url,
                                    (SELECT COUNT(*) FROM citas c WHERE c.barbero_id = u.id AND c.estado = 'reservada'
                                        AND TIMESTAMP(c.fecha, c.hora) > NOW()) AS citas_pendientes";

    public static function listarBarberos(): void
    {
        Auth::requerir('admin');
        $filas = Database::conexion()->query(
            'SELECT ' . self::CAMPOS_BARBERO . '
               FROM usuarios u JOIN barberos b ON b.usuario_id = u.id
              WHERE u.rol = \'barbero\'
              ORDER BY u.activo DESC, u.nombre'
        )->fetchAll();
        Respuesta::json(['barberos' => array_map([self::class, 'normalizar'], $filas)]);
    }

    public static function crearBarbero(): void
    {
        Auth::requerir('admin');
        $nombre       = Peticion::texto('nombre', true, 100);
        $email        = Peticion::email();
        $telefono     = Peticion::telefono();
        $password     = Peticion::password();
        $especialidad = Peticion::texto('especialidad', false, 120);
        $descripcion  = Peticion::texto('descripcion', false, 1000);

        $db = Database::conexion();
        $st = $db->prepare('SELECT 1 FROM usuarios WHERE email = ?');
        $st->execute([$email]);
        if ($st->fetchColumn()) {
            Respuesta::error('Ya existe una cuenta con ese correo', 409);
        }

        $db->beginTransaction();
        $db->prepare(
            "INSERT INTO usuarios (nombre, email, telefono, password_hash, rol) VALUES (?, ?, ?, ?, 'barbero')"
        )->execute([$nombre, $email, $telefono, password_hash($password, PASSWORD_DEFAULT)]);
        $id = (int) $db->lastInsertId();
        $db->prepare('INSERT INTO barberos (usuario_id, especialidad, descripcion) VALUES (?, ?, ?)')
            ->execute([$id, $especialidad, $descripcion]);
        // Horario inicial: lunes a sábado 9-12 y 14-19 (el barbero lo podrá cambiar)
        $ins = $db->prepare('INSERT INTO horarios_barbero (barbero_id, dia_semana, hora_inicio, hora_fin) VALUES (?, ?, ?, ?)');
        for ($dia = 1; $dia <= 6; $dia++) {
            $ins->execute([$id, $dia, '09:00', '12:00']);
            $ins->execute([$id, $dia, '14:00', '19:00']);
        }
        $db->commit();

        Respuesta::json(['barbero' => self::buscar($id)], 201);
    }

    /** Edita datos, activa/desactiva o restablece la contraseña de un barbero. */
    public static function editarBarbero(array $p): void
    {
        Auth::requerir('admin');
        $id = (int) $p['id'];
        if (!self::buscar($id)) {
            Respuesta::error('Barbero no encontrado', 404);
        }
        $datos = Peticion::json();
        $db = Database::conexion();

        $usuario = [];
        if (array_key_exists('nombre', $datos))   { $usuario['nombre']   = Peticion::texto('nombre', true, 100); }
        if (array_key_exists('telefono', $datos)) { $usuario['telefono'] = Peticion::telefono(); }
        if (array_key_exists('activo', $datos))   { $usuario['activo']   = $datos['activo'] ? 1 : 0; }
        if (array_key_exists('email', $datos)) {
            $email = Peticion::email();
            $st = $db->prepare('SELECT 1 FROM usuarios WHERE email = ? AND id <> ?');
            $st->execute([$email, $id]);
            if ($st->fetchColumn()) {
                Respuesta::error('Ya existe una cuenta con ese correo', 409);
            }
            $usuario['email'] = $email;
        }
        if (!empty($datos['password'])) {
            $usuario['password_hash'] = password_hash(Peticion::password(), PASSWORD_DEFAULT);
        }

        $perfil = [];
        if (array_key_exists('especialidad', $datos)) { $perfil['especialidad'] = Peticion::texto('especialidad', false, 120); }
        if (array_key_exists('descripcion', $datos))  { $perfil['descripcion']  = Peticion::texto('descripcion', false, 1000); }

        $anterior = self::buscar($id);
        $seDesactiva = $anterior['activo'] && isset($usuario['activo']) && $usuario['activo'] === 0;

        $db->beginTransaction();
        self::actualizar($db, 'usuarios', 'id', $id, $usuario);
        self::actualizar($db, 'barberos', 'usuario_id', $id, $perfil);
        $db->commit();

        // Si el admin le cambió la contraseña, se cierran las sesiones abiertas del barbero
        if (isset($usuario['password_hash'])) {
            Auth::cerrarOtrasSesiones($id);
        }

        // Al desactivar: se cancelan sus citas futuras y se avisa a cada cliente
        $canceladas = 0;
        if ($seDesactiva) {
            $motivo = Peticion::texto('motivo', false, 200) ?? 'El barbero ya no está disponible. Puedes reservar con otro de nuestros barberos.';
            $st = $db->prepare("SELECT id FROM citas WHERE barbero_id = ? AND estado = 'reservada' AND TIMESTAMP(fecha, hora) > NOW()");
            $st->execute([$id]);
            foreach ($st->fetchAll(PDO::FETCH_COLUMN) as $citaId) {
                $db->prepare("UPDATE citas SET estado = 'cancelada', cancelada_en = NOW() WHERE id = ?")->execute([$citaId]);
                if ($datos = Avisos::datosCita((int) $citaId)) {
                    Avisos::canceladaPorBarbero($datos, $motivo);
                }
                $canceladas++;
            }
        }

        Respuesta::json(['barbero' => self::buscar($id), 'citas_canceladas' => $canceladas]);
    }

    /** POST /admin/barberos/{id}/foto  (multipart, campo 'foto') */
    public static function subirFoto(array $p): void
    {
        Auth::requerir('admin');
        $id = (int) $p['id'];
        if (!self::buscar($id)) {
            Respuesta::error('Barbero no encontrado', 404);
        }
        Fotos::guardarFotoBarbero($id);
        Respuesta::json(['barbero' => self::buscar($id)]);
    }

    private static function actualizar(PDO $db, string $tabla, string $pk, int $id, array $campos): void
    {
        if (!$campos) {
            return;
        }
        $sets = implode(', ', array_map(fn($c) => "$c = ?", array_keys($campos)));
        $db->prepare("UPDATE $tabla SET $sets WHERE $pk = ?")
            ->execute([...array_values($campos), $id]);
    }

    private static function buscar(int $id): ?array
    {
        $st = Database::conexion()->prepare(
            'SELECT ' . self::CAMPOS_BARBERO . '
               FROM usuarios u JOIN barberos b ON b.usuario_id = u.id
              WHERE u.id = ? AND u.rol = \'barbero\''
        );
        $st->execute([$id]);
        $f = $st->fetch();
        return $f ? self::normalizar($f) : null;
    }

    private static function normalizar(array $f): array
    {
        $f['id'] = (int) $f['id'];
        $f['activo'] = (bool) $f['activo'];
        $f['citas_pendientes'] = (int) $f['citas_pendientes'];
        return $f;
    }
}
