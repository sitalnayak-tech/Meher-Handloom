<?php
class ReviewController
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    // GET /api/products/{slug}/reviews
    public function index(array $params): void
    {
        $slug = $params['slug'] ?? '';

        $product = $this->getProductBySlug($slug);
        if (!$product) Response::notFound('Product not found.');

        $stmt = $this->db->prepare(
            "SELECT r.id, r.rating, r.title, r.review,
                    r.is_verified, r.helpful_count, r.created_at,
                    c.name AS customer_name
             FROM product_reviews r
             JOIN customers c ON c.id = r.customer_id
             WHERE r.product_id = ? AND r.is_approved = 1
             ORDER BY r.created_at DESC
             LIMIT 50"
        );
        $stmt->execute([$product['id']]);
        $reviews = $stmt->fetchAll();

        // Rating distribution
        $distStmt = $this->db->prepare(
            "SELECT rating, COUNT(*) AS count
             FROM product_reviews
             WHERE product_id = ? AND is_approved = 1
             GROUP BY rating"
        );
        $distStmt->execute([$product['id']]);
        $distribution = [];
        foreach ($distStmt->fetchAll() as $row) {
            $distribution[$row['rating']] = (int)$row['count'];
        }

        Response::success([
            'reviews'      => $reviews,
            'avg_rating'   => (float)$product['avg_rating'],
            'review_count' => (int)$product['review_count'],
            'distribution' => $distribution,
        ]);
    }

    // POST /api/products/{slug}/reviews
    public function store(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $slug       = $params['slug'] ?? '';

        $product = $this->getProductBySlug($slug);
        if (!$product) Response::notFound('Product not found.');

        $body = Helpers::requestBody();
        $v    = Validator::make($body)
            ->required('rating',  'Rating')
            ->numeric('rating',   'Rating')
            ->min('rating', 1,    'Rating')
            ->max('rating', 5,    'Rating')
            ->required('review',  'Review')
            ->minLength('review', 10, 'Review')
            ->maxLength('review', 2000, 'Review');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        // One review per customer per product
        $existStmt = $this->db->prepare(
            "SELECT id FROM product_reviews WHERE customer_id = ? AND product_id = ?"
        );
        $existStmt->execute([$customerId, $product['id']]);
        if ($existStmt->fetch()) {
            Response::error('You have already submitted a review for this product.', 409);
        }

        $this->db->prepare(
            "INSERT INTO product_reviews (product_id, customer_id, rating, title, review, is_approved, is_verified)
             VALUES (?, ?, ?, ?, ?, 0, 0)"
        )->execute([
            $product['id'],
            $customerId,
            (int)$body['rating'],
            Helpers::sanitize($body['title']  ?? ''),
            Helpers::sanitize($body['review']),
        ]);

        // Recalculate avg rating
        $this->db->prepare(
            "UPDATE products p
             SET avg_rating   = (SELECT AVG(rating) FROM product_reviews WHERE product_id = ? AND is_approved = 1),
                 review_count = (SELECT COUNT(*)     FROM product_reviews WHERE product_id = ? AND is_approved = 1)
             WHERE id = ?"
        )->execute([$product['id'], $product['id'], $product['id']]);

        Response::created(null, 'Thank you! Your review has been submitted and will appear after approval.');
    }

    private function getProductBySlug(string $slug): array|false
    {
        $stmt = $this->db->prepare(
            "SELECT id, name, avg_rating, review_count FROM products WHERE slug = ? AND is_active = 1 LIMIT 1"
        );
        $stmt->execute([$slug]);
        return $stmt->fetch();
    }
}
