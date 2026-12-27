-- =========================================================
--  Migración 006: aceptación de la política de tratamiento de datos (Ley 1581 de 2012)
--  Guarda cuándo aceptó cada cliente al registrarse. Se puede ejecutar más de una vez.
-- =========================================================
USE barberia;

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS acepto_politica_en DATETIME NULL AFTER version_sesion;
