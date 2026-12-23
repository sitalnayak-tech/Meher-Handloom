<?php
/**
 * MEHER HANDLOOM — Persistent Admin Remember Token Service
 *
 * Implements cryptographically secure, SHA-256 hashed persistent admin tokens
 * stored in `admin_remember_tokens` and delivered via HttpOnly cookies.
 * Completely isolated from customer authentication (MH_SESSION).
 */

class AdminTokenService
{
    public const COOKIE_NAME = 'MH_ADMIN_REMEMBER';

    /**
     * Detect HTTPS behind direct TLS or Render/reverse-proxy forwarded headers.
     */
    public static function isHttps(): bool
    {
        return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    }

    /**
     * Configured persistent token lifetime in seconds (default: 365 days).
     */
    public static function lifetime(): int
    {
        $val = defined('ADMIN_REMEMBER_LIFETIME') ? (int)ADMIN_REMEMBER_LIFETIME : 31536000;
        return $val > 0 ? $val : 31536000;
    }

    /**
     * Issue a new persistent token for an authenticated admin and set the HttpOnly cookie.
     */
    public static function issueToken(int $adminId): void
    {
        try {
            $rawToken  = bin2hex(random_bytes(32)); // 256-bit CSPRNG token (64 hex chars)
            $tokenHash = hash('sha256', $rawToken);
            $lifetime  = self::lifetime();
            $userAgent = mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255) ?: null;

            $db = Database::get();
            $stmt = $db->prepare(
                "INSERT INTO admin_remember_tokens (admin_id, token_hash, user_agent, expires_at)
                 VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))"
            );
            $stmt->execute([$adminId, $tokenHash, $userAgent, $lifetime]);

            self::setRememberCookie($rawToken, time() + $lifetime);
        } catch (Throwable $e) {
            // Do not break login if migration hasn't been applied yet; log safely without secrets
            Helpers::log('AdminTokenService::issueToken failed: ' . $e->getMessage(), 'WARN');
        }
    }

    /**
     * Validate the persistent remember cookie and return the admin record if valid.
     *
     * @return array{id: int, name: string, role: string}|null
     */
    public static function restoreAdminFromCookie(array $allowedRoles = ['super_admin', 'manager', 'support']): ?array
    {
        $rawToken = (string)($_COOKIE[self::COOKIE_NAME] ?? '');
        if ($rawToken === '' || strlen($rawToken) !== 64 || !ctype_xdigit($rawToken)) {
            return null;
        }

        $tokenHash = hash('sha256', $rawToken);

        try {
            $db = Database::get();
            $stmt = $db->prepare(
                "SELECT t.id AS token_id, t.token_hash, t.revoked_at,
                        TIMESTAMPDIFF(SECOND, NOW(), t.expires_at) AS remaining_sec,
                        a.id, a.name, a.role, a.is_active
                 FROM admin_remember_tokens t
                 INNER JOIN admins a ON a.id = t.admin_id
                 WHERE t.token_hash = ?
                 LIMIT 1"
            );
            $stmt->execute([$tokenHash]);
            $row = $stmt->fetch(PDO::FETCH_ASSOC);

            if (!$row || !hash_equals((string)$row['token_hash'], $tokenHash)) {
                self::clearRememberCookie();
                return null;
            }

            // Reject revoked or expired tokens
            if ($row['revoked_at'] !== null || (int)$row['remaining_sec'] <= 0) {
                self::clearRememberCookie();
                return null;
            }

            // Reject deactivated admins or disallowed roles
            if (!(int)$row['is_active'] || !in_array((string)$row['role'], $allowedRoles, true)) {
                self::clearRememberCookie();
                return null;
            }

            // Update last_used_at safely
            $db->prepare("UPDATE admin_remember_tokens SET last_used_at = NOW() WHERE id = ?")
                ->execute([(int)$row['token_id']]);

            return [
                'id'   => (int)$row['id'],
                'name' => (string)$row['name'],
                'role' => (string)$row['role'],
            ];
        } catch (Throwable $e) {
            Helpers::log('AdminTokenService::restoreAdminFromCookie failed: ' . $e->getMessage(), 'WARN');
            return null;
        }
    }

    /**
     * Revoke only the current browser's persistent token and expire its cookie.
     */
    public static function revokeCurrentToken(): void
    {
        $rawToken = (string)($_COOKIE[self::COOKIE_NAME] ?? '');
        if ($rawToken !== '' && strlen($rawToken) === 64 && ctype_xdigit($rawToken)) {
            $tokenHash = hash('sha256', $rawToken);
            try {
                $db = Database::get();
                $db->prepare(
                    "UPDATE admin_remember_tokens
                     SET revoked_at = NOW()
                     WHERE token_hash = ? AND revoked_at IS NULL"
                )->execute([$tokenHash]);
            } catch (Throwable $e) {
                Helpers::log('AdminTokenService::revokeCurrentToken failed: ' . $e->getMessage(), 'WARN');
            }
        }
        self::clearRememberCookie();
    }

    /**
     * Revoke all persistent tokens for a given admin (e.g., on security-critical events).
     */
    public static function revokeAllForAdmin(int $adminId): void
    {
        try {
            $db = Database::get();
            $db->prepare(
                "UPDATE admin_remember_tokens
                 SET revoked_at = NOW()
                 WHERE admin_id = ? AND revoked_at IS NULL"
            )->execute([$adminId]);
        } catch (Throwable $e) {
            Helpers::log('AdminTokenService::revokeAllForAdmin failed: ' . $e->getMessage(), 'WARN');
        }
    }

    private static function setRememberCookie(string $value, int $expires): void
    {
        setcookie(self::COOKIE_NAME, $value, [
            'expires'  => $expires,
            'path'     => '/',
            'secure'   => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }

    public static function clearRememberCookie(): void
    {
        unset($_COOKIE[self::COOKIE_NAME]);
        setcookie(self::COOKIE_NAME, '', [
            'expires'  => time() - 42000,
            'path'     => '/',
            'secure'   => self::isHttps(),
            'httponly' => true,
            'samesite' => 'Strict',
        ]);
    }
}
