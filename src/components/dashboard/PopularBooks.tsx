export default function PopularBooks() {
    // This will be replaced with actual data from the API
    const popularBooks = [
      {
        title: 'The Psychology of Money',
        author: 'Morgan Housel',
        cover: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=300',
        available: true
      },
      {
        title: 'Atomic Habits',
        author: 'James Clear',
        cover: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=300',
        available: true
      },
      {
        title: 'Deep Work',
        author: 'Cal Newport',
        cover: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=300',
        available: false
      }
    ];
  
    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <h2 className="text-xl font-semibold mb-4">Popular Books</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {popularBooks.map((book, index) => (
            <div
              key={index}
              className="group relative overflow-hidden rounded-lg shadow-md hover:shadow-xl transition-shadow duration-300"
            >
              <img
                src={book.cover}
                alt={book.title}
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-4 text-white">
                <h3 className="font-medium">{book.title}</h3>
                <p className="text-sm text-gray-300">{book.author}</p>
                <div className="mt-2">
                  <span
                    className={`text-xs px-2 py-1 rounded-full ${
                      book.available
                        ? 'bg-green-500/80 text-white'
                        : 'bg-red-500/80 text-white'
                    }`}
                  >
                    {book.available ? 'Available' : 'Borrowed'}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }