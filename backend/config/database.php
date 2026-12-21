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
            $dsn = sprintf(
                'mysql:host=%s;dbname=%s;charset=%s',
                DB_HOST,
                DB_NAME,
                DB_CHARSET
            );
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci",
            ];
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
