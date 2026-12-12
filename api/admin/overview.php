<?php
require_once __DIR__ . '/../config.php';
method('GET');
requireAdmin();

$k = query("SELECT
    (SELECT COUNT(*) FROM borrowings WHERE status = 'active') AS active_loans,
    (SELECT COUNT(*) FROM borrowings WHERE status = 'active' AND due_date < NOW()) AS overdue,
    (SELECT COUNT(*) FROM borrowings WHERE status = 'active' AND DATE(due_date) = CURDATE()) AS due_today,
    (SELECT COUNT(*) FROM book_copies WHERE status = 'available') AS on_shelf,
    (SELECT COUNT(*) FROM book_copies) AS total_copies,
    (SELECT COUNT(*) FROM books) AS titles,
    (SELECT COUNT(*) FROM users WHERE role = 'student') AS students,
    (SELECT COUNT(*) FROM users WHERE role = 'student' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS new_students,
    (SELECT COUNT(*) FROM room_reservations WHERE status = 'approved' AND DATE(start_time) = CURDATE()) AS rooms_today,
    (SELECT COUNT(*) FROM password_reset_requests WHERE status = 'pending') AS pending_resets,
    (SELECT COUNT(*) FROM borrowings WHERE borrowed_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) AS loans_week")->fetch();

// Loans started per day over the last 14 days, zero-filled.
$rows = query("SELECT DATE(borrowed_at) d, COUNT(*) n FROM borrowings WHERE borrowed_at >= DATE_SUB(CURDATE(), INTERVAL 13 DAY) GROUP BY d")->fetchAll(PDO::FETCH_KEY_PAIR);
$trend = [];
for ($i = 13; $i >= 0; $i--) {
    $d = date('Y-m-d', strtotime("-$i day"));
    $trend[] = ['date' => $d, 'loans' => (int)($rows[$d] ?? 0)];
}

$attention = query("SELECT br.id, br.due_date, br.borrowed_at, (br.due_date < NOW()) AS overdue, bk.title, bk.author,
        u.student_id, CONCAT(u.first_name, ' ', u.last_name) AS student
    FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id JOIN books bk ON bk.id = bc.book_id JOIN users u ON u.id = br.user_id
    WHERE br.status = 'active' AND br.due_date < DATE_ADD(CURDATE(), INTERVAL 2 DAY)
    ORDER BY br.due_date LIMIT 8")->fetchAll();

$categories = query("SELECT b.category, COUNT(c.id) AS total, SUM(c.status = 'available') AS available
    FROM books b JOIN book_copies c ON c.book_id = b.id GROUP BY b.category ORDER BY b.category")->fetchAll();

$activity = query("SELECT * FROM (
      SELECT 'borrowed' AS type, br.borrowed_at AS at, bk.title AS subject, CONCAT(u.first_name, ' ', u.last_name) AS actor
        FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id JOIN books bk ON bk.id = bc.book_id JOIN users u ON u.id = br.user_id
      UNION ALL
      SELECT 'returned', br.returned_at, bk.title, CONCAT(u.first_name, ' ', u.last_name)
        FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id JOIN books bk ON bk.id = bc.book_id JOIN users u ON u.id = br.user_id
        WHERE br.returned_at IS NOT NULL
      UNION ALL
      SELECT 'reserved', r.created_at, m.name, CONCAT(u.first_name, ' ', u.last_name)
        FROM room_reservations r JOIN meeting_rooms m ON m.id = r.room_id JOIN users u ON u.id = r.user_id
      UNION ALL
      SELECT 'joined', u.created_at, u.student_id, CONCAT(u.first_name, ' ', u.last_name) FROM users u WHERE u.role = 'student'
    ) a ORDER BY at DESC LIMIT 10")->fetchAll();

$rooms = query("SELECT r.id, r.start_time, r.end_time, r.purpose, m.name AS room, CONCAT(u.first_name, ' ', u.last_name) AS student
    FROM room_reservations r JOIN meeting_rooms m ON m.id = r.room_id JOIN users u ON u.id = r.user_id
    WHERE r.status = 'approved' AND DATE(r.start_time) = CURDATE() ORDER BY r.start_time")->fetchAll();

ok(['kpis' => array_map('intval', $k), 'trend' => $trend, 'attention' => $attention, 'categories' => $categories, 'activity' => $activity, 'rooms_today' => $rooms]);
