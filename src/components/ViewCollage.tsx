import React, { useRef } from 'react';
import { ArrowLeft, Trash2, Download } from 'lucide-react';
import { CollageDocument } from '../types';
import { CollageCanvas } from './CollageCanvas';
import * as htmlToImage from 'html-to-image';
import { deleteDoc, doc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'framer-motion';
import { format } from 'date-fns';

interface Props {
  collage: CollageDocument;
  onBack: () => void;
  onDeleted: () => void;
}

export function ViewCollage({ collage, onBack, onDeleted }: Props) {
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = await htmlToImage.toJpeg(canvasRef.current, { quality: 0.95 });
      const link = document.createElement('a');
      link.download = `${collage.title || 'collage'}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error downloading image', err);
    }
  };

  const handleDelete = async () => {
    if (!collage.id || !window.confirm('Are you sure you want to delete this memory?')) return;
    try {
      await deleteDoc(doc(db, 'collages', collage.id));
      onDeleted();
    } catch (err) {
      console.error(err);
      alert('Failed to delete');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      className="max-w-4xl mx-auto space-y-8 pb-12 relative z-10"
    >
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="p-2 backdrop-blur-md bg-white/60 border border-white/80 hover:bg-white/80 rounded-full transition-colors group shadow-sm">
          <ArrowLeft className="w-4 h-4 text-stone-500 group-hover:text-stone-900" />
        </button>
        <div className="text-center">
            <h2 className="text-3xl font-serif text-stone-900 italic tracking-tight">{collage.title || 'Memories'}</h2>
            {collage.createdAt ? (
               <p className="text-[10px] uppercase tracking-[0.2em] font-sans text-stone-400 mt-1">{format(collage.createdAt, 'MMM do, yyyy')}</p>
            ) : null}
        </div>
        <button onClick={handleDelete} className="p-2 backdrop-blur-md bg-white/60 border border-white/80 hover:bg-white/80 hover:text-red-600 text-stone-400 rounded-full transition-colors group shadow-sm" title="Delete memory">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="flex justify-center -mx-4 sm:mx-0">
          <div className="w-full max-w-[600px] px-4">
             <CollageCanvas layout={collage.layout} images={collage.images} canvasRef={canvasRef} />
          </div>
      </div>

      <div className="flex justify-center pt-6">
         <button
            onClick={handleDownload}
            className="bg-stone-900 text-white px-8 py-3 rounded-full font-sans text-xs uppercase tracking-widest inline-flex items-center gap-2 hover:bg-stone-800 transition-all shadow-xl hover:shadow-2xl"
          >
            <Download className="w-4 h-4" /> Download Snapshot
         </button>
      </div>
    </motion.div>
  );
}
