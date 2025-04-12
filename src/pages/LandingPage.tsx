import { Book, Monitor, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-[#00337C]">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <img
              src="https://qcu.edu.ph/wp-content/uploads/2021/10/cropped-qculogopng-1-copy-300x300.png"
              alt="QCU Logo"
              className="h-12 w-12"
            />
            <span className="text-white text-xl font-semibold">Quezon City University Library</span>
          </div>
          <button 
            onClick={() => navigate('/login')}
            className="bg-[#0000FF] text-white px-8 py-2 rounded-full font-semibold hover:bg-blue-700 transition-colors"
          >
            LOGIN
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative">
        <div className="grid grid-cols-2">
          {/* Left Side - Content */}
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1532012197267-da84d127e765?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
              alt="Library"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#00337C]/90 to-transparent flex items-center">
              <div className="p-12 text-white">
                <h1 className="text-5xl font-bold mb-4">Welcome to</h1>
                <h2 className="text-4xl font-bold mb-6">Quezon City University Library</h2>
                <div className="space-y-2 text-lg">
                  <p>Search books</p>
                  <p>Meeting room reservations</p>
                  <p>and Explore library resources</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Services */}
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1541339907198-e08756dedf3f?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
              alt="QCU Building"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-[#00337C]/90 to-transparent" />
            
            {/* Services Overlay */}
            <div className="absolute bottom-0 right-0 backdrop-blur-md bg-white/30 p-8 rounded-tl-[3rem] text-white">
              <div className="relative">
                <div className="inline-block bg-[#0000FF] text-white px-6 py-2 rounded-full mb-6">
                  Services
                </div>
                <div className="grid grid-cols-1 gap-6">
                  <ServiceCard
                    icon={<Search className="w-8 h-8" />}
                    title="Book Search & Borrowing"
                  />
                  <ServiceCard
                    icon={<Monitor className="w-8 h-8" />}
                    title="Digital Resources & E-Library"
                  />
                  <ServiceCard
                    icon={<Book className="w-8 h-8" />}
                    title="Research Assistance"
                  />
                </div>
                <div className="mt-6 bg-[#0000FF] text-white py-2 px-6 rounded-full text-sm text-center">
                  Library Hours: Mon-Fri (8:00 AM - 6:00 PM)
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-[#00337C] text-white">
        <div className="container mx-auto flex justify-between items-start py-4 px-6">
          <div className="flex flex-col">
            <h3 className="text-xl font-semibold mb-2">Quezon City University Library</h3>
            <div className="space-y-1 text-sm">
              <p>673 Quirino Highway, San Bartolome, Quezon City</p>
              <p>8988-3135 | 8806-3470</p>
              <p>Library@qcu.edu.ph</p>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <h3 className="text-xl font-semibold mb-2">Follow Us</h3>
            <div className="flex gap-4 text-sm">
              <a href="#" className="hover:underline">@qculibrary</a>
              <a href="#" className="hover:underline">qcu.edu.ph</a>
            </div>
            <a href="#" className="text-sm mt-2 hover:underline">About Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function ServiceCard({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center space-x-4 bg-white/10 backdrop-blur-sm p-4 rounded-xl hover:bg-white/20 transition-colors">
      <div className="text-white">{icon}</div>
      <span className="text-white font-medium">{title}</span>
    </div>
  );
}