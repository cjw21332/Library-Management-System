import { useState, useEffect, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import axios, { AxiosError } from 'axios';
import type { ApiResponse, CaptchaChallenge, CaptchaVerification } from '../types/api';

const API_URL = 'http://localhost/qcu_library/my-project/api';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second delay between retries

interface Props {
  onVerify: (token: string | null) => void;
  onFailure: () => void;
}

export default function CustomCaptcha({ onVerify, onFailure }: Props) {
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
      'Content-Type': 'application/json',
    },
    timeout: 5000,
  });

  const fetchChallenge = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      setAnswer('');
      
      const response = await api.get<ApiResponse<CaptchaChallenge>>('/get_captcha.php');
      
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.error || 'Failed to fetch challenge');
      }

      const { sessionToken, imageUrl, category } = response.data.data;
      setSessionToken(sessionToken);
      setImageUrl(imageUrl);
      setCategory(category);
      setRetryCount(0);
    } catch (err) {
      console.error('CAPTCHA error:', err);
      
      if (retryCount >= MAX_RETRIES - 1) {
        onFailure(); // Notify parent component that CAPTCHA failed after max retries
      } else {
        setRetryCount(prev => prev + 1);
        setTimeout(() => {
          fetchChallenge();
        }, RETRY_DELAY);
      }
    } finally {
      setIsLoading(false);
    }
  }, [api, retryCount, onFailure]);

  const verifyAnswer = async () => {
    if (!sessionToken || !answer.trim()) return;

    try {
      setIsLoading(true);
      setError(null);

      const response = await api.post<ApiResponse<CaptchaVerification>>('/verify_captcha.php', {
        sessionToken,
        answer: answer.trim(),
      });

      if (response.data.success) {
        onVerify(sessionToken);
      } else {
        setError(response.data.error || 'Verification failed');
        onVerify(null);
        fetchChallenge();
      }
    } catch (err) {
      const error = err as AxiosError<ApiResponse>;
      setError(error.response?.data?.error || 'Verification failed. Please try again.');
      onVerify(null);
      
      // If verification fails due to server error, trigger failure callback
      if (error.response?.status === 500) {
        onFailure();
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChallenge();
  }, [fetchChallenge]);

  if (error) {
    return (
      <div className="bg-red-500/10 text-red-500 p-4 rounded-lg text-sm flex items-center justify-between">
        <span>{error}</span>
        <button
          onClick={() => fetchChallenge()}
          className="ml-2 text-red-500 hover:text-red-600 disabled:opacity-50 p-2"
          disabled={isLoading}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (!imageUrl || !category) {
    return (
      <div className="animate-pulse bg-gray-200 rounded-lg h-32 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="relative">
        <img
          src={imageUrl}
          alt="CAPTCHA challenge"
          className="w-full rounded-lg shadow-sm"
          onError={() => onFailure()}
        />
        <button
          onClick={() => fetchChallenge()}
          className="absolute top-2 right-2 p-2 bg-white/80 rounded-full hover:bg-white disabled:opacity-50 transition-all duration-300"
          disabled={isLoading}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
      
      <div className="space-y-2">
        <p className="text-sm text-gray-600">
          Select all {category}
        </p>
        <input
          type="text"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-all duration-300"
          placeholder="Enter your answer"
          disabled={isLoading}
        />
        <button
          onClick={verifyAnswer}
          className="w-full py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 transition-all duration-300"
          disabled={isLoading || !answer.trim()}
        >
          {isLoading ? (
            <span className="flex items-center justify-center">
              <span className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-white mr-2"></span>
              Verifying...
            </span>
          ) : (
            'Verify'
          )}
        </button>
      </div>
    </div>
  );
}