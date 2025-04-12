import { Book } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="bg-blue-700 text-white p-4">
      <div className="container mx-auto flex justify-between items-center">
        <Link to="/" className="flex items-center space-x-2">
          <img src="/qcu-logo.png" alt="QCU Logo" className="h-10 w-10" />
          <span className="text-xl font-bold">QCU Library</span>
        </Link>
        <Link
          to="/login"
          className="bg-white text-blue-700 px-6 py-2 rounded-full font-semibold hover:bg-blue-50 transition"
        >
          LOGIN
        </Link>
      </div>
    </nav>
  );
}