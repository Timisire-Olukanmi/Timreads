import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Award, Shield, LogOut, TrendingUp, Calendar, Heart, Trash2 } from 'lucide-react';
import { supabase } from '../supabase';
import { Book, WishlistItem } from '../types';
import { cn, formatCurrency } from '../lib/utils';

export default function Profile() {
  const { profile, logout } = useAuth();
  const [wishlistBooks, setWishlistBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;

    const fetchWishlist = async () => {
      try {
        const { data, error } = await supabase
          .from('wishlists')
          .select('*, book:books(*)')
          .eq('user_id', profile.id);

        if (error) throw error;

        const books = data
          .filter(item => item.book)
          .map(item => ({
            ...item.book,
            wishId: item.id
          }));
        
        setWishlistBooks(books);
      } catch (err) {
        console.error('Error fetching wishlist:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchWishlist();

    // Subscribe to wishlist changes
    const channel = supabase
      .channel(`profile_wishlist:${profile.id}`)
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

  const removeFromWishlist = async (wishId: string) => {
    const { error } = await supabase
      .from('wishlists')
      .delete()
      .eq('id', wishId);
    
    if (error) console.error('Error removing from wishlist:', error);
  };

  if (!profile) return null;

  return (
    <div className="p-4 max-w-4xl mx-auto pb-24">
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row items-center gap-6 mb-8 pt-4">
        <div className="relative">
          <div className="size-24 md:size-32 rounded-full bg-primary/20 border-2 border-primary p-1">
            <img 
              src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.username}`} 
              alt="Avatar"
              className="w-full h-full rounded-full bg-bg-card"
            />
          </div>
          {profile.is_member && (
            <div className="absolute -bottom-1 -right-1 bg-primary text-white text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider border-2 border-bg-main">
              Pro
            </div>
          )}
        </div>
        
        <div className="text-center md:text-left flex-1">
          <h2 className="text-3xl font-black mb-1">{profile.username}</h2>
          <div className="flex flex-wrap justify-center md:justify-start gap-2 mt-2">
            {profile.titles.map(title => (
              <span key={title} className="text-primary text-xs font-bold italic bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                {title}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard label="Streak" value={profile.streak_count} icon={<TrendingUp size={14} />} />
        <StatCard label="Wallet" value={`$${profile.wallet_balance.toFixed(0)}`} icon={<Award size={14} />} />
        <StatCard label="Status" value={profile.is_member ? "Member" : "Free"} icon={<Shield size={14} />} />
        <StatCard label="Trades" value={12} icon={<Shield size={14} />} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        {/* Streak Heatmap Placeholder */}
        <div className="bg-bg-card border border-border-subtle rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Calendar size={16} className="text-primary" />
              Reading Streak
            </h3>
            <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{profile.streak_count} Days</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: 28 }).map((_, i) => (
              <div 
                key={i} 
                className={cn(
                  "aspect-square rounded-sm",
                  i < profile.streak_count ? "bg-primary" : "bg-bg-main"
                )}
              />
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <button className="w-full bg-bg-card border border-border-subtle text-text-main py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:border-primary/50 transition-all">
            <Shield className="text-primary" />
            Membership Settings
          </button>
          <button 
            onClick={logout}
            className="w-full bg-red-500/10 border border-red-500/20 text-red-500 py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-red-500/20 transition-all"
          >
            <LogOut />
            Logout from Lounge
          </button>
        </div>
      </div>

      {/* Wishlist Section */}
      <div className="bg-bg-card border border-border-subtle rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-6">
          <Heart className="text-primary fill-primary" size={20} />
          <h3 className="text-lg font-bold">My Wishlist</h3>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="size-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : wishlistBooks.length === 0 ? (
          <div className="text-center py-12 text-text-muted italic border-2 border-dashed border-border-subtle rounded-xl">
            Your wishlist is empty. Explore the feed to add books!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {wishlistBooks.map((book) => (
              <div key={book.id} className="bg-bg-main border border-border-subtle rounded-xl p-3 flex gap-4 group relative">
                <div className="w-16 aspect-[2/3] rounded-lg overflow-hidden shadow-md">
                  <img 
                    src={`https://picsum.photos/seed/${book.title}/200/300`} 
                    alt={book.title} 
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-sm truncate">{book.title}</h4>
                  <p className="text-xs text-text-muted mb-2">{book.genre}</p>
                  <p className="text-sm font-bold text-primary">{formatCurrency(book.buy_now_price)}</p>
                </div>
                <button 
                  onClick={() => removeFromWishlist((book as any).wishId)}
                  className="absolute top-2 right-2 p-1.5 text-text-muted hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string, value: string | number, icon: React.ReactNode }) {
  return (
    <div className="bg-slate-800/30 border border-slate-800 p-3 rounded-2xl text-center">
      <div className="flex items-center justify-center gap-1 text-slate-500 mb-1">
        {icon}
        <span className="text-[10px] font-bold uppercase tracking-widest">{label}</span>
      </div>
      <p className="text-lg font-bold">{value}</p>
    </div>
  );
}
