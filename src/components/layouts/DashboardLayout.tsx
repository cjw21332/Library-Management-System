import { ReactNode } from 'react';
import { LogOut } from 'lucide-react';

interface NavigationItem {
  id: string;
  label: string;
  icon: ReactNode;
}

interface Props {
  children: ReactNode;
  navigationItems: NavigationItem[];
  currentSection: string;
  onNavigate: (section: string) => void;
  onLogout: () => void;
}

export default function DashboardLayout({
  children,
  navigationItems,
  currentSection,
  onNavigate,
  onLogout
}: Props) {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 bg-blue-900 text-white shadow-xl transform transition-transform duration-300 ease-in-out z-30">
        <div className="h-full flex flex-col">
          {/* Logo */}
          <div className="p-4 flex items-center space-x-3 border-b border-blue-800">
            <img
              src="https://qcu.edu.ph/wp-content/uploads/2021/10/cropped-qculogopng-1-copy-300x300.png"
              alt="QCU Logo"
              className="h-10 w-10"
            />
            <span className="text-lg font-semibold">QCU Library</span>
          </div>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto py-4">
            <ul className="space-y-1">
              {navigationItems.map((item) => (
                <li key={item.id}>
                  <button
                    onClick={() => onNavigate(item.id)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 text-sm transition-colors duration-200 ${
                      currentSection === item.id
                        ? 'bg-blue-800 text-white'
                        : 'text-blue-100 hover:bg-blue-800/50'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="p-4 flex items-center space-x-3 text-sm text-blue-100 hover:bg-blue-800/50 transition-colors duration-200 border-t border-blue-800"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}