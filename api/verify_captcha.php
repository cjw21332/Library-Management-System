<?php
require_once 'config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!isset($data['sessionToken']) || !isset($data['answer'])) {
        throw new Exception('Missing required fields');
    }
    
    $conn = getConnection();
    
    // Get session and challenge
    $stmt = $conn->prepare("
        SELECT s.*, c.correct_answer 
        FROM captcha_sessions s
        JOIN captcha_challenges c ON s.challenge_id = c.id
        WHERE s.session_token = :token
        AND s.expires_at > NOW()
        AND s.is_verified = FALSE
    ");
    
    $stmt->execute([':token' => $data['sessionToken']]);
    $session = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$session) {
        throw new Exception('Invalid or expired session');
    }
    
    $isCorrect = strtolower($session['correct_answer']) === strtolower($data['answer']);
    
    if ($isCorrect) {
        // Mark session as verified
        $stmt = $conn->prepare("
            UPDATE captcha_sessions 
            SET is_verified = TRUE 
            WHERE session_token = :token
        ");
        $stmt->execute([':token' => $data['sessionToken']]);
    }
    
    echo json_encode([
        'success' => $isCorrect,
        'message' => $isCorrect ? 'Verification successful' : 'Incorrect answer'
    ]);
    
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}