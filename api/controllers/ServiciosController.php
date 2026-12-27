<?php
final class ServiciosController
{
    /** GET /servicios  Servicios activos (público). */
    public static function listar(): void
    {
        Respuesta::json(['servicios' => self::todos(true)]);
    }

    /** GET /admin/servicios  Todos, incluidos los inactivos. */
    public static function listarAdmin(): void
    {
        Auth::requerir('admin');
        Respuesta::json(['servicios' => self::todos(false), 'intervalo' => Agenda::intervalo()]);
    }

    public static function crear(): void
    {
        Auth::requerir('admin');
        $d = self::leer();
        $db = Database::conexion();
        $db->prepare('INSERT INTO servicios (nombre, descripcion, precio, duracion_min, orden) VALUES (?, ?, ?, ?, ?)')
            ->execute([$d['nombre'], $d['descripcion'], $d['precio'], $d['duracion_min'], $d['orden']]);
        Respuesta::json(['servicio' => self::buscar((int) $db->lastInsertId())], 201);
    }

    public static function editar(array $p): void
    {
        Auth::requerir('admin');
        $id = (int) $p['id'];
        if (!self::buscar($id)) {
            Respuesta::error('Servicio no encontrado', 404);
        }
        $datos = Peticion::json();
        if (array_keys($datos) === ['activo']) { // solo activar / desactivar
            Database::conexion()->prepare('UPDATE servicios SET activo = ? WHERE id = ?')->execute([$datos['activo'] ? 1 : 0, $id]);
        } else {
            $d = self::leer();
            Database::conexion()->prepare('UPDATE servicios SET nombre = ?, descripcion = ?, precio = ?, duracion_min = ?, orden = ? WHERE id = ?')
                ->execute([$d['nombre'], $d['descripcion'], $d['precio'], $d['duracion_min'], $d['orden'], $id]);
        }
        Respuesta::json(['servicio' => self::buscar($id)]);
    }

    /** Servicio activo para reservar, o error 422. Si no se manda, se usa el primero. */
    public static function paraReservar(mixed $id): array
    {
        $lista = self::todos(true);
        if (!$lista) {
            Respuesta::error('No hay servicios disponibles', 422);
        }
        if ($id === null || $id === '') {
            return $lista[0];
        }
        foreach ($lista as $s) {
            if ($s['id'] === (int) $id) {
                return $s;
            }
        }
        Respuesta::error('Servicio no válido', 422);
    }

    private static function leer(): array
    {
        $duracion = (int) (Peticion::json()['duracion_min'] ?? 0);
        $int = Agenda::intervalo();
        if ($duracion < $int || $duracion > 240 || $duracion % $int !== 0) {
            Respuesta::error("La duración debe ser múltiplo de $int minutos (entre $int y 240)", 422);
        }
        $precio = (int) (Peticion::json()['precio'] ?? -1);
        if ($precio < 0 || $precio > 10000000) {
            Respuesta::error('Precio no válido', 422);
        }
        return [
            'nombre'       => Peticion::texto('nombre', true, 80),
            'descripcion'  => Peticion::texto('descripcion', false, 255),
            'precio'       => $precio,
            'duracion_min' => $duracion,
            'orden'        => (int) (Peticion::json()['orden'] ?? 0),
        ];
    }

    private static function todos(bool $soloActivos): array
    {
        $sql = 'SELECT id, nombre, descripcion, precio, duracion_min, activo, orden FROM servicios'
             . ($soloActivos ? ' WHERE activo = 1' : '') . ' ORDER BY orden, id';
        return array_map([self::class, 'normalizar'], Database::conexion()->query($sql)->fetchAll());
    }

    private static function buscar(int $id): ?array
    {
        $st = Database::conexion()->prepare('SELECT id, nombre, descripcion, precio, duracion_min, activo, orden FROM servicios WHERE id = ?');
        $st->execute([$id]);
        $f = $st->fetch();
        return $f ? self::normalizar($f) : null;
    }

    private static function normalizar(array $s): array
    {
        foreach (['id', 'precio', 'duracion_min', 'orden'] as $k) {
            $s[$k] = (int) $s[$k];
        }
        $s['activo'] = (bool) $s['activo'];
        return $s;
    }
}
