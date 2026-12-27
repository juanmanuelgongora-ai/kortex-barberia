<?php
require_once __DIR__ . '/../lib/PHPMailer/Exception.php';
require_once __DIR__ . '/../lib/PHPMailer/PHPMailer.php';
require_once __DIR__ . '/../lib/PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;

/**
 * Envía correos. En modo 'archivo' (por defecto) los guarda en api/storage/correos
 * para poder probar sin configurar un servidor de correo.
 * Un fallo al enviar nunca rompe la acción del usuario: solo se registra en el log de PHP.
 */
final class Correo
{
    public static function enviar(string $para, string $nombre, string $asunto, string $parrafosHtml, ?array $boton = null): bool
    {
        $html = self::plantilla($asunto, $parrafosHtml, $boton);
        $cfg = Config::get('correo', []) + ['modo' => 'archivo'];

        try {
            if ($cfg['modo'] !== 'smtp') {
                return self::guardarEnArchivo($para, $asunto, $html);
            }
            $m = new PHPMailer(true);
            $m->isSMTP();
            $m->Host       = $cfg['host'];
            $m->Port       = (int) $cfg['puerto'];
            $m->SMTPAuth   = true;
            $m->Username   = $cfg['usuario'];
            $m->Password   = $cfg['password'];
            $m->SMTPSecure = (int) $cfg['puerto'] === 465 ? PHPMailer::ENCRYPTION_SMTPS : PHPMailer::ENCRYPTION_STARTTLS;
            $m->CharSet    = 'UTF-8';
            $m->setFrom($cfg['remitente'] ?: $cfg['usuario'], $cfg['nombre_remitente'] ?? 'Kortex Barbería');
            $m->addAddress($para, $nombre);
            $m->Subject = $asunto;
            $m->isHTML(true);
            $m->Body    = $html;
            $m->AltBody = trim(html_entity_decode(strip_tags(str_replace(['<br>', '</p>'], "\n", $html))));
            $m->send();
            return true;
        } catch (Throwable $e) {
            error_log('[barberia] No se pudo enviar el correo a ' . $para . ': ' . $e->getMessage());
            return false;
        }
    }

    public static function e(?string $texto): string
    {
        return htmlspecialchars((string) $texto, ENT_QUOTES, 'UTF-8');
    }

    public static function url(string $ruta): string
    {
        return rtrim((string) Config::get('app_url', 'http://localhost:5173'), '/') . $ruta;
    }

    private static function guardarEnArchivo(string $para, string $asunto, string $html): bool
    {
        $dir = __DIR__ . '/../storage/correos';
        if (!is_dir($dir)) {
            mkdir($dir, 0775, true);
        }
        $nombre = date('Ymd-His') . '-' . bin2hex(random_bytes(3)) . '.html';
        $cabecera = '<!-- Para: ' . self::e($para) . ' | Asunto: ' . self::e($asunto) . " -->\n"
                  . '<p style="font:13px sans-serif;background:#ffe;padding:8px;border:1px solid #cc9">'
                  . '<b>Modo de prueba.</b> Este correo no se envió. Para: ' . self::e($para) . '</p>';
        return file_put_contents("$dir/$nombre", $cabecera . $html) !== false;
    }

    private static function plantilla(string $titulo, string $cuerpo, ?array $boton): string
    {
        $btn = '';
        if ($boton) {
            $btn = '<p style="margin:28px 0"><a href="' . self::e($boton[1]) . '" style="background:#c9a227;color:#111;'
                 . 'padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:bold;display:inline-block">'
                 . self::e($boton[0]) . '</a></p>';
        }
        return '<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Segoe UI,Arial,sans-serif;color:#222">'
             . '<div style="max-width:520px;margin:24px auto;background:#fff;border-radius:12px;overflow:hidden">'
             . '<div style="background:#111214;color:#c9a227;padding:18px 24px;font-size:20px;font-weight:bold">✂ Kortex</div>'
             . '<div style="padding:24px;font-size:15px;line-height:1.5"><h2 style="margin-top:0;font-size:19px">'
             . self::e($titulo) . '</h2>' . $cuerpo . $btn . '</div>'
             . '<div style="padding:14px 24px;color:#888;font-size:12px;border-top:1px solid #eee">'
             . 'Recibiste este correo por tu cuenta en Kortex Barbería.</div></div></body></html>';
    }
}
