import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkSession } from '../lib/api';

const SESSION_CHECK_INTERVAL = 60000; // Check every minute

export function useSession() {
  const navigate = useNavigate();
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    let intervalId: number;

    const checkUserSession = async () => {
      try {
        const response = await checkSession();
        if (!response.success) {
          navigate('/login');
        }
      } catch (error) {
        console.error('Session check failed:', error);
        navigate('/login');
      } finally {
        setIsChecking(false);
      }
    };

    // Initial check
    checkUserSession();

    // Set up periodic checks
    intervalId = window.setInterval(checkUserSession, SESSION_CHECK_INTERVAL);

    // Set up activity listeners
    const resetTimer = () => {
      checkUserSession();
    };

    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keypress', resetTimer);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keypress', resetTimer);
    };
  }, [navigate]);

  return { isChecking };
}