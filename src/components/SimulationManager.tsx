import { useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../supabase';
import { UserProfile, Book, Auction } from '../types';
import { GoogleGenAI } from "@google/genai";
import { useAuth } from '../context/AuthContext';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const BOT_PROFILES = [
  { username: 'BookWorm_AI', titles: ['Legendary Collector'], balance: 5000 },
  { username: 'ClassicLover', titles: ['Vintage Scout'], balance: 3000 },
  { username: 'SciFi_Fanatic', titles: ['Future Voyager'], balance: 2500 },
  { username: 'MysterySolver', titles: ['Detective Reader'], balance: 4000 },
  { username: 'PoetrySoul', titles: ['Lyricist'], balance: 1500 },
];

const ROOMS = [
  { id: 'sci-fi', name: 'The Sci-Fi Couch', genre: 'Sci-Fi', description: 'Discussing the future and beyond.', color: 'text-blue-400' },
  { id: 'thriller', name: 'The Thriller Basement', genre: 'Thriller', description: 'Edge of your seat conversations.', color: 'text-red-400' },
  { id: 'philosophy', name: 'The Wisdom Lounge', genre: 'Philosophy', description: 'Deep thoughts and ancient texts.', color: 'text-emerald-400' },
  { id: 'history', name: 'The Archive Room', genre: 'History', description: 'Exploring the past together.', color: 'text-amber-400' },
];

const GENRES = ['Fiction', 'Sci-Fi', 'Mystery', 'Romance', 'Fantasy', 'History', 'Biography'];

export default function SimulationManager() {
  const { user } = useAuth();
  const botsRef = useRef<UserProfile[]>([]);
  const lastActionTime = useRef<number>(Date.now());
  const isAdmin = user?.email === 'timisireai@gmail.com';
  const isDemo = !isSupabaseConfigured;

  useEffect(() => {
    if (!isAdmin && !isDemo) return;

    // 1. Initialize Bots and Rooms
    const initSimulation = async () => {
      if (isDemo) {
        // In demo mode, just use the BOT_PROFILES as the active bots
        botsRef.current = BOT_PROFILES.map((p, i) => ({
          id: `bot_${p.username.toLowerCase()}`,
          username: p.username,
          titles: p.titles,
          wallet_balance: p.balance,
          streak_count: 50,
          is_member: true,
          is_bot: true
        }));
        console.log("Simulation Manager: Demo Mode Active with 5 bots.");
        return;
      }

      try {
        // Init Bots
        const { data: bots, error: botsError } = await supabase
          .from('profiles')
          .select('*')
          .eq('is_bot', true);
        
        if (botsError) throw botsError;
        
        if (bots && bots.length === 0) {
          console.log("Initializing AI Bots...");
          for (const profile of BOT_PROFILES) {
            const botId = `bot_${profile.username.toLowerCase()}`;
            const botData: any = {
              id: botId,
              username: profile.username,
              titles: profile.titles,
              wallet_balance: profile.balance,
              streak_count: Math.floor(Math.random() * 100),
              is_member: true,
              is_bot: true
            };
            await supabase.from('profiles').upsert(botData);
            
            // Give bot some books
            for (let i = 0; i < 3; i++) {
              const genre = GENRES[Math.floor(Math.random() * GENRES.length)];
              await supabase.from('books').insert([{
                owner_id: botId,
                title: `${genre} Masterpiece Vol. ${i+1}`,
                genre: genre,
                buy_now_price: Math.floor(Math.random() * 500) + 100,
                status: 'available',
                created_at: new Date().toISOString()
              }]);
            }
          }
        }

        // Init Rooms in Supabase if they don't exist
        const { data: rooms, error: roomsError } = await supabase.from('rooms').select('*');
        if (roomsError) throw roomsError;

        if (rooms && rooms.length === 0) {
          console.log("Initializing Rooms in Supabase...");
          for (const room of ROOMS) {
            await supabase.from('rooms').upsert(room);
          }
        }
        
        const { data: updatedBots } = await supabase
          .from('profiles')
          .select('*')
          .eq('is_bot', true);

        if (updatedBots) {
          botsRef.current = updatedBots as UserProfile[];
        }
        console.log(`Simulation Manager: ${botsRef.current.length} bots active.`);
      } catch (e) {
        console.error("Simulation initialization failed", e);
      }
    };

    initSimulation();

    // 2. Simulation Loop
    const interval = setInterval(async () => {
      if (botsRef.current.length === 0) return;
      
      const now = Date.now();
      // Random delay between 30 and 60 seconds
      if (now - lastActionTime.current < 30000 + Math.random() * 30000) return;
      lastActionTime.current = now;

      const bot = botsRef.current[Math.floor(Math.random() * botsRef.current.length)];
      
      // Pick a random room
      let roomId = '';
      let roomGenre = '';
      let roomName = '';

      if (isDemo) {
        const room = ROOMS[Math.floor(Math.random() * ROOMS.length)];
        roomId = room.id;
        roomGenre = room.genre;
        roomName = room.name;
      } else {
        const { data: rooms } = await supabase.from('rooms').select('*');
        if (!rooms || rooms.length === 0) return;
        const room = rooms[Math.floor(Math.random() * rooms.length)];
        roomId = room.id;
        roomGenre = room.genre;
        roomName = room.name;
      }

      console.log(`Bot ${bot.username} acting in ${roomName}...`);

      // Decide action
      const rand = Math.random();
      if (rand < 0.7) {
        await simulateChat(bot, roomId, roomGenre);
      } else if (rand < 0.9) {
        await simulateBid(bot, roomId);
      } else {
        await simulateStartAuction(bot, roomId, roomGenre);
      }
    }, 15000); // Check every 15s, but action happens every 30-60s

    return () => clearInterval(interval);
  }, [isAdmin, isDemo]);

  const simulateChat = async (bot: UserProfile, roomId: string, genre: string) => {
    try {
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(5);

      const context = msgs?.map(d => `${d.sender_name}: ${d.text}`).reverse().join('\n');

      const prompt = `You are ${bot.username}, a book lover with the title "${bot.titles[0]}". 
      You are in a "${genre}" themed lounge. 
      Recent conversation:
      ${context || "The room is quiet."}
      
      Write a short, engaging chat message (max 15 words) that fits your personality and the genre. 
      Respond as the character. No hashtags.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const text = response.text?.trim() || "Just browsing the shelves today.";

      await supabase.from('messages').insert([{
        room_id: roomId,
        text: text,
        sender_id: bot.id,
        sender_name: bot.username,
        sender_title: bot.titles[0],
        created_at: new Date().toISOString(),
      }]);
    } catch (e) {
      console.error("Bot chat failed", e);
    }
  };

  const simulateBid = async (bot: UserProfile, roomId: string) => {
    try {
      const { data: auctions } = await supabase
        .from('auctions')
        .select('*')
        .eq('room_id', roomId)
        .eq('status', 'active')
        .limit(1);

      if (!auctions || auctions.length === 0) return;

      const auction = auctions[0] as Auction;

      if (auction.seller_id === bot.id) return;
      if (auction.highest_bidder_id === bot.id) return;

      const bidAmount = 50;
      const newBid = auction.current_highest_bid + bidAmount;

      if (bot.wallet_balance < newBid) return;

      await supabase
        .from('auctions')
        .update({
          current_highest_bid: newBid,
          highest_bidder_id: bot.id
        })
        .eq('id', auction.id);

      await supabase.from('messages').insert([{
        room_id: roomId,
        text: `I'm in! Bidding ${newBid.toFixed(0)} on this one.`,
        sender_id: bot.id,
        sender_name: bot.username,
        sender_title: bot.titles[0],
        created_at: new Date().toISOString(),
      }]);
    } catch (e) {
      console.error("Bot bid failed", e);
    }
  };

  const simulateStartAuction = async (bot: UserProfile, roomId: string, genre: string) => {
    try {
      const { data: activeAuctions } = await supabase
        .from('auctions')
        .select('*')
        .eq('room_id', roomId)
        .eq('status', 'active');

      if (activeAuctions && activeAuctions.length > 0) return;

      const { data: books } = await supabase
        .from('books')
        .select('*')
        .eq('owner_id', bot.id)
        .eq('status', 'available')
        .limit(1);

      if (!books || books.length === 0) return;

      const book = books[0] as Book;
      const endTime = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      await supabase.from('auctions').insert([{
        book_id: book.id,
        room_id: roomId,
        current_highest_bid: book.buy_now_price * 0.5,
        seller_id: bot.id,
        end_time: endTime,
        status: 'active',
        is_resolved: false
      }]);

      await supabase
        .from('books')
        .update({ status: 'vaulted' })
        .eq('id', book.id);
      
      await supabase.from('messages').insert([{
        room_id: roomId,
        text: `Putting up my copy of "${book.title}" for auction! Who wants it?`,
        sender_id: bot.id,
        sender_name: bot.username,
        sender_title: bot.titles[0],
        created_at: new Date().toISOString(),
      }]);
    } catch (e) {
      console.error("Bot auction failed", e);
    }
  };

  if (!isAdmin) return null;

  return (
    <div className="fixed bottom-20 right-4 z-50 pointer-events-none">
      <div className="bg-bg-card border border-primary/30 rounded-full px-3 py-1 flex items-center gap-2 shadow-lg">
        <div className="size-2 bg-primary rounded-full animate-pulse" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-primary">AI Simulation Active</span>
      </div>
    </div>
  );
}
