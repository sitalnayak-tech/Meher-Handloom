<?php
/**
 * MEHER HANDLOOM — Membership Service
 * Encapsulates membership plans, benefits, unique ID generation, and enrollment rules.
 */

class MembershipService
{
    public const DEFAULT_PLAN_CODE = 'free_lifetime';
    public const DEFAULT_PLAN_NAME = 'Free Lifetime Membership';

    private PDO $db;

    public function __construct(PDO $db)
    {
        $this->db = $db;
    }

    /**
     * Configured plan catalog (extensible for future paid tiers).
     */
    public function getPlanCatalog(): array
    {
        return [
            self::DEFAULT_PLAN_CODE => [
                'plan_code'   => self::DEFAULT_PLAN_CODE,
                'plan_name'   => self::DEFAULT_PLAN_NAME,
                'price'       => 0.0,
                'billing'     => 'Lifetime (Free)',
                'description' => 'Complimentary lifetime privilege pass for lovers of authentic Odisha handloom.',
                'benefits'    => $this->getConfiguredBenefits(self::DEFAULT_PLAN_CODE),
            ],
        ];
    }

    /**
     * Approved, configured membership benefits (no unapproved automatic discounts).
     */
    public function getConfiguredBenefits(string $planCode = self::DEFAULT_PLAN_CODE): array
    {
        try {
            $stmt = $this->db->prepare(
                "SELECT benefit_key AS `key`, icon, title, description
                 FROM membership_benefits
                 WHERE plan_code = ? AND is_active = 1
                 ORDER BY sort_order ASC, id ASC"
            );
            $stmt->execute([$planCode]);
            $rows = $stmt->fetchAll();
            if (!empty($rows)) {
                return $rows;
            }
        } catch (Throwable $e) {
            // Fall through to default catalog if table not present
        }

        return [
            [
                'key'         => 'member_offers',
                'icon'        => 'bi-tag',
                'title'       => 'Exclusive Member-Only Offers',
                'description' => 'Access curated seasonal privileges and approved member-only promotions.',
            ],
            [
                'key'         => 'birthday_benefits',
                'icon'        => 'bi-gift',
                'title'       => 'Special Birthday Benefits',
                'description' => 'Celebrate your special month with an exclusive Meher Handloom birthday privilege.',
            ],
            [
                'key'         => 'early_access',
                'icon'        => 'bi-stars',
                'title'       => 'Early Access to New Sambalpuri Collections',
                'description' => 'Preview and shop limited-batch Pasapali, Bomkai, and Bapta weaves before public release.',
            ],
            [
                'key'         => 'festive_promotions',
                'icon'        => 'bi-sparkles',
                'title'       => 'Exclusive Festive Promotions',
                'description' => 'Priority invitations to Nuakhai, Durga Puja, Diwali, and wedding trousseau showcases.',
            ],
        ];
    }

    /**
     * Fetch a customer's membership record (or null if not a member).
     */
    public function getByCustomerId(int $customerId): ?array
    {
        $stmt = $this->db->prepare(
            "SELECT m.id, m.customer_id, m.membership_code, m.plan_code, m.plan_name,
                    m.status, m.date_of_birth, m.joined_at, m.expires_at,
                    c.name AS customer_name, c.email AS customer_email
             FROM customer_memberships m
             INNER JOIN customers c ON c.id = m.customer_id
             WHERE m.customer_id = ?
             LIMIT 1"
        );
        $stmt->execute([$customerId]);
        $row = $stmt->fetch();

        if (!$row) {
            return null;
        }

        $row['is_active'] = ($row['status'] === 'active');
        $row['benefits']  = $this->getConfiguredBenefits($row['plan_code']);

        return $row;
    }

    /**
     * Enroll a logged-in customer into the Free Lifetime Membership.
     * Prevents duplicate registrations cleanly.
     *
     * @return array{created: bool, membership: array}
     */
    public function enrollFreeLifetime(int $customerId, ?string $dateOfBirth = null): array
    {
        $existing = $this->getByCustomerId($customerId);
        if ($existing) {
            return [
                'created'    => false,
                'membership' => $existing,
            ];
        }

        // Verify customer exists and is active
        $custStmt = $this->db->prepare(
            "SELECT id, is_active FROM customers WHERE id = ? LIMIT 1"
        );
        $custStmt->execute([$customerId]);
        $customer = $custStmt->fetch();

        if (!$customer || !(int)$customer['is_active']) {
            throw new RuntimeException('Customer account not found or inactive.', 404);
        }

        $membershipCode = $this->generateUniqueMembershipCode();

        $insertStmt = $this->db->prepare(
            "INSERT INTO customer_memberships
                (customer_id, membership_code, plan_code, plan_name, status, date_of_birth)
             VALUES (?, ?, ?, ?, 'active', ?)"
        );
        $insertStmt->execute([
            $customerId,
            $membershipCode,
            self::DEFAULT_PLAN_CODE,
            self::DEFAULT_PLAN_NAME,
            $dateOfBirth ?: null,
        ]);

        $created = $this->getByCustomerId($customerId);
        if (!$created) {
            throw new RuntimeException('Unable to retrieve created membership.', 500);
        }

        return [
            'created'    => true,
            'membership' => $created,
        ];
    }

    /**
     * Update only the customer's saved date of birth without altering
     * membership_code, plan, status, or joined_at.
     */
    public function updateBirthday(int $customerId, string $dateOfBirth): array
    {
        $existing = $this->getByCustomerId($customerId);
        if (!$existing) {
            throw new RuntimeException('Membership record not found. Please join membership first.', 404);
        }

        $stmt = $this->db->prepare(
            "UPDATE customer_memberships
             SET date_of_birth = ?
             WHERE customer_id = ?"
        );
        $stmt->execute([$dateOfBirth, $customerId]);

        $updated = $this->getByCustomerId($customerId);
        if (!$updated) {
            throw new RuntimeException('Unable to retrieve updated membership.', 500);
        }

        return $updated;
    }

    /**
     * Generate a unique Membership ID (e.g., MHM-2026-4A9F2C) checked against the DB.
     */
    private function generateUniqueMembershipCode(): string
    {
        $year = date('Y');
        for ($attempt = 0; $attempt < 8; $attempt++) {
            $suffix = strtoupper(bin2hex(random_bytes(3)));
            $code   = "MHM-{$year}-{$suffix}";

            $check = $this->db->prepare(
                "SELECT id FROM customer_memberships WHERE membership_code = ? LIMIT 1"
            );
            $check->execute([$code]);
            if (!$check->fetch()) {
                return $code;
            }
        }

        return 'MHM-' . $year . '-' . strtoupper(substr(bin2hex(random_bytes(4)), 0, 8));
    }
}
