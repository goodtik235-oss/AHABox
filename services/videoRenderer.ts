
import { Caption } from "../types";

/**
 * Renders a video with caption overlays and optional dubbed audio.
 * Note: Since browser-based rendering is complex, this implements a 
 * "Capturing" approach where we play the video onto a canvas and record it.
 */
export async function renderVideoWithCaptions(
  videoUrl: string,
  captions: Caption[],
  onProgress: (progress: number) => void,
  signal: AbortSignal,
  dubbedAudioBlob?: Blob | null
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = videoUrl;
    video.muted = !!dubbedAudioBlob; // Mute original if dubbing is provided
    video.crossOrigin = "anonymous";
    
    video.onloadedmetadata = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error("Could not get canvas context"));

      const stream = canvas.captureStream(30);
      
      // If we have dubbed audio, we need to mix it into the stream
      if (dubbedAudioBlob) {
        const audioCtx = new AudioContext();
        const dubArrayBuffer = await dubbedAudioBlob.arrayBuffer();
        const dubAudioBuffer = await audioCtx.decodeAudioData(dubArrayBuffer);
        const dubSource = audioCtx.createBufferSource();
        dubSource.buffer = dubAudioBuffer;
        
        const destination = audioCtx.createMediaStreamDestination();
        dubSource.connect(destination);
        
        // Add the audio track to our canvas stream
        const audioTrack = destination.stream.getAudioTracks()[0];
        stream.addTrack(audioTrack);
        
        // Start playing the dub when video starts
        video.onplay = () => dubSource.start(0);
      } else {
        // Original audio
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaStreamSource((video as any).captureStream ? (video as any).captureStream() : (video as any).mozCaptureStream());
        const destination = audioCtx.createMediaStreamDestination();
        source.connect(destination);
        stream.addTrack(destination.stream.getAudioTracks()[0]);
      }

      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9' });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));

      let lastTime = -1;
      const drawFrame = () => {
        if (signal.aborted) {
          video.pause();
          recorder.stop();
          return reject(new Error("AbortError"));
        }

        if (video.paused || video.ended) {
          recorder.stop();
          return;
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        // Draw Captions
        const currentTime = video.currentTime;
        const currentCaption = captions.find(c => currentTime >= c.start && currentTime <= c.end);
        
        if (currentCaption) {
          ctx.font = `bold ${Math.floor(canvas.height * 0.05)}px Plus Jakarta Sans`;
          ctx.textAlign = 'center';
          
          // Text shadow/background
          const lines = currentCaption.text.split('\n');
          const margin = canvas.height * 0.1;
          const x = canvas.width / 2;
          let y = canvas.height - margin;
          
          ctx.shadowColor = "rgba(0,0,0,0.8)";
          ctx.shadowBlur = 10;
          ctx.fillStyle = "white";
          
          // Draw lines from bottom up
          for (let i = lines.length - 1; i >= 0; i--) {
            ctx.fillText(lines[i], x, y);
            y -= Math.floor(canvas.height * 0.06);
          }
          ctx.shadowBlur = 0;
        }

        if (currentTime !== lastTime) {
          onProgress(currentTime / video.duration);
          lastTime = currentTime;
        }

        requestAnimationFrame(drawFrame);
      };

      video.play();
      recorder.start();
      drawFrame();
    };

    video.onerror = () => reject(new Error("Video failed to load"));
  });
}
