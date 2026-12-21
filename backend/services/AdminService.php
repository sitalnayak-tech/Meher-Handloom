<?php
/**
 * MEHER HANDLOOM — Admin Service
 * Encapsulates dashboard analytics, product CRUD, order management,
 * customer management, membership & benefits management, suggestions, and banners.
 */

class AdminService
{
    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    public const LOW_STOCK_THRESHOLD = 10;

    // ── Dashboard Overview ──────────────────────────────────────────────────

    public function getDashboardOverview(string $period = 'daily', string $range = 'all'): array
    {
        $period = in_array($period, ['daily', 'weekly', 'monthly', 'yearly'], true) ? $period : 'daily';
        $range  = in_array($range, ['all', '7d', '30d', '90d'], true) ? $range : 'all';

        $rangeSql = match ($range) {
            '7d'  => ' AND o.created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)',
            '30d' => ' AND o.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
            '90d' => ' AND o.created_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)',
            default => '',
        };

        $revenue = (float)$this->db->query(
            "SELECT COALESCE(SUM(total), 0)
             FROM orders
             WHERE order_status NOT IN ('cancelled', 'returned')
               AND payment_status != 'refunded'"
        )->fetchColumn();

        $totalOrders      = (int)$this->db->query("SELECT COUNT(*) FROM orders")->fetchColumn();
        $pendingOrders    = (int)$this->db->query("SELECT COUNT(*) FROM orders WHERE order_status IN ('placed', 'confirmed', 'processing')")->fetchColumn();
        $totalCustomers   = (int)$this->db->query("SELECT COUNT(*) FROM customers")->fetchColumn();
        $totalProducts    = (int)$this->db->query("SELECT COUNT(*) FROM products")->fetchColumn();
        $activeMembers    = (int)$this->db->query("SELECT COUNT(*) FROM customer_memberships WHERE status = 'active'")->fetchColumn();
        $newSuggestions   = (int)$this->db->query("SELECT COUNT(*) FROM suggestions WHERE status = 'new'")->fetchColumn();

        // Historical 30-day comparison (only populated when previous period has data)
        $revCur  = (float)$this->db->query("SELECT COALESCE(SUM(total), 0) FROM orders WHERE order_status NOT IN ('cancelled','returned') AND payment_status != 'refunded' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();
        $revPrev = (float)$this->db->query("SELECT COALESCE(SUM(total), 0) FROM orders WHERE order_status NOT IN ('cancelled','returned') AND payment_status != 'refunded' AND created_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();

        $ordCur  = (int)$this->db->query("SELECT COUNT(*) FROM orders WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();
        $ordPrev = (int)$this->db->query("SELECT COUNT(*) FROM orders WHERE created_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();

        $custCur  = (int)$this->db->query("SELECT COUNT(*) FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();
        $custPrev = (int)$this->db->query("SELECT COUNT(*) FROM customers WHERE created_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();

        $memCur  = (int)$this->db->query("SELECT COUNT(*) FROM customer_memberships WHERE status = 'active' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();
        $memPrev = (int)$this->db->query("SELECT COUNT(*) FROM customer_memberships WHERE status = 'active' AND created_at >= DATE_SUB(NOW(), INTERVAL 60 DAY) AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY)")->fetchColumn();

        $pctChange = static function (float|int $cur, float|int $prev): ?float {
            if ($prev <= 0) {
                return null;
            }
            return round((($cur - $prev) / $prev) * 100, 1);
        };

        $recentOrders = $this->db->query(
            "SELECT o.id, o.order_number, o.customer_name, o.customer_email,
                    o.total, o.payment_method, o.payment_status, o.order_status, o.created_at,
                    COUNT(oi.id) AS item_count,
                    MIN(oi.product_name) AS first_product_name
             FROM orders o
             LEFT JOIN order_items oi ON oi.order_id = o.id
             GROUP BY o.id
             ORDER BY o.created_at DESC
             LIMIT 6"
        )->fetchAll();

        // Sales analytics grouped by daily / weekly / monthly / yearly
        if ($period === 'weekly') {
            $salesAnalytics = $this->db->query(
                "SELECT YEARWEEK(created_at, 1) AS sort_key,
                        DATE_FORMAT(DATE_SUB(created_at, INTERVAL WEEKDAY(created_at) DAY), '%b %d') AS label,
                        COUNT(*) AS order_count,
                        COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned') AND payment_status != 'refunded' THEN total ELSE 0 END), 0) AS revenue
                 FROM orders
                 WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 12 WEEK)
                 GROUP BY YEARWEEK(created_at, 1), DATE_FORMAT(DATE_SUB(created_at, INTERVAL WEEKDAY(created_at) DAY), '%b %d')
                 ORDER BY sort_key ASC"
            )->fetchAll();
        } elseif ($period === 'monthly') {
            $salesAnalytics = $this->db->query(
                "SELECT DATE_FORMAT(created_at, '%Y-%m') AS sort_key,
                        DATE_FORMAT(created_at, '%b %Y') AS label,
                        COUNT(*) AS order_count,
                        COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned') AND payment_status != 'refunded' THEN total ELSE 0 END), 0) AS revenue
                 FROM orders
                 WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
                 GROUP BY DATE_FORMAT(created_at, '%Y-%m'), DATE_FORMAT(created_at, '%b %Y')
                 ORDER BY sort_key ASC"
            )->fetchAll();
        } elseif ($period === 'yearly') {
            $salesAnalytics = $this->db->query(
                "SELECT YEAR(created_at) AS sort_key,
                        CAST(YEAR(created_at) AS CHAR) AS label,
                        COUNT(*) AS order_count,
                        COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned') AND payment_status != 'refunded' THEN total ELSE 0 END), 0) AS revenue
                 FROM orders
                 WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 5 YEAR)
                 GROUP BY YEAR(created_at)
                 ORDER BY sort_key ASC"
            )->fetchAll();
        } else {
            $salesAnalytics = $this->db->query(
                "SELECT DATE(created_at) AS sort_key,
                        DATE_FORMAT(created_at, '%d %b') AS label,
                        COUNT(*) AS order_count,
                        COALESCE(SUM(CASE WHEN order_status NOT IN ('cancelled','returned') AND payment_status != 'refunded' THEN total ELSE 0 END), 0) AS revenue
                 FROM orders
                 WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY)
                 GROUP BY DATE(created_at), DATE_FORMAT(created_at, '%d %b')
                 ORDER BY sort_key ASC"
            )->fetchAll();
        }

        $periodRevenue = 0.0;
        $periodOrders  = 0;
        foreach ($salesAnalytics as $row) {
            $periodRevenue += (float)$row['revenue'];
            $periodOrders  += (int)$row['order_count'];
        }
        $periodSummary = [
            'total_revenue'   => round($periodRevenue, 2),
            'total_orders'    => $periodOrders,
            'avg_order_value' => $periodOrders > 0 ? round($periodRevenue / $periodOrders, 2) : 0.0,
        ];

        // Business Analytics: Order Status Distribution
        $statusBreakdown = $this->db->query(
            "SELECT o.order_status, COUNT(*) AS count
             FROM orders o
             WHERE 1=1 {$rangeSql}
             GROUP BY o.order_status
             ORDER BY count DESC"
        )->fetchAll();

        // Business Analytics: Product Category Sales Distribution
        $categoryDistribution = $this->db->query(
            "SELECT c.name AS category_name,
                    COALESCE(SUM(oi.qty), 0) AS units_sold,
                    COALESCE(SUM(oi.total), 0) AS revenue
             FROM order_items oi
             INNER JOIN orders o ON o.id = oi.order_id
             INNER JOIN products p ON p.id = oi.product_id
             INNER JOIN categories c ON c.id = p.category_id
             WHERE o.order_status NOT IN ('cancelled', 'returned')
               AND o.payment_status != 'refunded' {$rangeSql}
             GROUP BY c.id, c.name
             ORDER BY revenue DESC, units_sold DESC"
        )->fetchAll();

        // Business Analytics: Payment Method Distribution
        $paymentDistribution = $this->db->query(
            "SELECT o.payment_method,
                    COUNT(*) AS order_count,
                    COALESCE(SUM(o.total), 0) AS revenue
             FROM orders o
             WHERE o.order_status NOT IN ('cancelled', 'returned')
               AND o.payment_status != 'refunded' {$rangeSql}
             GROUP BY o.payment_method
             ORDER BY order_count DESC"
        )->fetchAll();

        // Best-selling actual Sambalpuri products based on order_items
        $bestSellingProducts = $this->db->query(
            "SELECT p.id, p.name, p.sku, p.price,
                    pi.image_url AS primary_image,
                    SUM(oi.qty) AS units_sold,
                    SUM(oi.total) AS revenue
             FROM order_items oi
             INNER JOIN orders o ON o.id = oi.order_id
             INNER JOIN products p ON p.id = oi.product_id
             INNER JOIN categories c ON c.id = p.category_id
             LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
             WHERE o.order_status NOT IN ('cancelled', 'returned')
               AND o.payment_status != 'refunded'
               AND p.is_active = 1
               AND (c.slug = 'sambalpuri-sarees' OR p.name LIKE '%Sambalpuri%')
             GROUP BY p.id, p.name, p.sku, p.price, pi.image_url
             ORDER BY units_sold DESC, revenue DESC
             LIMIT 5"
        )->fetchAll();

        // Low stock alerts
        $lowStockStmt = $this->db->prepare(
            "SELECT p.id, p.name, p.sku, p.stock_qty, c.name AS category_name,
                    pi.image_url AS primary_image
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
             WHERE p.is_active = 1 AND p.stock_qty <= ?
             ORDER BY p.stock_qty ASC, p.id ASC
             LIMIT 6"
        );
        $lowStockStmt->execute([self::LOW_STOCK_THRESHOLD]);
        $lowStockProducts = $lowStockStmt->fetchAll();

        // Recent customer suggestions
        $recentSuggestions = $this->db->query(
            "SELECT id, customer_name, location, message, status, created_at
             FROM suggestions
             ORDER BY created_at DESC
             LIMIT 5"
        )->fetchAll();

        return [
            'period'                => $period,
            'range'                 => $range,
            'low_stock_threshold'   => self::LOW_STOCK_THRESHOLD,
            'kpis'                  => [
                'total_revenue'    => round($revenue, 2),
                'total_orders'     => $totalOrders,
                'pending_orders'   => $pendingOrders,
                'total_customers'  => $totalCustomers,
                'total_products'   => $totalProducts,
                'active_members'   => $activeMembers,
                'new_suggestions'  => $newSuggestions,
            ],
            'period_summary'        => $periodSummary,
            'comparisons'           => [
                'total_revenue'   => $pctChange($revCur, $revPrev),
                'total_orders'    => $pctChange($ordCur, $ordPrev),
                'total_customers' => $pctChange($custCur, $custPrev),
                'active_members'  => $pctChange($memCur, $memPrev),
            ],
            'recent_orders'         => $recentOrders,
            'sales_analytics'       => $salesAnalytics,
            'status_breakdown'      => $statusBreakdown,
            'category_distribution' => $categoryDistribution,
            'payment_distribution'  => $paymentDistribution,
            'best_selling_products' => $bestSellingProducts,
            'low_stock_products'    => $lowStockProducts,
            'recent_suggestions'    => $recentSuggestions,
        ];
    }

    // ── Products & Categories ───────────────────────────────────────────────

    public function listProducts(array $filters = []): array
    {
        $where = ['1=1'];
        $binds = [];

        if (!empty($filters['search'])) {
            $term = '%' . trim((string)$filters['search']) . '%';
            $where[] = '(p.name LIKE ? OR p.sku LIKE ? OR p.fabric LIKE ? OR p.color LIKE ?)';
            array_push($binds, $term, $term, $term, $term);
        }
        if (!empty($filters['category_id'])) {
            $where[] = 'p.category_id = ?';
            $binds[] = (int)$filters['category_id'];
        }
        if (isset($filters['status']) && $filters['status'] !== '') {
            $where[] = 'p.is_active = ?';
            $binds[] = (int)$filters['status'];
        }

        $sql = "SELECT p.*, c.name AS category_name, c.slug AS category_slug,
                       pi.image_url AS primary_image
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
                WHERE " . implode(' AND ', $where) . "
                ORDER BY p.id DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($binds);
        return $stmt->fetchAll();
    }

    public function listCategories(): array
    {
        return $this->db->query(
            "SELECT c.*, COUNT(p.id) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id
             ORDER BY c.sort_order ASC, c.name ASC"
        )->fetchAll();
    }

    public function saveProduct(array $data, ?int $productId = null): array
    {
        $name       = Helpers::sanitize((string)($data['name'] ?? ''));
        $categoryId = (int)($data['category_id'] ?? 0);
        $price      = (float)($data['price'] ?? 0);
        $origPrice  = isset($data['original_price']) && $data['original_price'] !== '' ? (float)$data['original_price'] : null;
        $stockQty   = max(0, (int)($data['stock_qty'] ?? 0));
        $sku        = trim((string)($data['sku'] ?? ''));
        $fabric     = Helpers::sanitize((string)($data['fabric'] ?? ''));
        $color      = Helpers::sanitize((string)($data['color'] ?? ''));
        $weaveType  = Helpers::sanitize((string)($data['weave_type'] ?? ''));
        $desc       = trim((string)($data['description'] ?? ''));
        $shortDesc  = Helpers::sanitize((string)($data['short_desc'] ?? ''));
        $isActive   = isset($data['is_active']) ? (int)(bool)$data['is_active'] : 1;
        $isFeatured = !empty($data['is_featured']) ? 1 : 0;
        $isNew      = !empty($data['is_new_arrival']) ? 1 : 0;
        $isBest     = !empty($data['is_bestseller']) ? 1 : 0;
        $imageUrl   = trim((string)($data['primary_image'] ?? ''));

        $discountPct = 0;
        if ($origPrice && $origPrice > $price && $price > 0) {
            $discountPct = (int)round((($origPrice - $price) / $origPrice) * 100);
        }

        if ($productId) {
            $exists = $this->db->prepare("SELECT id, slug FROM products WHERE id = ? LIMIT 1");
            $exists->execute([$productId]);
            $row = $exists->fetch();
            if (!$row) {
                throw new RuntimeException('Product not found.', 404);
            }

            $this->db->prepare(
                "UPDATE products SET
                    category_id = ?, name = ?, sku = ?, description = ?, short_desc = ?,
                    fabric = ?, color = ?, weave_type = ?, price = ?, original_price = ?,
                    discount_pct = ?, stock_qty = ?, is_active = ?, is_featured = ?,
                    is_new_arrival = ?, is_bestseller = ?
                 WHERE id = ?"
            )->execute([
                $categoryId, $name, $sku ?: null, $desc, $shortDesc,
                $fabric, $color, $weaveType, $price, $origPrice,
                $discountPct, $stockQty, $isActive, $isFeatured, $isNew, $isBest, $productId
            ]);

            if ($imageUrl !== '') {
                $this->upsertPrimaryImage($productId, $imageUrl, $name);
            }

            return $this->getProductById($productId);
        }

        $baseSlug = Helpers::slug($name) ?: 'product-' . time();
        $slug     = $this->ensureUniqueProductSlug($baseSlug);
        $skuVal   = $sku !== '' ? $sku : ('MH-' . strtoupper(substr(bin2hex(random_bytes(3)), 0, 6)));

        $this->db->prepare(
            "INSERT INTO products (
                category_id, name, slug, sku, description, short_desc,
                fabric, color, weave_type, price, original_price, discount_pct,
                stock_qty, is_active, is_featured, is_new_arrival, is_bestseller
             ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
        )->execute([
            $categoryId, $name, $slug, $skuVal, $desc, $shortDesc,
            $fabric, $color, $weaveType, $price, $origPrice, $discountPct,
            $stockQty, $isActive, $isFeatured, $isNew, $isBest
        ]);

        $newId = (int)$this->db->lastInsertId();
        if ($imageUrl !== '') {
            $this->upsertPrimaryImage($newId, $imageUrl, $name);
        }

        return $this->getProductById($newId);
    }

    public function deleteProduct(int $productId): void
    {
        $stmt = $this->db->prepare("DELETE FROM products WHERE id = ?");
        $stmt->execute([$productId]);
        if ($stmt->rowCount() === 0) {
            throw new RuntimeException('Product not found.', 404);
        }
    }

    private function upsertPrimaryImage(int $productId, string $imageUrl, string $alt): void
    {
        $this->db->prepare("UPDATE product_images SET is_primary = 0 WHERE product_id = ?")->execute([$productId]);
        $check = $this->db->prepare("SELECT id FROM product_images WHERE product_id = ? AND image_url = ? LIMIT 1");
        $check->execute([$productId, $imageUrl]);
        $img = $check->fetch();
        if ($img) {
            $this->db->prepare("UPDATE product_images SET is_primary = 1, alt_text = ? WHERE id = ?")->execute([$alt, $img['id']]);
        } else {
            $this->db->prepare("INSERT INTO product_images (product_id, image_url, alt_text, is_primary) VALUES (?,?,?,1)")->execute([$productId, $imageUrl, $alt]);
        }
    }

    private function getProductById(int $id): array
    {
        $stmt = $this->db->prepare(
            "SELECT p.*, c.name AS category_name, c.slug AS category_slug, pi.image_url AS primary_image
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
             WHERE p.id = ? LIMIT 1"
        );
        $stmt->execute([$id]);
        return $stmt->fetch() ?: [];
    }

    private function ensureUniqueProductSlug(string $base): string
    {
        $slug = $base;
        $i = 1;
        while (true) {
            $stmt = $this->db->prepare("SELECT id FROM products WHERE slug = ? LIMIT 1");
            $stmt->execute([$slug]);
            if (!$stmt->fetch()) return $slug;
            $slug = $base . '-' . (++$i);
        }
    }

    // ── Orders ──────────────────────────────────────────────────────────────

    public function listOrders(array $filters = []): array
    {
        $where = ['1=1'];
        $binds = [];

        if (!empty($filters['search'])) {
            $term = '%' . trim((string)$filters['search']) . '%';
            $where[] = '(o.order_number LIKE ? OR o.customer_name LIKE ? OR o.customer_email LIKE ? OR o.customer_phone LIKE ?)';
            array_push($binds, $term, $term, $term, $term);
        }
        if (!empty($filters['order_status'])) {
            $where[] = 'o.order_status = ?';
            $binds[] = $filters['order_status'];
        }
        if (!empty($filters['payment_status'])) {
            $where[] = 'o.payment_status = ?';
            $binds[] = $filters['payment_status'];
        }

        $sql = "SELECT o.*, COUNT(oi.id) AS item_count
                FROM orders o
                LEFT JOIN order_items oi ON oi.order_id = o.id
                WHERE " . implode(' AND ', $where) . "
                GROUP BY o.id
                ORDER BY o.created_at DESC";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($binds);
        return $stmt->fetchAll();
    }

    public function getOrderDetails(int $orderId): array
    {
        $stmt = $this->db->prepare("SELECT * FROM orders WHERE id = ? LIMIT 1");
        $stmt->execute([$orderId]);
        $order = $stmt->fetch();
        if (!$order) {
            throw new RuntimeException('Order not found.', 404);
        }
        $items = $this->db->prepare("SELECT * FROM order_items WHERE order_id = ?");
        $items->execute([$orderId]);
        $order['items'] = $items->fetchAll();
        return $order;
    }

    public function updateOrder(int $orderId, array $data): array
    {
        $order = $this->getOrderDetails($orderId);

        $orderStatus   = $data['order_status']   ?? $order['order_status'];
        $paymentStatus = $data['payment_status'] ?? $order['payment_status'];
        $trackingNo    = isset($data['tracking_number']) ? Helpers::sanitize((string)$data['tracking_number']) : $order['tracking_number'];
        $courier       = isset($data['courier']) ? Helpers::sanitize((string)$data['courier']) : $order['courier'];

        $cancelledAt = $order['cancelled_at'];
        $deliveredAt = $order['delivered_at'];
        if ($orderStatus === 'cancelled' && !$cancelledAt) {
            $cancelledAt = date('Y-m-d H:i:s');
        }
        if ($orderStatus === 'delivered' && !$deliveredAt) {
            $deliveredAt = date('Y-m-d H:i:s');
        }

        $this->db->prepare(
            "UPDATE orders
             SET order_status = ?, payment_status = ?, tracking_number = ?, courier = ?,
                 cancelled_at = ?, delivered_at = ?
             WHERE id = ?"
        )->execute([
            $orderStatus, $paymentStatus, $trackingNo ?: null, $courier ?: null,
            $cancelledAt, $deliveredAt, $orderId
        ]);

        return $this->getOrderDetails($orderId);
    }

    // ── Customers ───────────────────────────────────────────────────────────

    public function listCustomers(string $search = ''): array
    {
        $where = '1=1';
        $binds = [];
        if ($search !== '') {
            $term = '%' . trim($search) . '%';
            $where = '(c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?)';
            $binds = [$term, $term, $term];
        }

        $stmt = $this->db->prepare(
            "SELECT c.id, c.name, c.email, c.phone, c.is_active, c.is_verified, c.last_login, c.created_at,
                    COALESCE((SELECT CONCAT_WS(', ', NULLIF(ca.city, ''), NULLIF(ca.state, ''))
                              FROM customer_addresses ca
                              WHERE ca.customer_id = c.id
                              ORDER BY ca.is_default DESC, ca.id DESC
                              LIMIT 1), '') AS location,
                    COALESCE((SELECT ca.city
                              FROM customer_addresses ca
                              WHERE ca.customer_id = c.id
                              ORDER BY ca.is_default DESC, ca.id DESC
                              LIMIT 1), '') AS city,
                    COUNT(DISTINCT o.id) AS order_count,
                    COALESCE(SUM(CASE WHEN o.order_status NOT IN ('cancelled','returned') THEN o.total ELSE 0 END), 0) AS total_spent,
                    m.membership_code, m.status AS membership_status
             FROM customers c
             LEFT JOIN orders o ON o.customer_id = c.id
             LEFT JOIN customer_memberships m ON m.customer_id = c.id
             WHERE {$where}
             GROUP BY c.id
             ORDER BY c.created_at DESC"
        );
        $stmt->execute($binds);
        return $stmt->fetchAll();
    }

    public function getCustomerDetails(int $customerId): array
    {
        $stmt = $this->db->prepare(
            "SELECT id, name, email, phone, is_active, is_verified, last_login, created_at
             FROM customers WHERE id = ? LIMIT 1"
        );
        $stmt->execute([$customerId]);
        $customer = $stmt->fetch();
        if (!$customer) {
            throw new RuntimeException('Customer not found.', 404);
        }

        $addrStmt = $this->db->prepare("SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC");
        $addrStmt->execute([$customerId]);

        $ordStmt = $this->db->prepare(
            "SELECT id, order_number, total, payment_method, payment_status, order_status, created_at,
                    (SELECT COALESCE(SUM(oi.qty), 0) FROM order_items oi WHERE oi.order_id = orders.id) AS item_count
             FROM orders WHERE customer_id = ? ORDER BY created_at DESC"
        );
        $ordStmt->execute([$customerId]);

        $memStmt = $this->db->prepare("SELECT * FROM customer_memberships WHERE customer_id = ? LIMIT 1");
        $memStmt->execute([$customerId]);

        return [
            'customer'   => $customer,
            'addresses'  => $addrStmt->fetchAll(),
            'orders'     => $ordStmt->fetchAll(),
            'membership' => $memStmt->fetch() ?: null,
        ];
    }

    public function setCustomerStatus(int $customerId, int $isActive): array
    {
        $stmt = $this->db->prepare("UPDATE customers SET is_active = ? WHERE id = ?");
        $stmt->execute([$isActive ? 1 : 0, $customerId]);
        if ($stmt->rowCount() === 0) {
            $check = $this->db->prepare("SELECT id FROM customers WHERE id = ? LIMIT 1");
            $check->execute([$customerId]);
            if (!$check->fetch()) {
                throw new RuntimeException('Customer not found.', 404);
            }
        }
        return ['id' => $customerId, 'is_active' => $isActive ? 1 : 0];
    }

    public function updateCustomer(int $customerId, array $data): array
    {
        $check = $this->db->prepare("SELECT id FROM customers WHERE id = ? LIMIT 1");
        $check->execute([$customerId]);
        if (!$check->fetch()) {
            throw new RuntimeException('Customer not found.', 404);
        }

        $name  = trim((string)($data['name'] ?? ''));
        $email = strtolower(trim((string)($data['email'] ?? '')));
        $phone = trim((string)($data['phone'] ?? ''));

        if ($name === '' || mb_strlen($name) > 120) {
            throw new RuntimeException('Valid customer name is required.', 422);
        }
        if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
            throw new RuntimeException('Valid email address is required.', 422);
        }
        if (mb_strlen($phone) > 30) {
            throw new RuntimeException('Phone number is too long.', 422);
        }

        $dup = $this->db->prepare("SELECT id FROM customers WHERE LOWER(email) = ? AND id != ? LIMIT 1");
        $dup->execute([$email, $customerId]);
        if ($dup->fetch()) {
            throw new RuntimeException('Another customer already uses this email address.', 409);
        }

        $stmt = $this->db->prepare("UPDATE customers SET name = ?, email = ?, phone = ? WHERE id = ?");
        $stmt->execute([$name, $email, $phone, $customerId]);

        return [
            'id'    => $customerId,
            'name'  => $name,
            'email' => $email,
            'phone' => $phone,
        ];
    }

    // ── Memberships & Benefits ──────────────────────────────────────────────

    public function listMemberships(string $search = '', string $status = ''): array
    {
        $where = ['1=1'];
        $binds = [];
        if ($search !== '') {
            $term = '%' . trim($search) . '%';
            $where[] = '(m.membership_code LIKE ? OR c.name LIKE ? OR c.phone LIKE ? OR c.email LIKE ?)';
            array_push($binds, $term, $term, $term, $term);
        }
        if ($status !== '') {
            $where[] = 'm.status = ?';
            $binds[] = $status;
        }

        $stmt = $this->db->prepare(
            "SELECT m.*, c.name AS customer_name, c.email AS customer_email, c.phone AS customer_phone
             FROM customer_memberships m
             INNER JOIN customers c ON c.id = m.customer_id
             WHERE " . implode(' AND ', $where) . "
             ORDER BY m.joined_at DESC"
        );
        $stmt->execute($binds);
        return $stmt->fetchAll();
    }

    public function updateMembershipStatus(int $membershipId, string $status): array
    {
        $stmt = $this->db->prepare("UPDATE customer_memberships SET status = ? WHERE id = ?");
        $stmt->execute([$status, $membershipId]);
        $row = $this->db->prepare("SELECT * FROM customer_memberships WHERE id = ? LIMIT 1");
        $row->execute([$membershipId]);
        $updated = $row->fetch();
        if (!$updated) {
            throw new RuntimeException('Membership not found.', 404);
        }
        return $updated;
    }

    public function listBenefits(): array
    {
        return $this->db->query(
            "SELECT * FROM membership_benefits ORDER BY sort_order ASC, id ASC"
        )->fetchAll();
    }

    public function saveBenefit(array $data, ?int $benefitId = null): array
    {
        $title = Helpers::sanitize((string)($data['title'] ?? ''));
        $desc  = Helpers::sanitize((string)($data['description'] ?? ''));
        $icon  = Helpers::sanitize((string)($data['icon'] ?? 'bi-stars'));
        $active = isset($data['is_active']) ? (int)(bool)$data['is_active'] : 1;
        $order  = (int)($data['sort_order'] ?? 0);

        if ($benefitId) {
            $this->db->prepare(
                "UPDATE membership_benefits SET title=?, description=?, icon=?, is_active=?, sort_order=? WHERE id=?"
            )->execute([$title, $desc, $icon, $active, $order, $benefitId]);
            $stmt = $this->db->prepare("SELECT * FROM membership_benefits WHERE id = ? LIMIT 1");
            $stmt->execute([$benefitId]);
            return $stmt->fetch() ?: [];
        }

        $key = Helpers::slug($title) . '_' . substr(bin2hex(random_bytes(2)), 0, 4);
        $this->db->prepare(
            "INSERT INTO membership_benefits (plan_code, benefit_key, icon, title, description, is_active, sort_order)
             VALUES ('free_lifetime', ?, ?, ?, ?, ?, ?)"
        )->execute([$key, $icon, $title, $desc, $active, $order]);
        $newId = (int)$this->db->lastInsertId();
        $stmt = $this->db->prepare("SELECT * FROM membership_benefits WHERE id = ? LIMIT 1");
        $stmt->execute([$newId]);
        return $stmt->fetch() ?: [];
    }

    public function deleteBenefit(int $benefitId): void
    {
        $stmt = $this->db->prepare("DELETE FROM membership_benefits WHERE id = ?");
        $stmt->execute([$benefitId]);
        if ($stmt->rowCount() === 0) {
            throw new RuntimeException('Benefit not found.', 404);
        }
    }

    // ── Suggestions ─────────────────────────────────────────────────────────

    public function listSuggestions(string $status = '', string $search = ''): array
    {
        $where = ['1=1'];
        $binds = [];
        if ($status !== '') {
            $where[] = 'status = ?';
            $binds[] = $status;
        }
        if ($search !== '') {
            $term = '%' . trim($search) . '%';
            $where[] = '(customer_name LIKE ? OR phone_number LIKE ? OR message LIKE ? OR location LIKE ?)';
            array_push($binds, $term, $term, $term, $term);
        }
        $stmt = $this->db->prepare(
            "SELECT * FROM suggestions WHERE " . implode(' AND ', $where) . " ORDER BY created_at DESC"
        );
        $stmt->execute($binds);
        return $stmt->fetchAll();
    }

    public function updateSuggestionStatus(int $suggestionId, string $status): array
    {
        $this->db->prepare("UPDATE suggestions SET status = ? WHERE id = ?")->execute([$status, $suggestionId]);
        $stmt = $this->db->prepare("SELECT * FROM suggestions WHERE id = ? LIMIT 1");
        $stmt->execute([$suggestionId]);
        $row = $stmt->fetch();
        if (!$row) {
            throw new RuntimeException('Suggestion not found.', 404);
        }
        return $row;
    }

    // ── Site Banners ────────────────────────────────────────────────────────

    public function listBanners(): array
    {
        return $this->db->query("SELECT * FROM site_banners ORDER BY sort_order ASC, id ASC")->fetchAll();
    }

    public function saveBanner(array $data, ?int $bannerId = null): array
    {
        $placement = Helpers::sanitize((string)($data['placement'] ?? 'hero'));
        $badge     = Helpers::sanitize((string)($data['badge_text'] ?? ''));
        $title     = Helpers::sanitize((string)($data['title'] ?? ''));
        $subtitle  = Helpers::sanitize((string)($data['subtitle'] ?? ''));
        $ctaText   = Helpers::sanitize((string)($data['cta_text'] ?? ''));
        $ctaLink   = trim((string)($data['cta_link'] ?? ''));
        $imageUrl  = trim((string)($data['image_url'] ?? ''));
        $active    = isset($data['is_active']) ? (int)(bool)$data['is_active'] : 1;
        $order     = (int)($data['sort_order'] ?? 0);

        if ($bannerId) {
            $this->db->prepare(
                "UPDATE site_banners SET placement=?, badge_text=?, title=?, subtitle=?, cta_text=?, cta_link=?, image_url=?, is_active=?, sort_order=? WHERE id=?"
            )->execute([$placement, $badge, $title, $subtitle, $ctaText, $ctaLink, $imageUrl, $active, $order, $bannerId]);
            $stmt = $this->db->prepare("SELECT * FROM site_banners WHERE id = ? LIMIT 1");
            $stmt->execute([$bannerId]);
            return $stmt->fetch() ?: [];
        }

        $this->db->prepare(
            "INSERT INTO site_banners (placement, badge_text, title, subtitle, cta_text, cta_link, image_url, is_active, sort_order)
             VALUES (?,?,?,?,?,?,?,?,?)"
        )->execute([$placement, $badge, $title, $subtitle, $ctaText, $ctaLink, $imageUrl, $active, $order]);
        $newId = (int)$this->db->lastInsertId();
        $stmt = $this->db->prepare("SELECT * FROM site_banners WHERE id = ? LIMIT 1");
        $stmt->execute([$newId]);
        return $stmt->fetch() ?: [];
    }

    public function deleteBanner(int $bannerId): void
    {
        $sel = $this->db->prepare("SELECT image_url FROM site_banners WHERE id = ? LIMIT 1");
        $sel->execute([$bannerId]);
        $row = $sel->fetch();
        if (!$row) {
            throw new RuntimeException('Banner not found.', 404);
        }

        $stmt = $this->db->prepare("DELETE FROM site_banners WHERE id = ?");
        $stmt->execute([$bannerId]);
        if ($stmt->rowCount() === 0) {
            throw new RuntimeException('Banner not found.', 404);
        }

        $imageUrl = (string)($row['image_url'] ?? '');
        if (str_starts_with($imageUrl, 'assets/images/banners/banner-')) {
            $ref = $this->db->prepare("SELECT COUNT(*) FROM site_banners WHERE image_url = ?");
            $ref->execute([$imageUrl]);
            if ((int)$ref->fetchColumn() === 0) {
                $fullPath = dirname(__DIR__, 2) . '/frontend/' . $imageUrl;
                if (is_file($fullPath)) {
                    @unlink($fullPath);
                }
            }
        }
    }
}
