import React, { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import { CollageDocument } from '../types';
import { Plus, Image as ImageIcon, Sparkles, BookOpen, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  onCreateNew: () => void;
  onViewCollage: (c: CollageDocument) => void;
  onOpenDiary: () => void;
  setAllCollages: (collages: CollageDocument[]) => void;
}

export function Dashboard({ onCreateNew, onViewCollage, onOpenDiary, setAllCollages }: Props) {
  const [collages, setCollages] = useState<CollageDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // According to rule: create: if request.auth != null && request.resource.data.userId == request.auth.uid
    // Let's query collages by user
    const q = query(
      collection(db, 'collages'),
      where('userId', '==', auth.currentUser.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: CollageDocument[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data(), createdAt: doc.data().createdAt?.toMillis() || Date.now() } as CollageDocument);
      });
      // Sort locally
      data.sort((a, b) => b.createdAt - a.createdAt);
      setCollages(data);
      setAllCollages(data);
      setLoading(false);
    }, (err) => {
        console.error(err);
        setLoading(false);
    });

    return unsubscribe;
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string | undefined) => {
    e.preventDefault();
    e.stopPropagation();
    if (!id) return;
    // Removed window.confirm because it's often blocked in iframes
    try {
      await deleteDoc(doc(db, 'collages', id));
    } catch (err) {
      console.error(err);
      alert('Failed to delete');
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-stone-400 font-sans uppercase tracking-widest text-sm">Loading memories...</div>;
  }

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 z-10 relative bg-white/40 backdrop-blur-md p-6 sm:p-8 rounded-3xl border border-white/60 shadow-sm">
        <div>
           <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 italic">Your Memory Diary</h1>
           <p className="text-[10px] sm:text-xs font-sans uppercase tracking-[0.2em] text-stone-500 mt-2">Relive your magical moments</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
            {collages.length > 0 && (
              <button 
                onClick={onOpenDiary}
                className="bg-stone-900 text-white px-6 py-3 rounded-full font-sans text-xs uppercase tracking-widest font-medium flex items-center justify-center gap-2 hover:bg-stone-800 transition-colors shadow-lg"
              >
                <BookOpen className="w-4 h-4" /> Open 3D Diary
              </button>
            )}
            <button 
              onClick={onCreateNew}
              className="bg-white/80 backdrop-blur-md text-stone-900 border border-white px-6 py-3 rounded-full font-sans text-xs uppercase tracking-widest font-medium flex items-center justify-center gap-2 hover:bg-white transition-colors shadow-md"
            >
              <Sparkles className="w-4 h-4" /> New Page
            </button>
        </div>
      </div>

      {collages.length === 0 ? (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center backdrop-blur-xl bg-white/40 rounded-3xl border border-white/60 p-16 shadow-lg z-10 relative"
        >
          <div className="w-20 h-20 bg-white/60 border border-white/80 rounded-2xl flex items-center justify-center mx-auto mb-6 text-stone-700 transform -rotate-6 shadow-sm">
             <ImageIcon className="w-10 h-10 text-stone-400" />
          </div>
          <h3 className="text-xl font-bold font-serif text-stone-900 italic mb-2">It's a little empty here</h3>
          <p className="text-stone-500 text-sm font-sans max-w-sm mx-auto mb-8">Start preserving your favorite moments by creating your very first aesthetic memory scrapbook.</p>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 relative z-10">
          {collages.map((collage, i) => (
             <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                key={collage.id} 
                className="group relative rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer aspect-square border border-white/60"
                onClick={() => onViewCollage(collage)}
                style={{ backgroundColor: collage.layout?.backgroundColor || '#FAF7F2' }}
             >
                <div className="absolute inset-0 opacity-20 mix-blend-multiply bg-[radial-gradient(#000000_1px,transparent_1px)] [background-size:20px_20px]"></div>
                
                {/* Micro preview version of the collage */}
                <div className="absolute inset-0 pointer-events-none origin-top-left scale-[0.5] sm:scale-[0.5] md:scale-[0.5] lg:scale-[0.45] xl:scale-[0.5] w-[200%] h-[200%] opacity-80 group-hover:opacity-100 transition-opacity">
                    {collage.layout?.items?.slice(0,4)?.map((item, idx) => {
                       if (item.type === 'image' && item.index !== undefined && collage.images[item.index]) {
                          return (
                             <div 
                                key={idx}
                                className="absolute shadow-xl bg-white p-2 pb-6 border border-stone-100"
                                style={{
                                   left: `${(item.x / 800) * 100}%`,
                                   top: `${(item.y / 800) * 100}%`,
                                   transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scale})`,
                                   zIndex: item.zIndex
                                }}
                             >
                                <img src={collage.images[item.index]} className="w-full h-auto object-cover max-w-[150px] max-h-[150px]" alt="" />
                             </div>
                          )
                       }
                       if (item.type === 'doodle' && item.emoji) {
                           return (
                             <div 
                                key={idx}
                                className="absolute text-5xl drop-shadow-sm"
                                style={{
                                   left: `${(item.x / 800) * 100}%`,
                                   top: `${(item.y / 800) * 100}%`,
                                   transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${item.scale})`,
                                   zIndex: item.zIndex
                                }}
                             >
                                {item.emoji}
                             </div>
                          )
                       }
                       return null;
                    })}
                </div>

                <div className="absolute inset-0 bg-gradient-to-t from-stone-900/60 via-stone-900/0 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-6">
                  <h3 className="text-white font-serif italic text-xl drop-shadow-md">{collage.title}</h3>
                  {/* Direct Delete Option */}
                  <button
                    onClick={(e) => handleDelete(e, collage.id)}
                    className="absolute top-3 right-3 z-30 p-2 rounded-full bg-white/80 hover:bg-red-50 hover:text-red-600 border border-white/90 backdrop-blur-md opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200 shadow-sm"
                    title="Delete memory"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-stone-700 hover:text-red-600" />
                  </button>
                </div>
             </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
