import { Search, BookOpen, BookX, History } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function QuickActions() {
  const navigate = useNavigate();

  const actions = [
    {
      icon: <Search className="w-6 h-6" />,
      label: 'Search Books',
      description: 'Find books by title, author, or category',
      action: () => navigate('/search'),
      color: 'bg-green-500'
    },
    {
      icon: <BookOpen className="w-6 h-6" />,
      label: 'Borrow Book',
      description: 'Request to borrow available books',
      action: () => navigate('/borrow'),
      color: 'bg-blue-500'
    },
    {
      icon: <BookX className="w-6 h-6" />,
      label: 'Return Book',
      description: 'Return your borrowed books',
      action: () => navigate('/return'),
      color: 'bg-yellow-500'
    },
    {
      icon: <History className="w-6 h-6" />,
      label: 'View History',
      description: 'Check your borrowing history',
      action: () => navigate('/history'),
      color: 'bg-purple-500'
    }
  ];

  return (
    <div className="bg-white rounded-xl shadow-md p-6">
      <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {actions.map((action, index) => (
          <button
            key={index}
            onClick={action.action}
            className="flex items-start space-x-4 p-4 rounded-lg hover:bg-gray-50 transition-colors duration-200"
          >
            <div className={`${action.color} p-3 rounded-lg text-white`}>
              {action.icon}
            </div>
            <div className="text-left">
              <h3 className="font-medium">{action.label}</h3>
              <p className="text-sm text-gray-500">{action.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}