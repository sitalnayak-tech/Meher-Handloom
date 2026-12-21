<?php
class CartController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // GET /api/cart
    public function index(array $params): void
    {
        $cartId = $this->getOrCreateCart();
        Response::success(['cart' => $this->cartData($cartId)]);
    }

    // POST /api/cart/items  { product_id, qty }
    public function addItem(array $params): void
    {
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('product_id', 'Product')
            ->numeric('product_id',  'Product')
            ->required('qty',        'Quantity')
            ->numeric('qty',         'Quantity')
            ->min('qty', 1,          'Quantity')
            ->max('qty', 10,         'Quantity');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $productId = (int)$body['product_id'];
        $qty       = (int)$body['qty'];

        // Verify product exists and has stock
        $stmt = $this->db->prepare(
            "SELECT id, name, price, stock_qty FROM products WHERE id = ? AND is_active = 1 LIMIT 1"
        );
        $stmt->execute([$productId]);
        $product = $stmt->fetch();

        if (!$product) {
            Response::notFound('Product not found or unavailable.');
        }

        if ($product['stock_qty'] < $qty) {
            Response::error("Only {$product['stock_qty']} unit(s) available.", 409);
        }

        $cartId = $this->getOrCreateCart();

        // Check if already in cart
        $existStmt = $this->db->prepare(
            "SELECT id, qty FROM cart_items WHERE cart_id = ? AND product_id = ?"
        );
        $existStmt->execute([$cartId, $productId]);
        $existing = $existStmt->fetch();

        if ($existing) {
            $newQty = min(10, $existing['qty'] + $qty);
            if ($newQty > $product['stock_qty']) $newQty = $product['stock_qty'];
            $this->db->prepare(
                "UPDATE cart_items SET qty = ?, updated_at = NOW() WHERE id = ?"
            )->execute([$newQty, $existing['id']]);
        } else {
            $this->db->prepare(
                "INSERT INTO cart_items (cart_id, product_id, qty, price_snapshot) VALUES (?,?,?,?)"
            )->execute([$cartId, $productId, $qty, $product['price']]);
        }

        Response::success(
            ['cart' => $this->cartData($cartId)],
            "{$product['name']} added to your bag."
        );
    }

    // PUT /api/cart/items/{id}  { qty }
    public function updateItem(array $params): void
    {
        $itemId = (int)($params['id'] ?? 0);
        $cartId = $this->getOrCreateCart();
        $body   = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('qty', 'Quantity')
            ->numeric('qty',  'Quantity')
            ->min('qty', 0,   'Quantity')
            ->max('qty', 10,  'Quantity');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $qty = (int)$body['qty'];

        // Ownership check
        $stmt = $this->db->prepare(
            "SELECT ci.*, p.stock_qty FROM cart_items ci
             JOIN products p ON p.id = ci.product_id
             WHERE ci.id = ? AND ci.cart_id = ? LIMIT 1"
        );
        $stmt->execute([$itemId, $cartId]);
        $item = $stmt->fetch();

        if (!$item) {
            Response::notFound('Cart item not found.');
        }

        if ($qty === 0) {
            $this->db->prepare("DELETE FROM cart_items WHERE id = ?")->execute([$itemId]);
        } else {
            if ($qty > $item['stock_qty']) {
                Response::error("Only {$item['stock_qty']} unit(s) available.", 409);
            }
            $this->db->prepare(
                "UPDATE cart_items SET qty = ?, updated_at = NOW() WHERE id = ?"
            )->execute([$qty, $itemId]);
        }

        Response::success(['cart' => $this->cartData($cartId)], 'Cart updated.');
    }

    // DELETE /api/cart/items/{id}
    public function removeItem(array $params): void
    {
        $itemId = (int)($params['id'] ?? 0);
        $cartId = $this->getOrCreateCart();

        $stmt = $this->db->prepare(
            "DELETE FROM cart_items WHERE id = ? AND cart_id = ?"
        );
        $stmt->execute([$itemId, $cartId]);

        if ($stmt->rowCount() === 0) {
            Response::notFound('Cart item not found.');
        }

        Response::success(['cart' => $this->cartData($cartId)], 'Item removed from bag.');
    }

    // DELETE /api/cart
    public function clear(array $params): void
    {
        $cartId = $this->getOrCreateCart();
        $this->db->prepare("DELETE FROM cart_items WHERE cart_id = ?")->execute([$cartId]);
        Response::success(['cart' => $this->cartData($cartId)], 'Bag cleared.');
    }

    // ── Helpers ────────────────────────────────────────────────

    /** Get or create a cart session for the current visitor */
    private function getOrCreateCart(): int
    {
        // Start session to track cart
        AuthMiddleware::csrfToken(); // ensures session is started

        $customerId = AuthMiddleware::optional();

        // For logged-in users, find their cart
        if ($customerId) {
            $stmt = $this->db->prepare(
                "SELECT id FROM cart_sessions WHERE customer_id = ? LIMIT 1"
            );
            $stmt->execute([$customerId]);
            $cart = $stmt->fetch();

            if ($cart) return (int)$cart['id'];

            // Merge guest cart if exists
            $guestKey = $_SESSION['cart_key'] ?? null;
            if ($guestKey) {
                $gStmt = $this->db->prepare(
                    "SELECT id FROM cart_sessions WHERE session_key = ? LIMIT 1"
                );
                $gStmt->execute([$guestKey]);
                $gCart = $gStmt->fetch();
                if ($gCart) {
                    // Assign guest cart to customer
                    $this->db->prepare(
                        "UPDATE cart_sessions SET customer_id = ? WHERE id = ?"
                    )->execute([$customerId, $gCart['id']]);
                    unset($_SESSION['cart_key']);
                    return (int)$gCart['id'];
                }
            }

            // Create new cart for customer
            $this->db->prepare(
                "INSERT INTO cart_sessions (session_key, customer_id) VALUES (?, ?)"
            )->execute([Helpers::uuid(), $customerId]);

            return (int)$this->db->lastInsertId();
        }

        // Guest cart — use session key
        if (empty($_SESSION['cart_key'])) {
            $_SESSION['cart_key'] = Helpers::uuid();
        }
        $key = $_SESSION['cart_key'];

        $stmt = $this->db->prepare(
            "SELECT id FROM cart_sessions WHERE session_key = ? LIMIT 1"
        );
        $stmt->execute([$key]);
        $cart = $stmt->fetch();

        if ($cart) return (int)$cart['id'];

        $this->db->prepare(
            "INSERT INTO cart_sessions (session_key, customer_id) VALUES (?, NULL)"
        )->execute([$key]);

        return (int)$this->db->lastInsertId();
    }

    /** Return full cart with items and computed totals */
    private function cartData(int $cartId): array
    {
        $stmt = $this->db->prepare(
            "SELECT ci.id, ci.qty, ci.price_snapshot AS price,
                    p.id AS product_id, p.name, p.slug, p.stock_qty,
                    p.original_price, p.discount_pct, p.short_desc, p.fabric, p.color,
                    pi.image_url AS image
             FROM cart_items ci
             JOIN products p  ON p.id = ci.product_id
             LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
             WHERE ci.cart_id = ?
             ORDER BY ci.added_at DESC"
        );
        $stmt->execute([$cartId]);
        $items = $stmt->fetchAll();

        $totals = Helpers::calculateOrderTotals($items);

        return [
            'cart_id' => $cartId,
            'items'   => $items,
            'count'   => array_sum(array_column($items, 'qty')),
            'totals'  => $totals,
        ];
    }
}
