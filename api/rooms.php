<?php
require_once 'config.php';

header('Content-Type: application/json');

try {
    $conn = getConnection();
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        // Get available rooms
        $stmt = $conn->prepare("
            SELECT * FROM meeting_rooms 
            WHERE status = 'available'
        ");
        $stmt->execute();
        $rooms = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => $rooms
        ]);
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $data = json_decode(file_get_contents('php://input'), true);
        
        // Check room availability
        $stmt = $conn->prepare("
            SELECT COUNT(*) as count
            FROM room_reservations
            WHERE room_id = :room_id
            AND status = 'approved'
            AND (
                (start_time <= :start_time AND end_time > :start_time)
                OR (start_time < :end_time AND end_time >= :end_time)
                OR (:start_time <= start_time AND :end_time >= end_time)
            )
        ");
        $stmt->bindParam(':room_id', $data['room_id']);
        $stmt->bindParam(':start_time', $data['start_time']);
        $stmt->bindParam(':end_time', $data['end_time']);
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($result['count'] > 0) {
            throw new Exception('Room is not available for the selected time slot');
        }
        
        // Create reservation
        $stmt = $conn->prepare("
            INSERT INTO room_reservations (
                room_id, user_id, start_time, end_time, 
                purpose, status
            ) VALUES (
                :room_id, :user_id, :start_time, :end_time, 
                :purpose, 'pending'
            )
        ");
        $stmt->bindParam(':room_id', $data['room_id']);
        $stmt->bindParam(':user_id', $_SESSION['user_id']);
        $stmt->bindParam(':start_time', $data['start_time']);
        $stmt->bindParam(':end_time', $data['end_time']);
        $stmt->bindParam(':purpose', $data['purpose']);
        $stmt->execute();
        
        echo json_encode([
            'success' => true,
            'message' => 'Room reservation request submitted'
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