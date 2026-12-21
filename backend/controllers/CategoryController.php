<?php
class CategoryController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // GET /api/categories
    public function index(array $params): void
    {
        $stmt = $this->db->query(
            "SELECT c.*,
                    COUNT(p.id) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
             WHERE c.is_active = 1 AND c.parent_id IS NULL
             GROUP BY c.id
             ORDER BY c.sort_order ASC, c.name ASC"
        );
        $categories = $stmt->fetchAll();

        Response::success(['categories' => $categories]);
    }

    // GET /api/categories/{slug}
    public function show(array $params): void
    {
        $slug = $params['slug'] ?? '';

        $stmt = $this->db->prepare(
            "SELECT c.*,
                    COUNT(p.id) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1
             WHERE c.slug = ? AND c.is_active = 1
             GROUP BY c.id LIMIT 1"
        );
        $stmt->execute([$slug]);
        $category = $stmt->fetch();

        if (!$category) {
            Response::notFound("Category '{$slug}' not found.");
        }

        Response::success(['category' => $category]);
    }
}
