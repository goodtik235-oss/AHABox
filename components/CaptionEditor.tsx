
import React from 'react';
import { Type, Clock, CheckCircle2 } from 'lucide-react';
import { Caption } from '../types';

interface CaptionEditorProps {
  captions: Caption[];
  currentTime: number;
  onUpdateCaption: (id: string, text: string) => void;
  onSeek: (time: number) => void;
}

const CaptionEditor: React.FC<CaptionEditorProps> = ({ captions, currentTime, onUpdateCaption, onSeek }) => {
  return (
    <div className="h-full flex flex-col">
      <div className="p-8 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur-md flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <Type className="text-indigo-400" size={20} />
          <h2 className="text-lg font-black tracking-tight text-white">Transcript</h2>
        </div>
        <div className="px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
           <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{captions.length} CHUNKS</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
        {captions.length > 0 ? (
          captions.map((cap) => {
            const isActive = currentTime >= cap.start && currentTime <= cap.end;
            return (
              <div 
                key={cap.id}
                onClick={() => onSeek(cap.start)}
                className={`group p-4 rounded-3xl border transition-all cursor-pointer ${
                  isActive 
                  ? 'bg-indigo-500/10 border-indigo-500/30 ring-1 ring-indigo-500/20' 
                  : 'bg-slate-900/40 border-slate-800/40 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2 text-[10px] font-bold tracking-wider text-slate-500">
                    <Clock size={12} />
                    <span>{cap.start.toFixed(2)}s — {cap.end.toFixed(2)}s</span>
                  </div>
                  {isActive && <CheckCircle2 size={12} className="text-indigo-500" />}
                </div>
                <textarea
                  value={cap.text}
                  onChange={(e) => onUpdateCaption(cap.id, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  rows={2}
                  className="w-full bg-transparent text-sm font-medium text-slate-200 resize-none outline-none group-hover:text-white transition-colors leading-relaxed"
                />
              </div>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
             <div className="w-16 h-16 rounded-full bg-slate-900 flex items-center justify-center mb-6 border border-slate-800">
                <Type className="text-slate-700" size={24} />
             </div>
             <p className="text-slate-500 text-sm font-bold uppercase tracking-widest leading-loose">
               Analyze audio to<br/>view transcript
             </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CaptionEditor;
