-- Demo data. Safe to re-run (INSERT IGNORE on unique keys).
-- Demo student login: student ID 23-0001 / password Library@2026
-- Demo librarian (admin) login at /admin/login: staff ID 00-0001 / password Librarian@2026
USE qcu_library;
SET NAMES utf8mb4; -- without this the mysql CLI on Windows double-encodes "José"

INSERT IGNORE INTO users (student_id, first_name, last_name, email, password, course, year_level, contact_number) VALUES
('23-0001', 'Demo', 'Student', 'demo.student@qcu.edu.ph',
 '$2y$10$vlKmEO3rLYRCH.Z6yMbNh.XdwGVLcHQUManC5m01N2rh5.vusfMM6', 'BS Information Technology', 2, '09171234567');

INSERT IGNORE INTO users (student_id, first_name, last_name, email, password, role) VALUES
('00-0001', 'Library', 'Administrator', 'library.admin@qcu.edu.ph',
 '$2y$10$bspP8O4GWSemK.84g8DaguhSAXjCd0wE/g/haTfu9Pz40M8vYcK7O', 'admin');

INSERT IGNORE INTO books (isbn, title, author, category, published_year, description, cover_url) VALUES
('9780743273565', 'The Great Gatsby', 'F. Scott Fitzgerald', 'Fiction', 1925, 'A portrait of the Jazz Age and the American dream.', 'https://covers.openlibrary.org/b/isbn/9780743273565-M.jpg'),
('9780451524935', '1984', 'George Orwell', 'Fiction', 1949, 'A dystopian novel about surveillance and totalitarianism.', 'https://covers.openlibrary.org/b/isbn/9780451524935-M.jpg'),
('9780061120084', 'To Kill a Mockingbird', 'Harper Lee', 'Literature', 1960, 'A story of racial injustice in the American South.', 'https://covers.openlibrary.org/b/isbn/9780061120084-M.jpg'),
('9780141439518', 'Pride and Prejudice', 'Jane Austen', 'Literature', 1813, 'A classic novel of manners and marriage.', 'https://covers.openlibrary.org/b/isbn/9780141439518-M.jpg'),
('9780857197689', 'The Psychology of Money', 'Morgan Housel', 'Non-Fiction', 2020, 'Timeless lessons on wealth, greed, and happiness.', 'https://covers.openlibrary.org/b/isbn/9780857197689-M.jpg'),
('9780735211292', 'Atomic Habits', 'James Clear', 'Non-Fiction', 2018, 'Small changes, remarkable results.', 'https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg'),
('9781455586691', 'Deep Work', 'Cal Newport', 'Non-Fiction', 2016, 'Rules for focused success in a distracted world.', 'https://covers.openlibrary.org/b/isbn/9781455586691-M.jpg'),
('9780553380163', 'A Brief History of Time', 'Stephen Hawking', 'Science', 1988, 'From the Big Bang to black holes.', 'https://covers.openlibrary.org/b/isbn/9780553380163-M.jpg'),
('9780345539434', 'Cosmos', 'Carl Sagan', 'Science', 1980, 'A personal voyage through the universe.', 'https://covers.openlibrary.org/b/isbn/9780345539434-M.jpg'),
('9780199291151', 'The Selfish Gene', 'Richard Dawkins', 'Science', 1976, 'A gene-centred view of evolution.', 'https://covers.openlibrary.org/b/isbn/9780199291151-M.jpg'),
('9780132350884', 'Clean Code', 'Robert C. Martin', 'Technology', 2008, 'A handbook of agile software craftsmanship.', 'https://covers.openlibrary.org/b/isbn/9780132350884-M.jpg'),
('9780135957059', 'The Pragmatic Programmer', 'David Thomas & Andrew Hunt', 'Technology', 2019, 'Your journey to mastery, 20th anniversary edition.', 'https://covers.openlibrary.org/b/isbn/9780135957059-M.jpg'),
('9780262033848', 'Introduction to Algorithms', 'Thomas H. Cormen', 'Technology', 2009, 'The comprehensive algorithms reference.', 'https://covers.openlibrary.org/b/isbn/9780262033848-M.jpg'),
('9780062316097', 'Sapiens', 'Yuval Noah Harari', 'History', 2015, 'A brief history of humankind.', 'https://covers.openlibrary.org/b/isbn/9780062316097-M.jpg'),
('9780393354324', 'Guns, Germs, and Steel', 'Jared Diamond', 'History', 1997, 'The fates of human societies.', 'https://covers.openlibrary.org/b/isbn/9780393354324-M.jpg'),
('9789715693004', 'Noli Me Tangere', 'José Rizal', 'Literature', 1887, 'The novel that stirred the Philippine revolution.', 'https://covers.openlibrary.org/b/isbn/9780143039693-M.jpg');

-- Two copies of every book (only when the book has none yet).
INSERT INTO book_copies (book_id)
SELECT b.id FROM books b CROSS JOIN (SELECT 1 n UNION SELECT 2) x
WHERE NOT EXISTS (SELECT 1 FROM book_copies c WHERE c.book_id = b.id);

INSERT IGNORE INTO meeting_rooms (name, capacity, features) VALUES
('Discussion Room A', 6, '["Whiteboard", "TV Screen", "Wi-Fi"]'),
('Discussion Room B', 8, '["Whiteboard", "Projector", "Wi-Fi"]'),
('Research Pod 1', 2, '["Quiet Zone", "Power Outlets"]'),
('Conference Hall', 20, '["Projector", "Sound System", "Air-conditioned", "Wi-Fi"]');
