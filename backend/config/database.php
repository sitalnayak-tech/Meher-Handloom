<?php
/**
 * MEHER HANDLOOM — Database Connection (PDO Singleton)
 */

class Database
{
    private static ?PDO $instance = null;

    private function __construct() {}
    private function __clone() {}

    public static function getInstance(): PDO
    {
        if (self::$instance === null) {
            $port    = defined('DB_PORT') ? DB_PORT : '3306';
            $charset = defined('DB_CHARSET') ? DB_CHARSET : 'utf8mb4';
            $dsn = sprintf(
                'mysql:host=%s;port=%s;dbname=%s;charset=%s',
                DB_HOST,
                $port,
                DB_NAME,
                $charset
            );
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
            ];

            $sslCa = defined('DB_SSL_CA') ? DB_SSL_CA : '';
            if ($sslCa === '' && (string)$port === '4000' && file_exists('/etc/ssl/certs/ca-certificates.crt')) {
                $sslCa = '/etc/ssl/certs/ca-certificates.crt';
            }
            if ($sslCa !== '') {
                $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
            }
            try {
                self::$instance = new PDO($dsn, DB_USER, DB_PASS, $options);
            } catch (PDOException $e) {
                error_log('[Meher DB] Connection error: ' . $e->getMessage());
                http_response_code(503);
                echo json_encode([
                    'success' => false,
                    'message' => 'Database temporarily unavailable.',
                ]);
                exit;
            }
        }
        return self::$instance;
    }

    /** Convenience shortcut */
    public static function get(): PDO
    {
        return self::getInstance();
    }
}
