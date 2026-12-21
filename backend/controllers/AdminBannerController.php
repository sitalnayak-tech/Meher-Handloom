<?php
/**
 * MEHER HANDLOOM — Admin Website Banners Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminBannerController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/banners
    public function index(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        Response::success(['banners' => $this->service->listBanners()]);
    }

    // POST /api/admin/banners
    public function store(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('title', 'Banner Title')
            ->required('image_url', 'Image URL');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $banner = $this->service->saveBanner($body, null);
        Response::created(['banner' => $banner], 'Banner created successfully.');
    }

    // PUT /api/admin/banners/{id}
    public function update(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $id   = (int)($params['id'] ?? 0);
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('title', 'Banner Title')
            ->required('image_url', 'Image URL');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $banner = $this->service->saveBanner($body, $id);
        Response::success(['banner' => $banner], 'Banner updated successfully.');
    }

    // DELETE /api/admin/banners/{id}
    public function destroy(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $id = (int)($params['id'] ?? 0);

        try {
            $this->service->deleteBanner($id);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(null, 'Banner deleted.');
    }

    // POST /api/admin/banners/upload-image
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

        $targetDir = dirname(__DIR__, 2) . '/frontend/assets/images/banners/';
        if (!is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $filename = 'banner-' . date('YmdHis') . '-' . bin2hex(random_bytes(3)) . '.' . $allowed[$mime];
        $destPath = $targetDir . $filename;

        if (!move_uploaded_file($file['tmp_name'], $destPath)) {
            Response::serverError('Failed to save uploaded banner image.');
        }

        Response::created([
            'image_url' => 'assets/images/banners/' . $filename,
        ], 'Banner image uploaded successfully.');
    }
}
