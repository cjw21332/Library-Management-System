<?php
require_once 'config.php';
method('POST');
$userId = requireAuth();
$loanId = intField(body(), 'borrowing_id');

$db = db();
$db->beginTransaction();
try {
    $loan = query("SELECT book_copy_id FROM borrowings WHERE id = ? AND user_id = ? AND status = 'active' FOR UPDATE", [$loanId, $userId])->fetch();
    if (!$loan) fail('That loan was not found or is already returned.', 404);
    query("UPDATE borrowings SET status = 'returned', returned_at = NOW() WHERE id = ?", [$loanId]);
    query("UPDATE book_copies SET status = 'available' WHERE id = ?", [$loan['book_copy_id']]);
    $db->commit();
} catch (Throwable $e) {
    if ($db->inTransaction()) $db->rollBack();
    throw $e;
}
ok(null, 'Book returned');
