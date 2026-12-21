<?php
/**
 * MEHER HANDLOOM — Membership Controller
 * Thin HTTP layer delegating business rules to MembershipService.
 */

require_once BASE_PATH . '/services/MembershipService.php';

class MembershipController
{
    private MembershipService $service;

    public function __construct()
    {
        $this->service = new MembershipService(Database::get());
    }

    // GET /api/membership/plans (public)
    public function plans(array $params): void
    {
        Response::success([
            'plans' => array_values($this->service->getPlanCatalog()),
        ]);
    }

    // GET /api/membership/me (authenticated customer only)
    public function me(array $params): void
    {
        $customerId = AuthMiddleware::require();
        $membership = $this->service->getByCustomerId($customerId);

        Response::success([
            'is_member'  => $membership !== null && $membership['is_active'],
            'membership' => $membership,
            'benefits'   => $this->service->getConfiguredBenefits(),
        ]);
    }

    // POST /api/membership/join (authenticated customer only)
    public function join(array $params): void
    {
        $customerId = AuthMiddleware::require();
        RateLimitMiddleware::check('membership_join', 10, 600);

        $body = Helpers::requestBody();
        $dob  = $this->validateDateOfBirth((string)($body['date_of_birth'] ?? ''), false);

        try {
            $result = $this->service->enrollFreeLifetime($customerId, $dob);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 400);
        } catch (PDOException $e) {
            // Handle race-condition unique key violation gracefully
            if ((int)$e->getCode() === 23000) {
                $existing = $this->service->getByCustomerId($customerId);
                Response::error('You are already an active Meher Handloom member.', 409, [
                    'membership' => $existing,
                ]);
            }
            Helpers::log('Membership join DB error: ' . $e->getMessage(), 'ERROR');
            Response::serverError('Could not complete membership registration.');
        }

        if (!$result['created']) {
            Response::error('You are already an active Meher Handloom member.', 409, [
                'membership' => $result['membership'],
            ]);
        }

        Response::created(
            ['membership' => $result['membership']],
            'Welcome to Meher Handloom! Your Free Lifetime Membership is now active.'
        );
    }

    // PUT /api/membership/birthday (authenticated customer only)
    public function updateBirthday(array $params): void
    {
        $customerId = AuthMiddleware::require();
        RateLimitMiddleware::check('membership_birthday', 15, 600);

        $body = Helpers::requestBody();
        $dob  = $this->validateDateOfBirth((string)($body['date_of_birth'] ?? ''), true);

        try {
            $updated = $this->service->updateBirthday($customerId, (string)$dob);
        } catch (RuntimeException $e) {
            Response::error($e->getMessage(), $e->getCode() ?: 400);
        } catch (PDOException $e) {
            Helpers::log('Membership birthday update error: ' . $e->getMessage(), 'ERROR');
            Response::serverError('Could not update birthday.');
        }

        Response::success(['membership' => $updated], 'Birthday updated successfully.');
    }

    private function validateDateOfBirth(string $rawDob, bool $required): ?string
    {
        $dob = trim($rawDob);
        if ($dob === '') {
            if ($required) {
                Response::error('Date of birth is required.', 422, [
                    'date_of_birth' => ['Please select your date of birth.'],
                ]);
            }
            return null;
        }

        $parsed = DateTime::createFromFormat('Y-m-d', $dob);
        if (!$parsed || $parsed->format('Y-m-d') !== $dob || $parsed > new DateTime('today')) {
            Response::error('Please provide a valid past date of birth (YYYY-MM-DD).', 422, [
                'date_of_birth' => ['Date of birth must be a valid past date (YYYY-MM-DD).'],
            ]);
        }

        return $dob;
    }
}
