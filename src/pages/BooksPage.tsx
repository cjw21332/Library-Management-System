import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen, CheckCircle2, Search, SearchX, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Badge, BookCover, Button, EmptyState, ErrorState, Modal, PageHeader } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { dueLabel } from '../lib/format';
import { useLoad } from '../lib/useLoad';
import type { Book } from '../types/api';

const sorts = [
  { value: 'title', label: 'Title A–Z' },
  { value: 'author', label: 'Author A–Z' },
  { value: 'popular', label: 'Most borrowed' },
  { value: 'newest', label: 'Newest' },
];

function Availability({ book }: { book: Book }) {
  if (book.borrowed_by_me) return <Badge tone="blue"><CheckCircle2 className="h-3 w-3" /> On loan to you</Badge>;
  if (book.available_copies > 0) return <Badge tone="green">{book.available_copies} of {book.total_copies} available</Badge>;
  return <Badge tone="slate">All copies out</Badge>;
}

export default function BooksPage() {
  const [params, setParams] = useSearchParams();
  const search = params.get('search') ?? '';
  const category = params.get('category') ?? '';
  const sort = params.get('sort') ?? 'title';
  const available = params.get('available') === '1';
  const [query, setQuery] = useState(search);
  const [selected, setSelected] = useState<Book | null>(null);
  const [borrowing, setBorrowing] = useState(false);

  // Read the live URL: react-router v6's setParams closes over the params of the render that created it,
  // so the debounced search would otherwise overwrite a filter chosen in the meantime.
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(window.location.search);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  // Debounce typing into the URL (which triggers the fetch).
  useEffect(() => {
    const t = setTimeout(() => query.trim() !== search && update('search', query.trim()), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const { data, error, loading, reload } = useLoad(() => api.books({ search, category, sort, available }), [search, category, sort, available]);
  const books = data?.books ?? [];

  const borrow = async (book: Book) => {
    setBorrowing(true);
    try {
      const res = await api.borrow(book.id);
      toast.success(
        <span>
          <b>{book.title}</b> is on loan to you. {res.data && dueLabel(res.data.due_date).text}.{' '}
          <Link to="/loans" className="font-semibold underline">View loans</Link>
        </span>,
        { duration: 6000 },
      );
      setSelected(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e, 'Could not borrow this book'));
    } finally {
      setBorrowing(false);
    }
  };

  return (
    <div>
      <PageHeader title="Browse books" description="Search the catalog and borrow up to 3 books for 14 days each." />

      <div className="card mb-6 space-y-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              type="search" value={query} onChange={(e) => setQuery(e.target.value)} maxLength={100}
              placeholder="Search by title, author or ISBN" aria-label="Search books" className="field pl-10 pr-10"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-700" aria-label="Clear search">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <select value={sort} onChange={(e) => update('sort', e.target.value === 'title' ? '' : e.target.value)} className="field w-auto" aria-label="Sort by">
              {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <label className="flex cursor-pointer select-none items-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 px-3.5 text-sm text-slate-700 hover:bg-slate-50">
              <input type="checkbox" checked={available} onChange={(e) => update('available', e.target.checked ? '1' : '')} className="h-4 w-4 rounded border-slate-300 text-brand-700 focus:ring-brand-500" />
              Available only
            </label>
          </div>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {['', ...(data?.categories ?? [])].map((c) => (
            <button
              key={c || 'all'} onClick={() => update('category', c)} aria-pressed={category === c}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${category === c ? 'bg-brand-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
            >
              {c || 'All'}
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => <div key={i} className="skeleton aspect-[2/3] rounded-xl" />)}
        </div>
      ) : books.length === 0 ? (
        <EmptyState icon={<SearchX className="h-6 w-6" />} title="No books match your search"
          action={<Button variant="secondary" onClick={() => { setQuery(''); setParams({}, { replace: true }); }}>Clear filters</Button>}>
          Try a different keyword or category, or turn off “Available only”.
        </EmptyState>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500" aria-live="polite">{books.length} book{books.length !== 1 && 's'} found</p>
          <div className={`grid grid-cols-2 gap-x-5 gap-y-8 transition-opacity sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 ${loading ? 'opacity-60' : ''}`}>
            {books.map((b, i) => (
              <motion.button
                key={b.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 10) * 0.03 }}
                onClick={() => setSelected(b)} className="group text-left focus:outline-none"
              >
                <BookCover src={b.cover_url} title={b.title} author={b.author}
                  className="aspect-[2/3] w-full shadow-sm ring-brand-500 ring-offset-2 transition group-hover:-translate-y-1 group-hover:shadow-lg group-focus-visible:ring-2" />
                <p className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-slate-900">{b.title}</p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{b.author}</p>
                <div className="mt-2"><Availability book={b} /></div>
              </motion.button>
            ))}
          </div>
        </>
      )}

      <Modal open={!!selected} onClose={() => !borrowing && setSelected(null)} title={selected?.title ?? ''} size="lg">
        {selected && (
          <div className="flex flex-col gap-6 sm:flex-row">
            <BookCover src={selected.cover_url} title={selected.title} author={selected.author} className="mx-auto aspect-[2/3] w-40 shrink-0 shadow-md sm:mx-0" />
            <div className="flex flex-1 flex-col">
              <p className="text-slate-600">by <span className="font-medium text-slate-900">{selected.author}</span></p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone="blue">{selected.category}</Badge>
                {selected.published_year && <Badge>{selected.published_year}</Badge>}
                <Availability book={selected} />
              </div>
              {selected.description && <p className="mt-4 text-sm leading-relaxed text-slate-600">{selected.description}</p>}
              <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-500">
                <div><dt className="font-medium text-slate-700">ISBN</dt><dd>{selected.isbn}</dd></div>
                <div><dt className="font-medium text-slate-700">Times borrowed</dt><dd>{selected.times_borrowed}</dd></div>
              </dl>
              <div className="mt-6 flex gap-2 sm:mt-auto sm:pt-6">
                {selected.borrowed_by_me ? (
                  <Link to="/loans" className="inline-flex flex-1 items-center justify-center rounded-xl bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-800 hover:bg-brand-100">
                    You have this book · Manage loan
                  </Link>
                ) : (
                  <Button className="flex-1" onClick={() => borrow(selected)} loading={borrowing} disabled={selected.available_copies < 1}>
                    <BookOpen className="h-4 w-4" /> {selected.available_copies > 0 ? 'Borrow for 14 days' : 'No copies available'}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
