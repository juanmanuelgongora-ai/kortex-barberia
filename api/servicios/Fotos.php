<?php
/** Guarda la foto de perfil de un barbero en api/uploads/barberos. */
final class Fotos
{
    private const MAX_BYTES = 4 * 1024 * 1024;
    private const TIPOS = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];

    public static function guardarFotoBarbero(int $barberoId): string
    {
        $archivo = $_FILES['foto'] ?? null;
        if (!$archivo || ($archivo['error'] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) {
            Respuesta::error('Selecciona una imagen', 422);
        }
        if ($archivo['error'] !== UPLOAD_ERR_OK || $archivo['size'] > self::MAX_BYTES) {
            Respuesta::error('La imagen debe pesar menos de 4 MB', 422);
        }
        // El tipo se revisa por el contenido real del archivo, no por su nombre
        $info = @getimagesize($archivo['tmp_name']);
        $ext = $info ? (self::TIPOS[$info['mime']] ?? null) : null;
        if (!$ext) {
            Respuesta::error('Formato no válido: usa JPG, PNG o WEBP', 422);
        }

        $dir = __DIR__ . '/../uploads/barberos';
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $nombre = $barberoId . '-' . bin2hex(random_bytes(6)) . '.' . $ext;
        if (!move_uploaded_file($archivo['tmp_name'], "$dir/$nombre")) {
            Respuesta::error('No se pudo guardar la imagen', 500);
        }

        $db = Database::conexion();
        $st = $db->prepare('SELECT foto_url FROM barberos WHERE usuario_id = ?');
        $st->execute([$barberoId]);
        $anterior = (string) $st->fetchColumn();

        $url = '/api/uploads/barberos/' . $nombre;
        $db->prepare('UPDATE barberos SET foto_url = ? WHERE usuario_id = ?')->execute([$url, $barberoId]);

        // Borra la foto anterior para no acumular archivos
        if (str_starts_with($anterior, '/api/uploads/barberos/')) {
            @unlink($dir . '/' . basename($anterior));
        }
        return $url;
    }
}
