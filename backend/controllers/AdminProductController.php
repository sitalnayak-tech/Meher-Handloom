<?php
/**
 * MEHER HANDLOOM — Admin Product & Category Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminProductController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/products
    public function index(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $products = $this->service->listProducts($_GET);
        Response::success(['products' => $products]);
    }

    // GET /api/admin/categories
    public function categories(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        Response::success(['categories' => $this->service->listCategories()]);
    }

    // POST /api/admin/products
    public function store(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('name', 'Product Name')
            ->required('category_id', 'Category')
            ->required('price', 'Price')
            ->numeric('price', 'Price');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        if ((float)$body['price'] <= 0) {
            Response::error('Price must be greater than 0.', 422);
        }

        try {
            $product = $this->service->saveProduct($body, null);
        } catch (Throwable $e) {
            Response::error($e->getMessage(), 400);
        }

        Response::created(['product' => $product], 'Product created successfully.');
    }

    // PUT /api/admin/products/{id}
    public function update(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $productId = (int)($params['id'] ?? 0);
        $body      = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('name', 'Product Name')
            ->required('category_id', 'Category')
            ->required('price', 'Price')
            ->numeric('price', 'Price');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        try {
            $product = $this->service->saveProduct($body, $productId);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(['product' => $product], 'Product updated successfully.');
    }

    // DELETE /api/admin/products/{id}
    public function destroy(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $productId = (int)($params['id'] ?? 0);

        try {
            $this->service->deleteProduct($productId);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(null, 'Product deleted successfully.');
    }

    // POST /api/admin/products/upload-image
    public function uploadImage(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);

        if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
            Response::error('Please select a valid image file to upload.', 422);
        }

        $file = $_FILES['image'];
        if ($file['size'] > 5 * 1024 * 1024) {
            Response::error('Image size must not exceed 5 MB.', 422);
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime  = $finfo->file($file['tmp_name']);
        $allowed = [
            'image/jpeg' => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];
        if (!isset($allowed[$mime])) {
            Response::error('Only JPG, PNG, and WEBP images are allowed.', 422);
        }

        $targetDir = dirname(__DIR__, 2) . '/frontend/assets/images/products/';
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $filename = 'prod-' . date('YmdHis') . '-' . bin2hex(random_bytes(3)) . '.' . $allowed[$mime];
        $destPath = $targetDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $destPath)) {
            Response::serverError('Failed to save uploaded product image.');
        }

        Response::created([
            'image_url' => 'assets/images/products/' . $filename,
        ], 'Product image uploaded successfully.');
    }
}
