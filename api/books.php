<?php
require_once 'config.php';

header('Content-Type: application/json');

try {
    $conn = getConnection();
    
    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $search = isset($_GET['search']) ? $_GET['search'] : '';
        $category = isset($_GET['category']) ? $_GET['category'] : '';
        $author = isset($_GET['author']) ? $_GET['author'] : '';
        
        $sql = "SELECT b.*, bc.status, bc.id as copy_id 
                FROM books b 
                LEFT JOIN book_copies bc ON b.id = bc.book_id 
                WHERE (b.title LIKE :search 
                OR b.author LIKE :search 
                OR b.isbn LIKE :search)";
        
        if ($category) {
            $sql .= " AND b.category = :category";
        }
        if ($author) {
            $sql .= " AND b.author = :author";
        }
        
        $stmt = $conn->prepare($sql);
        $searchParam = "%$search%";
        $stmt->bindParam(':search', $searchParam);
        
        if ($category) {
            $stmt->bindParam(':category', $category);
        }
        if ($author) {
            $stmt->bindParam(':author', $author);
        }
        
        $stmt->execute();
        $books = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode([
            'success' => true,
            'data' => $books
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