-- Da un horario inicial (lunes a sábado, 9:00-12:00 y 14:00-19:00) a los barberos
-- que todavía no tienen ninguno. Úsalo una vez para los barberos creados antes del paso 3.
-- Los barberos nuevos ya reciben este horario automáticamente al crearlos.
USE barberia;

INSERT INTO horarios_barbero (barbero_id, dia_semana, hora_inicio, hora_fin)
SELECT b.usuario_id, d.dia, t.ini, t.fin
  FROM barberos b
  CROSS JOIN (SELECT 1 AS dia UNION SELECT 2 UNION SELECT 3 UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) d
  CROSS JOIN (SELECT '09:00:00' AS ini, '12:00:00' AS fin UNION SELECT '14:00:00', '19:00:00') t
 WHERE NOT EXISTS (SELECT 1 FROM horarios_barbero h WHERE h.barbero_id = b.usuario_id);
