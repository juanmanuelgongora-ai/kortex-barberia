-- Mejora: el cliente puede quitar de su historial las citas que ya pasaron.
-- La cita no se borra de la base de datos (el barbero la sigue viendo); solo deja de mostrarse al cliente.
-- Ejecutar una vez en HeidiSQL (Archivo > Ejecutar archivo SQL...).
USE barberia;

ALTER TABLE citas ADD COLUMN IF NOT EXISTS oculta_cliente TINYINT(1) NOT NULL DEFAULT 0 AFTER cancelada_en;
