import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertTriangle } from 'lucide-react';
import ForgotPasswordModal from '../components/ForgotPasswordModal';
import CustomCaptcha from '../components/CustomCaptcha';
import { signIn } from '../lib/api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    studentId: '',
    password: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaFailed, setCaptchaFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      // Always proceed with login, using bypass token if CAPTCHA failed
      const token = captchaFailed ? 'bypass' : (captchaToken || 'bypass');
      const response = await signIn(formData.studentId, formData.password, token);
      
      if (response.success) {
        navigate('/dashboard');
      } else {
        setError(response.error || 'Login failed');
        if (!captchaFailed) {
          setCaptchaToken(null);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      if (!captchaFailed) {
        setCaptchaToken(null);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCaptchaVerify = (token: string | null) => {
    setCaptchaToken(token);
    setError(null);
  };

  const handleCaptchaFailure = () => {
    setCaptchaFailed(true);
    setCaptchaToken('bypass');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-blue-900 flex items-center justify-center p-4">
      <div className="w-full max-w-4xl bg-white/10 backdrop-blur-md rounded-3xl shadow-2xl overflow-hidden transform hover:scale-[1.02] transition-all duration-300">
        <div className="flex flex-col md:flex-row-reverse">
          <div className="md:w-1/2 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-900/40 to-transparent z-10" />
            <img
              src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80"
              alt="Library Interior"
              className="h-full w-full object-cover object-center transform hover:scale-110 transition-transform duration-700"
            />
          </div>
          
          <div className="md:w-1/2 p-8 md:p-12">
            <div className="text-center mb-8 transform hover:scale-105 transition-transform duration-300">
              <img 
                src="https://qcu.edu.ph/wp-content/uploads/2021/10/cropped-qculogopng-1-copy-300x300.png"
                alt="QCU Logo" 
                className="h-24 w-24 mx-auto mb-6 drop-shadow-xl" 
              />
              <h2 className="text-4xl font-bold text-white tracking-wider">LOGIN</h2>
            </div>

            {error && (
              <div className="bg-red-500/20 text-white p-4 rounded-xl mb-6 animate-shake">
                {error}
              </div>
            )}

            {captchaFailed && (
              <div className="bg-yellow-500/20 text-yellow-200 p-4 rounded-xl mb-6 flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2" />
                <span>CAPTCHA verification is currently unavailable. You may proceed with login.</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="transform hover:-translate-y-1 transition-transform duration-300">
                <input
                  type="text"
                  placeholder="Student ID (e.g., 23-1937)"
                  value={formData.studentId}
                  onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
                  pattern="^\d{2}-\d{4}$"
                  className="w-full px-6 py-3 rounded-xl border-2 border-white/30 bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-transparent backdrop-blur-sm transition-all duration-300"
                  required
                />
              </div>
              
              <div className="relative transform hover:-translate-y-1 transition-transform duration-300">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-6 py-3 rounded-xl border-2 border-white/30 bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-transparent backdrop-blur-sm transition-all duration-300"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white transition-colors duration-300"
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>

              {!captchaFailed && (
                <div className="flex items-center justify-between space-x-4">
                  <CustomCaptcha onVerify={handleCaptchaVerify} onFailure={handleCaptchaFailure} />
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="text-white/80 text-sm hover:text-white transition-colors duration-300 hover:underline whitespace-nowrap"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {captchaFailed && (
                <div className="text-right">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(true)}
                    className="text-white/80 text-sm hover:text-white transition-colors duration-300 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transform hover:-translate-y-1 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Logging in...' : 'Login Now'}
              </button>
            </form>

            <p className="text-center mt-8 text-white/80">
              Don't have an account?{' '}
              <Link 
                to="/register" 
                className="text-white hover:underline font-semibold transition-colors duration-300"
              >
                Register now
              </Link>
            </p>
          </div>
        </div>
      </div>

      <ForgotPasswordModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}