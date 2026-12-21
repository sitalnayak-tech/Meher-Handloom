<?php
/**
 * MEHER HANDLOOM — Rate Limit Middleware
 * Simple IP-based rate limiting stored in the database.
 */

class RateLimitMiddleware
{
    /**
     * Check rate limit for the given endpoint.
     * Terminates with 429 if the limit is exceeded.
     *
     * @param string $endpoint  Identifier (e.g. 'auth/login')
     * @param int    $maxHits   Max requests per window
     * @param int    $windowSec Window duration in seconds
     */
    public static function check(
        string $endpoint,
        int    $maxHits   = RATE_LIMIT_AUTH,
        int    $windowSec = RATE_LIMIT_WINDOW
    ): void {
        $ip  = Helpers::clientIp();
        $db  = Database::get();

        try {
            $windowStart = date('Y-m-d H:i:s', time() - $windowSec);

            // Clean old windows for this IP+endpoint
            $db->prepare(
                "DELETE FROM rate_limit_log WHERE ip_address = ? AND endpoint = ? AND window_start < ?"
            )->execute([$ip, $endpoint, $windowStart]);

            // Check current count
            $stmt = $db->prepare(
                "SELECT hit_count FROM rate_limit_log WHERE ip_address = ? AND endpoint = ?"
            );
            $stmt->execute([$ip, $endpoint]);
            $row = $stmt->fetch();

            if ($row) {
                if ((int)$row['hit_count'] >= $maxHits) {
                    http_response_code(429);
                    echo json_encode([
                        'success' => false,
                        'message' => 'Too many requests. Please wait a few minutes and try again.',
                    ]);
                    exit;
                }
                $db->prepare(
                    "UPDATE rate_limit_log SET hit_count = hit_count + 1 WHERE ip_address = ? AND endpoint = ?"
                )->execute([$ip, $endpoint]);
            } else {
                $db->prepare(
                    "INSERT INTO rate_limit_log (ip_address, endpoint, hit_count, window_start) VALUES (?, ?, 1, NOW())"
                )->execute([$ip, $endpoint]);
            }
        } catch (PDOException $e) {
            // If rate limit table fails, log and continue (don't block legitimate requests)
            Helpers::log('Rate limit check error: ' . $e->getMessage(), 'WARN');
        }
    }
}
