<?php
final class Peticion
{
    private static ?array $cuerpo = null;

    /** Cuerpo JSON de la petición como arreglo. */
    public static function json(): array
    {
        if (self::$cuerpo === null) {
            $crudo = file_get_contents('php://input') ?: '';
            $datos = $crudo === '' ? [] : json_decode($crudo, true);
            if (!is_array($datos)) {
                Respuesta::error('El cuerpo debe ser JSON válido', 400);
            }
            self::$cuerpo = $datos;
        }
        return self::$cuerpo;
    }

    /** Texto recortado de un campo; error 422 si es obligatorio y viene vacío. */
    public static function texto(string $campo, bool $obligatorio = true, int $max = 255): ?string
    {
        $valor = self::json()[$campo] ?? null;
        $valor = is_scalar($valor) ? trim((string) $valor) : '';
        if ($valor === '') {
            if ($obligatorio) {
                Respuesta::error("El campo '$campo' es obligatorio", 422);
            }
            return null;
        }
        if (mb_strlen($valor) > $max) {
            Respuesta::error("El campo '$campo' admite máximo $max caracteres", 422);
        }
        return $valor;
    }

    public static function email(string $campo = 'email'): string
    {
        $email = mb_strtolower(self::texto($campo, true, 150));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Respuesta::error('El correo no es válido', 422);
        }
        return $email;
    }

    /** Teléfono opcional: solo dígitos, espacios, +, -, paréntesis (7 a 20 caracteres). */
    public static function telefono(string $campo = 'telefono'): ?string
    {
        $tel = self::texto($campo, false, 30);
        if ($tel !== null && !preg_match('/^\+?[0-9 ()-]{7,20}$/', $tel)) {
            Respuesta::error('El teléfono no es válido (usa solo números, por ejemplo 300 123 4567)', 422);
        }
        return $tel;
    }

    public static function password(string $campo = 'password'): string
    {
        $pw = (string) (self::json()[$campo] ?? '');
        if (strlen($pw) < 8) {
            Respuesta::error('La contraseña debe tener al menos 8 caracteres', 422);
        }
        if (strlen($pw) > 72) {
            Respuesta::error('La contraseña es demasiado larga', 422);
        }
        return $pw;
    }
}
