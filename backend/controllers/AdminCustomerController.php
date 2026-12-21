<?php
/**
 * MEHER HANDLOOM — Admin Customer Management Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminCustomerController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/customers
    public function index(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $search = (string)($_GET['search'] ?? '');
        Response::success(['customers' => $this->service->listCustomers($search)]);
    }

    // GET /api/admin/customers/{id}
    public function show(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $customerId = (int)($params['id'] ?? 0);

        try {
            $details = $this->service->getCustomerDetails($customerId);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success($details);
    }

    // PUT /api/admin/customers/{id}/status
    public function toggleStatus(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $customerId = (int)($params['id'] ?? 0);
        $body       = Helpers::requestBody();
        $isActive   = isset($body['is_active']) ? (int)(bool)$body['is_active'] : 1;

        try {
            $res = $this->service->setCustomerStatus($customerId, $isActive);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success($res, 'Customer account status updated.');
    }

    // PUT /api/admin/customers/{id}
    public function update(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $customerId = (int)($params['id'] ?? 0);
        $body       = Helpers::requestBody();

        try {
            $res = $this->service->updateCustomer($customerId, $body);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 400);
        }

        Response::success($res, 'Customer details updated.');
    }
}
