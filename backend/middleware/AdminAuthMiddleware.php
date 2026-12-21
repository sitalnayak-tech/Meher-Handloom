<?php
/**
 * MEHER HANDLOOM — Admin Authentication & RBAC Middleware
 * Completely isolated from customer session keys ($_SESSION['customer_id']).
 */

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
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_name('MH_ADMIN_SESSION');
        session_start();
        self::$sessionStarted = true;
    }

    /**
     * Require an authenticated admin with one of the allowed roles.
     *
     * @return array{id: int, name: string, role: string}
     */
    public static function require(array $allowedRoles = ['super_admin', 'manager', 'support']): array
    {
        self::startSession();

        $adminId = $_SESSION['admin_id'] ?? null;
        $role    = $_SESSION['admin_role'] ?? '';
        $name    = $_SESSION['admin_name'] ?? 'Admin';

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
    }

    public static function logout(): void
    {
        self::startSession();
        unset(
            $_SESSION['admin_id'],
            $_SESSION['admin_name'],
            $_SESSION['admin_role'],
            $_SESSION['admin_logged_in_at']
        );

        // Only destroy the entire session if no customer is logged in on the same browser
        if (empty($_SESSION['customer_id'])) {
            $_SESSION = [];
            if (ini_get('session.use_cookies')) {
                $p = session_get_cookie_params();
                setcookie(
                    session_name(),
                    '',
                    time() - 42000,
                    $p['path'],
                    $p['domain'],
                    $p['secure'],
                    $p['httponly']
                );
            }
            session_destroy();
        } else {
            session_regenerate_id(true);
        }
    }
}
