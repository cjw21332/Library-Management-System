import { Link } from 'react-router-dom';
import { BookX } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center px-6 text-center">
      <div>
        <BookX className="mx-auto h-12 w-12 text-brand-700" aria-hidden />
        <p className="mt-6 text-sm font-semibold text-brand-700">404</p>
        <h1 className="mt-2 font-display text-3xl font-bold">This page is checked out</h1>
        <p className="mt-2 text-slate-500">We couldn't find what you were looking for.</p>
        <Link to="/" className="mt-6 inline-flex rounded-xl bg-brand-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-900">Back to home</Link>
      </div>
    </div>
  );
}
