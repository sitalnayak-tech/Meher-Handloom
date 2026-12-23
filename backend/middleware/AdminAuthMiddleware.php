<?php
/**
 * MEHER HANDLOOM — Admin Authentication & RBAC Middleware
 * Completely isolated from customer session keys ($_SESSION['customer_id']).
 * Supports persistent token-based session restoration via AdminTokenService.
 */

require_once BASE_PATH . '/services/AdminTokenService.php';

class AdminAuthMiddleware
{
    private static bool $sessionStarted = false;

    private static function startSession(): void
    {
        if (self::$sessionStarted || session_status() === PHP_SESSION_ACTIVE) {
            self::$sessionStarted = true;
            return;
        }

        session_set_cookie_params([
            'lifetime' => SESSION_LIFETIME,
            'path'     => '/',
            'secure'   => AdminTokenService::isHttps(),
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_name('MH_ADMIN_SESSION');
        session_start();
        self::$sessionStarted = true;
    }

    /**
     * Require an authenticated admin with one of the allowed roles.
     * Restores the admin session from a valid persistent token cookie if the PHP session expired.
     *
     * @return array{id: int, name: string, role: string}
     */
    public static function require(array $allowedRoles = ['super_admin', 'manager', 'support']): array
    {
        self::startSession();

        $adminId = $_SESSION['admin_id'] ?? null;

        if (!$adminId) {
            $restored = AdminTokenService::restoreAdminFromCookie($allowedRoles);
            if ($restored !== null) {
                self::login($restored['id'], $restored['name'], $restored['role']);
                $adminId = $restored['id'];
            }
        }

        $role = $_SESSION['admin_role'] ?? '';
        $name = $_SESSION['admin_name'] ?? 'Admin';

        if (!$adminId) {
            Response::unauthorized('Admin authentication required.');
        }

        if (!in_array($role, $allowedRoles, true)) {
            Response::forbidden('You do not have permission for this admin action.');
        }

        return [
            'id'   => (int)$adminId,
            'name' => (string)$name,
            'role' => (string)$role,
        ];
    }

    public static function login(int $adminId, string $name, string $role): void
    {
        self::startSession();
        session_regenerate_id(true);
        $_SESSION['admin_id']           = $adminId;
        $_SESSION['admin_name']         = $name;
        $_SESSION['admin_role']         = $role;
        $_SESSION['admin_logged_in_at'] = time();
        if (empty($_SESSION['admin_csrf_token'])) {
            $_SESSION['admin_csrf_token'] = bin2hex(random_bytes(32));
        }
    }

    /**
     * Return or generate the isolated admin CSRF token stored in MH_ADMIN_SESSION.
     */
    public static function csrfToken(): string
    {
        self::startSession();
        if (empty($_SESSION['admin_csrf_token'])) {
            $_SESSION['admin_csrf_token'] = bin2hex(random_bytes(32));
        }
        return (string)$_SESSION['admin_csrf_token'];
    }

    /**
     * Verify the admin CSRF token for state-changing admin auth actions.
     */
    public static function verifyCsrf(): void
    {
        if (in_array($_SERVER['REQUEST_METHOD'], ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        self::require();
        $token    = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? (Helpers::requestBody()['_csrf'] ?? '');
        $expected = (string)($_SESSION['admin_csrf_token'] ?? '');
        if ($expected === '' || $token === '' || !hash_equals($expected, (string)$token)) {
            Response::error('CSRF token mismatch. Please refresh and try again.', 403);
        }
    }

    public static function logout(): void
    {
        AdminTokenService::revokeCurrentToken();
        self::startSession();
        unset(
            $_SESSION['admin_id'],
            $_SESSION['admin_name'],
            $_SESSION['admin_role'],
            $_SESSION['admin_logged_in_at'],
            $_SESSION['admin_csrf_token']
        );

        // Only destroy the entire session if no customer key is present
        if (empty($_SESSION['customer_id'])) {
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $p = session_get_cookie_params();
                setcookie(
                    session_name(),
                    '',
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
        } else {
            session_regenerate_id(true);
        }
    }
}
