<?php
require_once 'config.php';
method('GET');
$userId = requireAuth();

$status = $_GET['status'] ?? 'all';
$filter = match ($status) {
    'active' => " AND br.status = 'active'",
    'returned' => " AND br.status = 'returned'",
    'overdue' => " AND br.status = 'active' AND br.due_date < NOW()",
    default => '',
};
ok(query(LOAN_SELECT . " WHERE br.user_id = ?$filter ORDER BY br.status = 'active' DESC, br.borrowed_at DESC", [$userId])->fetchAll());
