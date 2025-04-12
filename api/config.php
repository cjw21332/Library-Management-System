<?php
// Enable error reporting for debugging
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Allow CORS - Updated headers for the correct project path
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Session configuration
ini_set('session.cookie_lifetime', 1800); // 30 minutes
ini_set('session.gc_maxlifetime', 1800); // 30 minutes
session_start();

// Database configuration
$db_host = "localhost";
$db_name = "qcu_library";
$db_username = "root";
$db_password = "";

// Google reCAPTCHA configuration
define('RECAPTCHA_SECRET_KEY', 'REMOVED_RECAPTCHA_KEY');
define('RECAPTCHA_SITE_KEY', 'REMOVED_RECAPTCHA_KEY');

// Session timeout in seconds (30 minutes)
define('SESSION_TIMEOUT', 1800);

// Maximum login attempts
define('MAX_LOGIN_ATTEMPTS', 3);
define('LOGIN_COOLDOWN', 900); // 15 minutes in seconds

// Establish database connection
function getConnection() {
    global $db_host, $db_name, $db_username, $db_password;
    
    try {
        $conn = new PDO(
            "mysql:host=$db_host;dbname=$db_name;charset=utf8mb4",
            $db_username,
            $db_password,
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]
        );
        return $conn;
    } catch (PDOException $e) {
        error_log("Database connection error: " . $e->getMessage());
        return null;
    }
}

// Verify reCAPTCHA token
function verifyRecaptcha($token) {
    $url = 'https://www.google.com/recaptcha/api/siteverify';
    $data = [
        'secret' => RECAPTCHA_SECRET_KEY,
        'response' => $token
    ];

    $options = [
        'http' => [
            'header' => "Content-type: application/x-www-form-urlencoded\r\n",
            'method' => 'POST',
            'content' => http_build_query($data)
        ]
    ];

    $context = stream_context_create($options);
    $response = file_get_contents($url, false, $context);
    $result = json_decode($response);

    return $result->success;
}

// Check session validity
function checkSession() {
    if (!isset($_SESSION['last_activity'])) {
        return false;
    }

    if (time() - $_SESSION['last_activity'] > SESSION_TIMEOUT) {
        session_unset();
        session_destroy();
        return false;
    }

    $_SESSION['last_activity'] = time();
    return true;
}

// Update last activity time
function updateLastActivity() {
    $_SESSION['last_activity'] = time();
}

// Helper functions (unchanged)
function executeQuery($conn, $sql, $bindings = []) {
    if (!$conn) {
        throw new Exception('Invalid database connection');
    }

    try {
        $stmt = $conn->prepare($sql);
        foreach ($bindings as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        $stmt->execute();
        return $stmt;
    } catch (PDOException $e) {
        error_log("Query execution error: " . $e->getMessage());
        throw new Exception('Database error occurred: ' . $e->getMessage());
    }
}

function fetchAll($stmt) {
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
}

function fetchOne($stmt) {
    return $stmt->fetch(PDO::FETCH_ASSOC);
}

function hashPassword($password) {
    return password_hash($password, PASSWORD_DEFAULT);
}

function verifyPassword($password, $hash) {
    return password_verify($password, $hash);
}

function sanitizeInput($input) {
    if (is_array($input)) {
        return array_map('sanitizeInput', $input);
    }
    return htmlspecialchars(strip_tags(trim($input)), ENT_QUOTES, 'UTF-8');
}

// Test the database connection
function testConnection() {
    try {
        $conn = getConnection();
        if (!$conn) {
            throw new Exception("Could not establish database connection");
        }
        $stmt = executeQuery($conn, "SELECT 1");
        $result = fetchOne($stmt);
        return true;
    } catch (Exception $e) {
        error_log("Connection test failed: " . $e->getMessage());
        return false;
    }
}

// Test the connection on script load
if (!testConnection()) {
    error_log("Database connection failed on initialization");
}
?>