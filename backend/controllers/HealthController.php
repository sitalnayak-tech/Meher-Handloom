<?php
class HealthController
{
    public function index(array $params): void
    {
        Response::success([
            'name'    => APP_NAME,
            'version' => APP_VERSION,
            'env'     => APP_ENV,
            'time'    => date('c'),
        ], 'Meher Handloom API is running.');
    }

    public function csrfToken(array $params): void
    {
        $token = AuthMiddleware::csrfToken();
        Response::success(['csrf_token' => $token], 'CSRF token generated.');
    }
}
