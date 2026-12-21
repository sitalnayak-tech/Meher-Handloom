<?php
class NewsletterController
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    // POST /api/newsletter  { email, name? }
    public function subscribe(array $params): void
    {
        RateLimitMiddleware::check('newsletter', 5, 300);

        $body = Helpers::requestBody();
        $v    = Validator::make($body)
            ->required('email', 'Email Address')
            ->email('email',    'Email Address');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $email  = strtolower(trim($body['email']));
        $name   = Helpers::sanitize($body['name']   ?? '');
        $source = Helpers::sanitize($body['source'] ?? 'footer');

        // Check if already subscribed
        $stmt = $this->db->prepare(
            "SELECT id, is_active FROM newsletter_subscribers WHERE email = ? LIMIT 1"
        );
        $stmt->execute([$email]);
        $existing = $stmt->fetch();

        if ($existing) {
            if ($existing['is_active']) {
                // Already active — still return success (don't expose info)
                Response::success(null, 'You are already subscribed. Thank you!');
            }
            // Reactivate
            $this->db->prepare(
                "UPDATE newsletter_subscribers SET is_active = 1, unsubscribed_at = NULL WHERE id = ?"
            )->execute([$existing['id']]);
        } else {
            $this->db->prepare(
                "INSERT INTO newsletter_subscribers (email, name, source) VALUES (?, ?, ?)"
            )->execute([$email, $name, $source]);
        }

        Response::success(null, 'Thank you for subscribing! You will receive our latest updates and exclusive offers.');
    }
}
