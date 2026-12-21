<?php
class AddressController
{
    private PDO $db;
    public function __construct() { $this->db = Database::get(); }

    // GET /api/addresses
    public function index(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $stmt = $this->db->prepare(
            "SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id ASC"
        );
        $stmt->execute([$customerId]);
        Response::success(['addresses' => $stmt->fetchAll()]);
    }

    // POST /api/addresses
    public function store(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $body = Helpers::requestBody();
        $v = Validator::make($body)
            ->required('name',     'Name')
            ->required('phone',    'Phone')
            ->phone('phone',       'Phone')
            ->required('address1', 'Address Line 1')
            ->required('city',     'City')
            ->required('state',    'State')
            ->required('pincode',  'PIN Code')
            ->pincode('pincode',   'PIN Code');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        if (!empty($body['is_default'])) {
            $this->db->prepare(
                "UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?"
            )->execute([$customerId]);
        }

        $this->db->prepare(
            "INSERT INTO customer_addresses (customer_id, label, name, phone, address1, address2, city, state, pincode, is_default)
             VALUES (?,?,?,?,?,?,?,?,?,?)"
        )->execute([
            $customerId,
            Helpers::sanitize($body['label']    ?? 'Home'),
            Helpers::sanitize($body['name']),
            preg_replace('/\s+/', '', $body['phone']),
            Helpers::sanitize($body['address1']),
            Helpers::sanitize($body['address2'] ?? ''),
            Helpers::sanitize($body['city']),
            Helpers::sanitize($body['state']),
            Helpers::sanitize($body['pincode']),
            !empty($body['is_default']) ? 1 : 0,
        ]);

        Response::created(null, 'Address saved successfully.');
    }

    // PUT /api/addresses/{id}
    public function update(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $addressId  = (int)($params['id'] ?? 0);
        $body = Helpers::requestBody();

        $stmt = $this->db->prepare(
            "SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ? LIMIT 1"
        );
        $stmt->execute([$addressId, $customerId]);
        if (!$stmt->fetch()) Response::notFound('Address not found.');

        $v = Validator::make($body)
            ->required('name',     'Name')
            ->required('phone',    'Phone')
            ->phone('phone',       'Phone')
            ->required('address1', 'Address Line 1')
            ->required('city',     'City')
            ->required('state',    'State')
            ->required('pincode',  'PIN Code')
            ->pincode('pincode',   'PIN Code');
        if ($v->fails()) {
            Response::error('Validation failed.', 422, $v->errors());
        }

        if (!empty($body['is_default'])) {
            $this->db->prepare(
                "UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?"
            )->execute([$customerId]);
        }

        $this->db->prepare(
            "UPDATE customer_addresses SET label=?,name=?,phone=?,address1=?,address2=?,city=?,state=?,pincode=?,is_default=?,updated_at=NOW()
             WHERE id=? AND customer_id=?"
        )->execute([
            Helpers::sanitize($body['label']    ?? 'Home'),
            Helpers::sanitize($body['name']),
            preg_replace('/\s+/', '', $body['phone']),
            Helpers::sanitize($body['address1']),
            Helpers::sanitize($body['address2'] ?? ''),
            Helpers::sanitize($body['city']),
            Helpers::sanitize($body['state']),
            Helpers::sanitize($body['pincode']),
            !empty($body['is_default']) ? 1 : 0,
            $addressId, $customerId,
        ]);

        Response::success(null, 'Address updated.');
    }

    // DELETE /api/addresses/{id}
    public function destroy(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $addressId  = (int)($params['id'] ?? 0);

        $stmt = $this->db->prepare(
            "DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?"
        );
        $stmt->execute([$addressId, $customerId]);

        if ($stmt->rowCount() === 0) Response::notFound('Address not found.');
        Response::success(null, 'Address deleted.');
    }
}
