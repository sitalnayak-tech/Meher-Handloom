<?php
class OrderController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // POST /api/checkout/validate — validate cart + coupon before payment
    public function validateCheckout(array $params): void
    {
        AuthMiddleware::require();
        $body = Helpers::requestBody();

        $cartItems = $body['items'] ?? [];
        if (empty($cartItems)) {
            Response::error('Your bag is empty.', 400);
        }

        $errors    = [];
        $validated = [];

        foreach ($cartItems as $item) {
            $productId = (int)($item['product_id'] ?? 0);
            $qty       = (int)($item['qty'] ?? 0);

            $stmt = $this->db->prepare(
                "SELECT id, name, price, stock_qty FROM products WHERE id = ? AND is_active = 1 LIMIT 1"
            );
            $stmt->execute([$productId]);
            $product = $stmt->fetch();

            if (!$product) {
                $errors[] = "Product #{$productId} is no longer available.";
                continue;
            }
            if ($product['stock_qty'] < $qty) {
                $errors[] = "{$product['name']}: only {$product['stock_qty']} unit(s) available.";
                continue;
            }
            $validated[] = [
                'product_id' => $productId,
                'name'       => $product['name'],
                'price'      => (float)$product['price'],
                'qty'        => $qty,
            ];
        }

        if (!empty($errors)) {
            Response::error('Some items have issues.', 409, $errors);
        }

        // Coupon
        $couponCode     = strtoupper(trim($body['coupon'] ?? ''));
        $couponDiscount = 0.0;

        if ($couponCode) {
            $result = $this->validateCouponInternal($couponCode, $validated);
            if ($result['valid']) {
                $couponDiscount = $result['discount'];
            }
        }

        $totals = Helpers::calculateOrderTotals($validated, $couponDiscount);

        Response::success([
            'items'          => $validated,
            'coupon_code'    => $couponCode ?: null,
            'coupon_discount'=> $couponDiscount,
            'totals'         => $totals,
        ]);
    }

    // POST /api/orders
    public function store(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $body       = Helpers::requestBody();

        // Validate shipping details
        $v = Validator::make($body)
            ->required('customer_name',  'Full Name')
            ->required('customer_email', 'Email')
            ->email('customer_email',    'Email')
            ->required('customer_phone', 'Phone')
            ->phone('customer_phone',    'Phone')
            ->required('shipping_addr1', 'Address')
            ->required('shipping_city',  'City')
            ->required('shipping_state', 'State')
            ->required('shipping_pin',   'PIN Code')
            ->pincode('shipping_pin',    'PIN Code')
            ->required('payment_method', 'Payment Method')
            ->in('payment_method', ['upi','card','netbanking','cod','razorpay'], 'Payment Method');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $items = $body['items'] ?? [];
        if (empty($items)) {
            Response::error('No items in order.', 400);
        }

        // Server-side price calculation — NEVER trust client prices
        $validated = [];
        foreach ($items as $item) {
            $productId = (int)($item['product_id'] ?? 0);
            $qty       = (int)($item['qty'] ?? 0);

            $stmt = $this->db->prepare(
                "SELECT id, name, price, stock_qty, sku FROM products
                 WHERE id = ? AND is_active = 1 LIMIT 1"
            );
            $stmt->execute([$productId]);
            $product = $stmt->fetch();

            if (!$product || $product['stock_qty'] < $qty) {
                Response::error(
                    $product
                        ? "{$product['name']}: insufficient stock."
                        : "Product #{$productId} unavailable.",
                    409
                );
            }

            $imageStmt = $this->db->prepare(
                "SELECT image_url FROM product_images WHERE product_id = ? AND is_primary = 1 LIMIT 1"
            );
            $imageStmt->execute([$productId]);
            $imageRow = $imageStmt->fetch();

            $validated[] = [
                'product_id'    => $productId,
                'name'          => $product['name'],
                'price'         => (float)$product['price'],
                'qty'           => $qty,
                'product_image' => $imageRow['image_url'] ?? '',
                'product_sku'   => $product['sku'] ?? '',
            ];
        }

        // Coupon
        $couponCode     = strtoupper(trim($body['coupon_code'] ?? ''));
        $couponDiscount = 0.0;
        $couponRow      = null;

        if ($couponCode) {
            $result = $this->validateCouponInternal($couponCode, $validated);
            if ($result['valid']) {
                $couponDiscount = $result['discount'];
                $couponRow      = $result['row'];
            } else {
                // Invalid coupon — still proceed, just ignore it
                $couponCode = '';
            }
        }

        $totals      = Helpers::calculateOrderTotals($validated, $couponDiscount);
        $orderNumber = Helpers::generateOrderNumber();

        $this->db->beginTransaction();
        try {
            // Insert order
            $stmt = $this->db->prepare(
                "INSERT INTO orders (
                    order_number, customer_id,
                    customer_name, customer_email, customer_phone,
                    shipping_name, shipping_addr1, shipping_addr2,
                    shipping_city, shipping_state, shipping_pin,
                    subtotal, shipping_charge, discount, total,
                    payment_method, payment_status, order_status,
                    coupon_code, coupon_discount, notes
                 ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
            );
            $stmt->execute([
                $orderNumber,
                $customerId,
                Helpers::sanitize($body['customer_name']),
                strtolower(trim($body['customer_email'])),
                preg_replace('/\s+/', '', $body['customer_phone']),
                Helpers::sanitize($body['customer_name']),
                Helpers::sanitize($body['shipping_addr1']),
                Helpers::sanitize($body['shipping_addr2'] ?? ''),
                Helpers::sanitize($body['shipping_city']),
                Helpers::sanitize($body['shipping_state']),
                Helpers::sanitize($body['shipping_pin']),
                $totals['subtotal'],
                $totals['shipping'],
                $totals['discount'],
                $totals['total'],
                $body['payment_method'],
                $body['payment_method'] === 'cod' ? 'cod_pending' : 'pending',
                'placed',
                $couponCode ?: null,
                $couponDiscount,
                Helpers::sanitize($body['notes'] ?? ''),
            ]);
            $orderId = (int)$this->db->lastInsertId();

            // Insert order items
            $itemStmt = $this->db->prepare(
                "INSERT INTO order_items (order_id, product_id, product_name, product_image, product_sku, price, qty, total)
                 VALUES (?,?,?,?,?,?,?,?)"
            );
            foreach ($validated as $item) {
                $itemStmt->execute([
                    $orderId,
                    $item['product_id'],
                    $item['name'],
                    $item['product_image'],
                    $item['product_sku'],
                    $item['price'],
                    $item['qty'],
                    $item['price'] * $item['qty'],
                ]);
                // Decrement stock
                $this->db->prepare(
                    "UPDATE products SET stock_qty = stock_qty - ?, sold_count = sold_count + ? WHERE id = ?"
                )->execute([$item['qty'], $item['qty'], $item['product_id']]);
            }

            // Increment coupon usage
            if ($couponRow) {
                $this->db->prepare(
                    "UPDATE coupons SET uses_count = uses_count + 1 WHERE id = ?"
                )->execute([$couponRow['id']]);
            }

            $this->db->commit();
        } catch (PDOException $e) {
            $this->db->rollBack();
            Helpers::log('Order creation error: ' . $e->getMessage(), 'ERROR');
            Response::serverError('Could not create order. Please try again.');
        }

        $orderData = $this->getOrderData($orderNumber);
        Response::created(
            ['order' => $orderData],
            "Order #{$orderNumber} placed successfully!"
        );
    }

    // GET /api/orders  (requires auth)
    public function index(array $params): void
    {
        $customerId = AuthMiddleware::require();

        $stmt = $this->db->prepare(
            "SELECT o.*,
                    COUNT(oi.id) AS item_count,
                    (SELECT oi2.product_image FROM order_items oi2 WHERE oi2.order_id = o.id ORDER BY oi2.id ASC LIMIT 1) AS preview_image,
                    (SELECT oi2.product_name  FROM order_items oi2 WHERE oi2.order_id = o.id ORDER BY oi2.id ASC LIMIT 1) AS first_item_name
             FROM orders o
             LEFT JOIN order_items oi ON oi.order_id = o.id
             WHERE o.customer_id = ?
             GROUP BY o.id
             ORDER BY o.created_at DESC"
        );
        $stmt->execute([$customerId]);
        Response::success(['orders' => $stmt->fetchAll()]);
    }

    // GET /api/orders/{number}
    public function show(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $number     = $params['number'] ?? '';

        $order = $this->getOrderData($number);
        if (!$order) {
            Response::notFound('Order not found.');
        }

        // Ownership check
        if ($order['customer_id'] !== null && (int)$order['customer_id'] !== $customerId) {
            Response::forbidden();
        }

        Response::success(['order' => $order]);
    }

    // GET /api/orders/{number}/tracking
    public function tracking(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $number     = $params['number'] ?? '';

        $stmt = $this->db->prepare(
            "SELECT id, order_number, order_status, payment_status, payment_method,
                    subtotal, shipping_charge, discount, total,
                    shipping_name, shipping_addr1, shipping_addr2,
                    shipping_city, shipping_state, shipping_pin,
                    tracking_number, courier, created_at, updated_at,
                    customer_id
             FROM orders WHERE order_number = ? LIMIT 1"
        );
        $stmt->execute([$number]);
        $order = $stmt->fetch();

        if (!$order) {
            Response::notFound('Order not found.');
        }

        if ($order['customer_id'] !== null && $customerId !== null
            && (int)$order['customer_id'] !== $customerId) {
            Response::forbidden();
        }

        $itemStmt = $this->db->prepare(
            "SELECT product_id, product_name, product_image, product_sku, price, qty, total
             FROM order_items WHERE order_id = ?"
        );
        $itemStmt->execute([$order['id']]);
        $order['items'] = $itemStmt->fetchAll();

        $timeline = $this->buildTimeline($order);
        Response::success(['order' => $order, 'timeline' => $timeline]);
    }

    // ── Helpers ────────────────────────────────────────────────

    private function getOrderData(string $orderNumber): array|false
    {
        $stmt = $this->db->prepare("SELECT * FROM orders WHERE order_number = ? LIMIT 1");
        $stmt->execute([$orderNumber]);
        $order = $stmt->fetch();
        if (!$order) return false;

        $itemStmt = $this->db->prepare(
            "SELECT * FROM order_items WHERE order_id = ?"
        );
        $itemStmt->execute([$order['id']]);
        $order['items'] = $itemStmt->fetchAll();

        return $order;
    }

    private function buildTimeline(array $order): array
    {
        $statuses = ['placed','confirmed','processing','shipped','out_for_delivery','delivered'];
        $current  = $order['order_status'];
        $currentIdx = array_search($current, $statuses);

        $labels = [
            'placed'           => 'Order Placed',
            'confirmed'        => 'Order Confirmed',
            'processing'       => 'Processing',
            'shipped'          => 'Shipped',
            'out_for_delivery' => 'Out for Delivery',
            'delivered'        => 'Delivered',
        ];

        $timeline = [];
        foreach ($statuses as $i => $status) {
            $timeline[] = [
                'status'    => $status,
                'label'     => $labels[$status],
                'completed' => $currentIdx !== false && $i < $currentIdx,
                'active'    => $status === $current,
            ];
        }

        return $timeline;
    }

    private function validateCouponInternal(string $code, array $items): array
    {
        $stmt = $this->db->prepare(
            "SELECT * FROM coupons
             WHERE code = ? AND is_active = 1
               AND (valid_from IS NULL OR valid_from <= CURDATE())
               AND (valid_until IS NULL OR valid_until >= CURDATE())
               AND (max_uses IS NULL OR uses_count < max_uses)
             LIMIT 1"
        );
        $stmt->execute([$code]);
        $coupon = $stmt->fetch();

        if (!$coupon) return ['valid' => false, 'discount' => 0, 'row' => null];

        $subtotal = array_sum(array_map(fn($i) => $i['price'] * $i['qty'], $items));

        if ($subtotal < (float)$coupon['min_order']) {
            return ['valid' => false, 'discount' => 0, 'row' => null];
        }

        if ($coupon['type'] === 'percentage') {
            $discount = $subtotal * ((float)$coupon['value'] / 100);
            if ($coupon['max_discount']) {
                $discount = min($discount, (float)$coupon['max_discount']);
            }
        } else {
            $discount = (float)$coupon['value'];
        }

        return ['valid' => true, 'discount' => round($discount, 2), 'row' => $coupon];
    }
}
