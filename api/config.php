<?php
// Shared bootstrap for every endpoint: errors as JSON, session, DB, helpers.
error_reporting(E_ALL);
ini_set('display_errors', '0'); // never leak notices into JSON responses
ini_set('log_errors', '1');
date_default_timezone_set('Asia/Manila');

header('Content-Type: application/json; charset=utf-8');

// Settings come from .env (see .env.example) or real server env vars; no secrets live in code.
require __DIR__ . '/env.php';
foreach (['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASS'] as $key) {
    if (getenv($key) === false) { // empty is allowed (XAMPP has no root password); absent is not
        error_log("Missing required setting $key: copy .env.example to .env");
        fail("Server is not configured: missing $key in .env", 500);
    }
}

define('SESSION_TIMEOUT', 1800);       // 30 minutes idle
define('MAX_LOGIN_ATTEMPTS', 5);
define('LOGIN_COOLDOWN', 900);         // 15 minutes lockout
define('LOAN_DAYS', 14);
define('MAX_ACTIVE_LOANS', 3);
define('MAX_RENEWALS', 1);

session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax']);
session_start();

set_exception_handler(function (Throwable $e) {
    error_log((string)$e);
    respond(['success' => false, 'error' => 'Server error. Please try again.'], 500);
});

function respond(array $body, int $status = 200): never {
    http_response_code($status);
    echo json_encode($body);
    exit;
}

function ok($data = null, ?string $message = null): never {
    $body = ['success' => true];
    if ($data !== null) $body['data'] = $data;
    if ($message !== null) $body['message'] = $message;
    respond($body);
}

function fail(string $error, int $status = 400): never {
    respond(['success' => false, 'error' => $error], $status);
}

function method(string ...$allowed): string {
    $m = $_SERVER['REQUEST_METHOD'];
    if (!in_array($m, $allowed, true)) fail('Method not allowed', 405);
    return $m;
}

function body(): array {
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    if (!is_array($data)) fail('Invalid JSON body');
    return $data;
}

function str(array $data, string $key, int $max, bool $required = true): ?string {
    $v = isset($data[$key]) && is_scalar($data[$key]) ? trim((string)$data[$key]) : '';
    if ($v === '') {
        if ($required) fail("Field '$key' is required");
        return null;
    }
    if (mb_strlen($v) > $max) fail("Field '$key' must be at most $max characters");
    return $v;
}

function db(): PDO {
    static $conn = null;
    if ($conn) return $conn;
    $conn = new PDO(
        'mysql:host=' . (getenv('DB_HOST') ?: '127.0.0.1') . ';dbname=' . (getenv('DB_NAME') ?: 'qcu_library') . ';charset=utf8mb4',
        getenv('DB_USER') ?: 'root',
        getenv('DB_PASS') ?: '',
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]
    );
    $conn->exec("SET time_zone = '+08:00'"); // keep NOW() aligned with PHP's Asia/Manila
    return $conn;
}

function query(string $sql, array $params = []): PDOStatement {
    $stmt = db()->prepare($sql);
    $stmt->execute($params);
    return $stmt;
}

// Returns the logged-in user id or ends the request with 401.
function requireAuth(): int {
    if (empty($_SESSION['user_id']) || time() - ($_SESSION['last_activity'] ?? 0) > SESSION_TIMEOUT) {
        session_unset();
        fail('Your session has expired. Please log in again.', 401);
    }
    $_SESSION['last_activity'] = time();
    return (int)$_SESSION['user_id'];
}

function intField(array $data, string $key, int $min = 1, int $max = PHP_INT_MAX): int {
    $v = $data[$key] ?? null;
    if (!is_numeric($v) || (int)$v != $v || $v < $min || $v > $max) fail("Field '$key' must be a whole number between $min and $max");
    return (int)$v;
}

// The user fields that are safe to send to the browser.
function publicUser(int $id): ?array {
    $u = query('SELECT id, student_id, first_name, middle_name, last_name, email, course, year_level, contact_number, role, created_at
                FROM users WHERE id = ?', [$id])->fetch();
    return $u ?: null;
}

function startUserSession(int $id): void {
    session_regenerate_id(true); // prevent session fixation
    $_SESSION['user_id'] = $id;
    $_SESSION['last_activity'] = time();
}

// Shared SQL fragment: a borrowing row with its book and a computed overdue flag.
const LOAN_SELECT = "SELECT br.id, br.borrowed_at, br.due_date, br.returned_at, br.renewals, br.status,
        (br.status = 'active' AND br.due_date < NOW()) AS overdue,
        bk.id AS book_id, bk.title, bk.author, bk.cover_url, bk.category
    FROM borrowings br
    JOIN book_copies bc ON bc.id = br.book_copy_id
    JOIN books bk ON bk.id = bc.book_id";

// Staff-only endpoints: role is re-read from the database on every request, never trusted from the session or client.
function requireAdmin(): int {
    $id = requireAuth();
    $role = query('SELECT role FROM users WHERE id = ?', [$id])->fetchColumn();
    if ($role !== 'admin') fail('This area is for library staff only.', 403);
    return $id;
}
