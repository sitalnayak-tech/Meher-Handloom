<?php
class ProductController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // GET /api/products
    // Query params: category, search, fabric, color, min_price, max_price,
    //               availability, sort, page, per_page
    public function index(array $params): void
    {
        $q          = $_GET;
        $page       = max(1, (int)($q['page']     ?? 1));
        $perPage    = min(48, max(4, (int)($q['per_page'] ?? 12)));
        $offset     = ($page - 1) * $perPage;

        $where  = ['p.is_active = 1'];
        $binds  = [];

        // Category filter
        if (!empty($q['category'])) {
            $where[] = 'c.slug = ?';
            $binds[] = $q['category'];
        }

        // Search
        if (!empty($q['search'])) {
            $term    = '%' . $q['search'] . '%';
            $where[] = '(p.name LIKE ? OR p.description LIKE ? OR p.fabric LIKE ? OR p.color LIKE ?)';
            $binds   = array_merge($binds, [$term, $term, $term, $term]);
        }

        // Fabric
        if (!empty($q['fabric'])) {
            $where[] = 'p.fabric LIKE ?';
            $binds[] = '%' . $q['fabric'] . '%';
        }

        // Colour
        if (!empty($q['color'])) {
            $where[] = 'p.color LIKE ?';
            $binds[] = '%' . $q['color'] . '%';
        }

        // Price range
        if (isset($q['min_price']) && is_numeric($q['min_price'])) {
            $where[] = 'p.price >= ?';
            $binds[] = (float)$q['min_price'];
        }
        if (isset($q['max_price']) && is_numeric($q['max_price'])) {
            $where[] = 'p.price <= ?';
            $binds[] = (float)$q['max_price'];
        }

        // Availability
        if (($q['availability'] ?? '') === 'inStock') {
            $where[] = 'p.stock_qty > 0';
        }

        $whereSQL = 'WHERE ' . implode(' AND ', $where);

        // Sort
        $sortMap = [
            'popular'    => 'p.sold_count DESC, p.is_bestseller DESC',
            'newest'     => 'p.created_at DESC',
            'price-asc'  => 'p.price ASC',
            'price-desc' => 'p.price DESC',
            'rating'     => 'p.avg_rating DESC, p.review_count DESC',
        ];
        $sort = $sortMap[$q['sort'] ?? 'popular'] ?? $sortMap['popular'];

        // Count total
        $countSQL = "SELECT COUNT(p.id)
                     FROM products p
                     INNER JOIN categories c ON c.id = p.category_id
                     {$whereSQL}";
        $countStmt = $this->db->prepare($countSQL);
        $countStmt->execute($binds);
        $total = (int)$countStmt->fetchColumn();

        // Fetch products
        $sql = "SELECT p.*,
                       c.name AS category_name,
                       c.slug AS category_slug,
                       pi.image_url AS primary_image
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
                {$whereSQL}
                ORDER BY {$sort}
                LIMIT {$perPage} OFFSET {$offset}";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($binds);
        $products = $stmt->fetchAll();

        Response::success([
            'products'   => $products,
            'pagination' => [
                'total'    => $total,
                'page'     => $page,
                'per_page' => $perPage,
                'pages'    => ceil($total / $perPage),
            ],
        ]);
    }

    // GET /api/products/{slug}
    public function show(array $params): void
    {
        $slug = $params['slug'] ?? '';

        $stmt = $this->db->prepare(
            "SELECT p.*,
                    c.name AS category_name,
                    c.slug AS category_slug
             FROM products p
             INNER JOIN categories c ON c.id = p.category_id
             WHERE p.slug = ? AND p.is_active = 1 LIMIT 1"
        );
        $stmt->execute([$slug]);
        $product = $stmt->fetch();

        if (!$product) {
            Response::notFound("Product not found.");
        }

        // Images
        $imgStmt = $this->db->prepare(
            "SELECT * FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, is_primary DESC"
        );
        $imgStmt->execute([$product['id']]);
        $product['images'] = $imgStmt->fetchAll();

        Response::success(['product' => $product]);
    }

    // GET /api/products/featured
    public function featured(array $params): void
    {
        $this->fetchList("p.is_featured = 1", [], 8, 'p.sold_count DESC');
    }

    // GET /api/products/new-arrivals
    public function newArrivals(array $params): void
    {
        $this->fetchList(
            "p.is_new_arrival = 1 AND c.slug IN ('sambalpuri-sarees', 'dress-sets')",
            [],
            8,
            'p.created_at DESC'
        );
    }

    // GET /api/products/best-sellers
    public function bestSellers(array $params): void
    {
        $this->fetchList(
            "p.is_bestseller = 1 AND c.slug IN ('sambalpuri-sarees', 'dress-sets')",
            [],
            8,
            'p.sold_count DESC'
        );
    }

    // ── Helper ─────────────────────────────────────────────────

    private function fetchList(string $extraWhere, array $binds, int $limit, string $sort): void
    {
        $sql = "SELECT p.*,
                       c.name AS category_name,
                       c.slug AS category_slug,
                       pi.image_url AS primary_image
                FROM products p
                INNER JOIN categories c ON c.id = p.category_id
                LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = 1
                WHERE p.is_active = 1 AND {$extraWhere}
                ORDER BY {$sort}
                LIMIT {$limit}";

        $stmt = $this->db->prepare($sql);
        $stmt->execute($binds);
        Response::success(['products' => $stmt->fetchAll()]);
    }
}
