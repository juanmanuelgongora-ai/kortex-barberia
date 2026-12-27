<?php
final class Config
{
    private static ?array $valores = null;

    public static function get(string $clave, mixed $porDefecto = null): mixed
    {
        if (self::$valores === null) {
            $ruta = __DIR__ . '/../config/config.php';
            if (!file_exists($ruta)) {
                Respuesta::error('Falta api/config/config.php (copia config.example.php)', 500);
            }
            self::$valores = require $ruta;
        }
        return self::$valores[$clave] ?? $porDefecto;
    }
}
