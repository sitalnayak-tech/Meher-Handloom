<?php
/**
 * MEHER HANDLOOM — Authentication Controller
 */

class AuthController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // POST /api/auth/register
    public function register(array $params): void
    {
        // 20 attempts per 10 minutes — prevents brute-force account creation
        // while allowing normal dev testing without hitting 429 constantly.
        RateLimitMiddleware::check('auth/register', 20, 600);

        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('name',             'Full Name')
            ->minLength('name', 2,         'Full Name')
            ->maxLength('name', 150,       'Full Name')
            ->required('email',            'Email')
            ->email('email',               'Email')
            ->required('phone',            'Phone Number')
            ->phone('phone',               'Phone Number')
            ->required('password',         'Password')
            ->password('password',         'Password')
            ->required('confirm_password', 'Password Confirmation')
            ->confirmed('password', 'confirm_password', 'Password');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $email = strtolower(trim($body['email']));
        // Normalise phone: strip spaces, dashes, brackets, +91 prefix and leading 0
        $phone = preg_replace('/[\s\-\(\)]+/', '', $body['phone']);
        $phone = preg_replace('/^\+91/', '', $phone);
        $phone = preg_replace('/^0/', '', $phone);
        $name  = Helpers::sanitize($body['name']);

        // Check duplicate email
        $stmt = $this->db->prepare("SELECT id FROM customers WHERE email = ?");
        $stmt->execute([$email]);
        if ($stmt->fetch()) {
            Response::error('An account with this email already exists.', 409);
        }

        $hash = password_hash($body['password'], PASSWORD_BCRYPT, ['cost' => 12]);

        $stmt = $this->db->prepare(
            "INSERT INTO customers (name, email, phone, password_hash, is_active)
             VALUES (?, ?, ?, ?, 1)"
        );
        $stmt->execute([$name, $email, $phone, $hash]);
        $customerId = (int)$this->db->lastInsertId();

        AuthMiddleware::login($customerId, $name);
        CustomerTokenService::issueToken($customerId);

        Response::created(
            [
                'customer'   => $this->safeCustomer($customerId),
                'csrf_token' => AuthMiddleware::csrfToken(),
            ],
            'Account created successfully. Welcome to Meher Handloom!'
        );
    }

    // POST /api/auth/login
    public function login(array $params): void
    {
        RateLimitMiddleware::check('auth/login', RATE_LIMIT_AUTH, RATE_LIMIT_WINDOW);

        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('email',    'Email')
            ->email('email',       'Email')
            ->required('password', 'Password');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $email = strtolower(trim($body['email']));

        $stmt = $this->db->prepare(
            "SELECT id, name, password_hash, is_active FROM customers WHERE email = ? LIMIT 1"
        );
        $stmt->execute([$email]);
        $customer = $stmt->fetch();

        // Use same error message for security (don't reveal whether email exists)
        if (!$customer || !password_verify($body['password'], $customer['password_hash'])) {
            Response::error('Invalid email address or password.', 401);
        }

        if (!$customer['is_active']) {
            Response::error('Your account has been deactivated. Please contact support.', 403);
        }

        // Update last login
        $this->db->prepare("UPDATE customers SET last_login = NOW() WHERE id = ?")
                 ->execute([$customer['id']]);

        AuthMiddleware::login((int)$customer['id'], $customer['name']);
        CustomerTokenService::issueToken((int)$customer['id']);

        Response::success(
            [
                'customer'   => $this->safeCustomer((int)$customer['id']),
                'csrf_token' => AuthMiddleware::csrfToken(),
            ],
            'Welcome back, ' . $customer['name'] . '!'
        );
    }

    // POST /api/auth/logout
    public function logout(array $params): void
    {
        AuthMiddleware::csrf();
        AuthMiddleware::logout();
        Response::success(null, 'You have been logged out.');
    }

    // GET /api/auth/me
    public function me(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $stmt = $this->db->prepare("SELECT is_active FROM customers WHERE id = ? LIMIT 1");
        $stmt->execute([$customerId]);
        $row = $stmt->fetch();
        if (!$row || !(int)$row['is_active']) {
            AuthMiddleware::logout();
            Response::unauthorized('Customer account unavailable.');
        }

        Response::success([
            'customer'   => $this->safeCustomer($customerId),
            'csrf_token' => AuthMiddleware::csrfToken(),
        ]);
    }

    // PUT /api/auth/profile
    public function updateProfile(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('name',   'Full Name')
            ->minLength('name', 2, 'Full Name')
            ->maxLength('name', 150, 'Full Name')
            ->required('phone',  'Phone Number')
            ->phone('phone',     'Phone Number');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $name  = Helpers::sanitize($body['name']);
        $phone = preg_replace('/\s+/', '', $body['phone']);

        $this->db->prepare(
            "UPDATE customers SET name = ?, phone = ?, updated_at = NOW() WHERE id = ?"
        )->execute([$name, $phone, $customerId]);

        Response::success(
            ['customer' => $this->safeCustomer($customerId)],
            'Profile updated successfully.'
        );
    }

    // POST /api/auth/forgot-password
    public function forgotPassword(array $params): void
    {
        RateLimitMiddleware::check('auth/forgot', 3, 300);

        $body = Helpers::requestBody();
        $v    = Validator::make($body)
            ->required('email', 'Email')
            ->email('email',    'Email');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $email = strtolower(trim($body['email']));

        // Always respond with success to prevent email enumeration
        $stmt = $this->db->prepare("SELECT id, name FROM customers WHERE email = ? AND is_active = 1 LIMIT 1");
        $stmt->execute([$email]);
        $customer = $stmt->fetch();

        if ($customer) {
            // Delete any existing tokens
            $this->db->prepare("DELETE FROM password_reset_tokens WHERE customer_id = ?")
                     ->execute([$customer['id']]);

            $token     = bin2hex(random_bytes(32));
            $tokenHash = hash('sha256', $token);
            $expiresAt = date('Y-m-d H:i:s', time() + RESET_TOKEN_TTL);

            $this->db->prepare(
                "INSERT INTO password_reset_tokens (customer_id, token, token_hash, expires_at)
                 VALUES (?, ?, ?, ?)"
            )->execute([$customer['id'], $token, $tokenHash, $expiresAt]);

            // Email integration point — send reset link when MAIL_ENABLED = true
            Helpers::log("Password reset requested for customer #{$customer['id']} ({$email})", 'INFO');

            if (MAIL_ENABLED) {
                // TODO: integrate PHPMailer/email service here
                // EmailService::sendPasswordReset($email, $customer['name'], $token);
            }
        }

        Response::success(
            null,
            'If that email is registered, a password reset link will be sent shortly.'
        );
    }

    // POST /api/auth/reset-password
    public function resetPassword(array $params): void
    {
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('token',            'Reset Token')
            ->required('password',         'New Password')
            ->password('password',         'New Password')
            ->required('confirm_password', 'Password Confirmation')
            ->confirmed('password', 'confirm_password', 'Password');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $tokenHash = hash('sha256', trim($body['token']));

        $stmt = $this->db->prepare(
            "SELECT id, customer_id FROM password_reset_tokens
             WHERE token_hash = ? AND expires_at > NOW() AND used_at IS NULL LIMIT 1"
        );
        $stmt->execute([$tokenHash]);
        $resetRow = $stmt->fetch();

        if (!$resetRow) {
            Response::error('This reset link is invalid or has expired.', 400);
        }

        $newHash = password_hash($body['password'], PASSWORD_BCRYPT, ['cost' => 12]);

        $this->db->beginTransaction();
        try {
            $this->db->prepare("UPDATE customers SET password_hash = ?, updated_at = NOW() WHERE id = ?")
                     ->execute([$newHash, $resetRow['customer_id']]);
            $this->db->prepare("UPDATE password_reset_tokens SET used_at = NOW() WHERE id = ?")
                     ->execute([$resetRow['id']]);
            $this->db->commit();
            CustomerTokenService::revokeAllForCustomer((int)$resetRow['customer_id']);
        } catch (PDOException $e) {
            $this->db->rollBack();
            Helpers::log('Reset password error: ' . $e->getMessage(), 'ERROR');
            Response::serverError('Could not reset password. Please try again.');
        }

        Response::success(null, 'Password reset successfully. Please log in with your new password.');
    }

    // ── Helper ─────────────────────────────────────────────────

    private function safeCustomer(int $id): array
    {
        $stmt = $this->db->prepare(
            "SELECT id, name, email, phone, is_verified, created_at FROM customers WHERE id = ? LIMIT 1"
        );
        $stmt->execute([$id]);
        return $stmt->fetch() ?: [];
    }
}
