<?php
/**
 * MEHER HANDLOOM — Admin Membership & Benefits Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminMembershipController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/memberships
    public function index(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $search = (string)($_GET['search'] ?? '');
        $status = (string)($_GET['status'] ?? '');
        Response::success([
            'memberships' => $this->service->listMemberships($search, $status),
        ]);
    }

    // PUT /api/admin/memberships/{id}/status
    public function toggleStatus(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $id     = (int)($params['id'] ?? 0);
        $body   = Helpers::requestBody();
        $status = (string)($body['status'] ?? '');

        if (!in_array($status, ['active', 'inactive', 'expired', 'cancelled'], true)) {
            Response::error('Invalid membership status.', 422);
        }

        try {
            $updated = $this->service->updateMembershipStatus($id, $status);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(['membership' => $updated], 'Membership status updated.');
    }

    // GET /api/admin/membership-benefits
    public function benefits(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        Response::success(['benefits' => $this->service->listBenefits()]);
    }

    // POST /api/admin/membership-benefits
    public function storeBenefit(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('title', 'Benefit Title')
            ->required('description', 'Description');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $benefit = $this->service->saveBenefit($body, null);
        Response::created(['benefit' => $benefit], 'Membership benefit added.');
    }

    // PUT /api/admin/membership-benefits/{id}
    public function updateBenefit(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $id   = (int)($params['id'] ?? 0);
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('title', 'Benefit Title')
            ->required('description', 'Description');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $benefit = $this->service->saveBenefit($body, $id);
        Response::success(['benefit' => $benefit], 'Membership benefit updated.');
    }

    // DELETE /api/admin/membership-benefits/{id}
    public function deleteBenefit(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager']);
        $id = (int)($params['id'] ?? 0);

        try {
            $this->service->deleteBenefit($id);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(null, 'Membership benefit deleted.');
    }
}
