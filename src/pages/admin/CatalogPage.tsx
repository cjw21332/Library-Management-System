import { Fragment, useMemo, useState } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { BookCover, Button, ConfirmDialog, ErrorState, TextField } from '../../components/ui';
import { EmptyRow, SearchInput, SkeletonRows, TableShell, td, th } from '../../components/admin/kit';
import { admin, type AdminBook, type BookInput } from '../../lib/adminApi';
import { errorMessage } from '../../lib/api';
import { useLoad } from '../../lib/useLoad';

const CATEGORIES = ['Fiction', 'History', 'Literature', 'Non-Fiction', 'Science', 'Technology'];
type FormState = { isbn: string; title: string; author: string; category: string; published_year: string; description: string; cover_url: string; copies: string };
const blank: FormState = { isbn: '', title: '', author: '', category: 'Fiction', published_year: '', description: '', cover_url: '', copies: '1' };

function validate(f: FormState) {
  const e: Partial<Record<keyof FormState, string>> = {};
  if (!/^(\d{9}[\dXx]|\d{13})$/.test(f.isbn.replace(/[\s-]/g, ''))) e.isbn = 'Use a 10 or 13 digit ISBN';
  if (!f.title.trim()) e.title = 'Enter the title';
  if (!f.author.trim()) e.author = 'Enter the author';
  if (!f.category.trim()) e.category = 'Choose a category';
  const y = Number(f.published_year);
  if (f.published_year && (!Number.isInteger(y) || y < 1000 || y > new Date().getFullYear() + 1)) e.published_year = 'Enter a valid year';
  if (f.cover_url && !/^https:\/\//i.test(f.cover_url.trim())) e.cover_url = 'Must start with https://';
  const c = Number(f.copies);
  if (!Number.isInteger(c) || c < 0 || c > 50) e.copies = 'Between 0 and 50';
  return e;
}

function BookDrawer({ book, open, onClose, onSaved, categories }:
  { book: AdminBook | null; open: boolean; onClose: () => void; onSaved: () => void; categories: string[] }) {
  const [f, setF] = useState<FormState>(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const reset = () => {
    setF(book ? {
      isbn: book.isbn, title: book.title, author: book.author, category: book.category, published_year: book.published_year ? String(book.published_year) : '',
      description: book.description ?? '', cover_url: book.cover_url ?? '', copies: String(book.total_copies),
    } : blank);
    setErrors({}); setFormError(null);
  };
  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(f);
    setErrors(er);
    if (Object.keys(er).length) return;
    const body: BookInput = {
      isbn: f.isbn.replace(/[\s-]/g, ''), title: f.title.trim(), author: f.author.trim(), category: f.category.trim(),
      published_year: f.published_year ? Number(f.published_year) : null, description: f.description.trim() || null,
      cover_url: f.cover_url.trim() || null, copies: Number(f.copies),
    };
    setSaving(true); setFormError(null);
    try {
      const res = book ? await admin.updateBook(book.id, body) : await admin.createBook(body);
      toast.success(res.message ?? 'Saved');
      onSaved(); onClose();
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Transition show={open} as={Fragment} beforeEnter={reset}>
      <Dialog onClose={() => !saving && onClose()} className="relative z-50">
        <Transition.Child as={Fragment} enter="duration-300 ease-out" enterFrom="opacity-0" enterTo="opacity-100" leave="duration-200 ease-in" leaveFrom="opacity-100" leaveTo="opacity-0">
          <div className="fixed inset-0 bg-slate-900/40" aria-hidden />
        </Transition.Child>
        <div className="fixed inset-0 flex justify-end">
          <Transition.Child as={Fragment} enter="duration-500 ease-out" enterFrom="translate-x-full" enterTo="translate-x-0" leave="duration-300 ease-in" leaveFrom="translate-x-0" leaveTo="translate-x-full">
            <Dialog.Panel className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <Dialog.Title className="text-base font-semibold text-slate-900">{book ? 'Edit book' : 'Add a book'}</Dialog.Title>
                <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
              </div>
              <form onSubmit={save} noValidate className="flex min-h-0 flex-1 flex-col">
                <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
                  {formError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
                  <div className="flex gap-4">
                    <BookCover src={f.cover_url.trim() || null} title={f.title || 'New book'} author={f.author} className="aspect-[2/3] w-24 shrink-0" />
                    <div className="flex-1 space-y-4">
                      <TextField label="Title" name="title" required maxLength={255} value={f.title} onChange={set('title')} error={errors.title} />
                      <TextField label="Author" name="author" required maxLength={150} value={f.author} onChange={set('author')} error={errors.author} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <TextField label="ISBN" name="isbn" required inputMode="numeric" maxLength={20} placeholder="9780000000000" value={f.isbn} onChange={set('isbn')} error={errors.isbn} />
                    <TextField label="Year published" name="published_year" inputMode="numeric" maxLength={4} value={f.published_year} onChange={set('published_year')} error={errors.published_year} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <label className="text-sm font-medium text-slate-700">Category <span className="text-red-500" aria-hidden>*</span>
                      <select className="field mt-1.5" value={f.category} onChange={set('category')}>
                        {[...new Set([...CATEGORIES, ...categories, f.category])].filter(Boolean).sort().map((c) => <option key={c}>{c}</option>)}
                      </select>
                    </label>
                    <TextField label="Copies" name="copies" type="number" required min={0} max={50} value={f.copies} onChange={set('copies')} error={errors.copies}
                      hint={book ? `${book.borrowed_copies} on loan now` : 'Copies on the shelf'} />
                  </div>
                  <TextField label="Cover image URL" name="cover_url" type="url" maxLength={500} placeholder="https://covers.openlibrary.org/b/isbn/….jpg" value={f.cover_url} onChange={set('cover_url')} error={errors.cover_url} />
                  <label className="block text-sm font-medium text-slate-700">Description
                    <textarea className="field mt-1.5" rows={4} maxLength={2000} value={f.description} onChange={set('description')} />
                  </label>
                </div>
                <div className="flex justify-end gap-2 border-t border-slate-200 px-6 py-4">
                  <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
                  <Button type="submit" loading={saving}>{book ? 'Save changes' : 'Add to catalog'}</Button>
                </div>
              </form>
            </Dialog.Panel>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition>
  );
}

export default function CatalogPage() {
  const { data, error, loading, reload } = useLoad(() => admin.books(), []);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [drawer, setDrawer] = useState<{ open: boolean; book: AdminBook | null }>({ open: false, book: null });
  const [del, setDel] = useState<AdminBook | null>(null);
  const [busy, setBusy] = useState(false);
  const books = useMemo(() => data ?? [], [data]);
  const categories = useMemo(() => [...new Set(books.map((b) => b.category))].sort(), [books]);
  const rows = books.filter((b) => (!category || b.category === category) &&
    (!query.trim() || `${b.title} ${b.author} ${b.isbn}`.toLowerCase().includes(query.trim().toLowerCase())));

  const remove = async () => {
    if (!del) return;
    setBusy(true);
    try {
      await admin.deleteBook(del.id);
      toast.success(`${del.title} removed from the catalog`);
      setDel(null);
      reload();
    } catch (e) {
      toast.error(errorMessage(e));
      setDel(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row">
          <SearchInput value={query} onChange={setQuery} placeholder="Search title, author or ISBN" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15">
            <option value="">All categories</option>
            {categories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <Button onClick={() => setDrawer({ open: true, book: null })}><Plus className="h-4 w-4" aria-hidden /> Add book</Button>
      </div>

      {error ? <ErrorState message={error} onRetry={reload} /> : (
        <TableShell loading={loading && !!data} empty={!loading && rows.length === 0 ? <EmptyRow>No books match.</EmptyRow> : undefined}>
          {loading && !data ? <SkeletonRows /> : rows.length > 0 && (
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/60"><tr>
                <th className={th}>Title</th><th className={th}>ISBN</th><th className={th}>Category</th><th className={th}>Copies</th><th className={th}>Borrowed</th><th className={th}><span className="sr-only">Actions</span></th>
              </tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((b) => {
                  const total = Number(b.total_copies), avail = Number(b.available_copies);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/60">
                      <td className={td}><div className="flex items-center gap-3">
                        <BookCover compact src={b.cover_url} title={b.title} className="h-12 w-9 shrink-0" />
                        <div className="min-w-0"><p className="truncate font-medium text-slate-900">{b.title}</p><p className="truncate text-xs text-slate-500">{b.author}{b.published_year ? ` · ${b.published_year}` : ''}</p></div>
                      </div></td>
                      <td className={`${td} font-mono text-xs text-slate-500`}>{b.isbn}</td>
                      <td className={`${td} text-slate-600`}>{b.category}</td>
                      <td className={td}>
                        <p className="tabular-nums text-slate-700">{avail} of {total} on shelf</p>
                        <div className="mt-1 flex h-1.5 w-24 gap-[2px] overflow-hidden rounded-full bg-slate-100" aria-hidden>
                          {total > 0 && <span className="rounded-full" style={{ width: `${(avail / total) * 100}%`, background: '#3561cc' }} />}
                          {total - avail > 0 && <span className="rounded-full" style={{ width: `${((total - avail) / total) * 100}%`, background: '#d08c00' }} />}
                        </div>
                      </td>
                      <td className={`${td} tabular-nums text-slate-600`}>{b.times_borrowed}×</td>
                      <td className={`${td} text-right`}>
                        <div className="flex justify-end gap-1">
                          <button onClick={() => setDrawer({ open: true, book: b })} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label={`Edit ${b.title}`}><Pencil className="h-4 w-4" /></button>
                          <button onClick={() => setDel(b)} className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${b.title}`}><Trash2 className="h-4 w-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </TableShell>
      )}
      <BookDrawer open={drawer.open} book={drawer.book} categories={categories} onClose={() => setDrawer((d) => ({ ...d, open: false }))} onSaved={reload} />
      <ConfirmDialog open={!!del} loading={busy} tone="danger" onClose={() => !busy && setDel(null)} onConfirm={remove} title="Delete this book?" confirmLabel="Delete book"
        body={del && <><b>{del.title}</b> and its copies will be removed from the catalog. Books with any loan history are kept for student records and cannot be deleted; set their copies to zero instead.</>} />
    </div>
  );
}
