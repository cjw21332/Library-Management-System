<?php
require_once 'config.php';

header('Content-Type: application/json');

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $conn = getConnection();
        
        $stmt = $conn->prepare("
            SELECT b.*, bk.title, bk.author, bk.cover_url
            FROM borrowings b
            JOIN book_copies bc ON b.book_copy_id = bc.id
            JOIN books bk ON bc.book_id = bk.id
            WHERE b.user_id = :user_id
            ORDER BY b.borrowed_at DESC
        ");
        $stmt->bindParam(':user_id', $_SESSION['user_id']);
        $stmt->execute();
        
        $history = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => $history
        ]);
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>