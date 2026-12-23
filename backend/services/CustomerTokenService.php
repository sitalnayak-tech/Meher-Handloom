<?php
/**
 * MEHER HANDLOOM — Persistent Customer Remember Token Service
 *
 * Implements cryptographically secure, SHA-256 hashed persistent customer tokens
 * stored in `customer_remember_tokens` and delivered via HttpOnly cookies.
 * Completely isolated from admin authentication (MH_ADMIN_SESSION / MH_ADMIN_REMEMBER).
 */

class CustomerTokenService
{
    public const COOKIE_NAME = 'MH_CUSTOMER_REMEMBER';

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
        $val = defined('CUSTOMER_REMEMBER_LIFETIME') ? (int)CUSTOMER_REMEMBER_LIFETIME : 31536000;
        return $val > 0 ? $val : 31536000;
    }

    /**
     * Issue a new persistent token for an authenticated customer and set the HttpOnly cookie.
     */
    public static function issueToken(int $customerId): void
    {
        try {
            $rawToken  = bin2hex(random_bytes(32)); // 256-bit CSPRNG token (64 hex chars)
            $tokenHash = hash('sha256', $rawToken);
            $lifetime  = self::lifetime();
            $userAgent = mb_substr((string)($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 255) ?: null;

            $db = Database::get();
            $stmt = $db->prepare(
                "INSERT INTO customer_remember_tokens (customer_id, token_hash, user_agent, expires_at)
                 VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))"
            );
            $stmt->execute([$customerId, $tokenHash, $userAgent, $lifetime]);

            self::setRememberCookie($rawToken, time() + $lifetime);
        } catch (Throwable $e) {
            // Do not break login/registration if migration has not yet been applied
            Helpers::log('CustomerTokenService::issueToken failed: ' . $e->getMessage(), 'WARN');
        }
    }

    /**
     * Validate the persistent remember cookie and return the customer record if valid.
     *
     * @return array{id: int, name: string}|null
     */
    public static function restoreCustomerFromCookie(): ?array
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
                        c.id, c.name, c.is_active
                 FROM customer_remember_tokens t
                 INNER JOIN customers c ON c.id = t.customer_id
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

            // Reject deactivated customer accounts
            if (!(int)$row['is_active']) {
                self::clearRememberCookie();
                return null;
            }

            // Update last_used_at safely
            $db->prepare("UPDATE customer_remember_tokens SET last_used_at = NOW() WHERE id = ?")
                ->execute([(int)$row['token_id']]);

            return [
                'id'   => (int)$row['id'],
                'name' => (string)$row['name'],
            ];
        } catch (Throwable $e) {
            Helpers::log('CustomerTokenService::restoreCustomerFromCookie failed: ' . $e->getMessage(), 'WARN');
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
                    "UPDATE customer_remember_tokens
                     SET revoked_at = NOW()
                     WHERE token_hash = ? AND revoked_at IS NULL"
                )->execute([$tokenHash]);
            } catch (Throwable $e) {
                Helpers::log('CustomerTokenService::revokeCurrentToken failed: ' . $e->getMessage(), 'WARN');
            }
        }
        self::clearRememberCookie();
    }

    /**
     * Revoke all persistent tokens for a given customer (e.g., on password reset/change).
     */
    public static function revokeAllForCustomer(int $customerId): void
    {
        try {
            $db = Database::get();
            $db->prepare(
                "UPDATE customer_remember_tokens
                 SET revoked_at = NOW()
                 WHERE customer_id = ? AND revoked_at IS NULL"
            )->execute([$customerId]);
        } catch (Throwable $e) {
            Helpers::log('CustomerTokenService::revokeAllForCustomer failed: ' . $e->getMessage(), 'WARN');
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
