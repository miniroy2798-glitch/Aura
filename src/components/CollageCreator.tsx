import React, { useState, useRef } from 'react';
import { Upload, Wand2, ArrowLeft, Image as ImageIcon, Save, Download, X } from 'lucide-react';
import { compressImage } from '../lib/utils';
import { CollageLayout } from '../types';
import { CollageCanvas } from './CollageCanvas';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import * as htmlToImage from 'html-to-image';
import { motion } from 'framer-motion';

interface Props {
  onBack: () => void;
  onSaved: () => void;
}

export function CollageCreator({ onBack, onSaved }: Props) {
  const [images, setImages] = useState<string[]>([]);
  const [style, setStyle] = useState<'grid' | 'polaroid' | 'scrapbook'>('polaroid');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [layout, setLayout] = useState<CollageLayout | null>(null);
  const [title, setTitle] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    const files = Array.from(e.target.files);
    
    setLoading(true);
    try {
      const compressedImages = await Promise.all(
        Array.from(files).map((file: File) => compressImage(file, 600, 0.7))
      );
      setImages(prev => [...prev, ...compressedImages].slice(0, 8)); // max 8 images
    } catch (err) {
      console.error(err);
      alert('Failed to process some images');
    } finally {
      setLoading(false);
    }
  };

  const generateCollage = async () => {
    if (images.length === 0) return;
    setLoading(true);
    try {
      const response = await fetch('/api/generate-collage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images, style }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate collage layout');
      }
      
      const data = await response.json();
      setLayout(data);
      if (!title) setTitle(data.theme || 'My Beautiful Memory');
    } catch (err) {
      console.error(err);
      alert('Sorry, failed to generate collage.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!layout || !auth.currentUser) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'collages'), {
        userId: auth.currentUser.uid,
        title: title || 'Untitled Memory',
        layout,
        images, // Storing base64 strings directly. Keep length small (<1MB total)
        createdAt: serverTimestamp()
      });
      onSaved();
    } catch (err) {
      console.error(err);
      alert('Failed to save the collage');
    } finally {
      setSaving(false);
    }
  };

  const handleDownload = async () => {
    if (!canvasRef.current) return;
    try {
      const dataUrl = await htmlToImage.toJpeg(canvasRef.current, { quality: 0.95 });
      const link = document.createElement('a');
      link.download = `${title || 'collage'}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error downloading image', err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 relative z-10">
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="p-2 backdrop-blur-md bg-white/60 hover:bg-white/80 border border-white/80 rounded-full transition-colors shadow-sm">
          <ArrowLeft className="w-4 h-4 text-stone-700" />
        </button>
        <h2 className="text-2xl font-bold italic tracking-tight text-stone-900">New Memory</h2>
        <div className="w-9" />
      </div>

      {!layout ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="backdrop-blur-2xl bg-white/40 rounded-3xl shadow-xl border border-white/80 p-8 text-center space-y-6"
        >
          <div 
            className="border-2 border-dashed border-stone-300/50 rounded-2xl p-12 hover:bg-white/40 transition-colors cursor-pointer group backdrop-blur-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <input 
              type="file" 
              multiple 
              accept="image/*" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleFileChange}
            />
            <div className="mx-auto w-16 h-16 bg-white/80 rounded-full shadow-sm flex items-center justify-center mb-4 group-hover:scale-105 transition-transform text-stone-400 border border-white/60">
              <Upload className="w-8 h-8" />
            </div>
            <p className="text-stone-700 font-medium font-sans">Select up to 6 precious moments</p>
            <p className="text-xs uppercase tracking-widest text-stone-400 mt-2 font-sans">JPEG, PNG • Max 6 images</p>
          </div>

          {images.length > 0 && (
            <div className="animate-in fade-in space-y-6">
              <div className="flex flex-wrap gap-4 justify-center">
                {images.map((src, i) => (
                  <div key={i} className="relative w-24 h-24">
                    <div className="w-full h-full rounded-xl overflow-hidden shadow-md border border-white/60">
                      <img src={src} className="w-full h-full object-cover" alt="upload preview" />
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setImages(images.filter((_, idx) => idx !== i)); }}
                      className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-1 shadow-md hover:scale-110 active:scale-95 transition-all z-10"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
              
              <div className="flex flex-col items-center gap-6">
                <div className="w-full">
                  <p className="text-center text-sm font-medium text-stone-500 uppercase tracking-widest mb-4">Choose a Style</p>
                  <div className="flex flex-wrap justify-center gap-3 sm:gap-6">
                    <button 
                      onClick={() => setStyle('polaroid')}
                      className={`relative w-24 h-28 sm:w-32 sm:h-36 flex flex-col items-center justify-center gap-3 rounded-xl border-2 transition-all ${style === 'polaroid' ? 'border-stone-900 bg-white/80 shadow-md scale-105' : 'border-white/40 bg-white/40 hover:bg-white/60 hover:border-white/80'} backdrop-blur-sm`}
                    >
                      <div className="relative w-12 h-12 sm:w-16 sm:h-16">
                        <div className="absolute inset-0 bg-stone-200 border-2 sm:border-[3px] border-white shadow-sm rounded-[2px] transform origin-bottom-left -rotate-6"></div>
                        <div className="absolute inset-0 bg-stone-300 border-2 sm:border-[3px] border-white shadow-sm rounded-[2px] transform origin-bottom-right rotate-12"></div>
                        <div className="absolute inset-0 bg-stone-400 border-2 sm:border-[3px] border-white shadow-sm rounded-[2px] z-10 transform -rotate-3"></div>
                      </div>
                      <span className="text-[10px] sm:text-xs font-semibold text-stone-700 uppercase tracking-wider text-center leading-tight">Scattered<br/>Polaroids</span>
                    </button>
                    
                    <button 
                      onClick={() => setStyle('grid')}
                      className={`relative w-24 h-28 sm:w-32 sm:h-36 flex flex-col items-center justify-center gap-3 rounded-xl border-2 transition-all ${style === 'grid' ? 'border-stone-900 bg-white/80 shadow-md scale-105' : 'border-white/40 bg-white/40 hover:bg-white/60 hover:border-white/80'} backdrop-blur-sm`}
                    >
                      <div className="w-12 h-12 sm:w-16 sm:h-16 grid grid-cols-2 gap-1 p-1 bg-white shadow-sm border border-stone-200">
                        <div className="bg-stone-300"></div>
                        <div className="bg-stone-400"></div>
                        <div className="col-span-2 bg-stone-500"></div>
                      </div>
                      <span className="text-[10px] sm:text-xs font-semibold text-stone-700 uppercase tracking-wider text-center leading-tight">Modern<br/>Grid</span>
                    </button>

                    <button 
                      onClick={() => setStyle('scrapbook')}
                      className={`relative w-24 h-28 sm:w-32 sm:h-36 flex flex-col items-center justify-center gap-3 rounded-xl border-2 transition-all ${style === 'scrapbook' ? 'border-stone-900 bg-white/80 shadow-md scale-105' : 'border-white/40 bg-white/40 hover:bg-white/60 hover:border-white/80'} backdrop-blur-sm`}
                    >
                      <div className="relative w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center">
                        <div className="absolute w-8 h-8 sm:w-10 sm:h-10 bg-stone-200 -left-1 sm:-left-2 top-0 rounded-[2px] rotate-[-15deg] shadow-sm"></div>
                        <div className="absolute w-7 h-7 sm:w-9 sm:h-9 bg-stone-300 right-0 sm:-right-1 top-2 rounded-[2px] rotate-12 shadow-sm"></div>
                        <div className="absolute w-6 h-6 sm:w-8 sm:h-8 bg-stone-400 left-2 bottom-1 rotate-45 shadow-sm"></div>
                        <svg className="absolute w-5 h-5 sm:w-6 sm:h-6 text-stone-800 -right-2 sm:-right-3 -top-1" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="6">
                          <path d="M50 10 L60 40 L90 50 L60 60 L50 90 L40 60 L10 50 L40 40 Z" fill="currentColor" fillOpacity="0.8"/>
                        </svg>
                        <svg className="absolute w-4 h-4 sm:w-5 sm:h-5 text-stone-600 -left-2 sm:-left-3 bottom-0" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="6">
                          <path d="M50 85 C50 85, 10 60, 10 30 C10 15, 25 10, 35 15 C45 20, 50 35, 50 35 C50 35, 55 20, 65 15 C75 10, 90 15, 90 30 C90 60, 50 85, 50 85 Z" fill="currentColor" fillOpacity="0.2"/>
                        </svg>
                      </div>
                      <span className="text-[10px] sm:text-xs font-semibold text-stone-700 uppercase tracking-wider text-center leading-tight">Y2K<br/>Scrapbook</span>
                    </button>
                  </div>
                </div>

                <div className="mt-4">
                  <button 
                    onClick={generateCollage}
                    disabled={loading}
                    className="w-full sm:w-auto bg-stone-900 text-white px-10 py-4 rounded-full font-sans text-sm tracking-widest uppercase inline-flex items-center gap-3 hover:bg-stone-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-xl hover:shadow-2xl disabled:hover:shadow-xl justify-center"
                  >
                    {loading ? (
                      <span className="flex items-center gap-3">
                        <span className="animate-spin w-4 h-4 border-2 border-white/30 border-t-white rounded-full"></span>
                        Designing Magic...
                      </span>
                    ) : (
                      <>
                        <Wand2 className="w-5 h-5" />
                        Generate Collage
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      ) : (
        <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-700">
          <div className="flex items-center justify-center gap-4">
            <input 
              type="text" 
              value={title} 
              onChange={e => setTitle(e.target.value)}
              className="text-center text-3xl font-serif italic text-stone-900 bg-transparent border-b border-transparent hover:border-stone-300 focus:border-stone-500 focus:outline-none px-4 py-2 transition-colors placeholder:text-stone-400"
              placeholder="Give your memory a name..."
            />
          </div>

          <div className="flex justify-center -mx-4 sm:mx-0">
             <div className="w-full max-w-[600px] px-4">
                <CollageCanvas layout={layout} images={images} canvasRef={canvasRef} />
             </div>
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-8">
            <button
              onClick={() => setLayout(null)}
              className="px-6 py-2.5 rounded-full font-sans text-xs uppercase tracking-widest text-stone-700 bg-white/60 backdrop-blur-md border border-white/80 hover:bg-white/80 transition-colors flex items-center gap-2 shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" /> Edit Photos
            </button>
            <button
              onClick={handleDownload}
              className="px-6 py-2.5 rounded-full font-sans text-xs uppercase tracking-widest text-stone-700 bg-white/60 backdrop-blur-md border border-white/80 hover:bg-white/80 transition-colors flex items-center gap-2 shadow-sm"
            >
              <Download className="w-4 h-4" /> Download
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2.5 rounded-full font-sans text-xs uppercase tracking-widest text-white bg-stone-900 hover:bg-stone-800 transition-colors flex items-center gap-2 shadow-lg disabled:opacity-50"
            >
              {saving ? 'Saving...' : <><Save className="w-4 h-4" /> Save to Diary</>}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
