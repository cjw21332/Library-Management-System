<?php
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');
header('Content-Type: application/json');

require_once 'config.php';

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    $data = json_decode(file_get_contents("php://input"));

    if (!$data) {
        throw new Exception('Invalid JSON data');
    }

    if (!isset($data->studentId) || !isset($data->password)) {
        throw new Exception('Missing required fields');
    }

    $studentId = sanitizeInput($data->studentId);
    $password = $data->password;

    // Only verify reCAPTCHA if token is not 'bypass'
    if (!isset($data->captchaToken) || ($data->captchaToken !== 'bypass' && !verifyRecaptcha($data->captchaToken))) {
        // If token is not 'bypass' and verification fails, throw error
        if ($data->captchaToken !== 'bypass') {
            throw new Exception('reCAPTCHA verification failed');
        }
    }

    if (!preg_match('/^\d{2}-\d{4}$/', $studentId)) {
        throw new Exception('Invalid student ID format');
    }

    $conn = getConnection();
    if (!$conn) {
        throw new Exception('Database connection failed');
    }

    $stmt = $conn->prepare("SELECT * FROM users WHERE student_id = ?");
    $stmt->execute([$studentId]);
    $user = $stmt->fetch();

    if (!$user || !password_verify($password, $user['password'])) {
        throw new Exception('Invalid student ID or password');
    }

    $_SESSION['user_id'] = $user['id'];
    $_SESSION['student_id'] = $studentId;
    $_SESSION['last_activity'] = time();

    echo json_encode([
        'success' => true,
        'message' => 'Login successful'
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>