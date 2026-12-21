<?php
/**
 * MEHER HANDLOOM — JSON Response Helper
 * Consistent API response format for all endpoints.
 */

class Response
{
    /**
     * Send a successful JSON response.
     */
    public static function success(
        mixed  $data    = null,
        string $message = 'Success',
        int    $code    = 200
    ): void {
        http_response_code($code);
        $body = ['success' => true, 'message' => $message];
        if ($data !== null) {
            $body['data'] = $data;
        }
        echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    /**
     * Send an error JSON response.
     */
    public static function error(
        string $message = 'An error occurred.',
        int    $code    = 400,
        mixed  $errors  = null
    ): void {
        http_response_code($code);
        $body = ['success' => false, 'message' => $message];
        if ($errors !== null) {
            $body['errors'] = $errors;
        }
        echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        exit;
    }

    public static function unauthorized(string $message = 'Authentication required.'): void
    {
        self::error($message, 401);
    }

    public static function forbidden(string $message = 'Access denied.'): void
    {
        self::error($message, 403);
    }

    public static function notFound(string $message = 'Resource not found.'): void
    {
        self::error($message, 404);
    }

    public static function serverError(string $message = 'Internal server error.'): void
    {
        self::error($message, 500);
    }

    public static function created(mixed $data = null, string $message = 'Created successfully.'): void
    {
        self::success($data, $message, 201);
    }
}
