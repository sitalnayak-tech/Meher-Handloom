<?php
/**
 * MEHER HANDLOOM — CORS Middleware
 * Allows the frontend (same origin in XAMPP) to call the API.
 */

class CorsMiddleware
{
    public static function handle(): void
    {
        $allowed = [
            'http://localhost',
            'http://127.0.0.1',
            FRONTEND_URL,
        ];

        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        $currentHost = $_SERVER['HTTP_HOST'] ?? '';
        if ($currentHost !== '') {
            $allowed[] = ($isHttps ? 'https' : 'http') . '://' . $currentHost;
        }

        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';

        // In development allow any localhost origin
        if (APP_ENV === 'development' || in_array($origin, $allowed, true)
            || str_starts_with($origin, 'http://localhost')
            || str_starts_with($origin, 'http://127.0.0.1')
        ) {
            $allowOrigin = $origin ?: '*';
        } else {
            $allowOrigin = FRONTEND_URL;
        }

        header('Access-Control-Allow-Origin: '       . $allowOrigin);
        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-CSRF-Token, X-Requested-With');
        header('Access-Control-Max-Age: 86400');

        if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
