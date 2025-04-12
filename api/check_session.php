<?php
require_once 'config.php';

try {
    if (checkSession()) {
        echo json_encode([
            'success' => true,
            'message' => 'Session is valid'
        ]);
    } else {
        echo json_encode([
            'success' => false,
            'error' => 'Session expired'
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