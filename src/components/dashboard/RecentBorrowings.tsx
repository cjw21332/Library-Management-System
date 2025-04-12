export default function RecentBorrowings() {
    // This will be replaced with actual data from the API
    const recentBooks = [
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        dueDate: '2025-04-15',
        status: 'active'
      },
      {
        title: '1984',
        author: 'George Orwell',
        dueDate: '2025-04-20',
        status: 'active'
      }
    ];
  
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Recent Borrowings</h2>
        <div className="space-y-4">
          {recentBooks.map((book, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-4 rounded-lg bg-gray-50"
            >
              <div>
                <h3 className="font-medium">{book.title}</h3>
                <p className="text-sm text-gray-500">{book.author}</p>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium">Due: {book.dueDate}</div>
                <div className="text-xs px-2 py-1 rounded-full bg-green-100 text-green-700">
                  Active
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }