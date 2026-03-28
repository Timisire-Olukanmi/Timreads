import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CycleProvider, useCycle } from './context/CycleContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Home, MessageSquare, Library, User as UserIcon, Gavel, Sun, Moon, Palette } from 'lucide-react';
import { cn } from './lib/utils';
import Feed from './components/Feed';
import CouchRooms from './components/CouchRooms';
import MyShelf from './components/MyShelf';
import Profile from './components/Profile';
import SimulationManager from './components/SimulationManager';
import Login from './components/Login';

import { supabase, isSupabaseConfigured } from './supabase';

function AppContent() {
  const { user, profile, loading: authLoading } = useAuth();
  const { dayOfCycle, isAuctionPhase, daysRemaining, loading: cycleLoading } = useCycle();
  const { mode, theme, setTheme, setMode, toggleMode } = useTheme();
  const [activeTab, setActiveTab] = useState<'home' | 'rooms' | 'shelf' | 'profile'>('home');

  if (authLoading || cycleLoading) {
    return (
      <div className="min-h-screen bg-bg-main flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        {!isSupabaseConfigured && (
          <div className="bg-amber-500 text-white text-[10px] font-bold py-1 px-4 text-center uppercase tracking-widest sticky top-0 z-50">
            Demo Mode Active - Configure Supabase in Settings &gt; Secrets for full functionality
          </div>
        )}
        <Login />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-bg-main text-text-main font-display flex flex-col md:flex-row">
      {!isSupabaseConfigured && (
        <div className="md:hidden bg-amber-500 text-white text-[10px] font-bold py-1 px-4 text-center uppercase tracking-widest sticky top-0 z-50">
          Demo Mode Active
        </div>
      )}
      <SimulationManager />
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 flex-col border-r border-border-subtle bg-bg-card sticky top-0 h-screen p-6">
        <div className="flex items-center gap-2 mb-10">
          <Library className="text-primary w-8 h-8" />
          <h1 className="text-2xl font-bold tracking-tight">Timreads</h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarLink 
            active={activeTab === 'home'} 
            onClick={() => setActiveTab('home')} 
            icon={<Home />} 
            label="Home Feed" 
          />
          <SidebarLink 
            active={activeTab === 'rooms'} 
            onClick={() => setActiveTab('rooms')} 
            icon={<MessageSquare />} 
            label="Couch Rooms" 
          />
          <SidebarLink 
            active={activeTab === 'shelf'} 
            onClick={() => setActiveTab('shelf')} 
            icon={<Library />} 
            label="My Shelf" 
          />
          <SidebarLink 
            active={activeTab === 'profile'} 
            onClick={() => setActiveTab('profile')} 
            icon={<UserIcon />} 
            label="Profile" 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-border-subtle space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-text-muted uppercase tracking-widest">Theme</p>
            <div className="flex gap-1">
              <button 
                onClick={() => {
                  setMode('light');
                  setTheme('default');
                }}
                className={cn("p-1.5 rounded-lg transition-all", mode === 'light' && theme === 'default' ? "bg-primary text-white" : "text-text-muted hover:bg-bg-main")}
              >
                <Sun size={16} />
              </button>
              <button 
                onClick={() => {
                  setMode('dark');
                  setTheme('default');
                }}
                className={cn("p-1.5 rounded-lg transition-all", mode === 'dark' && theme === 'default' ? "bg-primary text-white" : "text-text-muted hover:bg-bg-main")}
              >
                <Moon size={16} />
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <button 
              onClick={() => setTheme('midnight')}
              className={cn(
                "text-[10px] font-bold py-2 rounded-lg border transition-all",
                theme === 'midnight' ? "border-primary bg-primary/10 text-primary" : "border-border-subtle text-text-muted hover:border-primary/50"
              )}
            >
              Midnight
            </button>
            <button 
              onClick={() => setTheme('forest')}
              className={cn(
                "text-[10px] font-bold py-2 rounded-lg border transition-all",
                theme === 'forest' ? "border-primary bg-primary/10 text-primary" : "border-border-subtle text-text-muted hover:border-primary/50"
              )}
            >
              Forest
            </button>
          </div>

          <div className="bg-primary/10 rounded-xl p-3 border border-primary/20">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Wallet</p>
              <p className="text-sm font-bold text-primary ml-auto">${profile?.wallet_balance.toFixed(2)}</p>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-text-muted uppercase">Cycle Day</span>
              <span className="text-[10px] font-bold text-primary">{dayOfCycle}/14</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile/Tablet Header */}
        <header className="md:hidden p-4 border-b border-border-subtle bg-bg-main/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Library className="text-primary w-6 h-6" />
              <h1 className="text-xl font-bold tracking-tight">Timreads</h1>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={toggleMode}
                className="p-2 rounded-lg text-text-muted"
              >
                {mode === 'light' ? <Moon size={20} /> : <Sun size={20} />}
              </button>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Balance</p>
                <p className="text-sm font-bold text-primary">${profile?.wallet_balance.toFixed(2)}</p>
              </div>
            </div>
          </div>

          {/* Cycle Status */}
          <div className="bg-primary/10 rounded-xl p-3 border border-primary/20">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                {isAuctionPhase ? <Gavel className="w-4 h-4 text-amber-500" /> : <Home className="w-4 h-4 text-primary" />}
                <span className={cn("text-xs font-bold uppercase tracking-wider", isAuctionPhase ? "text-amber-500" : "text-primary")}>
                  {isAuctionPhase ? "Auction Finale" : "Open Market Cycle"}
                </span>
              </div>
              <span className="text-xs font-bold text-text-muted">Day {dayOfCycle} / 14</span>
            </div>
            <div className="h-1.5 w-full bg-bg-card rounded-full overflow-hidden">
              <div 
                className={cn("h-full transition-all duration-1000", isAuctionPhase ? "bg-amber-500" : "bg-primary")} 
                style={{ width: `${(dayOfCycle / 14) * 100}%` }}
              />
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto pb-24 md:pb-8">
          <div className="max-w-4xl mx-auto w-full">
            {activeTab === 'home' && <Feed />}
            {activeTab === 'rooms' && <CouchRooms />}
            {activeTab === 'shelf' && <MyShelf />}
            {activeTab === 'profile' && <Profile />}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-bg-main border-t border-border-subtle px-6 pb-8 pt-3 flex justify-between items-center z-30">
        <NavButton 
          active={activeTab === 'home'} 
          onClick={() => setActiveTab('home')} 
          icon={<Home />} 
          label="Home" 
        />
        <NavButton 
          active={activeTab === 'rooms'} 
          onClick={() => setActiveTab('rooms')} 
          icon={<MessageSquare />} 
          label="Lounges" 
        />
        <NavButton 
          active={activeTab === 'shelf'} 
          onClick={() => setActiveTab('shelf')} 
          icon={<Library />} 
          label="Shelf" 
        />
        <NavButton 
          active={activeTab === 'profile'} 
          onClick={() => setActiveTab('profile')} 
          icon={<UserIcon />} 
          label="Profile" 
        />
      </nav>
    </div>
  );
}

function SidebarLink({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-bold transition-all",
        active 
          ? "bg-primary text-white shadow-lg shadow-primary/20" 
          : "text-text-muted hover:bg-bg-main hover:text-text-main"
      )}
    >
      {React.cloneElement(icon as React.ReactElement, { size: 20 })}
      <span>{label}</span>
    </button>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-colors",
        active ? "text-primary" : "text-text-muted hover:text-text-main"
      )}
    >
      <div className={cn("transition-transform", active && "scale-110")}>
        {React.cloneElement(icon as React.ReactElement, { size: 24, fill: active ? "currentColor" : "none" })}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
    </button>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <CycleProvider>
          <AppContent />
        </CycleProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
