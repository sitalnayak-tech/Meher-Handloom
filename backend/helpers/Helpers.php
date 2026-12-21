<?php
/**
 * MEHER HANDLOOM — General Helper Functions
 */

class Helpers
{
    /**
     * Generate a unique order number: MH + yymmdd + 4-char random hex
     */
    public static function generateOrderNumber(): string
    {
        return 'MH' . date('ymd') . strtoupper(substr(bin2hex(random_bytes(2)), 0, 4));
    }

    /**
     * Generate a UUID v4
     */
    public static function uuid(): string
    {
        $data = random_bytes(16);
        $data[6] = chr(ord($data[6]) & 0x0f | 0x40);
        $data[8] = chr(ord($data[8]) & 0x3f | 0x80);
        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($data), 4));
    }

    /**
     * Convert a string to a URL slug
     */
    public static function slug(string $text): string
    {
        $text = mb_strtolower(trim($text));
        $text = preg_replace('/[^\w\s-]/u', '', $text);
        $text = preg_replace('/[\s_]+/', '-', $text);
        $text = preg_replace('/-+/', '-', $text);
        return trim($text, '-');
    }

    /**
     * Sanitize a string — strip tags and trim whitespace
     */
    public static function sanitize(string $input): string
    {
        return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES | ENT_HTML5, 'UTF-8');
    }

    /**
     * Get the real client IP address
     */
    public static function clientIp(): string
    {
        $keys = ['HTTP_CF_CONNECTING_IP', 'HTTP_X_FORWARDED_FOR', 'HTTP_CLIENT_IP', 'REMOTE_ADDR'];
        foreach ($keys as $key) {
            if (!empty($_SERVER[$key])) {
                $ip = explode(',', $_SERVER[$key])[0];
                $ip = trim($ip);
                if (filter_var($ip, FILTER_VALIDATE_IP)) {
                    return $ip;
                }
            }
        }
        return '0.0.0.0';
    }

    /**
     * Calculate the final order total
     * @return array{subtotal: float, shipping: float, discount: float, total: float}
     */
    public static function calculateOrderTotals(
        array $cartItems,
        float $couponDiscount = 0.0
    ): array {
        $subtotal = 0.0;
        foreach ($cartItems as $item) {
            $subtotal += (float)$item['price'] * (int)$item['qty'];
        }
        $shipping  = $subtotal >= FREE_SHIPPING_ABOVE ? 0.0 : (float)SHIPPING_CHARGE;
        $discount  = min($couponDiscount, $subtotal);
        $total     = max(0.0, $subtotal - $discount + $shipping);
        return compact('subtotal', 'shipping', 'discount', 'total');
    }

    /**
     * Log to the backend/logs directory
     */
    public static function log(string $message, string $level = 'INFO'): void
    {
        $logDir  = dirname(__DIR__) . '/logs/';
        $logFile = $logDir . date('Y-m-d') . '.log';
        $line    = sprintf("[%s] [%s] %s\n", date('Y-m-d H:i:s'), $level, $message);
        @file_put_contents($logFile, $line, FILE_APPEND | LOCK_EX);
    }

    /**
     * Parse JSON request body safely
     */
    public static function jsonBody(): array
    {
        $raw = file_get_contents('php://input');
        if (empty($raw)) return [];
        $decoded = json_decode($raw, true);
        return is_array($decoded) ? $decoded : [];
    }

    /**
     * Get request body — JSON or POST
     */
    public static function requestBody(): array
    {
        $ct = $_SERVER['CONTENT_TYPE'] ?? '';
        if (str_contains($ct, 'application/json')) {
            return self::jsonBody();
        }
        return $_POST;
    }

    /**
     * Convert paisa (paise) to rupees
     */
    public static function paisaToRupees(int $paisa): float
    {
        return $paisa / 100;
    }

    /**
     * Convert rupees to paisa (Razorpay expects paisa)
     */
    public static function rupeesToPaisa(float $rupees): int
    {
        return (int)round($rupees * 100);
    }
}
