-- Mejora: servicios con precio y duración, citas agendadas por el barbero (también a clientes
-- sin cuenta), "No asistió" y recordatorios por correo.
-- Ejecutar una vez en HeidiSQL (Archivo > Ejecutar archivo SQL...).
USE barberia;

CREATE TABLE IF NOT EXISTS servicios (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(80)  NOT NULL,
  descripcion   VARCHAR(255) NULL,
  precio        INT UNSIGNED NOT NULL DEFAULT 0,          -- en pesos, sin decimales
  duracion_min  SMALLINT UNSIGNED NOT NULL DEFAULT 60,    -- múltiplo de 30
  activo        TINYINT(1)   NOT NULL DEFAULT 1,
  orden         SMALLINT     NOT NULL DEFAULT 0,
  creado_en     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO servicios (nombre, descripcion, precio, duracion_min, orden)
SELECT * FROM (
  SELECT 'Corte clásico' AS n, 'Tijera y máquina, lavado y peinado.' AS d, 25000 AS p, 60 AS m, 1 AS o UNION ALL
  SELECT 'Fade y diseño', 'Degradado limpio y líneas a tu gusto.', 30000, 60, 2 UNION ALL
  SELECT 'Barba', 'Perfilado, toalla caliente y aceites.', 15000, 30, 3 UNION ALL
  SELECT 'Corte + barba', 'El combo completo.', 38000, 90, 4
) s WHERE NOT EXISTS (SELECT 1 FROM servicios);

-- Citas: servicio, duración y precio (copiados al reservar), clientes sin cuenta, quién la creó,
-- "no asistió" y recordatorio enviado.
ALTER TABLE citas
  ADD COLUMN IF NOT EXISTS servicio_id       INT UNSIGNED NULL AFTER cliente_id,
  ADD COLUMN IF NOT EXISTS duracion_min      SMALLINT UNSIGNED NOT NULL DEFAULT 60 AFTER hora,
  ADD COLUMN IF NOT EXISTS precio            INT UNSIGNED NULL AFTER duracion_min,
  ADD COLUMN IF NOT EXISTS invitado_nombre   VARCHAR(100) NULL AFTER servicio_id,
  ADD COLUMN IF NOT EXISTS invitado_telefono VARCHAR(30)  NULL AFTER invitado_nombre,
  ADD COLUMN IF NOT EXISTS creada_por        ENUM('cliente','barbero') NOT NULL DEFAULT 'cliente' AFTER notas,
  ADD COLUMN IF NOT EXISTS recordatorio_enviado_en DATETIME NULL AFTER cancelada_en;

ALTER TABLE citas MODIFY cliente_id INT UNSIGNED NULL;
ALTER TABLE citas MODIFY estado ENUM('reservada','completada','cancelada','no_asistio') NOT NULL DEFAULT 'reservada';

-- Índice para revisar choques de horario y la llave del servicio (se omiten si ya existen)
SET @existe := (SELECT COUNT(*) FROM information_schema.STATISTICS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'citas' AND INDEX_NAME = 'idx_citas_barbero_fecha');
SET @sql := IF(@existe = 0, 'ALTER TABLE citas ADD KEY idx_citas_barbero_fecha (barbero_id, fecha, estado)', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @existe := (SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'citas' AND CONSTRAINT_NAME = 'fk_citas_servicio');
SET @sql := IF(@existe = 0, 'ALTER TABLE citas ADD CONSTRAINT fk_citas_servicio FOREIGN KEY (servicio_id) REFERENCES servicios(id) ON DELETE SET NULL', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
