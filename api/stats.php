<?php
require_once 'config.php';
method('GET');

// Public, read-only catalog figures for the landing page. No personal data.
$s = query("SELECT
    (SELECT COUNT(*) FROM books) AS titles,
    (SELECT COUNT(*) FROM book_copies WHERE status = 'available') AS on_shelf,
    (SELECT COUNT(DISTINCT category) FROM books) AS categories,
    (SELECT COUNT(*) FROM meeting_rooms WHERE status = 'available') AS rooms")->fetch();
ok(array_map('intval', $s) + [
    'loan_days' => LOAN_DAYS, 'max_loans' => MAX_ACTIVE_LOANS, 'max_renewals' => MAX_RENEWALS,
    'hours' => ['open' => 8, 'close' => 18, 'days' => 'Monday to Friday'],
]);
