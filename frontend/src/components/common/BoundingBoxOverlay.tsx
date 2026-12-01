import React, { useRef, useEffect } from 'react';
import { Detection } from '../../types';

interface BoundingBoxOverlayProps {
  imageSrc: string;
  detections: Detection[];
  className?: string;
}

export const BoundingBoxOverlay: React.FC<BoundingBoxOverlayProps> = ({
  imageSrc,
  detections,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const drawBoundingBoxes = () => {
    const img = imgRef.current;
    const canvas = canvasRef.current;
    if (!img || !canvas || !detections) return;

    // Match canvas display resolution to actual rendered image dimensions
    const displayWidth = img.clientWidth;
    const displayHeight = img.clientHeight;
    const naturalWidth = img.naturalWidth || displayWidth;
    const naturalHeight = img.naturalHeight || displayHeight;

    canvas.width = displayWidth;
    canvas.height = displayHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, displayWidth, displayHeight);

    const scaleX = displayWidth / naturalWidth;
    const scaleY = displayHeight / naturalHeight;

    detections.forEach((det) => {
      const [x1, y1, x2, y2] = det.bbox;

      // Scale coordinates to rendered dimensions
      const sx1 = x1 * scaleX;
      const sy1 = y1 * scaleY;
      const sx2 = x2 * scaleX;
      const sy2 = y2 * scaleY;
      const w = Math.max(10, sx2 - sx1);
      const h = Math.max(10, sy2 - sy1);

      // Draw bounding box rectangle
      ctx.strokeStyle = '#ef4444'; // Red bounding box
      ctx.lineWidth = 3;
      ctx.strokeRect(sx1, sy1, w, h);

      // Label background fill
      const labelText = `${det.class_name.replace('_', ' ').toUpperCase()} (${Math.round(det.confidence * 100)}%)`;
      ctx.font = 'bold 12px Inter, sans-serif';
      const textMetrics = ctx.measureText(labelText);
      const textWidth = textMetrics.width + 12;
      const textHeight = 22;

      ctx.fillStyle = '#ef4444';
      ctx.fillRect(sx1, Math.max(0, sy1 - textHeight), textWidth, textHeight);

      // Text
      ctx.fillStyle = '#ffffff';
      ctx.fillText(labelText, sx1 + 6, Math.max(14, sy1 - 6));
    });
  };

  useEffect(() => {
    window.addEventListener('resize', drawBoundingBoxes);
    return () => window.removeEventListener('resize', drawBoundingBoxes);
  }, [detections]);

  return (
    <div ref={containerRef} className={`relative inline-block overflow-hidden rounded-lg ${className}`}>
      <img
        ref={imgRef}
        src={imageSrc}
        alt="Civic Issue Visual"
        onLoad={drawBoundingBoxes}
        className="w-full h-auto max-h-[450px] object-contain rounded-lg bg-slate-950"
      />
      <canvas
        ref={canvasRef}
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
      />
    </div>
  );
};
