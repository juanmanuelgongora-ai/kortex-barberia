-- Mejora: recuperar contraseña por correo.
-- Ejecutar una vez en HeidiSQL (Archivo > Ejecutar archivo SQL...).
USE barberia;

CREATE TABLE IF NOT EXISTS recuperaciones_password (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED NOT NULL,
  token_hash  CHAR(64) NOT NULL,          -- sha256 del enlace; el token real solo viaja en el correo
  expira_en   DATETIME NOT NULL,
  usado_en    DATETIME NULL,
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_recuperaciones_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE CASCADE,
  UNIQUE KEY uq_recuperaciones_token (token_hash),
  KEY idx_recuperaciones_usuario (usuario_id, creado_en)
) ENGINE=InnoDB;
