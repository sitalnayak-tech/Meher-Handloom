<?php
class CouponController
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    // POST /api/coupons/validate  { code, subtotal }
    public function validate(array $params): void
    {
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('code',     'Coupon Code')
            ->required('subtotal', 'Subtotal')
            ->numeric('subtotal',  'Subtotal');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $code     = strtoupper(trim($body['code']));
        $subtotal = (float)$body['subtotal'];

        $stmt = $this->db->prepare(
            "SELECT * FROM coupons
             WHERE code = ? AND is_active = 1
               AND (valid_from IS NULL OR valid_from <= CURDATE())
               AND (valid_until IS NULL OR valid_until >= CURDATE())
               AND (max_uses IS NULL OR uses_count < max_uses)
             LIMIT 1"
        );
        $stmt->execute([$code]);
        $coupon = $stmt->fetch();

        if (!$coupon) {
            Response::error('Invalid or expired coupon code.', 404);
        }

        if ($subtotal < (float)$coupon['min_order']) {
            Response::error(
                "Minimum order of ₹" . number_format($coupon['min_order'], 0) . " required for this coupon.",
                400
            );
        }

        if ($coupon['type'] === 'percentage') {
            $discount = $subtotal * ($coupon['value'] / 100);
            if ($coupon['max_discount']) {
                $discount = min($discount, (float)$coupon['max_discount']);
            }
            $label = $coupon['value'] . '% off';
        } else {
            $discount = (float)$coupon['value'];
            $label    = '₹' . number_format($discount, 0) . ' off';
        }

        $discount = round($discount, 2);

        Response::success([
            'code'     => $coupon['code'],
            'type'     => $coupon['type'],
            'value'    => $coupon['value'],
            'discount' => $discount,
            'label'    => $label,
        ], "Coupon applied — {$label}!");
    }
}
