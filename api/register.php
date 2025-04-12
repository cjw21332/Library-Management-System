<?php
header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Access-Control-Allow-Headers, Content-Type, Access-Control-Allow-Methods, Authorization, X-Requested-With');

require_once 'config.php';

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    // Get JSON input
    $data = json_decode(file_get_contents("php://input"));

    if (!$data) {
        throw new Exception('Invalid JSON data');
    }

    // Validate required fields
    if (!isset($data->studentId) || !isset($data->password) || !isset($data->email) ||
        !isset($data->firstName) || !isset($data->lastName)) {
        throw new Exception('Missing required fields');
    }

    // Sanitize inputs
    $studentId = sanitizeInput($data->studentId);
    $email = sanitizeInput($data->email);
    $firstName = sanitizeInput($data->firstName);
    $middleName = isset($data->middleName) ? sanitizeInput($data->middleName) : null;
    $lastName = sanitizeInput($data->lastName);
    $password = $data->password;

    // Validate student ID format
    if (!preg_match('/^\d{2}-\d{4}$/', $studentId)) {
        throw new Exception('Invalid student ID format');
    }

    // Validate email
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        throw new Exception('Invalid email format');
    }

    // Validate password length
    if (strlen($password) < 8) {
        throw new Exception('Password must be at least 8 characters long');
    }

    $conn = getConnection();
    if (!$conn) {
        throw new Exception('Database connection failed');
    }

    // Check if student ID already exists
    $check = "SELECT COUNT(*) as count FROM users WHERE student_id = :student_id";
    $stmt = executeQuery($conn, $check, [':student_id' => $studentId]);
    $row = fetchOne($stmt);

    if ($row['count'] > 0) {
        throw new Exception('Student ID already exists');
    }

    // Check if email already exists
    $check = "SELECT COUNT(*) as count FROM users WHERE email = :email";
    $stmt = executeQuery($conn, $check, [':email' => $email]);
    $row = fetchOne($stmt);

    if ($row['count'] > 0) {
        throw new Exception('Email already exists');
    }

    // Hash password
    $hashedPassword = hashPassword($password);

    // Insert new user
    $insert = "INSERT INTO users (
        student_id, 
        first_name, 
        middle_name, 
        last_name, 
        email, 
        password,
        login_attempts,
        created_at
    ) VALUES (
        :student_id,
        :first_name,
        :middle_name,
        :last_name,
        :email,
        :password,
        0,
        CURRENT_TIMESTAMP
    )";

    $bindings = [
        ':student_id' => $studentId,
        ':first_name' => $firstName,
        ':middle_name' => $middleName,
        ':last_name' => $lastName,
        ':email' => $email,
        ':password' => $hashedPassword
    ];

    executeQuery($conn, $insert, $bindings);

    echo json_encode([
        'success' => true,
        'message' => 'Registration successful'
    ]);

} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>