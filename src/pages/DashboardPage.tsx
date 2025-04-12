import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from '../hooks/useSession';
import { Book, History, Search, UserCircle, BookOpen, BookX, Users } from 'lucide-react';
import DashboardLayout from '../components/layouts/DashboardLayout';
import WelcomeSection from '../components/dashboard/WelcomeSection';
import QuickActions from '../components/dashboard/QuickActions';
import RecentBorrowings from '../components/dashboard/RecentBorrowings';
import PopularBooks from '../components/dashboard/PopularBooks';
import SearchBooksPage from './SearchBooksPage';
import BorrowingHistoryPage from './BorrowingHistoryPage';
import ReturnBookPage from './ReturnBookPage';
import UserProfilePage from './UserProfilePage';
import RoomReservationPage from './RoomReservationPage';
import { logout } from '../lib/api';
import { Toaster } from 'react-hot-toast';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { isChecking } = useSession();
  const [currentSection, setCurrentSection] = useState('dashboard');

  useEffect(() => {
    if (!isChecking && !localStorage.getItem('isAuthenticated')) {
      navigate('/login');
    }
  }, [isChecking, navigate]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <Book className="w-5 h-5" /> },
    { id: 'search', label: 'Search Books', icon: <Search className="w-5 h-5" /> },
    { id: 'borrow', label: 'Borrow Book', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'return', label: 'Return Book', icon: <BookX className="w-5 h-5" /> },
    { id: 'history', label: 'History', icon: <History className="w-5 h-5" /> },
    { id: 'rooms', label: 'Meeting Rooms', icon: <Users className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <UserCircle className="w-5 h-5" /> },
  ];

  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-900"></div>
      </div>
    );
  }

  const renderContent = () => {
    switch (currentSection) {
      case 'dashboard':
        return (
          <div className="space-y-6">
            <WelcomeSection />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <QuickActions />
              <RecentBorrowings />
            </div>
            <PopularBooks />
          </div>
        );
      case 'search':
        return <SearchBooksPage />;
      case 'borrow':
        return <SearchBooksPage />; // Reuse search page with borrow focus
      case 'return':
        return <ReturnBookPage />;
      case 'history':
        return <BorrowingHistoryPage />;
      case 'rooms':
        return <RoomReservationPage />;
      case 'profile':
        return <UserProfilePage />;
      default:
        return null;
    }
  };

  return (
    <>
      <DashboardLayout
        navigationItems={navigationItems}
        currentSection={currentSection}
        onNavigate={setCurrentSection}
        onLogout={handleLogout}
      >
        {renderContent()}
      </DashboardLayout>
      <Toaster position="top-right" />
    </>
  );
}