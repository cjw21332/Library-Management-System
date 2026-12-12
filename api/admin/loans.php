<?php
require_once __DIR__ . '/../config.php';
$m = method('GET', 'POST');
requireAdmin();

if ($m === 'POST') {
    // Check in a book handed back at the desk.
    $loanId = intField(body(), 'borrowing_id');
    $db = db();
    $db->beginTransaction();
    try {
        $loan = query("SELECT book_copy_id FROM borrowings WHERE id = ? AND status = 'active' FOR UPDATE", [$loanId])->fetch();
        if (!$loan) fail('That loan was not found or is already returned.', 404);
        query("UPDATE borrowings SET status = 'returned', returned_at = NOW() WHERE id = ?", [$loanId]);
        query("UPDATE book_copies SET status = 'available' WHERE id = ?", [$loan['book_copy_id']]);
        $db->commit();
    } catch (Throwable $e) {
        if ($db->inTransaction()) $db->rollBack();
        throw $e;
    }
    ok(null, 'Checked in');
}

$filter = match ($_GET['status'] ?? 'active') {
    'overdue' => "br.status = 'active' AND br.due_date < NOW()",
    'returned' => "br.status = 'returned'",
    'all' => '1=1',
    default => "br.status = 'active'",
};
$params = [];
$q = trim((string)($_GET['q'] ?? ''));
if ($q !== '') {
    $filter .= ' AND (bk.title LIKE ? OR u.student_id LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ?)';
    $like = '%' . addcslashes(mb_substr($q, 0, 100), '%_\\') . '%';
    $params = [$like, $like, $like, $like];
}
// shortcut: capped at 300 rows with no paging; add paging when the loan table grows past that.
ok(query("SELECT br.id, br.borrowed_at, br.due_date, br.returned_at, br.renewals, br.status, (br.status = 'active' AND br.due_date < NOW()) AS overdue,
        bk.title, bk.author, bk.cover_url, u.student_id, CONCAT(u.first_name, ' ', u.last_name) AS student, u.email
    FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id JOIN books bk ON bk.id = bc.book_id JOIN users u ON u.id = br.user_id
    WHERE $filter ORDER BY br.status = 'active' DESC, br.due_date LIMIT 300", $params)->fetchAll());
