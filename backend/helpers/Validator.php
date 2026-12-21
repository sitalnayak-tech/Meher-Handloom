<?php
/**
 * MEHER HANDLOOM — Input Validator
 */

class Validator
{
    private array $errors = [];
    private array $data   = [];

    public function __construct(array $data)
    {
        $this->data = $data;
    }

    public static function make(array $data): self
    {
        return new self($data);
    }

    // ── Rules ──────────────────────────────────────────────────

    public function required(string $field, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = $this->data[$field] ?? null;
        if ($val === null || trim((string)$val) === '') {
            $this->errors[$field][] = "{$label} is required.";
        }
        return $this;
    }

    public function email(string $field, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = $this->data[$field] ?? '';
        if ($val !== '' && !filter_var($val, FILTER_VALIDATE_EMAIL)) {
            $this->errors[$field][] = "{$label} must be a valid email address.";
        }
        return $this;
    }

    public function phone(string $field, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = (string)($this->data[$field] ?? '');

        // Strip whitespace, common separators, and optional +91 / 0 country prefix
        $val = preg_replace('/[\s\-\(\)]+/', '', $val);
        $val = preg_replace('/^\+91/', '', $val);
        $val = preg_replace('/^0/',   '', $val);

        if ($val !== '' && !preg_match('/^[6-9]\d{9}$/', $val)) {
            $this->errors[$field][] = "{$label} must be a valid 10-digit Indian mobile number (e.g. 9876543210).";
        }
        return $this;
    }

    public function minLength(string $field, int $min, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = (string)($this->data[$field] ?? '');
        if ($val !== '' && mb_strlen($val) < $min) {
            $this->errors[$field][] = "{$label} must be at least {$min} characters.";
        }
        return $this;
    }

    public function maxLength(string $field, int $max, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = (string)($this->data[$field] ?? '');
        if ($val !== '' && mb_strlen($val) > $max) {
            $this->errors[$field][] = "{$label} must not exceed {$max} characters.";
        }
        return $this;
    }

    public function numeric(string $field, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = $this->data[$field] ?? '';
        if ($val !== '' && !is_numeric($val)) {
            $this->errors[$field][] = "{$label} must be a number.";
        }
        return $this;
    }

    public function min(string $field, float $min, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = $this->data[$field] ?? null;
        if ($val !== null && is_numeric($val) && (float)$val < $min) {
            $this->errors[$field][] = "{$label} must be at least {$min}.";
        }
        return $this;
    }

    public function max(string $field, float $max, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = $this->data[$field] ?? null;
        if ($val !== null && is_numeric($val) && (float)$val > $max) {
            $this->errors[$field][] = "{$label} must not exceed {$max}.";
        }
        return $this;
    }

    public function in(string $field, array $allowed, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = $this->data[$field] ?? null;
        if ($val !== null && $val !== '' && !in_array($val, $allowed, true)) {
            $this->errors[$field][] = "{$label} contains an invalid value.";
        }
        return $this;
    }

    public function pincode(string $field, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = (string)($this->data[$field] ?? '');
        if ($val !== '' && !preg_match('/^\d{6}$/', $val)) {
            $this->errors[$field][] = "{$label} must be a valid 6-digit PIN code.";
        }
        return $this;
    }

    public function password(string $field, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        $val   = (string)($this->data[$field] ?? '');
        if ($val !== '' && mb_strlen($val) < 8) {
            $this->errors[$field][] = "{$label} must be at least 8 characters.";
        }
        return $this;
    }

    public function confirmed(string $field, string $confirmField, string $label = ''): self
    {
        $label = $label ?: ucfirst(str_replace('_', ' ', $field));
        if (($this->data[$field] ?? '') !== ($this->data[$confirmField] ?? '')) {
            $this->errors[$field][] = "{$label} confirmation does not match.";
        }
        return $this;
    }

    // ── Results ────────────────────────────────────────────────

    public function fails(): bool
    {
        return !empty($this->errors);
    }

    public function passes(): bool
    {
        return empty($this->errors);
    }

    public function errors(): array
    {
        return $this->errors;
    }

    public function firstError(): string
    {
        foreach ($this->errors as $fieldErrors) {
            return $fieldErrors[0] ?? '';
        }
        return '';
    }

    /** Return sanitized value */
    public function get(string $field, mixed $default = null): mixed
    {
        return $this->data[$field] ?? $default;
    }
}
