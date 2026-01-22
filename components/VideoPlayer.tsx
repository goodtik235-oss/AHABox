
import React, { useRef, useEffect, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';
import { Caption } from '../types';

interface VideoPlayerProps {
  src: string | null;
  captions: Caption[];
  onTimeUpdate: (time: number) => void;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({ src, captions, onTimeUpdate }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentCaption, setCurrentCaption] = useState<string | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      const time = video.currentTime;
      onTimeUpdate(time);
      setProgress((time / video.duration) * 100);
      
      const cap = captions.find(c => time >= c.start && time <= c.end);
      setCurrentCaption(cap ? cap.text : null);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    
    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
    };
  }, [captions, onTimeUpdate]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (videoRef.current) {
      const time = (parseFloat(e.target.value) / 100) * duration;
      videoRef.current.currentTime = time;
    }
  };

  return (
    <div className="relative group w-full bg-slate-900 rounded-[2.5rem] overflow-hidden shadow-2xl aspect-video border border-slate-800">
      {src ? (
        <>
          <video 
            ref={videoRef}
            src={src}
            className="w-full h-full object-contain"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
          
          {/* Caption Overlay */}
          {currentCaption && (
            <div className="absolute bottom-20 left-0 right-0 flex justify-center px-8 pointer-events-none">
              <p className="bg-slate-950/80 backdrop-blur-md text-white text-center px-6 py-2 rounded-2xl border border-slate-700/50 shadow-2xl text-lg md:text-xl font-bold animate-in fade-in slide-in-from-bottom-2 duration-300">
                {currentCaption}
              </p>
            </div>
          )}

          {/* Controls */}
          <div className="absolute inset-x-0 bottom-0 p-6 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            <div className="flex flex-col space-y-4">
              <input 
                type="range"
                value={progress}
                onChange={handleSeek}
                className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-indigo-500"
              />
              
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-6">
                  <button onClick={togglePlay} className="text-white hover:text-indigo-400 transition-colors">
                    {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" />}
                  </button>
                  <button onClick={() => setIsMuted(!isMuted)} className="text-white hover:text-indigo-400 transition-colors">
                    {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
                  </button>
                  <span className="text-xs font-bold text-slate-300 tabular-nums">
                    {formatTime(videoRef.current?.currentTime || 0)} / {formatTime(duration)}
                  </span>
                </div>
                
                <button className="text-white hover:text-indigo-400 transition-colors">
                  <Maximize size={20} />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center space-y-4">
          <div className="w-20 h-20 bg-slate-800/50 rounded-full flex items-center justify-center border border-slate-700 animate-pulse">
            <Play size={32} className="text-slate-600 ml-1" />
          </div>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">No project active</p>
        </div>
      )}
    </div>
  );
};

function formatTime(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default VideoPlayer;
