<?php
require_once 'config.php';
method('GET');
$userId = requireAuth();

$where = ['1=1'];
$params = [$userId];
$search = trim((string)($_GET['search'] ?? ''));
if ($search !== '') {
    $where[] = '(b.title LIKE ? OR b.author LIKE ? OR b.isbn LIKE ?)';
    $like = '%' . addcslashes(mb_substr($search, 0, 100), '%_\\') . '%';
    array_push($params, $like, $like, $like);
}
$category = trim((string)($_GET['category'] ?? ''));
if ($category !== '') {
    $where[] = 'b.category = ?';
    $params[] = $category;
}
$having = !empty($_GET['available']) ? 'HAVING available_copies > 0' : '';
$order = match ($_GET['sort'] ?? 'title') {
    'popular' => 'times_borrowed DESC, b.title',
    'newest' => 'b.published_year DESC, b.title',
    'author' => 'b.author, b.title',
    default => 'b.title',
};

$books = query("SELECT b.id, b.isbn, b.title, b.author, b.category, b.published_year, b.description, b.cover_url,
        COUNT(DISTINCT c.id) AS total_copies,
        COUNT(DISTINCT CASE WHEN c.status = 'available' THEN c.id END) AS available_copies,
        (SELECT COUNT(*) FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id WHERE bc.book_id = b.id) AS times_borrowed,
        EXISTS (SELECT 1 FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id
                WHERE bc.book_id = b.id AND br.user_id = ? AND br.status = 'active') AS borrowed_by_me
    FROM books b
    LEFT JOIN book_copies c ON c.book_id = b.id
    WHERE " . implode(' AND ', $where) . "
    GROUP BY b.id $having ORDER BY $order
    LIMIT 200", $params)->fetchAll(); // shortcut: no pagination, fine for a campus catalog under ~200 titles; add paging past that

$categories = query('SELECT DISTINCT category FROM books ORDER BY category')->fetchAll(PDO::FETCH_COLUMN);
ok(['books' => $books, 'categories' => $categories]);
