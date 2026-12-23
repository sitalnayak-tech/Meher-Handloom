<?php
/**
 * MEHER HANDLOOM — Payment Controller (Razorpay)
 *
 * To activate:
 * 1. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in config.php
 * 2. The frontend should load Razorpay checkout.js from https://checkout.razorpay.com/v1/checkout.js
 *
 * Flow:
 *   Frontend: POST /api/payments/create  → get razorpay_order_id
 *   User pays in Razorpay popup
 *   Frontend: POST /api/payments/verify  → server verifies HMAC signature
 *   On success: order status updated to 'confirmed', payment_status to 'paid'
 */

class PaymentController
{
    private PDO $db;

    public function __construct()
    {
        $this->db = Database::get();
    }

    // POST /api/payments/create  { order_number }
    public function create(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $body       = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('order_number', 'Order Number');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $orderNumber = strtoupper(trim($body['order_number']));

        $stmt = $this->db->prepare(
            "SELECT * FROM orders WHERE order_number = ? LIMIT 1"
        );
        $stmt->execute([$orderNumber]);
        $order = $stmt->fetch();

        if (!$order) {
            Response::notFound('Order not found.');
        }

        if ($order['customer_id'] !== null && (int)$order['customer_id'] !== $customerId) {
            Response::forbidden();
        }

        if ($order['payment_status'] === 'paid') {
            Response::error('This order has already been paid.', 409);
        }

        // Razorpay API call to create an order
        $razorpayOrderId = $this->createRazorpayOrder(
            Helpers::rupeesToPaisa((float)$order['total']),
            $orderNumber
        );

        if (!$razorpayOrderId) {
            Response::serverError(
                'Could not create payment order. Please add your Razorpay credentials in config.php.'
            );
        }

        // Record in payments table
        $this->db->prepare(
            "INSERT INTO payments (order_id, razorpay_order_id, amount, status)
             VALUES (?, ?, ?, 'created')
             ON DUPLICATE KEY UPDATE razorpay_order_id = VALUES(razorpay_order_id)"
        )->execute([$order['id'], $razorpayOrderId, $order['total']]);

        Response::success([
            'razorpay_order_id' => $razorpayOrderId,
            'amount_paisa'      => Helpers::rupeesToPaisa((float)$order['total']),
            'currency'          => RAZORPAY_CURRENCY,
            'razorpay_key_id'   => RAZORPAY_KEY_ID,
            'order_number'      => $orderNumber,
            'customer_name'     => $order['customer_name'],
            'customer_email'    => $order['customer_email'],
            'customer_phone'    => $order['customer_phone'],
        ], 'Payment order created.');
    }

    // POST /api/payments/verify  { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_number }
    public function verify(array $params): void
    {
        AuthMiddleware::require();
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('razorpay_order_id',  'Razorpay Order ID')
            ->required('razorpay_payment_id','Razorpay Payment ID')
            ->required('razorpay_signature', 'Razorpay Signature')
            ->required('order_number',       'Order Number');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $razorpayOrderId  = $body['razorpay_order_id'];
        $razorpayPaymentId= $body['razorpay_payment_id'];
        $razorpaySignature= $body['razorpay_signature'];
        $orderNumber      = strtoupper(trim($body['order_number']));

        // Verify HMAC SHA256 signature
        $expectedSig = hash_hmac(
            'sha256',
            $razorpayOrderId . '|' . $razorpayPaymentId,
            RAZORPAY_KEY_SECRET
        );

        if (!hash_equals($expectedSig, $razorpaySignature)) {
            Helpers::log(
                "Payment signature mismatch for order {$orderNumber}. Got: {$razorpaySignature}",
                'WARN'
            );
            Response::error('Payment verification failed. Invalid signature.', 400);
        }

        // Fetch order
        $stmt = $this->db->prepare(
            "SELECT o.*, p.id AS payment_row_id
             FROM orders o
             LEFT JOIN payments p ON p.order_id = o.id
             WHERE o.order_number = ? LIMIT 1"
        );
        $stmt->execute([$orderNumber]);
        $order = $stmt->fetch();

        if (!$order) {
            Response::notFound('Order not found.');
        }

        if ($order['customer_id'] !== null && (int)$order['customer_id'] !== $customerId) {
            Response::forbidden();
        }

        // Idempotency — don't double-process
        if ($order['payment_status'] === 'paid') {
            Response::success(['order_number' => $orderNumber], 'Payment already verified.');
        }

        $this->db->beginTransaction();
        try {
            // Update order
            $this->db->prepare(
                "UPDATE orders SET payment_status = 'paid', order_status = 'confirmed', updated_at = NOW()
                 WHERE order_number = ?"
            )->execute([$orderNumber]);

            // Update payment record
            $this->db->prepare(
                "UPDATE payments
                 SET razorpay_payment_id = ?, razorpay_signature = ?, status = 'captured', updated_at = NOW()
                 WHERE razorpay_order_id = ?"
            )->execute([$razorpayPaymentId, $razorpaySignature, $razorpayOrderId]);

            $this->db->commit();
        } catch (PDOException $e) {
            $this->db->rollBack();
            Helpers::log('Payment verify DB error: ' . $e->getMessage(), 'ERROR');
            Response::serverError('Payment recorded but status update failed. Contact support.');
        }

        Helpers::log("Payment verified for order {$orderNumber} | Razorpay: {$razorpayPaymentId}", 'INFO');

        Response::success([
            'order_number'       => $orderNumber,
            'razorpay_payment_id'=> $razorpayPaymentId,
        ], 'Payment verified successfully. Your order is confirmed!');
    }

    // ── Razorpay API ───────────────────────────────────────────

    private function createRazorpayOrder(int $amountPaisa, string $receipt): string|false
    {
        $keyId     = RAZORPAY_KEY_ID;
        $keySecret = RAZORPAY_KEY_SECRET;

        // If using placeholder credentials, return false
        if (str_contains($keyId, 'REPLACE') || str_contains($keySecret, 'REPLACE')) {
            Helpers::log('Razorpay credentials not configured.', 'WARN');
            return false;
        }

        $payload = json_encode([
            'amount'          => $amountPaisa,
            'currency'        => RAZORPAY_CURRENCY,
            'receipt'         => $receipt,
            'payment_capture' => 1,
        ]);

        $ch = curl_init('https://api.razorpay.com/v1/orders');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_USERPWD        => "{$keyId}:{$keySecret}",
            CURLOPT_TIMEOUT        => 15,
        ]);

        $response = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($httpCode !== 200) {
            Helpers::log("Razorpay order creation failed [{$httpCode}]: {$response}", 'ERROR');
            return false;
        }

        $data = json_decode($response, true);
        return $data['id'] ?? false;
    }
}
