<?php
/**
 * MEHER HANDLOOM — Admin Authentication & Profile Controller
 */

class AdminAuthController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // POST /api/admin/auth/login
    public function login(array $params): void
    {
        RateLimitMiddleware::check('admin_login', 10, 300);

        $body     = Helpers::requestBody();
        $email    = strtolower(trim((string)($body['email'] ?? '')));
        $password = (string)($body['password'] ?? '');

        $v = Validator::make(['email' => $email, 'password' => $password])
            ->required('email', 'Email')
            ->email('email', 'Email')
            ->required('password', 'Password');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $stmt = $this->db->prepare(
            "SELECT id, name, email, password_hash, role, is_active
             FROM admins WHERE email = ? LIMIT 1"
        );
        $stmt->execute([$email]);
        $admin = $stmt->fetch();

        if (!$admin || !password_verify($password, $admin['password_hash'])) {
            Response::error('Invalid admin email or password.', 401);
        }

        if (!(int)$admin['is_active']) {
            Response::error('This admin account is deactivated.', 403);
        }

        $this->db->prepare("UPDATE admins SET last_login = NOW() WHERE id = ?")->execute([$admin['id']]);
        AdminAuthMiddleware::login((int)$admin['id'], $admin['name'], $admin['role']);
        AdminTokenService::issueToken((int)$admin['id']);

        unset($admin['password_hash']);
        Response::success([
            'admin'      => $admin,
            'csrf_token' => AdminAuthMiddleware::csrfToken(),
        ], 'Admin signed in successfully.');
    }

    // POST /api/admin/auth/logout
    public function logout(array $params): void
    {
        AdminAuthMiddleware::verifyCsrf();
        AdminAuthMiddleware::logout();
        Response::success(null, 'Admin logged out.');
    }

    // GET /api/admin/auth/me
    public function me(array $params): void
    {
        $sessionAdmin = AdminAuthMiddleware::require();

        $stmt = $this->db->prepare(
            "SELECT id, name, email, role, is_active, last_login, created_at
             FROM admins WHERE id = ? LIMIT 1"
        );
        $stmt->execute([$sessionAdmin['id']]);
        $admin = $stmt->fetch();

        if (!$admin || !(int)$admin['is_active']) {
            AdminAuthMiddleware::logout();
            Response::unauthorized('Admin account unavailable.');
        }

        Response::success([
            'admin'      => $admin,
            'csrf_token' => AdminAuthMiddleware::csrfToken(),
        ]);
    }

    // PUT /api/admin/auth/profile
    public function updateProfile(array $params): void
    {
        $sessionAdmin = AdminAuthMiddleware::require();
        $body = Helpers::requestBody();

        $name        = Helpers::sanitize((string)($body['name'] ?? ''));
        $currentPass = (string)($body['current_password'] ?? '');
        $newPass     = (string)($body['new_password'] ?? '');

        if (mb_strlen($name) < 2) {
            Response::error('Name must be at least 2 characters.', 422);
        }

        if ($newPass !== '') {
            if (strlen($newPass) < 8) {
                Response::error('New password must be at least 8 characters.', 422);
            }
            $stmt = $this->db->prepare("SELECT password_hash FROM admins WHERE id = ? LIMIT 1");
            $stmt->execute([$sessionAdmin['id']]);
            $row = $stmt->fetch();
            if (!$row || !password_verify($currentPass, $row['password_hash'])) {
                Response::error('Current password is incorrect.', 422);
            }
            $hash = password_hash($newPass, PASSWORD_BCRYPT);
            $this->db->prepare("UPDATE admins SET name = ?, password_hash = ? WHERE id = ?")
                ->execute([$name, $hash, $sessionAdmin['id']]);
            AdminTokenService::revokeAllForAdmin($sessionAdmin['id']);
            AdminTokenService::issueToken($sessionAdmin['id']);
        } else {
            $this->db->prepare("UPDATE admins SET name = ? WHERE id = ?")
                ->execute([$name, $sessionAdmin['id']]);
        }

        $_SESSION['admin_name'] = $name;

        $stmt = $this->db->prepare("SELECT id, name, email, role, last_login FROM admins WHERE id = ? LIMIT 1");
        $stmt->execute([$sessionAdmin['id']]);
        Response::success(['admin' => $stmt->fetch()], 'Admin profile updated.');
    }
}
