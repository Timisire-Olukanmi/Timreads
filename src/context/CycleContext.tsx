import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../supabase';
import { SystemCycle } from '../types';
import { differenceInDays, addDays } from 'date-fns';

interface CycleContextType {
  cycle: SystemCycle | null;
  dayOfCycle: number;
  isAuctionPhase: boolean; // Days 11-14
  daysRemaining: number;
  loading: boolean;
}

const CycleContext = createContext<CycleContextType | undefined>(undefined);

export function CycleProvider({ children }: { children: React.ReactNode }) {
  const [cycle, setCycle] = useState<SystemCycle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      // Mock cycle data
      setCycle({
        id: 'current',
        start_date: new Date().toISOString(),
        cycle_number: 1,
      });
      setLoading(false);
      return;
    }

    const fetchCycle = async () => {
      try {
        const { data, error } = await supabase
          .from('system_cycle')
          .select('*')
          .eq('id', 'current')
          .single();

        if (error && error.code === 'PGRST116') {
          // Initialize cycle if it doesn't exist
          const newCycle: SystemCycle = {
            id: 'current',
            start_date: new Date().toISOString(),
            cycle_number: 1,
          };
          const { data: created, error: createError } = await supabase
            .from('system_cycle')
            .insert([newCycle])
            .select()
            .single();
          
          if (createError) throw createError;
          setCycle(created);
        } else if (error) {
          throw error;
        } else {
          setCycle(data);
        }
      } catch (err) {
        console.error('Error fetching cycle:', err);
        // Fallback
        setCycle({
          id: 'current',
          start_date: new Date().toISOString(),
          cycle_number: 1,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchCycle();

    // Subscribe to changes
    const channel = supabase
      .channel('system_cycle')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'system_cycle', 
        filter: 'id=eq.current' 
      }, (payload) => {
        setCycle(payload.new as SystemCycle);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const getCycleInfo = () => {
    if (!cycle || !cycle.start_date) return { dayOfCycle: 1, isAuctionPhase: false, daysRemaining: 14 };
    
    const startDate = new Date(cycle.start_date);
    if (isNaN(startDate.getTime())) return { dayOfCycle: 1, isAuctionPhase: false, daysRemaining: 14 };
    
    const today = new Date();
    const diff = differenceInDays(today, startDate);
    
    if (isNaN(diff)) return { dayOfCycle: 1, isAuctionPhase: false, daysRemaining: 14 };
    
    // Cycle repeats every 14 days
    const dayOfCycle = (Math.max(0, diff) % 14) + 1;
    const isAuctionPhase = dayOfCycle >= 11;
    const daysRemaining = 14 - dayOfCycle;
    
    return { dayOfCycle, isAuctionPhase, daysRemaining };
  };

  return (
    <CycleContext.Provider value={{ cycle, ...getCycleInfo(), loading }}>
      {children}
    </CycleContext.Provider>
  );
}

export function useCycle() {
  const context = useContext(CycleContext);
  if (context === undefined) {
    throw new Error('useCycle must be used within a CycleProvider');
  }
  return context;
}
