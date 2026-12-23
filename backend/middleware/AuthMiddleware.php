<?php
/**
 * MEHER HANDLOOM — Authentication Middleware
 * Session-based auth. Call require() to protect any endpoint.
 */

require_once BASE_PATH . '/services/CustomerTokenService.php';

class AuthMiddleware
{
    /**
     * Require a logged-in customer.
     * Restores the customer session from a valid persistent token cookie if the PHP session expired.
     * Returns the customer_id on success, terminates with 401 on failure.
     */
    public static function require(): int
    {
        self::startSession();

        $customerId = $_SESSION['customer_id'] ?? null;

        if (!$customerId) {
            $restored = CustomerTokenService::restoreCustomerFromCookie();
            if ($restored !== null) {
                self::login($restored['id'], $restored['name']);
                $customerId = $restored['id'];
            }
        }

        if (!$customerId) {
            Response::unauthorized('You must be logged in to access this resource.');
        }

        return (int)$customerId;
    }

    /**
     * Return current customer ID or null (non-blocking check).
     */
    public static function optional(): ?int
    {
        self::startSession();
        $id = $_SESSION['customer_id'] ?? null;
        if (!$id) {
            $restored = CustomerTokenService::restoreCustomerFromCookie();
            if ($restored !== null) {
                self::login($restored['id'], $restored['name']);
                $id = $restored['id'];
            }
        }
        return $id ? (int)$id : null;
    }

    /**
     * Login: set session.
     */
    public static function login(int $customerId, string $customerName): void
    {
        self::startSession();
        session_regenerate_id(true);
        $_SESSION['customer_id']   = $customerId;
        $_SESSION['customer_name'] = $customerName;
        $_SESSION['logged_in_at']  = time();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
    }

    /**
     * Logout: revoke persistent token and destroy session.
     */
    public static function logout(): void
    {
        CustomerTokenService::revokeCurrentToken();
        self::startSession();
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $p = session_get_cookie_params();
            setcookie(
                session_name(), '',
                [
                    'expires'  => time() - 42000,
                    'path'     => $p['path'],
                    'domain'   => $p['domain'],
                    'secure'   => $p['secure'],
                    'httponly' => $p['httponly'],
                    'samesite' => $p['samesite'] ?? 'Lax',
                ]
            );
        }
        session_destroy();
    }

    /**
     * Check CSRF token for state-changing requests.
     * Token must be in X-CSRF-Token header or _csrf body field.
     */
    public static function csrf(): void
    {
        if (in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        self::startSession();
        $token     = $_SERVER['HTTP_X_CSRF_TOKEN']
            ?? Helpers::requestBody()['_csrf']
            ?? '';
        $expected  = $_SESSION['csrf_token'] ?? '';

        if (!$expected || !hash_equals($expected, $token)) {
            Response::error('CSRF token mismatch. Please refresh and try again.', 403);
        }
    }

    /**
     * Generate and store a CSRF token in the session.
     */
    public static function csrfToken(): string
    {
        self::startSession();
        if (empty($_SESSION['csrf_token'])) {
            $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
        }
        return $_SESSION['csrf_token'];
    }

    private static bool $sessionStarted = false;

    private static function startSession(): void
    {
        if (self::$sessionStarted || session_status() === PHP_SESSION_ACTIVE) {
            self::$sessionStarted = true;
            return;
        }

        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

        // Secure session cookie settings
        session_set_cookie_params([
            'lifetime' => SESSION_LIFETIME,
            'path'     => '/',
            'domain'   => '',
            'secure'   => $isHttps,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);

        session_name('MH_SESSION');
        session_start();
        self::$sessionStarted = true;

        // Rotate session periodically
        if (!isset($_SESSION['created_at'])) {
            $_SESSION['created_at'] = time();
        } elseif (time() - $_SESSION['created_at'] > 1800) {
            session_regenerate_id(true);
            $_SESSION['created_at'] = time();
        }
    }
}
