<?php
class PincodeController
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    // POST /api/pincode/check  { pincode }
    public function check(array $params): void
    {
        $body = Helpers::requestBody();

        $v = Validator::make($body)
            ->required('pincode', 'PIN Code')
            ->pincode('pincode',  'PIN Code');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        $pincode = trim($body['pincode']);

        $stmt = $this->db->prepare(
            "SELECT * FROM pincode_zones WHERE pincode = ? LIMIT 1"
        );
        $stmt->execute([$pincode]);
        $zone = $stmt->fetch();

        if (!$zone) {
            // Unknown pincode — provide a generic delivery estimate
            Response::success([
                'pincode'       => $pincode,
                'serviceable'   => true,
                'city'          => '',
                'state'         => '',
                'delivery_days' => 7,
                'message'       => 'Delivery available in approximately 7–10 business days.',
            ]);
        }

        if (!$zone['is_serviceable']) {
            Response::success([
                'pincode'     => $pincode,
                'serviceable' => false,
                'message'     => 'Sorry, delivery is not available at this PIN code currently.',
            ]);
        }

        $days = (int)$zone['delivery_days'];
        $msg  = $days <= 3
            ? "Delivery in {$days}–" . ($days + 1) . " business days. Free shipping on orders above ₹999!"
            : "Delivery in {$days}–" . ($days + 2) . " business days.";

        Response::success([
            'pincode'       => $pincode,
            'serviceable'   => true,
            'city'          => $zone['city'],
            'state'         => $zone['state'],
            'delivery_days' => $days,
            'message'       => $msg,
        ]);
    }
}
