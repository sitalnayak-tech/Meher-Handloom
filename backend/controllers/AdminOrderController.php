<?php
/**
 * MEHER HANDLOOM — Admin Order Management Controller
 */

require_once BASE_PATH . '/services/AdminService.php';

class AdminOrderController
{
    private AdminService $service;

    public function __construct()
    {
        $this->service = new AdminService(Database::get());
    }

    // GET /api/admin/orders
    public function index(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        Response::success(['orders' => $this->service->listOrders($_GET)]);
    }

    // GET /api/admin/orders/{id}
    public function show(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $orderId = (int)($params['id'] ?? 0);

        try {
            $order = $this->service->getOrderDetails($orderId);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(['order' => $order]);
    }

    // PUT /api/admin/orders/{id}
    public function updateStatus(array $params): void
    {
        AdminAuthMiddleware::require(['super_admin', 'manager', 'support']);
        $orderId = (int)($params['id'] ?? 0);
        $body    = Helpers::requestBody();

        $allowedOrderStatuses   = ['placed', 'confirmed', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'];
        $allowedPaymentStatuses = ['pending', 'paid', 'failed', 'refunded', 'cod_pending'];

        if (!empty($body['order_status']) && !in_array($body['order_status'], $allowedOrderStatuses, true)) {
            Response::error('Invalid order status.', 422);
        }
        if (!empty($body['payment_status']) && !in_array($body['payment_status'], $allowedPaymentStatuses, true)) {
            Response::error('Invalid payment status.', 422);
        }

        try {
            $order = $this->service->updateOrder($orderId, $body);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 404);
        }

        Response::success(['order' => $order], 'Order updated successfully.');
    }
}
