
import React, { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Caption } from '../types';
import { Activity } from 'lucide-react';

interface StatsChartProps {
  captions: Caption[];
}

const StatsChart: React.FC<StatsChartProps> = ({ captions }) => {
  const chartData = useMemo(() => {
    if (captions.length === 0) return [];
    
    // Group caption intensity (words per second) by time intervals
    const maxTime = Math.ceil(captions[captions.length - 1]?.end || 0);
    const intervals = Array.from({ length: maxTime + 1 }, (_, i) => ({
      time: i,
      intensity: 0,
    }));

    captions.forEach(c => {
      const wordCount = c.text.split(/\s+/).length;
      const duration = Math.max(0.1, c.end - c.start);
      const wordsPerSec = wordCount / duration;
      
      const startIndex = Math.floor(c.start);
      const endIndex = Math.ceil(c.end);
      
      for (let i = startIndex; i < endIndex && i < intervals.length; i++) {
        intervals[i].intensity = wordsPerSec;
      }
    });

    return intervals;
  }, [captions]);

  if (captions.length === 0) return null;

  return (
    <div className="mt-8 bg-slate-900/40 border border-slate-800 p-8 rounded-[2.5rem] animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-3">
          <Activity size={20} className="text-indigo-400" />
          <h3 className="text-lg font-black tracking-tight text-white">Linguistic Density</h3>
        </div>
        <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Words / Second</div>
      </div>
      
      <div className="h-48 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="colorIntensity" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="#1e293b" strokeDasharray="3 3" />
            <XAxis 
              dataKey="time" 
              hide={false} 
              axisLine={false} 
              tickLine={false} 
              tick={{fill: '#475569', fontSize: 10, fontWeight: 700}}
              tickFormatter={(v) => `${v}s`}
            />
            <YAxis hide />
            <Tooltip 
              contentStyle={{backgroundColor: '#0f172a', border: '1px solid #1e293b', borderRadius: '12px'}}
              itemStyle={{color: '#6366f1', fontSize: '12px', fontWeight: 800}}
              labelStyle={{color: '#94a3b8', fontSize: '10px', marginBottom: '4px'}}
            />
            <Area 
              type="monotone" 
              dataKey="intensity" 
              stroke="#6366f1" 
              strokeWidth={3}
              fillOpacity={1} 
              fill="url(#colorIntensity)" 
              animationDuration={1500}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default StatsChart;
