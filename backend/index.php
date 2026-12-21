<?php
/**
 * MEHER HANDLOOM — Backend Front Controller
 * All API requests are routed through this file via .htaccess
 */

declare(strict_types=1);

// ── Bootstrap ─────────────────────────────────────────────────
define('BASE_PATH', __DIR__);

// Config must come first
require_once BASE_PATH . '/config/config.php';
require_once BASE_PATH . '/config/database.php';

// Helpers
require_once BASE_PATH . '/helpers/Response.php';
require_once BASE_PATH . '/helpers/Validator.php';
require_once BASE_PATH . '/helpers/Helpers.php';

// Middleware
require_once BASE_PATH . '/middleware/CorsMiddleware.php';
require_once BASE_PATH . '/middleware/AuthMiddleware.php';
require_once BASE_PATH . '/middleware/AdminAuthMiddleware.php';
require_once BASE_PATH . '/middleware/RateLimitMiddleware.php';

// Set response type
header('Content-Type: application/json; charset=utf-8');

// Handle CORS (also exits for OPTIONS preflight)
CorsMiddleware::handle();

// ── Error handling ────────────────────────────────────────────
// Only E_ERROR-level issues terminate the response.
// Notices and warnings are logged but execution continues.
set_error_handler(function (int $errno, string $errstr, string $errfile, int $errline) {
    $fatal = [E_ERROR, E_USER_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR];
    $msg   = "PHP [{$errno}]: {$errstr} in {$errfile}:{$errline}";
    Helpers::log($msg, in_array($errno, $fatal) ? 'ERROR' : 'WARN');

    if (in_array($errno, $fatal)) {
        if (APP_DEBUG) {
            Response::serverError($msg);
        } else {
            Response::serverError('An unexpected error occurred.');
        }
    }
    // Return true so PHP does not run its own error handler for non-fatal issues
    return true;
});

set_exception_handler(function (Throwable $e) {
    Helpers::log('Uncaught exception: ' . $e->getMessage() . ' in ' . $e->getFile() . ':' . $e->getLine(), 'ERROR');
    if (APP_DEBUG) {
        Response::serverError($e->getMessage());
    } else {
        Response::serverError('An unexpected error occurred.');
    }
});

// ── Simple Router ─────────────────────────────────────────────
class Router
{
    private array $routes = [];

    public function add(string $method, string $path, string $controller, string $action): void
    {
        $this->routes[] = compact('method', 'path', 'controller', 'action');
    }

    public function dispatch(string $method, string $uri): void
    {
        // Strip query string
        $path = strtok($uri, '?') ?: '/';

        // Decode percent-encoding (%20 etc.) from Apache
        $path = urldecode($path);

        // Auto-detect base path from SCRIPT_NAME so this works regardless of
        // folder name, nesting, or how XAMPP encodes the URL.
        // SCRIPT_NAME = e.g. /Meher Handloom/backend/index.php
        // We want the directory part: /Meher Handloom/backend
        $scriptDir = rtrim(dirname(urldecode($_SERVER['SCRIPT_NAME'])), '/');

        if ($scriptDir !== '' && str_starts_with($path, $scriptDir)) {
            $path = substr($path, strlen($scriptDir));
        }

        $path = '/' . ltrim($path, '/');
        $path = rtrim($path, '/') ?: '/';

        foreach ($this->routes as $route) {
            if ($route['method'] !== strtoupper($method)) continue;

            $params = $this->match($route['path'], $path);
            if ($params !== null) {
                $this->run($route['controller'], $route['action'], $params);
                return;
            }
        }

        Response::notFound("No route found for {$method} {$path}");
    }

    /** Match a route pattern against a URI, returning params or null */
    private function match(string $pattern, string $uri): ?array
    {
        $regex  = preg_replace('/\{(\w+)\}/', '(?P<$1>[^/]+)', $pattern);
        $regex  = '#^' . $regex . '$#';
        if (!preg_match($regex, $uri, $matches)) return null;

        $params = [];
        foreach ($matches as $key => $val) {
            if (!is_int($key)) $params[$key] = urldecode($val);
        }
        return $params;
    }

    private function run(string $controllerName, string $action, array $params): void
    {
        $file = BASE_PATH . "/controllers/{$controllerName}.php";
        if (!file_exists($file)) {
            Response::serverError("Controller {$controllerName} not found.");
        }
        require_once $file;

        if (!class_exists($controllerName)) {
            Response::serverError("Class {$controllerName} not found.");
        }

        $controller = new $controllerName();
        if (!method_exists($controller, $action)) {
            Response::serverError("Action {$action} not found in {$controllerName}.");
        }

        $controller->$action($params);
    }
}

// ── Load all controllers (auto-require) ───────────────────────
// Controllers are loaded on-demand inside Router::run()

// ── Dispatch ──────────────────────────────────────────────────
$router = new Router();
require_once BASE_PATH . '/routes/api.php';
$router->dispatch($_SERVER['REQUEST_METHOD'], $_SERVER['REQUEST_URI']);
