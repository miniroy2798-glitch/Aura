import React, { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { loginWithGoogle, logout } from './lib/firebase';
import { Dashboard } from './components/Dashboard';
import { CollageCreator } from './components/CollageCreator';
import { ViewCollage } from './components/ViewCollage';
import { DiaryBook } from './components/DiaryBook';
import { CollageDocument } from './types';
import { Sparkles, LogOut, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function AppContent() {
  const { user, loading } = useAuth();
  const [currentView, setCurrentView] = useState<'dashboard' | 'create' | 'view' | 'diary'>('dashboard');
  const [selectedCollage, setSelectedCollage] = useState<CollageDocument | null>(null);
  const [allCollages, setAllCollages] = useState<CollageDocument[]>([]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF7F2]">
        <div className="animate-spin w-8 h-8 border-4 border-rose-200 border-t-rose-500 rounded-full"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-stone-800 flex items-center justify-center p-4 relative overflow-hidden font-serif">
        <div className="absolute top-[-10%] left-[-5%] w-[40%] h-[40%] bg-pink-100/40 blur-[100px] rounded-full"></div>
        <div className="absolute bottom-[10%] right-[0%] w-[30%] h-[50%] bg-blue-100/30 blur-[120px] rounded-full"></div>
        <div className="absolute top-[40%] left-[30%] w-[20%] h-[20%] bg-yellow-100/40 blur-[80px] rounded-full"></div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full backdrop-blur-2xl bg-white/60 border border-white/80 rounded-3xl p-10 text-center shadow-xl z-10"
        >
          <div className="w-16 h-16 bg-white/80 border border-white/60 text-stone-700 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-sm">
            <BookOpen className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-stone-900 italic mb-4">Digital Memory Diary</h1>
          <p className="text-stone-500 font-sans text-sm mb-8 max-w-sm mx-auto leading-relaxed">
            Upload your precious photos and let AI design beautiful, scrapbook-style collages. Preserve your magic moments forever in a realistic digital diary book.
          </p>
          <button 
            onClick={loginWithGoogle}
            className="w-full bg-stone-900 text-white font-sans text-sm uppercase tracking-widest py-3.5 rounded-full hover:bg-stone-800 transition-colors shadow-lg"
          >
            Continue with Google
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-stone-800 font-serif relative overflow-x-hidden selection:bg-pink-100/40 selection:text-stone-900 flex flex-col">
      {/* Background Mesh Gradients */}
      <div className="fixed top-[-10%] left-[-5%] w-[40%] h-[40%] bg-pink-100/40 blur-[100px] rounded-full pointer-events-none z-0"></div>
      <div className="fixed bottom-[10%] right-[0%] w-[30%] h-[50%] bg-blue-100/30 blur-[120px] rounded-full pointer-events-none z-0"></div>
      <div className="fixed top-[40%] left-[30%] w-[20%] h-[20%] bg-yellow-100/40 blur-[80px] rounded-full pointer-events-none z-0"></div>

      <nav className="border-b border-white/40 bg-white/40 backdrop-blur-2xl sticky top-0 z-50 shadow-sm shrink-0">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div 
             className="flex items-center gap-3 cursor-pointer group" 
             onClick={() => setCurrentView('dashboard')}
          >
            <BookOpen className="w-5 h-5 text-stone-600 transition-transform group-hover:-rotate-12" />
            <span className="text-xl font-bold tracking-tight text-stone-900 italic">Aura</span>
            <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 font-sans mt-0.5 hidden sm:inline-block border-l border-stone-300 pl-3 ml-1">Memory Diary</span>
          </div>
          <button 
            onClick={logout}
            className="p-2 text-stone-400 hover:text-stone-900 hover:bg-white/60 rounded-full transition-colors"
            title="Sign Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-12 relative z-10 w-full flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {currentView === 'dashboard' && (
            <motion.div key="dashboard" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="flex-1 w-full">
              <Dashboard 
                onCreateNew={() => setCurrentView('create')} 
                onViewCollage={(c) => { setSelectedCollage(c); setCurrentView('view'); }}
                onOpenDiary={() => setCurrentView('diary')}
                setAllCollages={setAllCollages}
              />
            </motion.div>
          )}
          
          {currentView === 'create' && (
            <motion.div key="create" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="w-full">
              <CollageCreator 
                 onBack={() => setCurrentView('dashboard')} 
                 onSaved={() => setCurrentView('dashboard')}
              />
            </motion.div>
          )}

          {currentView === 'view' && selectedCollage && (
            <motion.div key="view" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="w-full">
              <ViewCollage 
                collage={selectedCollage} 
                onBack={() => { setSelectedCollage(null); setCurrentView('dashboard'); }}
                onDeleted={() => setCurrentView('dashboard')}
              />
            </motion.div>
          )}

          {currentView === 'diary' && (
             <motion.div key="diary" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.1 }} className="flex-1 w-full flex">
                <DiaryBook 
                   collages={allCollages} 
                   onBack={() => setCurrentView('dashboard')}
                   onDeleted={(id) => setAllCollages(prev => prev.filter(c => c.id !== id))}
                />
             </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
