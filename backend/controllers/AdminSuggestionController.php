<?php
/**
 * MEHER HANDLOOM — Admin Suggestion Management Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminSuggestionController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/suggestions
    public function index(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $status = (string)($_GET['status'] ?? '');
        $search = (string)($_GET['search'] ?? '');
        Response::success(['suggestions' => $this->service->listSuggestions($status, $search)]);
    }

    // PUT /api/admin/suggestions/{id}/status
    public function updateStatus(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $id     = (int)($params['id'] ?? 0);
        $body   = Helpers::requestBody();
        $status = (string)($body['status'] ?? '');

        if (!in_array($status, ['new', 'reviewed', 'actioned'], true)) {
            Response::error('Invalid suggestion status.', 422);
        }

        try {
            $updated = $this->service->updateSuggestionStatus($id, $status);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(['suggestion' => $updated], 'Suggestion status updated.');
    }
}
