<?php
require_once 'config.php';
method('POST');
$userId = requireAuth();
$bookId = intField(body(), 'book_id');

$db = db();
$db->beginTransaction();
try {
    // Lock this user's active loans so two quick clicks cannot exceed the limit.
    $active = query("SELECT br.id, bc.book_id, (br.due_date < NOW()) AS overdue FROM borrowings br
                     JOIN book_copies bc ON bc.id = br.book_copy_id
                     WHERE br.user_id = ? AND br.status = 'active' FOR UPDATE", [$userId])->fetchAll();
    if (array_filter($active, fn($l) => $l['overdue'])) fail('Please return your overdue book(s) before borrowing more.', 409);
    if (count($active) >= MAX_ACTIVE_LOANS) fail('You can borrow up to ' . MAX_ACTIVE_LOANS . ' books at a time. Return one first.', 409);
    if (in_array($bookId, array_map('intval', array_column($active, 'book_id')), true)) fail('You already have a copy of this book.', 409);

    $copy = query("SELECT id FROM book_copies WHERE book_id = ? AND status = 'available' LIMIT 1 FOR UPDATE", [$bookId])->fetch();
    if (!$copy) fail('Sorry, all copies of this book are currently borrowed.', 409);

    query("UPDATE book_copies SET status = 'borrowed' WHERE id = ?", [$copy['id']]);
    query('INSERT INTO borrowings (user_id, book_copy_id, due_date) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ' . LOAN_DAYS . ' DAY))',
        [$userId, $copy['id']]);
    $loanId = (int)$db->lastInsertId();
    $db->commit();
} catch (Throwable $e) {
    if ($db->inTransaction()) $db->rollBack();
    throw $e;
}
ok(query(LOAN_SELECT . ' WHERE br.id = ?', [$loanId])->fetch(), 'Book borrowed. It is due in ' . LOAN_DAYS . ' days.');
