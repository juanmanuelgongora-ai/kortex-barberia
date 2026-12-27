<?php
final class Router
{
    private array $rutas = [];

    public function agregar(string $metodo, string $patron, callable $accion): void
    {
        // '/barberos/{id}' -> '#^/barberos/(?P<id>[^/]+)$#'
        $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $patron) . '$#';
        $this->rutas[] = [$metodo, $regex, $accion];
    }

    public function despachar(string $metodo, string $ruta): void
    {
        foreach ($this->rutas as [$m, $regex, $accion]) {
            if ($m === $metodo && preg_match($regex, $ruta, $coinc)) {
                $params = array_filter($coinc, 'is_string', ARRAY_FILTER_USE_KEY);
                $accion($params);
                return;
            }
        }
        Respuesta::error('Ruta no encontrada', 404);
    }
}
