import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { History, Clock, Calendar, CheckCircle, XCircle, Loader } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

interface BorrowingRecord {
  id: string;
  title: string;
  author: string;
  borrowed_at: string;
  due_date: string;
  returned_at: string | null;
  status: string;
  cover_url: string;
}

export default function BorrowingHistoryPage() {
  const [history, setHistory] = useState<BorrowingRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const response = await axios.get('/api/history.php');
      setHistory(response.data.data);
    } catch (error) {
      toast.error('Failed to fetch borrowing history');
    } finally {
      setLoading(false);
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
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Borrowing History</h1>

      {history.length === 0 ? (
        <div className="text-center py-12">
          <History className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h2 className="text-xl font-semibold text-gray-600">No borrowing history</h2>
          <p className="text-gray-500">You haven't borrowed any books yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {history.map((record) => (
            <motion.div
              key={record.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition-all duration-300"
            >
              <div className="md:flex">
                <div className="md:w-1/4 h-48 md:h-auto relative">
                  <img
                    src={record.cover_url || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=500'}
                    alt={record.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                
                <div className="p-6 md:w-3/4">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-1">
                        {record.title}
                      </h3>
                      <p className="text-gray-600">{record.author}</p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-medium ${
                        record.status === 'returned'
                          ? 'bg-green-100 text-green-800'
                          : record.status === 'overdue'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-blue-100 text-blue-800'
                      }`}
                    >
                      {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex items-center text-gray-600">
                      <Clock className="w-5 h-5 mr-2" />
                      <div>
                        <p className="text-sm font-medium">Borrowed</p>
                        <p>{format(new Date(record.borrowed_at), 'MMM d, yyyy')}</p>
                      </div>
                    </div>

                    <div className="flex items-center text-gray-600">
                      <Calendar className="w-5 h-5 mr-2" />
                      <div>
                        <p className="text-sm font-medium">Due Date</p>
                        <p>{format(new Date(record.due_date), 'MMM d, yyyy')}</p>
                      </div>
                    </div>

                    {record.returned_at && (
                      <div className="flex items-center text-gray-600">
                        <CheckCircle className="w-5 h-5 mr-2 text-green-500" />
                        <div>
                          <p className="text-sm font-medium">Returned</p>
                          <p>{format(new Date(record.returned_at), 'MMM d, yyyy')}</p>
                        </div>
                      </div>
                    )}

                    {record.status === 'overdue' && !record.returned_at && (
                      <div className="flex items-center text-red-600">
                        <XCircle className="w-5 h-5 mr-2" />
                        <div>
                          <p className="text-sm font-medium">Overdue</p>
                          <p>Please return as soon as possible</p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}