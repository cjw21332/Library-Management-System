<?php
require_once 'config.php';

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Credentials: true');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

try {
    $conn = getConnection();
    
    // Get a random challenge
    $stmt = $conn->prepare("
        SELECT id, image_url, category 
        FROM captcha_challenges 
        ORDER BY RAND() 
        LIMIT 1
    ");
    $stmt->execute();
    $challenge = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$challenge) {
        throw new Exception('No challenges available');
    }
    
    // Create a session token
    $sessionToken = bin2hex(random_bytes(32));
    $expiresAt = date('Y-m-d H:i:s', strtotime('+5 minutes'));
    
    // Store the session
    $stmt = $conn->prepare("
        INSERT INTO captcha_sessions (challenge_id, session_token, expires_at)
        VALUES (:challenge_id, :session_token, :expires_at)
    ");
    
    $stmt->execute([
        ':challenge_id' => $challenge['id'],
        ':session_token' => $sessionToken,
        ':expires_at' => $expiresAt
    ]);
    
    echo json_encode([
        'success' => true,
        'sessionToken' => $sessionToken,
        'imageUrl' => $challenge['image_url'],
        'category' => $challenge['category']
    ]);
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}