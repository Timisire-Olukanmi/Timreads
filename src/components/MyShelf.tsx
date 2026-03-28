import React, { useState, useEffect } from 'react';
import { supabase } from '../supabase';
import { useAuth } from '../context/AuthContext';
import { Book } from '../types';
import { Plus, Video, Trash2, ShieldCheck } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';

export default function MyShelf() {
  const { user } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    genre: 'Fiction',
    buy_now_price: 0,
  });

  useEffect(() => {
    if (!user) return;

    const fetchMyBooks = async () => {
      const { data, error } = await supabase
        .from('books')
        .select('*')
        .eq('owner_id', user.id);

      if (error) {
        console.error('Error fetching my books:', error);
      } else {
        setBooks(data as Book[]);
      }
    };

    fetchMyBooks();

    // Subscribe to changes
    const channel = supabase
      .channel(`my_shelf:${user.id}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'books', 
        filter: `owner_id=eq.${user.id}` 
      }, () => {
        fetchMyBooks();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const handleAddBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const { error } = await supabase
        .from('books')
        .insert([{
          ...newBook,
          owner_id: user.id,
          status: 'available',
          created_at: new Date().toISOString(),
        }]);

      if (error) throw error;

      setIsAdding(false);
      setNewBook({ title: '', genre: 'Fiction', buy_now_price: 0 });
    } catch (error) {
      console.error("Failed to add book:", error);
      alert("Failed to add book. Please try again.");
    }
  };

  const handleDeleteBook = async (bookId: string) => {
    if (!confirm("Are you sure you want to delete this listing?")) return;

    const { error } = await supabase
      .from('books')
      .delete()
      .eq('id', bookId);

    if (error) {
      console.error("Failed to delete book:", error);
      alert("Failed to delete book.");
    }
  };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold mb-1">My Shelf</h2>
          <p className="text-text-muted text-sm">Manage your collection and listings.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-primary text-white p-3 rounded-full shadow-lg shadow-primary/20"
        >
          <Plus />
        </button>
      </div>

      {isAdding && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-bg-card border border-border-subtle rounded-3xl p-6 w-full max-w-sm">
            <h3 className="text-xl font-bold mb-4">List a New Book</h3>
            <form onSubmit={handleAddBook} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-1 block">Title</label>
                <input 
                  required
                  value={newBook.title}
                  onChange={e => setNewBook({...newBook, title: e.target.value})}
                  className="w-full bg-bg-main border-border-subtle rounded-xl px-4 py-2 text-text-main"
                  placeholder="The Great Gatsby"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-1 block">Genre</label>
                  <select 
                    value={newBook.genre}
                    onChange={e => setNewBook({...newBook, genre: e.target.value})}
                    className="w-full bg-bg-main border-border-subtle rounded-xl px-4 py-2 text-text-main"
                  >
                    <option>Fiction</option>
                    <option>Philosophy</option>
                    <option>History</option>
                    <option>Sci-Fi</option>
                    <option>Mystery</option>
                  </select>
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-1 block">Price ($)</label>
                  <input 
                    type="number"
                    required
                    value={newBook.buy_now_price}
                    onChange={e => setNewBook({...newBook, buy_now_price: parseFloat(e.target.value)})}
                    className="w-full bg-bg-main border-border-subtle rounded-xl px-4 py-2 text-text-main"
                  />
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button 
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="flex-1 bg-bg-main text-text-muted py-3 rounded-xl font-bold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="flex-1 bg-primary text-white py-3 rounded-xl font-bold"
                >
                  List Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {books.map(book => (
          <div key={book.id} className="bg-bg-card rounded-2xl overflow-hidden border border-border-subtle group">
            <div className="aspect-[3/4] relative">
              <img 
                src={`https://picsum.photos/seed/${book.title}/400/600`} 
                alt={book.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-2 left-2">
                <span className={cn(
                  "text-[8px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider",
                  book.status === 'available' ? "bg-green-500 text-white" : 
                  book.status === 'sold' ? "bg-slate-500 text-white" : "bg-primary text-white"
                )}>
                  {book.status}
                </span>
              </div>
              {book.status === 'vaulted' && (
                <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px] flex items-center justify-center">
                  <ShieldCheck className="text-white w-10 h-10 drop-shadow-lg" />
                </div>
              )}
            </div>
            <div className="p-3">
              <h4 className="font-bold text-sm truncate">{book.title}</h4>
              <p className="text-[10px] text-text-muted italic">{book.genre}</p>
              <div className="flex items-center justify-between mt-2">
                <p className="text-primary font-bold text-sm">{formatCurrency(book.buy_now_price)}</p>
                <button 
                  onClick={() => handleDeleteBook(book.id)}
                  className="text-text-muted hover:text-red-500 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
