<?php
class WishlistController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // GET /api/wishlist
    public function index(array $params): void
    {
        $customerId = AuthMiddleware::require();

        $stmt = $this->db->prepare(
            "SELECT w.id, w.added_at,
                    p.id AS product_id, p.name, p.slug, p.price, p.original_price,
                    p.discount_pct, p.stock_qty, p.avg_rating, p.review_count,
                    c.name AS category_name,
                    pi.image_url AS image
             FROM wishlists w
             JOIN products p  ON p.id = w.product_id
             JOIN categories c ON c.id = p.category_id
             LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
             WHERE w.customer_id = ?
             ORDER BY w.added_at DESC"
        );
        $stmt->execute([$customerId]);
        $items = $stmt->fetchAll();

        Response::success([
            'wishlist' => $items,
            'count'    => count($items),
        ]);
    }

    // POST /api/wishlist  { product_id }  — toggle add/remove
    public function toggle(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $body       = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('product_id', 'Product')
            ->numeric('product_id',  'Product');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $productId = (int)$body['product_id'];

        // Verify product exists
        $pStmt = $this->db->prepare("SELECT id, name FROM products WHERE id = ? AND is_active = 1 LIMIT 1");
        $pStmt->execute([$productId]);
        $product = $pStmt->fetch();
        if (!$product) {
            Response::notFound('Product not found.');
        }

        // Check existing
        $existStmt = $this->db->prepare(
            "SELECT id FROM wishlists WHERE customer_id = ? AND product_id = ?"
        );
        $existStmt->execute([$customerId, $productId]);
        $existing = $existStmt->fetch();

        if ($existing) {
            $this->db->prepare("DELETE FROM wishlists WHERE id = ?")->execute([$existing['id']]);
            Response::success(['action' => 'removed'], "{$product['name']} removed from wishlist.");
        } else {
            $this->db->prepare(
                "INSERT INTO wishlists (customer_id, product_id) VALUES (?, ?)"
            )->execute([$customerId, $productId]);
            Response::success(['action' => 'added'], "{$product['name']} added to wishlist.");
        }
    }

    // DELETE /api/wishlist/{id}
    public function remove(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $productId  = (int)($params['id'] ?? 0);

        $stmt = $this->db->prepare(
            "DELETE FROM wishlists WHERE customer_id = ? AND product_id = ?"
        );
        $stmt->execute([$customerId, $productId]);

        if ($stmt->rowCount() === 0) {
            Response::notFound('Wishlist item not found.');
        }

        Response::success(null, 'Removed from wishlist.');
    }
}
