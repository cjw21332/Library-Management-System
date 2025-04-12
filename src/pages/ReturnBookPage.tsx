import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { BookX, Clock, Calendar, Loader } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

interface Borrowing {
  id: string;
  title: string;
  author: string;
  borrowed_at: string;
  due_date: string;
  cover_url: string;
}

export default function ReturnBookPage() {
  const [borrowings, setBorrowings] = useState<Borrowing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBorrowings();
  }, []);

  const fetchBorrowings = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/history.php');
      setBorrowings(response.data.data.filter((b: Borrowing) => !b.returned_at));
    } catch (error) {
      toast.error('Failed to fetch borrowed books');
    } finally {
      setLoading(false);
    }
  };

  const handleReturn = async (borrowingId: string) => {
    try {
      await axios.post('/api/return.php', { borrowing_id: borrowingId });
      toast.success('Book returned successfully');
      fetchBorrowings();
    } catch (error) {
      toast.error('Failed to return book');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-8 h-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Return Books</h1>

      {borrowings.length === 0 ? (
        <div className="text-center py-12">
          <BookX className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-600">No books to return</h2>
          <p className="text-gray-500">You don't have any books checked out at the moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {borrowings.map((book) => (
            <motion.div
              key={book.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300"
            >
              <div className="relative h-48">
                <img
                  src={book.cover_url || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=500'}
                  alt={book.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <h3 className="text-white font-semibold text-lg truncate">
                    {book.title}
                  </h3>
                  <p className="text-gray-200 text-sm">{book.author}</p>
                </div>
              </div>

              <div className="p-4">
                <div className="space-y-2 mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <Clock className="w-4 h-4 mr-2" />
                    <span>Borrowed: {format(new Date(book.borrowed_at), 'MMM d, yyyy')}</span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <Calendar className="w-4 h-4 mr-2" />
                    <span>Due: {format(new Date(book.due_date), 'MMM d, yyyy')}</span>
                  </div>
                </div>

                <button
                  onClick={() => handleReturn(book.id)}
                  className="w-full py-2 flex items-center justify-center gap-2 rounded-lg bg-blue-500 text-white hover:bg-blue-600 transition-colors duration-300"
                >
                  <BookX className="w-5 h-5" />
                  Return Book
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}