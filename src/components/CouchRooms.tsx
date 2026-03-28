import React, { useState } from 'react';
import { MessageSquare, Users, ChevronRight, Gavel } from 'lucide-react';
import { useCycle } from '../context/CycleContext';
import { cn } from '../lib/utils';
import AuctionRoom from './AuctionRoom';

const ROOMS = [
  { id: 'sci-fi', name: 'The Sci-Fi Couch', genre: 'Sci-Fi', description: 'Discussing the future and beyond.', color: 'text-blue-400' },
  { id: 'thriller', name: 'The Thriller Basement', genre: 'Thriller', description: 'Edge of your seat conversations.', color: 'text-red-400' },
  { id: 'philosophy', name: 'The Wisdom Lounge', genre: 'Philosophy', description: 'Deep thoughts and ancient texts.', color: 'text-emerald-400' },
  { id: 'history', name: 'The Archive Room', genre: 'History', description: 'Exploring the past together.', color: 'text-amber-400' },
];

export default function CouchRooms() {
  const { isAuctionPhase } = useCycle();
  const [selectedRoom, setSelectedRoom] = useState<string | null>(null);

  if (selectedRoom) {
    const room = ROOMS.find(r => r.id === selectedRoom);
    return <AuctionRoom room={room!} onBack={() => setSelectedRoom(null)} />;
  }

  return (
    <div className="p-4">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-1">Couch Rooms</h2>
        <p className="text-slate-500 text-sm">Join a genre lounge to chat and trade.</p>
      </div>

      {isAuctionPhase && (
        <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex items-center gap-4 animate-pulse">
          <div className="bg-amber-500 p-2 rounded-xl">
            <Gavel className="text-white w-6 h-6" />
          </div>
          <div>
            <h3 className="text-amber-500 font-bold">Live Auctions Active!</h3>
            <p className="text-xs text-amber-500/80">The Finale is here. Drops are happening in all rooms.</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ROOMS.map(room => (
          <button
            key={room.id}
            onClick={() => setSelectedRoom(room.id)}
            className="bg-bg-card border border-border-subtle rounded-2xl p-4 text-left hover:border-primary/50 transition-all group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div className={cn("p-2 rounded-xl bg-bg-main", room.color)}>
                  <MessageSquare size={20} />
                </div>
                <h3 className="font-bold text-lg">{room.name}</h3>
              </div>
              <ChevronRight className="text-text-muted group-hover:text-primary transition-colors" />
            </div>
            <p className="text-sm text-text-muted mb-4">{room.description}</p>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-text-muted">
                <Users size={12} />
                <span>12 Sitting</span>
              </div>
              {isAuctionPhase && (
                <span className="text-[10px] font-bold uppercase tracking-widest text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded">
                  Auction Live
                </span>
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
