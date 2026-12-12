<?php
require_once 'config.php';
method('GET');
$userId = requireAuth();

$stats = query("SELECT
        COALESCE(SUM(status = 'active'), 0) AS active_loans,
        COALESCE(SUM(status = 'active' AND due_date < NOW()), 0) AS overdue,
        COALESCE(SUM(status = 'active' AND due_date >= NOW() AND due_date < DATE_ADD(NOW(), INTERVAL 3 DAY)), 0) AS due_soon,
        COUNT(*) AS total_borrowed
    FROM borrowings WHERE user_id = ?", [$userId])->fetch();
$stats = array_map('intval', $stats);
$stats['max_loans'] = MAX_ACTIVE_LOANS;
$stats['upcoming_reservations'] = (int)query("SELECT COUNT(*) FROM room_reservations WHERE user_id = ? AND status = 'approved' AND end_time > NOW()", [$userId])->fetchColumn();

ok([
    'user' => publicUser($userId),
    'stats' => $stats,
    'active_loans' => query(LOAN_SELECT . " WHERE br.user_id = ? AND br.status = 'active' ORDER BY br.due_date LIMIT 5", [$userId])->fetchAll(),
    'next_reservation' => query("SELECT r.id, r.start_time, r.end_time, r.purpose, m.name AS room_name FROM room_reservations r
        JOIN meeting_rooms m ON m.id = r.room_id WHERE r.user_id = ? AND r.status = 'approved' AND r.end_time > NOW()
        ORDER BY r.start_time LIMIT 1", [$userId])->fetch() ?: null,
    'popular' => query("SELECT b.id, b.title, b.author, b.cover_url, b.category,
            COUNT(br.id) AS times_borrowed,
            (SELECT COUNT(*) FROM book_copies c WHERE c.book_id = b.id AND c.status = 'available') AS available_copies
        FROM books b LEFT JOIN book_copies bc ON bc.book_id = b.id LEFT JOIN borrowings br ON br.book_copy_id = bc.id
        GROUP BY b.id ORDER BY times_borrowed DESC, b.published_year DESC LIMIT 6")->fetchAll(),
]);
