<?php
require_once 'config.php';

header('Content-Type: application/json');

try {
    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        $conn = getConnection();
        
        // Start transaction
        $conn->beginTransaction();
        
        try {
            // Update borrowing record
            $stmt = $conn->prepare("
                UPDATE borrowings 
                SET status = 'returned', 
                    returned_at = NOW() 
                WHERE id = :borrowing_id 
                AND user_id = :user_id 
                AND status = 'active'
            ");
            $stmt->bindParam(':borrowing_id', $data['borrowing_id']);
            $stmt->bindParam(':user_id', $_SESSION['user_id']);
            $stmt->execute();
            
            if ($stmt->rowCount() === 0) {
                throw new Exception('Invalid borrowing record');
            }
            
            // Update book copy status
            $stmt = $conn->prepare("
                UPDATE book_copies bc
                JOIN borrowings b ON b.book_copy_id = bc.id
                SET bc.status = 'available'
                WHERE b.id = :borrowing_id
            ");
            $stmt->bindParam(':borrowing_id', $data['borrowing_id']);
            $stmt->execute();
            
            $conn->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Book returned successfully'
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