-- Mejora de seguridad:
--  * intentos_login: para bloquear el acceso tras varios intentos fallidos
--  * usuarios.version_sesion: al cambiar la contraseña se cierran las demás sesiones abiertas
-- Ejecutar una vez en HeidiSQL (Archivo > Ejecutar archivo SQL...).
USE barberia;

CREATE TABLE IF NOT EXISTS intentos_login (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(150) NOT NULL,
  ip         VARCHAR(45)  NOT NULL,
  creado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_intentos_email (email, creado_en),
  KEY idx_intentos_ip (ip, creado_en)
) ENGINE=InnoDB;

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS version_sesion INT UNSIGNED NOT NULL DEFAULT 0 AFTER activo;
