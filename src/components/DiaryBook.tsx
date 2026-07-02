import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { CollageDocument } from '../types';
import { CollageCanvas } from './CollageCanvas';
import { Trash2, Download, Share2, Undo2, ArrowLeft } from 'lucide-react';
import { format } from 'date-fns';
import * as htmlToImage from 'html-to-image';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';

interface Props {
  collages: CollageDocument[];
  onBack: () => void;
  onDeleted?: (id: string) => void;
}

export function DiaryBook({ collages, onBack, onDeleted }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);

  // Chronological: oldest first for the diary reading experience
  const bookPages = [...collages].sort((a, b) => a.createdAt - b.createdAt);
  const pages = ['COVER', ...bookPages];
  const N = pages.length;

  React.useEffect(() => {
    if (currentIndex >= N && N > 0) {
      setCurrentIndex(N - 1);
    }
  }, [N, currentIndex]);

  const flipNext = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (currentIndex < N) setCurrentIndex(i => i + 1);
  };
  
  const flipPrev = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (currentIndex > 0) setCurrentIndex(i => i - 1);
  };

  const FrontFace = ({ item, isCover, pageNum }: any) => {
     if (isCover) {
        return (
           <div className="w-full h-full flex flex-col items-center justify-center bg-stone-900 border-l border-stone-800 text-white rounded-r-3xl p-8 relative overflow-hidden shadow-[inset_10px_0_40px_rgba(0,0,0,0.5)]">
               <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-pink-500/20 blur-[80px] rounded-full pointer-events-none"></div>
               <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/20 blur-[80px] rounded-full pointer-events-none"></div>
               
               <div className="z-10 flex flex-col items-center mt-12">
                   <h1 className="text-4xl sm:text-5xl font-serif italic mb-6 text-center tracking-tight">Memory Diary</h1>
                   <div className="w-12 h-[1px] bg-white/30 mb-6"></div>
                   <p className="font-sans text-xs uppercase tracking-[0.3em] text-stone-400">{collages.length} Moments Preserved</p>
               </div>

               <div className="absolute right-6 bottom-6 sm:right-10 sm:bottom-10 flex items-center gap-3 text-stone-400 group cursor-pointer animate-pulse" onClick={flipNext}>
                  <span className="text-[10px] tracking-widest font-sans uppercase">Open Diary</span>
                  <Undo2 className="w-5 h-5 scale-x-[-1]" />
               </div>
               
               {/* Binder rings visual hint */}
               <div className="absolute left-1 top-0 bottom-0 w-4 border-r border-white/5 bg-black/20"></div>
           </div>
        )
     }

     const collage = item as CollageDocument;
     const canvasRef = useRef<HTMLDivElement>(null);

     const handleDownload = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!canvasRef.current) return;
        try {
          const dataUrl = await htmlToImage.toJpeg(canvasRef.current, { quality: 0.95 });
          const link = document.createElement('a');
          link.download = `${collage.title || 'memory'}.jpg`;
          link.href = dataUrl;
          link.click();
        } catch (err) {
          console.error(err);
        }
     };

     const handleShare = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!canvasRef.current) return;
        try {
            const dataUrl = await htmlToImage.toJpeg(canvasRef.current, { quality: 0.9 });
            const blob = await (await fetch(dataUrl)).blob();
            const file = new File([blob], 'memory.jpg', { type: 'image/jpeg' });
            if (navigator.share) {
                navigator.share({ title: collage.title, files: [file] }).catch(() => {});
            } else {
                alert('Share not available. Use Download instead.');
            }
        } catch (err) {}
     }

     const handleDelete = async (e: React.MouseEvent) => {
         e.preventDefault();
         e.stopPropagation();
         if (!collage.id) return;
         try {
             await deleteDoc(doc(db, 'collages', collage.id));
             if (onDeleted) onDeleted(collage.id);
         } catch (err) {
             console.error(err);
             alert('Failed to delete');
         }
     };

     return (
        <div className="w-full h-full bg-[#FAF7F2] border-l border-white/40 flex flex-col p-4 sm:p-8 rounded-r-3xl shadow-[inset_-10px_0_30px_rgba(0,0,0,0.03)] relative">
           {/* Binder rings visual hint */}
           <div className="absolute left-0 top-0 bottom-0 w-3 bg-gradient-to-r from-black/5 to-transparent"></div>
           
           <div className="flex-1 rounded-2xl overflow-hidden relative shadow-sm bg-white/50 border border-stone-200 group">
               <div className="w-full h-full absolute inset-0 flex items-center justify-center p-2 sm:p-6 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
                  <div className="w-full h-full max-h-[800px] max-w-[800px] relative flex items-center justify-center">
                     <CollageCanvas layout={collage.layout} images={collage.images} canvasRef={canvasRef} />
                  </div>
               </div>
               
               {/* Quick Actions Hovering over canvas area */}
               <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                   <button onClick={handleDownload} className="p-2 backdrop-blur-md bg-white/60 hover:bg-white text-stone-600 rounded-full shadow-sm" title="Download Image"><Download className="w-4 h-4"/></button>
                   <button onClick={handleShare} className="p-2 backdrop-blur-md bg-white/60 hover:bg-white text-stone-600 rounded-full shadow-sm" title="Share Image"><Share2 className="w-4 h-4"/></button>
                   <button onClick={handleDelete} className="p-2 backdrop-blur-md bg-white/60 hover:bg-red-50 text-stone-600 hover:text-red-500 rounded-full shadow-sm" title="Delete Memory"><Trash2 className="w-4 h-4"/></button>
               </div>
           </div>
           <div className="pt-6 sm:pt-8 flex justify-between items-end pl-2 sm:pl-4 pointer-events-none">
               <div>
                  <h3 className="text-xl sm:text-2xl font-serif italic text-stone-800 tracking-tight">{collage.title}</h3>
                  <p className="text-[10px] sm:text-xs font-sans uppercase tracking-[0.2em] text-stone-400 mt-2">
                     {collage.createdAt ? format(collage.createdAt, 'MMMM do, yyyy') : 'No Date'}
                  </p>
               </div>
               <div className="text-stone-300 font-sans text-sm pb-1 select-none pr-2">
                  {pageNum}
               </div>
           </div>
        </div>
     );
  };

  const BackFace = ({ item, isCover, pageNum }: any) => {
     if (isCover) {
        return (
           <div className="w-full h-full bg-[#E5E0D8] rounded-r-3xl border-l border-stone-300 flex items-center justify-center text-stone-400 font-serif shadow-inner">
               <div className="absolute left-0 top-0 bottom-0 w-6 bg-gradient-to-r from-black/10 to-transparent"></div>
           </div>
        );
     }
     
     const collage = item as CollageDocument;

     return (
        <div className="w-full h-full bg-[#F3F0E9] flex flex-col p-8 rounded-r-3xl shadow-[inset_20px_0_30px_rgba(0,0,0,0.05)] border-l border-stone-300 relative justify-center items-center text-stone-400 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')]">
           <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-black/10 to-transparent"></div>
           
           <div className="flex flex-col items-center opacity-40">
               <p className="text-sm font-sans italic max-w-xs text-center mb-8 pr-4 leading-relaxed">
                  "{collage.layout.theme || 'A precious moment'}"
               </p>
               <div className="w-20 h-[1px] bg-stone-300 mb-8"></div>
               <button onClick={flipPrev} className="p-4 rounded-full border border-stone-300 hover:bg-stone-200 transition-colors" title="Flip Back">
                  <Undo2 className="w-5 h-5" />
               </button>
           </div>
           <div className="absolute bottom-8 left-8 text-stone-300 font-sans text-sm select-none">
                {pageNum}
           </div>
        </div>
     );
  }

  return (
     <div className="w-full h-full flex flex-col items-center pt-2 sm:pt-8 min-h-[80vh]">
        {/* Top bar controls */}
        <div className="w-full max-w-5xl px-4 sm:px-6 flex justify-between items-center mb-8 sm:mb-12 z-20">
           <button onClick={onBack} className="flex items-center gap-2 text-stone-500 hover:text-stone-900 transition-colors bg-white/60 backdrop-blur-md px-4 py-2 sm:px-5 sm:py-2.5 rounded-full border border-white/80 shadow-sm">
             <ArrowLeft className="w-4 h-4" />
             <span className="font-sans text-[10px] sm:text-xs uppercase tracking-widest font-bold">Close Diary</span>
           </button>
           <div className="font-sans text-[10px] sm:text-xs tracking-[0.2em] uppercase text-stone-400 bg-white/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/60">
               PAGE {currentIndex} OF {N}
           </div>
        </div>

        {/* 3D Book Container */}
        <div className="relative w-full max-w-5xl mx-auto flex items-center justify-center flex-1 px-4 sm:px-0 mb-10" style={{ perspective: '3000px' }}>
           <div className="relative flex w-full max-w-[900px] aspect-[1/1.2] sm:aspect-[2/1.3] mx-auto z-10">
              
              {/* Left half desktop placeholder - acts as the left side of the book spread */}
              <div className="hidden sm:flex sm:w-1/2 h-full z-0 items-center justify-center bg-transparent relative">
                  {/* Underlay for the back cover */}
                  <div className="absolute inset-y-0 right-0 w-[95%] bg-[#D5D0C8] rounded-l-3xl shadow-xl transform origin-right"></div>
              </div>
              
              {/* Right stack (hinged on its left edge) */}
              <div className="relative w-full sm:w-1/2 h-full shrink-0 z-10">
                  {/* Underlay for the back cover right side */}
                  <div className="absolute inset-y-0 left-0 w-full bg-stone-900 rounded-r-3xl shadow-2xl -z-10 translate-y-1 translate-x-1"></div>
                  
                  {pages.map((item, i) => {
                     const isFlipped = i < currentIndex;
                     const zIndex = isFlipped ? i : (N - i);

                     return (
                        <motion.div
                          key={i}
                          className="absolute inset-0 group preserve-3d"
                          style={{
                             transformOrigin: 'left center',
                             zIndex,
                          }}
                          initial={false}
                          animate={{ 
                            rotateY: isFlipped ? -180 : 0, 
                            rotateZ: (!isFlipped && i !== 0) ? (i % 2 === 0 ? 0.5 : -0.5) : 0 
                          }}
                          transition={{ duration: 0.9, type: 'spring', stiffness: 45, damping: 16 }}
                        >
                           <style>{`
                             .preserve-3d { transform-style: preserve-3d; }
                             .backface-hidden { backface-visibility: hidden; }
                           `}</style>
                           
                           {/* FRONT FACE */}
                           <div 
                             className="absolute inset-0 flex flex-col backface-hidden cursor-pointer"
                             onClick={flipNext}
                           >
                              <FrontFace item={item} isCover={i === 0} pageNum={i} />
                           </div>

                           {/* BACK FACE */}
                           <div 
                             className="absolute inset-0 flex flex-col backface-hidden cursor-pointer"
                             style={{ transform: 'rotateY(180deg)' }}
                             onClick={flipPrev}
                           >
                              <BackFace item={item} isCover={i===0} pageNum={i} />
                           </div>
                        </motion.div>
                     );
                  })}
              </div>
           </div>
        </div>
     </div>
  );
}
