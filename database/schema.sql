-- =========================================================
--  Barbería: esquema de base de datos (MySQL / MariaDB)
--  Importar en HeidiSQL: Archivo > Ejecutar archivo SQL...
-- =========================================================

CREATE DATABASE IF NOT EXISTS barberia
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE barberia;

-- ---------------------------------------------------------
-- Usuarios del sistema: administrador, barberos y clientes
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre         VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  telefono       VARCHAR(30)  NULL,
  password_hash  VARCHAR(255) NOT NULL,
  rol            ENUM('admin','barbero','cliente') NOT NULL DEFAULT 'cliente',
  activo         TINYINT(1)   NOT NULL DEFAULT 1,
  version_sesion INT UNSIGNED NOT NULL DEFAULT 0,  -- sube al cambiar la contraseña: invalida otras sesiones
  acepto_politica_en DATETIME NULL,                 -- cuándo aceptó la política de datos (clientes)
  creado_en      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_usuarios_email (email),
  KEY idx_usuarios_rol (rol)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Perfil público del barbero (lo que ve el cliente al elegir)
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS barberos (
  usuario_id   INT UNSIGNED PRIMARY KEY,
  especialidad VARCHAR(120) NULL,
  descripcion  TEXT         NULL,
  foto_url     VARCHAR(255) NULL,
  CONSTRAINT fk_barberos_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuarios(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Horario semanal de trabajo. Puede haber varios bloques por
-- día (ej. 08:00-12:00 y 14:00-19:00). Turnos de 1 hora.
-- dia_semana: 1 = lunes ... 7 = domingo
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS horarios_barbero (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  barbero_id  INT UNSIGNED NOT NULL,
  dia_semana  TINYINT UNSIGNED NOT NULL,
  hora_inicio TIME NOT NULL,
  hora_fin    TIME NOT NULL,
  CONSTRAINT fk_horarios_barbero FOREIGN KEY (barbero_id)
    REFERENCES barberos(usuario_id) ON DELETE CASCADE,
  CONSTRAINT chk_horarios_dia   CHECK (dia_semana BETWEEN 1 AND 7),
  CONSTRAINT chk_horarios_rango CHECK (hora_fin > hora_inicio),
  KEY idx_horarios_barbero_dia (barbero_id, dia_semana)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Descansos y días libres en fechas concretas.
-- Si hora_inicio y hora_fin son NULL, se bloquea el día entero.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS bloqueos (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  barbero_id  INT UNSIGNED NOT NULL,
  fecha       DATE NOT NULL,
  hora_inicio TIME NULL,
  hora_fin    TIME NULL,
  motivo      VARCHAR(150) NULL,
  creado_en   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bloqueos_barbero FOREIGN KEY (barbero_id)
    REFERENCES barberos(usuario_id) ON DELETE CASCADE,
  KEY idx_bloqueos_barbero_fecha (barbero_id, fecha)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Citas. Cada cita ocupa una hora que empieza en `hora`.
-- slot_ocupado vale 1 si la cita está activa y NULL si fue
-- cancelada: así el índice único impide que dos clientes
-- reserven la misma hora con el mismo barbero, pero una cita
-- cancelada libera la hora.
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS citas (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  barbero_id   INT UNSIGNED NOT NULL,
  cliente_id   INT UNSIGNED NOT NULL,
  fecha        DATE NOT NULL,
  hora         TIME NOT NULL,
  estado       ENUM('reservada','completada','cancelada') NOT NULL DEFAULT 'reservada',
  notas        VARCHAR(255) NULL,
  creado_en    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelada_en DATETIME NULL,
  oculta_cliente TINYINT(1) NOT NULL DEFAULT 0,   -- el cliente la quitó de su historial
  slot_ocupado TINYINT AS (IF(estado = 'cancelada', NULL, 1)) STORED,
  CONSTRAINT fk_citas_barbero FOREIGN KEY (barbero_id)
    REFERENCES barberos(usuario_id) ON DELETE CASCADE,
  CONSTRAINT fk_citas_cliente FOREIGN KEY (cliente_id)
    REFERENCES usuarios(id) ON DELETE CASCADE,
  UNIQUE KEY uq_citas_slot (barbero_id, fecha, hora, slot_ocupado),
  KEY idx_citas_cliente (cliente_id, fecha)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- Enlaces para recuperar contraseña
-- ---------------------------------------------------------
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

-- ---------------------------------------------------------
-- Intentos fallidos de inicio de sesión
-- ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS intentos_login (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email      VARCHAR(150) NOT NULL,
  ip         VARCHAR(45)  NOT NULL,
  creado_en  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_intentos_email (email, creado_en),
  KEY idx_intentos_ip (ip, creado_en)
) ENGINE=InnoDB;


-- ---------------------------------------------------------
-- Usuario administrador inicial
--   email:      admin@barberia.local
--   contraseña: Admin-61b96e2b   (cámbiala al entrar)
-- ---------------------------------------------------------
INSERT INTO usuarios (nombre, email, password_hash, rol)
VALUES ('Administrador', 'admin@barberia.local',
        '$2y$10$YfgBKehIMQw87bAXGxQU2eV1qfvnAUdDLTvlg1cyoF/F6Vuu7b3B6', 'admin')
ON DUPLICATE KEY UPDATE email = email;

-- =========================================================
-- Servicios, citas del barbero, "no asistió" y recordatorios
-- =========================================================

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
