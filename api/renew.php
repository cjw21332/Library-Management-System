<?php
require_once 'config.php';
method('POST');
$userId = requireAuth();
$loanId = intField(body(), 'borrowing_id');

$loan = query("SELECT renewals, (due_date < NOW()) AS overdue FROM borrowings WHERE id = ? AND user_id = ? AND status = 'active'", [$loanId, $userId])->fetch();
if (!$loan) fail('That loan was not found or is already returned.', 404);
if ($loan['overdue']) fail('Overdue books cannot be renewed. Please return it to the library desk.', 409);
if ($loan['renewals'] >= MAX_RENEWALS) fail('This book has already been renewed the maximum number of times.', 409);

query('UPDATE borrowings SET renewals = renewals + 1, due_date = DATE_ADD(due_date, INTERVAL ' . LOAN_DAYS . ' DAY) WHERE id = ?', [$loanId]);
ok(query(LOAN_SELECT . ' WHERE br.id = ?', [$loanId])->fetch(), 'Renewed for another ' . LOAN_DAYS . ' days.');
