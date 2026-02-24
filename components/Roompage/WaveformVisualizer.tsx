"use client";
import React, { useEffect, useRef } from "react";
import { AudioAnalyser } from "@/lib/audioAnalysis";

interface WaveformVisualizerProps {
  analyser: AudioAnalyser | null;
  isActive: boolean;
  color?: string; // Hex or rgba
}

export default function WaveformVisualizer({ analyser, isActive, color = "rgba(180, 140, 255, 1)" }: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;

    const draw = () => {
      animationId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isActive && analyser) {
        const bufferLength = analyser.analyser.frequencyBinCount;
        const dataArray = analyser.dataArray;
        analyser.analyser.getByteFrequencyData(dataArray as any);

        const barWidth = (canvas.width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          barHeight = (dataArray[i] / 2) * (canvas.height / 128);
          // Use the passed color with dynamic opacity
          ctx.fillStyle = color.replace(/1\)$/, `${dataArray[i] / 255 * 0.8 + 0.2})`);
          ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
          x += barWidth + 1;
        }
      } else {
        // IDLE STATE: Draw a subtle flat line in the middle
        ctx.strokeStyle = color.replace(/1\)$/, "0.2)");
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, canvas.height / 2);
        ctx.lineTo(canvas.width, canvas.height / 2);
        ctx.stroke();
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [analyser, isActive, color]);

  return (
    <canvas 
      ref={canvasRef} 
      width={120} 
      height={40} 
      className="rounded-lg opacity-80"
      style={{
        boxShadow: "0 0 15px rgba(180, 140, 255, 0.1)",
        background: "rgba(255,255,255,0.02)"
      }}
    />
  );
}
