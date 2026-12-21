<?php
/**
 * MEHER HANDLOOM — Admin Dashboard Overview Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminDashboardController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/dashboard
    public function overview(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $period = strtolower(trim((string)($_GET['period'] ?? 'daily')));
        $range  = strtolower(trim((string)($_GET['range']  ?? 'all')));
        Response::success($this->service->getDashboardOverview($period, $range));
    }
}
