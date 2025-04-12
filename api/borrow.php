<?php
require_once 'config.php';

header('Content-Type: application/json');

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        $conn = getConnection();
        
        // Check if book is available
        $stmt = $conn->prepare("
            SELECT status 
            FROM book_copies 
            WHERE id = :copy_id AND status = 'available'
        ");
        $stmt->bindParam(':copy_id', $data['copy_id']);
        $stmt->execute();
        
        if ($stmt->rowCount() === 0) {
            throw new Exception('Book is not available for borrowing');
        }
        
        // Start transaction
        $conn->beginTransaction();
        
        try {
            // Create borrowing record
            $stmt = $conn->prepare("
                INSERT INTO borrowings (user_id, book_copy_id, due_date, status)
                VALUES (:user_id, :copy_id, DATE_ADD(NOW(), INTERVAL 14 DAY), 'active')
            ");
            $stmt->bindParam(':user_id', $_SESSION['user_id']);
            $stmt->bindParam(':copy_id', $data['copy_id']);
            $stmt->execute();
            
            // Update book copy status
            $stmt = $conn->prepare("
                UPDATE book_copies 
                SET status = 'borrowed' 
                WHERE id = :copy_id
            ");
            $stmt->bindParam(':copy_id', $data['copy_id']);
            $stmt->execute();
            
            $conn->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Book borrowed successfully'
            ]);
        } catch (Exception $e) {
            $conn->rollBack();
            throw $e;
        }
    }
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>