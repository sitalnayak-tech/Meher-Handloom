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

        if (!isset($_FILES['image'])) {
            Response::error('No image file was received.', 422);
        }

        $file = $_FILES['image'];
        if ($file['error'] !== UPLOAD_ERR_OK) {
            $errMap = [
                UPLOAD_ERR_INI_SIZE   => 'Image exceeds server upload size limit.',
                UPLOAD_ERR_FORM_SIZE  => 'Image exceeds form upload size limit.',
                UPLOAD_ERR_PARTIAL    => 'Image was only partially uploaded.',
                UPLOAD_ERR_NO_FILE    => 'Please select an image file to upload.',
                UPLOAD_ERR_NO_TMP_DIR => 'Server temporary upload folder is missing.',
                UPLOAD_ERR_CANT_WRITE => 'Server failed to write uploaded file to disk.',
                UPLOAD_ERR_EXTENSION  => 'Upload stopped by a PHP extension.',
            ];
            Response::error($errMap[$file['error']] ?? 'Invalid image upload.', 422);
        }

        if ((int)$file['size'] <= 0 || (int)$file['size'] > 5 * 1024 * 1024) {
            Response::error('Image size must be between 1 byte and 5 MB.', 422);
        }

        $finfo = new finfo(FILEINFO_MIME_TYPE);
        $mime  = (string)$finfo->file($file['tmp_name']);
        $allowed = [
            'image/jpeg' => 'jpg',
            'image/jpg'  => 'jpg',
            'image/png'  => 'png',
            'image/webp' => 'webp',
        ];
        if (!isset($allowed[$mime])) {
            Response::error('Only JPG, JPEG, PNG, and WEBP images are allowed.', 422);
        }

        $filename = 'prod-' . date('YmdHis') . '-' . bin2hex(random_bytes(4)) . '.' . $allowed[$mime];

        // Priority 1: Cloudinary object storage (persistent across Render restarts/redeploys)
        $cloudName = trim((string)(getenv('CLOUDINARY_CLOUD_NAME') ?: ''));
        $apiKey    = trim((string)(getenv('CLOUDINARY_API_KEY') ?: ''));
        $apiSecret = trim((string)(getenv('CLOUDINARY_API_SECRET') ?: ''));
        $preset    = trim((string)(getenv('CLOUDINARY_UPLOAD_PRESET') ?: ''));

        if ($cloudName !== '' && (($apiKey !== '' && $apiSecret !== '') || $preset !== '')) {
            $cloudUrl = $this->uploadToCloudinary($file['tmp_name'], $mime, $filename, $cloudName, $apiKey, $apiSecret, $preset);
            if ($cloudUrl !== null) {
                Response::created([
                    'image_url' => $cloudUrl,
                    'storage'   => 'cloudinary',
                ], 'Product image uploaded successfully.');
            }
            Response::serverError('Cloud image upload failed. Please try again.');
        }

        // Priority 2: Writable backend uploads directory (supports Render Persistent Disk at /var/www/html/backend/uploads)
        $customDir = trim((string)(getenv('PRODUCT_UPLOAD_DIR') ?: ''));
        $targetDir = $customDir !== ''
            ? rtrim($customDir, '/\\') . DIRECTORY_SEPARATOR
            : BASE_PATH . '/uploads/products/';

        if (!is_dir($targetDir) && !@mkdir($targetDir, 0755, true)) {
            Helpers::log('Product upload mkdir failed for target directory.', 'ERROR');
            Response::serverError('Upload storage directory could not be initialized.');
        }

        if (!is_writable($targetDir)) {
            Helpers::log('Product upload directory is not writable by web user.', 'ERROR');
            Response::serverError('Upload storage directory is not writable.');
        }

        $destPath = $targetDir . $filename;
        if (!move_uploaded_file($file['tmp_name'], $destPath)) {
            Helpers::log('move_uploaded_file failed for product image.', 'ERROR');
            Response::serverError('Failed to save uploaded product image.');
        }

        Response::created([
            'image_url' => 'backend/uploads/products/' . $filename,
            'storage'   => 'local',
        ], 'Product image uploaded successfully.');
    }

    private function uploadToCloudinary(
        string $tmpPath,
        string $mime,
        string $filename,
        string $cloudName,
        string $apiKey,
        string $apiSecret,
        string $preset
    ): ?string {
        if (!function_exists('curl_init')) {
            Helpers::log('cURL extension not available for Cloudinary upload.', 'ERROR');
            return null;
        }

        $endpoint = "https://api.cloudinary.com/v1_1/" . rawurlencode($cloudName) . "/image/upload";
        $publicId = pathinfo($filename, PATHINFO_FILENAME);
        $folder   = 'meher-handloom/products';

        $postFields = [
            'file'      => new CURLFile($tmpPath, $mime, $filename),
            'folder'    => $folder,
            'public_id' => $publicId,
        ];

        if ($apiKey !== '' && $apiSecret !== '') {
            $timestamp = time();
            $toSign = "folder={$folder}&public_id={$publicId}&timestamp={$timestamp}{$apiSecret}";
            $postFields['api_key']   = $apiKey;
            $postFields['timestamp'] = $timestamp;
            $postFields['signature'] = sha1($toSign);
        } else {
            $postFields['upload_preset'] = $preset;
        }

        $ch = curl_init($endpoint);
        curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
        curl_setopt($ch, CURLOPT_POST, true);
        curl_setopt($ch, CURLOPT_POSTFIELDS, $postFields);
        curl_setopt($ch, CURLOPT_TIMEOUT, 25);

        $raw  = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        $json = json_decode((string)$raw, true);
        if ($code >= 200 && $code < 300 && !empty($json['secure_url'])) {
            return (string)$json['secure_url'];
        }

        Helpers::log("Cloudinary upload failed with HTTP {$code}.", 'ERROR');
        return null;
    }
}
