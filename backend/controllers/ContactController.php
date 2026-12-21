<?php
class ContactController
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    // POST /api/contact
    public function store(array $params): void
    {
        RateLimitMiddleware::check('contact', 5, 300);

        $body = Helpers::requestBody();
        $v    = Validator::make($body)
            ->required('name',    'Name')
            ->minLength('name', 2,'Name')
            ->required('email',   'Email')
            ->email('email',      'Email')
            ->required('subject', 'Subject')
            ->required('message', 'Message')
            ->minLength('message', 10, 'Message')
            ->maxLength('message', 5000, 'Message');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $this->db->prepare(
            "INSERT INTO contact_enquiries (name, email, phone, subject, message, ip_address)
             VALUES (?, ?, ?, ?, ?, ?)"
        )->execute([
            Helpers::sanitize($body['name']),
            strtolower(trim($body['email'])),
            Helpers::sanitize($body['phone']   ?? ''),
            Helpers::sanitize($body['subject']),
            Helpers::sanitize($body['message']),
            Helpers::clientIp(),
        ]);

        Response::created(null, 'Your message has been received. We will respond within 24 hours.');
    }
}
