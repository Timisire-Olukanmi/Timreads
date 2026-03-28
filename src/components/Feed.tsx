import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../supabase';
import { Book, WishlistItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { Bookmark, ShoppingCart, Search, BookmarkCheck } from 'lucide-react';
import { cn, formatCurrency } from '../lib/utils';

export default function Feed() {
  const { profile } = useAuth();
  const [books, setBooks] = useState<Book[]>([]);
  const [wishlist, setWishlist] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState('All');
  const genres = ['All', 'Fiction', 'Philosophy', 'History', 'Sci-Fi', 'Mystery'];

  useEffect(() => {
    const fetchBooks = async () => {
      if (!isSupabaseConfigured) {
        // Mock data for Demo Mode
        const mockBooks: Book[] = [
          {
            id: '1',
            title: 'The Great Gatsby',
            author: 'F. Scott Fitzgerald',
            cover_url: 'https://picsum.photos/seed/gatsby/400/600',
            description: 'A story of wealth, love, and the American Dream in the 1920s.',
            genre: 'Fiction',
            buy_now_price: 25,
            current_bid: 15,
            bid_count: 3,
            ends_at: new Date(Date.now() + 86400000).toISOString(),
            owner_id: 'system',
            status: 'available',
            created_at: new Date().toISOString()
          },
          {
            id: '2',
            title: '1984',
            author: 'George Orwell',
            cover_url: 'https://picsum.photos/seed/1984/400/600',
            description: 'A dystopian novel about totalitarianism and surveillance.',
            genre: 'Sci-Fi',
            buy_now_price: 30,
            current_bid: 20,
            bid_count: 5,
            ends_at: new Date(Date.now() + 172800000).toISOString(),
            owner_id: 'system',
            status: 'available',
            created_at: new Date().toISOString()
          },
          {
            id: '3',
            title: 'The Hobbit',
            author: 'J.R.R. Tolkien',
            cover_url: 'https://picsum.photos/seed/hobbit/400/600',
            description: 'A fantasy adventure about a hobbit named Bilbo Baggins.',
            genre: 'Fiction',
            buy_now_price: 40,
            current_bid: 25,
            bid_count: 8,
            ends_at: new Date(Date.now() + 259200000).toISOString(),
            owner_id: 'system',
            status: 'available',
            created_at: new Date().toISOString()
          }
        ];
        setBooks(mockBooks);
        return;
      }

      const { data, error } = await supabase
        .from('books')
        .select('*')
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching books:', error);
      } else {
        setBooks(data as Book[]);
      }
    };

    fetchBooks();

    // Subscribe to book changes
    const channel = supabase
      .channel('books_feed')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'books' 
      }, () => {
        fetchBooks();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!profile) return;

    const fetchWishlist = async () => {
      const { data, error } = await supabase
        .from('wishlists')
        .select('*')
        .eq('user_id', profile.id);

      if (error) {
        console.error('Error fetching wishlist:', error);
      } else {
        const wishlistMap: Record<string, string> = {};
        data.forEach((item: WishlistItem) => {
          wishlistMap[item.book_id] = item.id;
        });
        setWishlist(wishlistMap);
      }
    };

    fetchWishlist();

    // Subscribe to wishlist changes
    const channel = supabase
      .channel(`wishlist:${profile.id}`)
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'wishlists', 
        filter: `user_id=eq.${profile.id}` 
      }, () => {
        fetchWishlist();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id]);

  const toggleWishlist = async (bookId: string) => {
    if (!profile) return;
    
    const wishId = wishlist[bookId];
    if (wishId) {
      const { error } = await supabase
        .from('wishlists')
        .delete()
        .eq('id', wishId);
      if (error) console.error('Error removing from wishlist:', error);
    } else {
      const { error } = await supabase
        .from('wishlists')
        .insert([{
          user_id: profile.id,
          book_id: bookId,
          added_at: new Date().toISOString()
        }]);
      if (error) console.error('Error adding to wishlist:', error);
    }
  };

  const handleBuyNow = async (book: Book) => {
    if (!profile) return;
    if (profile.wallet_balance < book.buy_now_price) {
      alert("Insufficient funds in your platform wallet.");
      return;
    }

    try {
      // In a real app, this should be a database transaction (RPC)
      // Update book status
      const { error: bookError } = await supabase
        .from('books')
        .update({ status: 'sold' })
        .eq('id', book.id);

      if (bookError) throw bookError;

      // Update buyer wallet
      const { error: buyerError } = await supabase
        .from('profiles')
        .update({ wallet_balance: profile.wallet_balance - book.buy_now_price })
        .eq('id', profile.id);

      if (buyerError) throw buyerError;

      // Update seller wallet
      // We need to get the seller's current balance first
      const { data: sellerProfile, error: sellerFetchError } = await supabase
        .from('profiles')
        .select('wallet_balance')
        .eq('id', book.owner_id)
        .single();

      if (sellerFetchError) throw sellerFetchError;

      const { error: sellerError } = await supabase
        .from('profiles')
        .update({ wallet_balance: sellerProfile.wallet_balance + book.buy_now_price })
        .eq('id', book.owner_id);

      if (sellerError) throw sellerError;

      alert(`Successfully purchased ${book.title}!`);
    } catch (error) {
      console.error("Purchase failed:", error);
      alert("Purchase failed. Please try again.");
    }
  };

  const filteredBooks = filter === 'All' ? books : books.filter(b => b.genre === filter);

  return (
    <div className="p-4">
      {/* Search & Filter */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
        {genres.map(g => (
          <button
            key={g}
            onClick={() => setFilter(g)}
            className={cn(
              "px-4 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap border",
              filter === g 
                ? "bg-primary text-white border-primary" 
                : "bg-bg-card text-text-muted border-border-subtle hover:border-text-muted"
            )}
          >
            {g}
          </button>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-4 opacity-80">Available Listings</h2>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {filteredBooks.length === 0 ? (
          <div className="col-span-full text-center py-12 text-text-muted">
            <Search className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>No books available in this genre yet.</p>
          </div>
        ) : (
          filteredBooks.map(book => (
            <div key={book.id} className="bg-bg-card rounded-2xl overflow-hidden border border-border-subtle flex flex-col h-full">
              <div className="flex flex-1">
                <div className="w-1/3 p-3">
                  <div className="aspect-[2/3] rounded-lg overflow-hidden bg-bg-main shadow-lg">
                    <img 
                      src={`https://picsum.photos/seed/${book.title}/400/600`} 
                      alt={book.title}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                </div>
                <div className="w-2/3 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-1">
                      <span className="px-2 py-0.5 rounded text-[10px] uppercase tracking-wider font-bold bg-parchment/10 text-parchment border border-parchment/20">
                        {book.genre}
                      </span>
                      <button 
                        onClick={() => toggleWishlist(book.id)}
                        className={cn(
                          "transition-colors",
                          wishlist[book.id] ? "text-primary" : "text-text-muted hover:text-primary"
                        )}
                      >
                        {wishlist[book.id] ? <BookmarkCheck size={18} /> : <Bookmark size={18} />}
                      </button>
                    </div>
                    <h3 className="text-lg font-bold leading-tight line-clamp-2">{book.title}</h3>
                    <p className="text-xs text-text-muted italic">Owner: {book.owner_id.slice(0, 8)}...</p>
                  </div>
                  
                  <div className="flex items-center justify-between mt-4">
                    <div>
                      <p className="text-[10px] text-text-muted uppercase font-bold">Buy Now</p>
                      <p className="text-xl font-bold text-primary">{formatCurrency(book.buy_now_price)}</p>
                    </div>
                    <button 
                      onClick={() => handleBuyNow(book)}
                      className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 transition-all active:scale-95"
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
