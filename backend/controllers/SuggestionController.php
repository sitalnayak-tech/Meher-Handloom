<?php
/**
 * MEHER HANDLOOM — Suggestion Box Controller
 *
 * POST /api/suggestions
 * Accepts: customer_name, location, phone_number, message, image (optional file)
 * Validates all required fields and optional image (JPG/PNG/WEBP, max 5MB).
 * Saves suggestion to DB; stores image under backend/uploads/suggestions/
 */

class SuggestionController
{
    private PDO $db;

    // Permitted locations (must match DB ENUM exactly)
    private const ALLOWED_LOCATIONS = [
        'Baleswar',
        'Baripada',
        'Anugul',
        'Keonjhar',
        'Bargad',
        'Bhubaneswar (Ruchika Market)',
    ];

    private const ALLOWED_MIME = [
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
    ];

    private const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

    public function __construct()
    {
        $this->db = Database::get();
    }

    // POST /api/suggestions
    public function store(array $params): void
    {
        RateLimitMiddleware::check('suggestions', 5, 600); // 5 per 10 min per IP

        // --- Validate text fields ----------------------------------------
        $v = Validator::make($_POST)
            ->required('customer_name', 'Full Name')
            ->minLength('customer_name', 2,   'Full Name')
            ->maxLength('customer_name', 150,  'Full Name')
            ->required('location',      'Location')
            ->in('location', self::ALLOWED_LOCATIONS, 'Location')
            ->required('phone_number',  'Phone Number')
            ->phone('phone_number',     'Phone Number')
            ->required('message',       'Message')
            ->minLength('message', 10,  'Message')
            ->maxLength('message', 2000,'Message');

        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        // --- Handle optional image upload --------------------------------
        $imagePath     = null;
        $imageOriginal = null;

        if (isset($_FILES['image']) && $_FILES['image']['error'] !== UPLOAD_ERR_NO_FILE) {
            $file       = $_FILES['image'];
            $uploadResult = $this->handleImageUpload($file);

            if (!$uploadResult['success']) {
                Response::error($uploadResult['message'], 422, ['image' => [$uploadResult['message']]]);
            }

            $imagePath     = $uploadResult['path'];
            $imageOriginal = $uploadResult['original'];
        }

        // --- Persist to database -----------------------------------------
        try {
            $this->db->prepare(
                "INSERT INTO suggestions
                    (customer_name, location, phone_number, message, image_path, image_original, ip_address)
                 VALUES (?, ?, ?, ?, ?, ?, ?)"
            )->execute([
                Helpers::sanitize($_POST['customer_name']),
                $_POST['location'],
                preg_replace('/\s+/', '', $_POST['phone_number']),
                Helpers::sanitize($_POST['message']),
                $imagePath,
                $imageOriginal,
                Helpers::clientIp(),
            ]);
        } catch (PDOException $e) {
            Helpers::log('Suggestion save error: ' . $e->getMessage(), 'ERROR');
            // If upload happened but DB failed, clean up the file
            if ($imagePath) {
                $fullPath = BASE_PATH . '/uploads/suggestions/' . basename($imagePath);
                if (file_exists($fullPath)) @unlink($fullPath);
            }
            Response::serverError('Could not save your suggestion. Please try again.');
        }

        Response::created(null, 'Thank you! Your suggestion has been submitted successfully. We appreciate your feedback!');
    }

    // ── Image Upload Handler ───────────────────────────────────

    private function handleImageUpload(array $file): array
    {
        // 1. Check for upload errors
        if ($file['error'] !== UPLOAD_ERR_OK) {
            $errMap = [
                UPLOAD_ERR_INI_SIZE   => 'File exceeds server upload limit.',
                UPLOAD_ERR_FORM_SIZE  => 'File exceeds form upload limit.',
                UPLOAD_ERR_PARTIAL    => 'File was only partially uploaded.',
                UPLOAD_ERR_CANT_WRITE => 'Could not write file to disk.',
                UPLOAD_ERR_EXTENSION  => 'Upload blocked by server extension.',
            ];
            return ['success' => false, 'message' => $errMap[$file['error']] ?? 'Upload error.'];
        }

        // 2. File size
        if ($file['size'] > self::MAX_SIZE_BYTES) {
            return ['success' => false, 'message' => 'Image must not exceed 5 MB.'];
        }

        // 3. Validate REAL MIME type using fileinfo (not extension or $_FILES['type'])
        if (!function_exists('finfo_open')) {
            return ['success' => false, 'message' => 'Server cannot validate file type. Contact support.'];
        }
        $finfo    = finfo_open(FILEINFO_MIME_TYPE);
        $realMime = finfo_file($finfo, $file['tmp_name']);
        finfo_close($finfo);

        if (!in_array($realMime, self::ALLOWED_MIME, true)) {
            return ['success' => false, 'message' => 'Only JPG, JPEG, PNG, and WEBP images are allowed.'];
        }

        // 4. Generate a safe filename — never trust original
        $ext      = $this->mimeToExt($realMime);
        $safeName = Helpers::uuid() . '.' . $ext;

        // 5. Ensure upload directory exists
        $uploadDir = BASE_PATH . '/uploads/suggestions/';
        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        // 6. Protect directory from direct PHP execution
        $htaccess = $uploadDir . '.htaccess';
        if (!file_exists($htaccess)) {
            file_put_contents($htaccess, "Options -Indexes\n<FilesMatch \"\\.php$\">\nDeny from all\n</FilesMatch>\n");
        }

        // 7. Move uploaded file
        $destination = $uploadDir . $safeName;
        if (!move_uploaded_file($file['tmp_name'], $destination)) {
            Helpers::log("Failed to move uploaded file to {$destination}", 'ERROR');
            return ['success' => false, 'message' => 'Could not save the uploaded image. Please try again.'];
        }

        // Store relative path for portability
        $relativePath = 'suggestions/' . $safeName;

        return [
            'success'  => true,
            'path'     => $relativePath,
            'original' => basename($file['name']),
            'message'  => 'Image uploaded successfully.',
        ];
    }

    private function mimeToExt(string $mime): string
    {
        return match($mime) {
            'image/jpeg', 'image/jpg' => 'jpg',
            'image/png'               => 'png',
            'image/webp'              => 'webp',
            default                   => 'jpg',
        };
    }
}
