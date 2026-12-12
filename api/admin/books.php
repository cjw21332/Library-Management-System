<?php
require_once __DIR__ . '/../config.php';
$m = method('GET', 'POST', 'PUT', 'DELETE');
requireAdmin();

if ($m === 'GET') {
    ok(query("SELECT b.*, COUNT(c.id) AS total_copies,
            COALESCE(SUM(c.status = 'available'), 0) AS available_copies, COALESCE(SUM(c.status = 'borrowed'), 0) AS borrowed_copies,
            (SELECT COUNT(*) FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id WHERE bc.book_id = b.id) AS times_borrowed
        FROM books b LEFT JOIN book_copies c ON c.book_id = b.id GROUP BY b.id ORDER BY b.title")->fetchAll());
}

if ($m === 'DELETE') {
    $id = intField($_GET, 'id');
    // Borrowings cascade from copies, so a book with any loan history is kept to preserve students' records.
    $used = query('SELECT COUNT(*) FROM borrowings br JOIN book_copies bc ON bc.id = br.book_copy_id WHERE bc.book_id = ?', [$id])->fetchColumn();
    if ($used) fail('This book has loan history, so it cannot be deleted. Set its copies to zero instead.', 409);
    if (!query('DELETE FROM books WHERE id = ?', [$id])->rowCount()) fail('Book not found', 404);
    ok(null, 'Book deleted');
}

// POST creates, PUT updates. Both take the full record plus the desired number of copies.
$d = body();
$isbn = strtoupper(preg_replace('/[\s-]/', '', str($d, 'isbn', 20)));
if (!preg_match('/^(\d{9}[\dX]|\d{13})$/', $isbn)) fail('ISBN must be 10 or 13 digits');
$title = str($d, 'title', 255);
$author = str($d, 'author', 150);
$category = str($d, 'category', 50);
$year = ($d['published_year'] ?? '') === '' || $d['published_year'] === null ? null : intField($d, 'published_year', 1000, (int)date('Y') + 1);
$desc = str($d, 'description', 2000, false);
$cover = str($d, 'cover_url', 500, false);
if ($cover !== null && !preg_match('#^https://#i', $cover)) fail('Cover URL must start with https://');
$copies = intField($d, 'copies', 0, 50);

$db = db();
$db->beginTransaction();
try {
    $dup = query('SELECT id FROM books WHERE isbn = ?', [$isbn])->fetchColumn();
    if ($m === 'POST') {
        if ($dup) fail('A book with this ISBN already exists.', 409);
        query('INSERT INTO books (isbn, title, author, category, published_year, description, cover_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [$isbn, $title, $author, $category, $year, $desc, $cover]);
        $id = (int)$db->lastInsertId();
    } else {
        $id = intField($_GET, 'id');
        if (!query('SELECT 1 FROM books WHERE id = ? FOR UPDATE', [$id])->fetch()) fail('Book not found', 404);
        if ($dup && (int)$dup !== $id) fail('Another book already uses this ISBN.', 409);
        query('UPDATE books SET isbn = ?, title = ?, author = ?, category = ?, published_year = ?, description = ?, cover_url = ? WHERE id = ?',
            [$isbn, $title, $author, $category, $year, $desc, $cover, $id]);
    }

    $have = query('SELECT status, COUNT(*) n FROM book_copies WHERE book_id = ? GROUP BY status', [$id])->fetchAll(PDO::FETCH_KEY_PAIR);
    $total = array_sum($have);
    if ($copies > $total) {
        $ins = $db->prepare('INSERT INTO book_copies (book_id) VALUES (?)');
        for ($i = $total; $i < $copies; $i++) $ins->execute([$id]);
    } elseif ($copies < $total) {
        // Only shelved copies can be removed; borrowed ones are still with students.
        $removable = (int)($have['available'] ?? 0) + (int)($have['maintenance'] ?? 0);
        if ($total - $copies > $removable) fail('Only copies on the shelf can be removed. ' . ($have['borrowed'] ?? 0) . ' are on loan right now.', 409);
        // Copies that were ever borrowed are kept (their loans cascade); remove never-borrowed shelf copies first.
        $ids = query("SELECT c.id FROM book_copies c WHERE c.book_id = ? AND c.status <> 'borrowed'
                      ORDER BY (SELECT COUNT(*) FROM borrowings b WHERE b.book_copy_id = c.id), c.id DESC", [$id])->fetchAll(PDO::FETCH_COLUMN);
        $drop = array_slice($ids, 0, $total - $copies);
        $inUse = query('SELECT COUNT(DISTINCT book_copy_id) FROM borrowings WHERE book_copy_id IN (' . implode(',', array_map('intval', $drop)) . ')')->fetchColumn();
        if ($inUse) fail('Some of those copies have loan history and are kept for records. Mark fewer copies for removal.', 409);
        query('DELETE FROM book_copies WHERE id IN (' . implode(',', array_map('intval', $drop)) . ')');
    }
    $db->commit();
} catch (Throwable $e) {
    if ($db->inTransaction()) $db->rollBack();
    throw $e;
}
ok(['id' => $id], $m === 'POST' ? 'Book added to the catalog' : 'Book updated');
