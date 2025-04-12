<?php
require_once 'config.php';

try {
    if (testConnection()) {
        echo json_encode([
            'success' => true,
            'message' => 'Database connection successful'
        ]);
    } else {
        throw new Exception('Database connection failed');
    }
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>