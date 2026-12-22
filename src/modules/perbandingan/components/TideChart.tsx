import React, { useState, useRef, useEffect, useMemo } from 'react';
import { TidePoint, Language, TRANSLATIONS } from '../types';
import { decimateIndices } from '../utils/chartDecimate';
import { Undo2, Redo2, TrendingUp } from 'lucide-react';

export type GraphDisplayMode = 'all' | 'obs' | 'pred';

interface TideChartProps {
  points: TidePoint[];
  lang: Language;
  onPointsUpdated: (updated: TidePoint[], actionName: string, details: string, bypassHistory?: boolean) => void;
  drawMode: boolean; // true = brush mode, false = single point drag
  selectMode?: boolean; // true = multi-point select mode
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  displayMode?: GraphDisplayMode;
  onDisplayModeChange?: (mode: GraphDisplayMode) => void;
}

export default function TideChart({ 
  points, 
  lang, 
  onPointsUpdated, 
  drawMode,
  selectMode = false,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  displayMode: propDisplayMode,
  onDisplayModeChange
}: TideChartProps) {
  const t = TRANSLATIONS[lang];
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Graph Display Mode (all = Both, obs = Observed only, pred = Forecast only)
  const [internalDisplayMode, setInternalDisplayMode] = useState<GraphDisplayMode>('all');
  const activeDisplayMode = propDisplayMode ?? internalDisplayMode;

  const handleSetDisplayMode = (mode: GraphDisplayMode) => {
    setInternalDisplayMode(mode);
    if (onDisplayModeChange) {
      onDisplayModeChange(mode);
    }
  };

  const hasPredictionData = points.some(p => p.predVal !== null && p.predVal !== undefined);
  const hasObservationData = points.some(p => p.val !== null && p.val !== undefined);

  // Zoom and Pan State
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [panOffset, setPanOffset] = useState<number>(0); // Horizontal scroll offset
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [panStartX, setPanStartX] = useState<number>(0);

  // Dragging and brushing State
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<{ p: TidePoint; x: number; y: number; index: number } | null>(null);
  const [rightClickedPoint, setRightClickedPoint] = useState<{ p: TidePoint; x: number; y: number; index: number } | null>(null);
  const [isBrushing, setIsBrushing] = useState<boolean>(false);
  
  // Multi-Select States
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [dragSelectStart, setDragSelectStart] = useState<number | null>(null);
  const [dragSelectCurrent, setDragSelectCurrent] = useState<number | null>(null);
  const [isDragSelecting, setIsDragSelecting] = useState<boolean>(false);

  // Clear selection when dataset changes size
  useEffect(() => {
    setSelectedIndices([]);
  }, [points.length]);
  
  // Ref to lock bounds during dragging/brushing to prevent scaling jumps
  const lockedBoundsRef = useRef<{ min: number; max: number } | null>(null);

  // Dimensions
  const paddingLeft = 60;
  const paddingRight = 24;
  const paddingTop = 30;
  const paddingBottom = 36;
  
  const [chartWidth, setChartWidth] = useState<number>(
    typeof window !== 'undefined' ? Math.max(800, window.innerWidth - 100) : 1200
  );
  const chartHeight = 520;
  const hasPoints = points.length > 0;

  // Handle Resize (re-run when chart mounts after points are loaded)
  useEffect(() => {
    const parentEl = svgRef.current?.parentElement;
    if (!parentEl) return;

    const updateDimensions = () => {
      const rectWidth = parentEl.getBoundingClientRect().width;
      if (rectWidth > 0) {
        setChartWidth(rectWidth);
      }
    };

    updateDimensions();

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setChartWidth(entry.contentRect.width);
        }
      }
    });
    resizeObserver.observe(parentEl);
    window.addEventListener('resize', updateDimensions);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateDimensions);
    };
  }, [hasPoints]);

  // Horizontal pan limits check on zoom adjustment
  useEffect(() => {
    const maxScroll = Math.max(0, (chartWidth - paddingLeft - paddingRight) * (zoomLevel - 1));
    if (panOffset > maxScroll) {
      setPanOffset(maxScroll);
    }
  }, [zoomLevel, chartWidth]);

  // Paparan setahun / banyak tahun: lukis min & max setiap ½ piksel sahaja (puncak & jurang kekal tepat).
  // Dahulu setiap titik (8,760 sejam setahun) dibina semula pada setiap gerakan tetikus.
  const drawIndices = useMemo(
    () => decimateIndices(points, (chartWidth - paddingLeft - paddingRight) * zoomLevel),
    [points, chartWidth, zoomLevel]
  );

  // Calculate dynamic min/max bounds based on the actual dataset and current display mode
  let minDataVal = Infinity;
  let maxDataVal = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (activeDisplayMode !== 'pred' && p.val !== null) {
      if (p.val < minDataVal) minDataVal = p.val;
      if (p.val > maxDataVal) maxDataVal = p.val;
    }
    if (activeDisplayMode !== 'obs' && p.predVal !== null) {
      if (p.predVal < minDataVal) minDataVal = p.predVal;
      if (p.predVal > maxDataVal) maxDataVal = p.predVal;
    }
  }

  if (minDataVal === Infinity || maxDataVal === -Infinity) {
    minDataVal = 0;
    maxDataVal = 400;
  }

  // Round minVal down and maxVal up to clean multiples of 50 so the curve fills the full chart height
  const calculatedMinBound = minDataVal >= 0
    ? 0
    : Math.floor((minDataVal - 25) / 50) * 50;
  const calculatedMaxBound = Math.max(
    calculatedMinBound + 100,
    Math.ceil((maxDataVal + 25) / 50) * 50
  );

  // Sync the locked bounds ref during drag/brush interactions
  useEffect(() => {
    if (draggedIndex === null && !isBrushing) {
      lockedBoundsRef.current = null;
    } else if (lockedBoundsRef.current === null) {
      lockedBoundsRef.current = { min: calculatedMinBound, max: calculatedMaxBound };
    }
  }, [draggedIndex, isBrushing, calculatedMinBound, calculatedMaxBound]);

  if (points.length === 0) {
    return (
      <div className="h-[520px] w-full flex items-center justify-center bg-slate-900 border border-slate-800 rounded-xl text-slate-400">
        <div className="text-center p-6">
          <svg className="w-12 h-12 mx-auto text-slate-600 mb-3 animate-pulse" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
          </svg>
          <p className="text-sm font-mono">{t.observationData} kosong. Muat naik fail atau jana contoh untuk mula.</p>
        </div>
      </div>
    );
  }

  // Use locked bounds during active drag or brush interaction to avoid jumping
  const minVal = (draggedIndex !== null || isBrushing) && lockedBoundsRef.current !== null
    ? lockedBoundsRef.current.min
    : calculatedMinBound;
  const maxVal = (draggedIndex !== null || isBrushing) && lockedBoundsRef.current !== null
    ? lockedBoundsRef.current.max
    : calculatedMaxBound;

  // SVG Scales
  const getX = (index: number) => {
    const totalPoints = points.length;
    const scrollableWidth = (chartWidth - paddingLeft - paddingRight) * zoomLevel;
    const rawX = paddingLeft + (index / (totalPoints - 1)) * scrollableWidth;
    return rawX - panOffset;
  };

  const getY = (value: number) => {
    const plotHeight = chartHeight - paddingTop - paddingBottom;
    // Map value (minVal to maxVal) to height
    const ratio = (value - minVal) / (maxVal - minVal);
    return chartHeight - paddingBottom - ratio * plotHeight;
  };

  // Convert coordinate back to Tide value
  const getValueFromY = (yCoord: number) => {
    const plotHeight = chartHeight - paddingTop - paddingBottom;
    const relativeY = chartHeight - paddingBottom - yCoord;
    const ratio = relativeY / plotHeight;
    const calculatedValue = minVal + ratio * (maxVal - minVal);
    return Math.max(minVal, Math.min(maxVal, Math.round(calculatedValue)));
  };

  // Find nearest index to coordinates
  const getIndexFromX = (xCoord: number) => {
    const totalPoints = points.length;
    const scrollableWidth = (chartWidth - paddingLeft - paddingRight) * zoomLevel;
    const relativeX = xCoord + panOffset - paddingLeft;
    const fraction = relativeX / scrollableWidth;
    const index = Math.round(fraction * (totalPoints - 1));
    return Math.max(0, Math.min(totalPoints - 1, index));
  };

  // Drag Handlers
  const handleMouseDown = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (selectMode) {
      setRightClickedPoint(null);
      setIsDragSelecting(true);
      setDragSelectStart(x);
      setDragSelectCurrent(x);
      
      const nearestIdx = getIndexFromX(x);
      if (nearestIdx >= 0 && nearestIdx < points.length) {
        const pointX = getX(nearestIdx);
        const pointY = getY(points[nearestIdx].val ?? points[nearestIdx].predVal ?? 0);
        const distance = Math.sqrt((x - pointX) ** 2 + (y - pointY) ** 2);
        
        if (distance < 15) {
          setSelectedIndices(prev => {
            if (prev.includes(nearestIdx)) {
              return prev.filter(i => i !== nearestIdx);
            } else {
              return [...prev, nearestIdx];
            }
          });
        }
      }
    } else if (drawMode) {
      setRightClickedPoint(null);
      // Start brushing correction
      setIsBrushing(true);
      applyBrushAtCoords(x, y);
    } else {
      // Check if clicking near a point to drag
      const nearestIdx = getIndexFromX(x);
      const pointX = getX(nearestIdx);
      const pointVal = points[nearestIdx].val ?? points[nearestIdx].predVal ?? 0;
      const pointY = getY(pointVal);
      const distance = Math.sqrt((x - pointX) ** 2 + (y - pointY) ** 2);

      if (distance < 15 && points[nearestIdx].val !== null) { // drag threshold
        setDraggedIndex(nearestIdx);
      } else {
        // Clear right click details when clicking away
        setRightClickedPoint(null);
        // Start panning if not clicking on point
        setIsPanning(true);
        setPanStartX(e.clientX);
      }
    }
  };

  const handleContextMenu = (e: React.MouseEvent<SVGSVGElement>) => {
    e.preventDefault(); // Prevent standard browser right-click menu
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const nearestIdx = getIndexFromX(x);
    if (nearestIdx >= 0 && nearestIdx < points.length) {
      const pointX = getX(nearestIdx);
      if (pointX >= paddingLeft && pointX <= chartWidth - paddingRight) {
        setRightClickedPoint({
          p: points[nearestIdx],
          x: pointX,
          y: getY(points[nearestIdx].val ?? points[nearestIdx].predVal ?? 0),
          index: nearestIdx
        });
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 0. Drag Selecting in selectMode
    if (selectMode && isDragSelecting && dragSelectStart !== null) {
      setDragSelectCurrent(x);
      const xMin = Math.min(dragSelectStart, x);
      const xMax = Math.max(dragSelectStart, x);
      
      const indices: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const px = getX(i);
        if (px >= xMin && px <= xMax && px >= paddingLeft && px <= chartWidth - paddingRight) {
          indices.push(i);
        }
      }
      setSelectedIndices(indices);
    }
    // 1. Single Point Dragging
    else if (draggedIndex !== null) {
      const newVal = getValueFromY(y);
      const updatedPoints = [...points];
      updatedPoints[draggedIndex] = {
        ...updatedPoints[draggedIndex],
        val: newVal
      };
      
      // Update immediately on screen, bypassing history to prevent lag
      onPointsUpdated(updatedPoints, "Suntik Titik", `Seret jam ${String(points[draggedIndex].h).padStart(2, '0')}:00 ke ${newVal} cm`, true);
      
      const px = getX(draggedIndex);
      const py = getY(newVal ?? points[draggedIndex].predVal ?? 0);

      // Keep tooltip/floating card in sync
      if (rightClickedPoint && rightClickedPoint.index === draggedIndex) {
        setRightClickedPoint({
          ...rightClickedPoint,
          p: updatedPoints[draggedIndex],
          y: py
        });
      }

      setHoveredPoint({
        p: updatedPoints[draggedIndex],
        x: px,
        y: py,
        index: draggedIndex
      });
    }
    // 2. Brush mode smoothing
    else if (isBrushing) {
      applyBrushAtCoords(x, y);
    }
    // 3. Pan chart
    else if (isPanning) {
      const deltaX = e.clientX - panStartX;
      const maxScroll = Math.max(0, (chartWidth - paddingLeft - paddingRight) * (zoomLevel - 1));
      setPanOffset(prev => Math.max(0, Math.min(maxScroll, prev - deltaX)));
      setPanStartX(e.clientX);
    }
    // 4. Hover effect (only computed for non-yearly/smaller views to maximize mouse move fluidity)
    else {
      if (points.length <= 1000) {
        const nearestIdx = getIndexFromX(x);
        if (nearestIdx >= 0 && nearestIdx < points.length) {
          const pointX = getX(nearestIdx);
          // Only show hover if within chart area
          if (pointX >= paddingLeft && pointX <= chartWidth - paddingRight) {
            const pt = points[nearestIdx];
            const targetVal = activeDisplayMode === 'pred'
              ? (pt.predVal ?? null)
              : activeDisplayMode === 'obs'
                ? (pt.val ?? null)
                : (pt.val ?? pt.predVal ?? null);

            if (targetVal !== null) {
              setHoveredPoint({
                p: pt,
                x: pointX,
                y: getY(targetVal),
                index: nearestIdx
              });
            } else {
              setHoveredPoint(null);
            }
          } else {
            setHoveredPoint(null);
          }
        }
      } else {
        if (hoveredPoint !== null) setHoveredPoint(null);
      }
    }
  };

  const handleMouseUp = () => {
    if (selectMode && isDragSelecting) {
      setIsDragSelecting(false);
      setDragSelectStart(null);
      setDragSelectCurrent(null);
    } else if (draggedIndex !== null) {
      // Commit the final dragged point to history on release
      onPointsUpdated(points, "Suntik Titik", `Seret jam ${String(points[draggedIndex].h).padStart(2, '0')}:00 ke ${points[draggedIndex].val} cm`, false);
    } else if (isBrushing) {
      // Commit the final brushed points to history on release
      onPointsUpdated(points, "Berus Pembetulan", `Menggunakan berus pelicinan pada graf`, false);
    }
    setDraggedIndex(null);
    setIsPanning(false);
    setIsBrushing(false);
  };

  const applyBrushAtCoords = (x: number, y: number) => {
    const nearestIdx = getIndexFromX(x);
    const newVal = getValueFromY(y);
    const brushRadius = Math.max(1, Math.round(points.length * 0.01)); // adaptive brush width (about 1-2% of points)

    const startIdx = Math.max(0, nearestIdx - brushRadius);
    const endIdx = Math.min(points.length - 1, nearestIdx + brushRadius);

    const updatedPoints = [...points];
    let changed = false;

    for (let i = startIdx; i <= endIdx; i++) {
      // Calculate gaussian brush weight
      const distance = Math.abs(i - nearestIdx);
      const weight = Math.exp(-(distance ** 2) / (2 * (brushRadius / 2) ** 2));
      
      // Blend current value with target brushed value
      const oldVal = updatedPoints[i].val;
      if (oldVal === null) continue; // Skip editing null values

      const targetVal = Math.round(oldVal + (newVal - oldVal) * weight);

      if (oldVal !== targetVal) {
        updatedPoints[i] = {
          ...updatedPoints[i],
          val: targetVal
        };
        changed = true;
      }
    }

    if (changed) {
      // Update immediately on screen, bypassing history to prevent lag
      onPointsUpdated(updatedPoints, "Berus Pembetulan", `Sapu berus berhampiran jam ${String(points[nearestIdx].h).padStart(2, '0')}:00`, true);
    }
  };

  // Selection Action Handlers
  const handleSelectionSnap = () => {
    if (selectedIndices.length === 0) return;
    const updatedPoints = [...points];
    selectedIndices.forEach(idx => {
      if (updatedPoints[idx].predVal !== null) {
        updatedPoints[idx] = {
          ...updatedPoints[idx],
          val: updatedPoints[idx].predVal,
          anomaly: undefined
        };
      }
    });
    
    onPointsUpdated(
      updatedPoints,
      lang === 'ms' ? "Ralat Pilihan Ikut Ramalan" : "Selection Snap to Prediction",
      lang === 'ms'
        ? `Menyamakan ${selectedIndices.length} titik pilihan dengan ramalan astronomi.`
        : `Aligned ${selectedIndices.length} selected points to astronomical prediction.`
    );
    setSelectedIndices([]);
  };

  const handleSelectionInterpolate = () => {
    if (selectedIndices.length === 0) return;
    const updatedPoints = [...points];
    
    // Sort selected indices ascending to find bounds
    const sortedIndices = [...selectedIndices].sort((a, b) => a - b);
    const startIdx = sortedIndices[0];
    const endIdx = sortedIndices[sortedIndices.length - 1];
    
    const vStart = points[startIdx - 1]?.val ?? points[startIdx]?.val ?? 0;
    const vEnd = points[endIdx + 1]?.val ?? points[endIdx]?.val ?? 0;
    
    const rangeLength = endIdx - startIdx + 1;
    for (let i = startIdx; i <= endIdx; i++) {
      const t = (i - startIdx + 1) / (rangeLength + 1);
      const newVal = Math.round(vStart + (vEnd - vStart) * t);
      updatedPoints[i] = {
        ...updatedPoints[i],
        val: newVal,
        anomaly: undefined
      };
    }
    
    onPointsUpdated(
      updatedPoints,
      lang === 'ms' ? "Ratakan Data Pilihan" : "Smooth Selected Data",
      lang === 'ms'
        ? `Meratakan data cerapan antara indeks ${startIdx} hingga ${endIdx} menggunakan interpolasi linear.`
        : `Smoothed observation data between indices ${startIdx} and ${endIdx} using linear interpolation.`
    );
    setSelectedIndices([]);
  };

  const handleSelectionZero = () => {
    if (selectedIndices.length === 0) return;
    const updatedPoints = [...points];
    selectedIndices.forEach(idx => {
      updatedPoints[idx] = {
        ...updatedPoints[idx],
        val: 0,
        anomaly: undefined
      };
    });
    
    onPointsUpdated(
      updatedPoints,
      lang === 'ms' ? "Sifarkan Pilihan" : "Zero Out Selection",
      lang === 'ms'
        ? `Mengesetkan ${selectedIndices.length} data cerapan yang dipilih kepada nilai 0.`
        : `Reset ${selectedIndices.length} selected observation data to 0.`
    );
    setSelectedIndices([]);
  };

  const handleSelectionShift = (amount: number) => {
    if (selectedIndices.length === 0) return;
    const updatedPoints = [...points];
    selectedIndices.forEach(idx => {
      const currentVal = updatedPoints[idx].val ?? 0;
      updatedPoints[idx] = {
        ...updatedPoints[idx],
        val: Math.max(-500, Math.min(1000, currentVal + amount)),
        anomaly: undefined
      };
    });
    
    onPointsUpdated(
      updatedPoints,
      lang === 'ms' ? "Anjakan Pilihan" : "Shift Selected Points",
      lang === 'ms'
        ? `Melaraskan ${selectedIndices.length} titik cerapan sebanyak ${amount > 0 ? '+' : ''}${amount} cm.`
        : `Shifted ${selectedIndices.length} selected observation points by ${amount > 0 ? '+' : ''}${amount} cm.`
    );
  };


  // Build SVG Paths
  let observationPath = "";
  let predictionPath = "";
  let observationAreaPath = "";
  let predictionAreaPath = "";
  let isNewObservationSegment = true;
  let isNewPredictionSegment = true;
  let segmentStartIndex = 0;
  let predSegmentStartIndex = 0;

  const buildIndices = drawIndices ?? points.map((_, i) => i);
  buildIndices.forEach((i) => {
    const p = points[i];
    const px = getX(i);

    // Build prediction path (only when prediction data exists)
    if (p.predVal === null || p.predVal === undefined) {
      if (!isNewPredictionSegment) {
        const prevValidIndex = i - 1;
        predictionAreaPath += ` L ${getX(prevValidIndex)} ${getY(minVal)} L ${getX(predSegmentStartIndex)} ${getY(minVal)} Z`;
      }
      isNewPredictionSegment = true;
    } else {
      const pyPred = getY(p.predVal);
      if (isNewPredictionSegment) {
        predictionPath += ` M ${px} ${pyPred}`;
        predictionAreaPath += ` M ${px} ${pyPred}`;
        predSegmentStartIndex = i;
        isNewPredictionSegment = false;
      } else {
        predictionPath += ` L ${px} ${pyPred}`;
        predictionAreaPath += ` L ${px} ${pyPred}`;
      }
    }

    // Build observation path with gaps
    if (p.val === null) {
      if (!isNewObservationSegment) {
        // We just ended a segment, so we close the previous area segment
        const prevValidIndex = i - 1;
        observationAreaPath += ` L ${getX(prevValidIndex)} ${getY(minVal)} L ${getX(segmentStartIndex)} ${getY(minVal)} Z`;
      }
      isNewObservationSegment = true;
    } else {
      const pyObs = getY(p.val);
      if (isNewObservationSegment) {
        observationPath += ` M ${px} ${pyObs}`;
        observationAreaPath += ` M ${px} ${pyObs}`;
        segmentStartIndex = i;
        isNewObservationSegment = false;
      } else {
        observationPath += ` L ${px} ${pyObs}`;
        observationAreaPath += ` L ${px} ${pyObs}`;
      }
    }
  });

  // If we ended with an active segment, close its area block
  if (!isNewObservationSegment && points.length > 0) {
    const lastValidIndex = points.length - 1;
    // Find the last index that is not null
    let realLastValidIndex = lastValidIndex;
    while (realLastValidIndex >= 0 && points[realLastValidIndex].val === null) {
      realLastValidIndex--;
    }
    if (realLastValidIndex >= segmentStartIndex) {
      observationAreaPath += ` L ${getX(realLastValidIndex)} ${getY(minVal)} L ${getX(segmentStartIndex)} ${getY(minVal)} Z`;
    }
  }

  // Close active prediction area segment if any
  if (!isNewPredictionSegment && points.length > 0) {
    const lastValidIndex = points.length - 1;
    let realLastPredIndex = lastValidIndex;
    while (realLastPredIndex >= 0 && (points[realLastPredIndex].predVal === null || points[realLastPredIndex].predVal === undefined)) {
      realLastPredIndex--;
    }
    if (realLastPredIndex >= predSegmentStartIndex) {
      predictionAreaPath += ` L ${getX(realLastPredIndex)} ${getY(minVal)} L ${getX(predSegmentStartIndex)} ${getY(minVal)} Z`;
    }
  }

  // Grid lines
  const yGridLines = [];
  const gridStep = (maxVal - minVal) > 500 ? 100 : 50;
  for (let val = minVal; val <= maxVal; val += gridStep) {
    yGridLines.push(val);
  }

  // Generate x-ticks (adaptive based on duration and zoom)
  const xTicks = [];
  if (points.length <= 24) {
    // 1 Day View - tick every 4 hours
    for (let h = 0; h < points.length; h += 4) {
      xTicks.push({
        index: h,
        label: `${String(points[h].h).padStart(2, '0')}:00`
      });
    }
    // Add end hour tick if not already present
    if (points.length > 0 && xTicks[xTicks.length - 1].index !== points.length - 1) {
      const lastPoint = points[points.length - 1];
      xTicks.push({
        index: points.length - 1,
        label: `${String(lastPoint.h).padStart(2, '0')}:00`
      });
    }
  } else {
    // Multi-day View
    const totalDays = Math.ceil(points.length / 24);
    if (totalDays > 100) {
      // Yearly View (or very large range) - tick on the 1st of each month (or at noon of the 1st day of each month)
      const monthsDone = new Set<number>();
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.d === 1 && p.h === 12 && !monthsDone.has(p.m)) {
          monthsDone.add(p.m);
          const mNamesShort = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
          const mNamesShortEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const monthLabel = lang === 'ms' ? mNamesShort[p.m - 1] : mNamesShortEn[p.m - 1];
          xTicks.push({
            index: i,
            label: monthLabel
          });
        }
      }
    } else {
      let step = 1;
      if (totalDays > 30) {
        step = zoomLevel > 1.5 ? 2 : 5;
      } else if (totalDays > 15) {
        step = zoomLevel > 1.5 ? 1 : 2;
      }

      for (let dIdx = 0; dIdx < totalDays; dIdx += step) {
        const index = Math.min(points.length - 1, dIdx * 24 + 12); // Noon of that day
        const p = points[index];
        if (p) {
          const mNamesShort = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
          const mNamesShortEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const monthLabel = lang === 'ms' ? mNamesShort[p.m - 1] : mNamesShortEn[p.m - 1];
          xTicks.push({
            index,
            label: `${p.d} ${monthLabel}`
          });
        }
      }
    }
  }

  return (
    <div className="w-full bg-white border border-slate-200 rounded-xl p-4 flex flex-col select-none relative shadow-sm text-slate-700">
      {/* Chart Headers & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-6 bg-blue-600 rounded-full"></div>
            <span className="font-sans font-semibold text-slate-800 tracking-wide text-base">
              Graf Aras Air Pasang Surut
            </span>
            {drawMode && (
              <span className="bg-orange-50 text-orange-600 text-xs px-2 py-0.5 rounded border border-orange-200 font-mono animate-pulse">
                Berus Aktif
              </span>
            )}
          </div>

          {/* Option Button Paparan Graf: Cerapan / Ramalan / Kedua-duanya */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs font-mono shadow-2xs">
            <span className="text-[10px] font-bold text-slate-400 uppercase px-2 hidden sm:inline">Pilihan:</span>
            <button
              type="button"
              onClick={() => handleSetDisplayMode('all')}
              className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDisplayMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
              title="Papar kedua-dua graf cerapan dan ramalan serentak"
            >
              <span>Semua</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetDisplayMode('obs')}
              className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDisplayMode === 'obs'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-blue-50/60'
              }`}
              title="Papar graf cerapan sebenar (OBS) sahaja"
            >
              <span className={`w-2 h-2 rounded-full ${activeDisplayMode === 'obs' ? 'bg-white ring-1 ring-blue-300' : 'bg-blue-600'}`}></span>
              <span>Graf Cerapan</span>
            </button>
            <button
              type="button"
              onClick={() => handleSetDisplayMode('pred')}
              className={`px-3 py-1 rounded-md font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                activeDisplayMode === 'pred'
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-orange-700 hover:bg-orange-50/60'
              }`}
              title="Papar graf ramalan (PRE) sahaja"
            >
              <span className={`w-2.5 h-0.5 border-t-2 border-dashed ${activeDisplayMode === 'pred' ? 'border-white' : 'border-orange-500'}`}></span>
              <span>Graf Ramalan</span>
            </button>
          </div>
        </div>

        {/* Zoom & Navigation buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {onUndo && (
            <div className="flex items-center bg-slate-50 border border-slate-200 p-1 rounded-lg mr-2 shadow-xs">
              <button
                onClick={onUndo}
                disabled={!canUndo}
                className={`py-1 px-2.5 rounded text-xs font-bold font-sans transition flex items-center gap-1.5 cursor-pointer ${canUndo ? 'text-blue-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs' : 'text-slate-300 bg-transparent border border-transparent cursor-not-allowed'}`}
                title="Batal edit graf (Ctrl+Z) / Undo last edit"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
              <button
                onClick={onRedo}
                disabled={!canRedo}
                className={`py-1 px-2.5 rounded text-xs font-bold font-sans transition flex items-center gap-1.5 cursor-pointer ${canRedo ? 'text-blue-700 bg-white hover:bg-slate-50 border border-slate-200 shadow-xs' : 'text-slate-300 bg-transparent border border-transparent cursor-not-allowed'}`}
                title="Ulang edit graf (Ctrl+Y) / Redo last edit"
              >
                <span>Redo</span>
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <span className="text-slate-500 text-xs font-mono">Zoom:</span>
          <button 
            onClick={() => setZoomLevel(prev => Math.max(1, prev - 0.5))}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition font-mono font-bold cursor-pointer"
            title="Zoom Out"
          >
            -
          </button>
          <span className="text-slate-800 text-xs font-mono min-w-[40px] text-center font-bold">
            {zoomLevel.toFixed(1)}x
          </span>
          <button 
            onClick={() => setZoomLevel(prev => Math.min(8, prev + 0.5))}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition font-mono font-bold cursor-pointer"
            title="Zoom In"
          >
            +
          </button>
          <button 
            onClick={() => {
              setZoomLevel(1);
              setPanOffset(0);
            }}
            className="text-slate-500 border border-slate-200 bg-white hover:bg-slate-50 px-2 py-1 rounded text-xs transition cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* SVG Stage */}
      <div className="relative w-full overflow-hidden flex-grow bg-slate-50 rounded-lg border border-slate-200">
        <svg
          ref={svgRef}
          width="100%"
          height={chartHeight}
          className={`cursor-crosshair ${isPanning ? 'cursor-grabbing' : ''}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onContextMenu={handleContextMenu}
        >
          {/* Defs for gradients & glows */}
          <defs>
            <linearGradient id="obsGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
            </linearGradient>
            <linearGradient id="predGlow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f97316" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
            </linearGradient>
            <filter id="glow" x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="1" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Horizontal Grid lines and Y-axis scale */}
          {yGridLines.map((val) => {
            const y = getY(val);
            return (
              <g key={`grid-y-${val}`}>
                <line
                  x1={paddingLeft}
                  x2={chartWidth - paddingRight}
                  y1={y}
                  y2={y}
                  stroke={val === 0 ? '#94a3b8' : '#f1f5f9'}
                  strokeWidth={val === 0 ? 2.5 : 1}
                  strokeDasharray={val === 0 ? '0' : '0'}
                />
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
                  fill="#64748b"
                  className="font-mono"
                  fontSize="10"
                  textAnchor="end"
                >
                  {val} cm
                </text>
              </g>
            );
          })}

          {/* X-axis ticks (Day indicators) */}
          {xTicks.map((tick) => {
            const x = getX(tick.index);
            // Only draw ticks that are visible within the crop window
            if (x >= paddingLeft && x <= chartWidth - paddingRight) {
              return (
                <g key={`grid-x-${tick.index}`}>
                  <line
                    x1={x}
                    x2={x}
                    y1={paddingTop}
                    y2={chartHeight - paddingBottom}
                    stroke="#f1f5f9"
                    strokeWidth="1"
                  />
                  <text
                    x={x}
                    y={chartHeight - paddingBottom + 18}
                    fill="#64748b"
                    className="font-mono font-medium"
                    fontSize="10"
                    textAnchor="middle"
                  >
                    {tick.label}
                  </text>
                </g>
              );
            }
            return null;
          })}

          {/* Clip-path to prevent lines bleeding out of bounds */}
          <clipPath id="chart-clip">
            <rect
              x={paddingLeft}
              y={paddingTop}
              width={chartWidth - paddingLeft - paddingRight}
              height={chartHeight - paddingTop - paddingBottom}
            />
          </clipPath>

          {/* Chart Curves wrapped in Clip Path */}
          <g clipPath="url(#chart-clip)">
            {/* Prediction Curve (Orange Line) */}
            {(activeDisplayMode === 'all' || activeDisplayMode === 'pred') && (
              <>
                {/* Area under prediction (when viewed solo) */}
                {activeDisplayMode === 'pred' && points.length > 0 && predictionAreaPath && (
                  <path
                    d={predictionAreaPath}
                    fill="url(#predGlow)"
                  />
                )}
                <path
                  d={predictionPath}
                  fill="none"
                  stroke="#f97316"
                  strokeWidth={activeDisplayMode === 'pred' ? "2.2" : "1.5"}
                  strokeDasharray={activeDisplayMode === 'pred' ? "0" : "4,4"}
                  opacity={activeDisplayMode === 'pred' ? "1" : "0.85"}
                />
              </>
            )}

            {/* Observation Curve & Area (Clean Blue Line) */}
            {(activeDisplayMode === 'all' || activeDisplayMode === 'obs') && (
              <>
                {/* Area under observation */}
                {points.length > 0 && observationAreaPath && (
                  <path
                    d={observationAreaPath}
                    fill="url(#obsGlow)"
                  />
                )}

                {/* Observation Curve (Clean Blue Solid Line) */}
                <path
                  d={observationPath}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2"
                />
              </>
            )}

            {/* Hovered point guide (Subtle dashed vertical line and colored dot) */}
            {hoveredPoint && (!rightClickedPoint || hoveredPoint.index !== rightClickedPoint.index) && (
              <g opacity="0.8">
                <line
                  x1={hoveredPoint.x}
                  x2={hoveredPoint.x}
                  y1={paddingTop}
                  y2={chartHeight - paddingBottom}
                  stroke={activeDisplayMode === 'pred' ? "#f97316" : "#94a3b8"}
                  strokeWidth="1"
                  strokeDasharray="3,3"
                />
                <circle
                  cx={hoveredPoint.x}
                  cy={hoveredPoint.y}
                  r="4.5"
                  fill={activeDisplayMode === 'pred' ? "#f97316" : "#2563eb"}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* Selected Active point indicator (on Right Click) */}
            {rightClickedPoint && (
              <g>
                <line
                  x1={rightClickedPoint.x}
                  x2={rightClickedPoint.x}
                  y1={paddingTop}
                  y2={chartHeight - paddingBottom}
                  stroke={activeDisplayMode === 'pred' ? "#f97316" : "#2563eb"}
                  strokeWidth="1.5"
                />
                {(activeDisplayMode === 'all' || activeDisplayMode === 'pred') && rightClickedPoint.p.predVal !== null && (
                  <circle
                    cx={rightClickedPoint.x}
                    cy={getY(rightClickedPoint.p.predVal)}
                    r="5"
                    fill="#f97316"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                )}
                {(activeDisplayMode === 'all' || activeDisplayMode === 'obs') && rightClickedPoint.p.val !== null && (
                  <circle
                    cx={rightClickedPoint.x}
                    cy={rightClickedPoint.y}
                    r="7"
                    fill="#2563eb"
                    stroke="#FFFFFF"
                    strokeWidth="2.5"
                  />
                )}
              </g>
            )}

            {/* Selected Multi-Points Highlights (Amber circles with pulse and line indicators) */}
            {selectedIndices.length > 0 && selectedIndices.map((idx) => {
              const p = points[idx];
              if (!p || p.val === null) return null;
              const px = getX(idx);
              const py = getY(p.val);
              if (px >= paddingLeft && px <= chartWidth - paddingRight) {
                return (
                  <g key={`sel-dot-${idx}`}>
                    <line
                      x1={px}
                      x2={px}
                      y1={paddingTop}
                      y2={chartHeight - paddingBottom}
                      stroke="rgba(245, 158, 11, 0.25)"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r="7"
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="2"
                      opacity="0.6"
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r="4"
                      fill="#f59e0b"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  </g>
                );
              }
              return null;
            })}

            {/* Horizontal Drag-Selection Box */}
            {selectMode && isDragSelecting && dragSelectStart !== null && dragSelectCurrent !== null && (
              <rect
                x={Math.min(dragSelectStart, dragSelectCurrent)}
                y={paddingTop}
                width={Math.abs(dragSelectCurrent - dragSelectStart)}
                height={chartHeight - paddingTop - paddingBottom}
                fill="rgba(245, 158, 11, 0.12)"
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="4,3"
                rx="4"
              />
            )}
          </g>

          {/* Axis border lines */}
          <line
            x1={paddingLeft}
            x2={chartWidth - paddingRight}
            y1={chartHeight - paddingBottom}
            y2={chartHeight - paddingBottom}
            stroke="#cbd5e1"
            strokeWidth="1.5"
          />
          <line
            x1={paddingLeft}
            x2={paddingLeft}
            y1={paddingTop}
            y2={chartHeight - paddingBottom}
            stroke="#cbd5e1"
            strokeWidth="1.5"
          />
        </svg>

        {/* Empty state notice when user selects Graf Ramalan but dataset has no .PRE data */}
        {activeDisplayMode === 'pred' && !hasPredictionData && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/85 backdrop-blur-xs z-20 p-6 text-center">
            <div className="max-w-md bg-white border border-orange-200 rounded-xl p-6 shadow-lg text-slate-700 animate-in fade-in zoom-in-95 duration-150">
              <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h4 className="font-bold text-sm text-slate-800 mb-1.5">
                {lang === 'ms' ? 'Tiada Data Ramalan (.PRE)' : 'No Forecast Data (.PRE)'}
              </h4>
              <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                {lang === 'ms'
                  ? 'Fail data pasang surut semasa tidak mengandungi nilai ramalan astronomi (.PRE). Sila muat naik fail ramalan di panel import fail, atau tukar semula paparan ke Graf Cerapan.'
                  : 'The current tide dataset does not include astronomical forecast values (.PRE). Please upload a forecast file in the import section, or switch back to the Observed Graph.'}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetDisplayMode('obs')}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-lg transition shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <span className="w-2 h-2 rounded-full bg-white"></span>
                  <span>{lang === 'ms' ? 'Papar Graf Cerapan (OBS)' : 'Show Observed Graph (OBS)'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSetDisplayMode('all')}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition cursor-pointer"
                >
                  {lang === 'ms' ? 'Paparan Semua' : 'Show Both'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right-click Info & Quick Actions floating Card (Paparan) */}
        {rightClickedPoint && (
          <div 
            className="absolute z-10 bg-white/95 backdrop-blur-md border border-slate-200 rounded-lg p-3 shadow-lg text-xs font-mono text-slate-700 w-52 flex flex-col gap-2 transition-all duration-150"
            style={{
              left: `${Math.min(chartWidth - 230, Math.max(70, rightClickedPoint.x - 100))}px`,
              top: '12px'
            }}
          >
            <div className="flex justify-between items-center border-b border-slate-100 pb-1.5">
              <span className="font-bold text-blue-600">
                Hari {rightClickedPoint.p.d} • {String(rightClickedPoint.p.h).padStart(2, '0')}:00
              </span>
              <button 
                onClick={() => setRightClickedPoint(null)}
                className="text-slate-400 hover:text-slate-600 font-bold px-1 rounded hover:bg-slate-100 transition cursor-pointer"
                title="Tutup"
              >
                ✕
              </button>
            </div>
            
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Cerapan (OBS):</span>
                <span className="font-bold text-slate-800">
                  {rightClickedPoint.p.val !== null ? `${rightClickedPoint.p.val} cm` : "N/A"}
                </span>
              </div>
              <div className="flex justify-between text-orange-600">
                <span>Ramalan (PRD):</span>
                <span className="font-bold">
                  {rightClickedPoint.p.predVal !== null ? `${rightClickedPoint.p.predVal} cm` : "Tiada (N/A)"}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 mt-1 pt-1 font-bold">
                <span>Sisihan (Diff):</span>
                <span className={rightClickedPoint.p.val !== null && rightClickedPoint.p.predVal !== null && Math.abs(rightClickedPoint.p.val - rightClickedPoint.p.predVal) > 50 ? 'text-rose-600' : 'text-emerald-600'}>
                  {rightClickedPoint.p.val !== null && rightClickedPoint.p.predVal !== null ? (
                    <>
                      {(rightClickedPoint.p.val - rightClickedPoint.p.predVal) > 0 ? '+' : ''}
                      {rightClickedPoint.p.val - rightClickedPoint.p.predVal} cm
                    </>
                  ) : "-"}
                </span>
              </div>
            </div>

            {rightClickedPoint.p.anomaly && (
              <p className="text-[10px] uppercase font-bold text-rose-600 bg-rose-50 text-center py-0.5 rounded border border-rose-100">
                Ralat: {rightClickedPoint.p.anomaly}
              </p>
            )}

            {/* Quick Actions for active point */}
            <div className="border-t border-slate-100 pt-2 mt-1 flex flex-col gap-1">
              <button
                onClick={() => {
                  const valStr = prompt(
                    lang === 'ms' 
                      ? `Masukkan nilai baru untuk jam ${String(rightClickedPoint.p.h).padStart(2, '0')}:00 (cm) [Tinggalkan kosong untuk N/A]:`
                      : `Enter new value for hour ${String(rightClickedPoint.p.h).padStart(2, '0')}:00 (cm) [Leave blank for N/A]:`,
                    rightClickedPoint.p.val !== null ? String(rightClickedPoint.p.val) : ""
                  );
                  if (valStr !== null) {
                    const cleanStr = valStr.trim();
                    const parsedVal = cleanStr === "" ? null : parseInt(cleanStr);
                    if (parsedVal === null || !isNaN(parsedVal)) {
                      const updatedPoints = [...points];
                      const idx = rightClickedPoint.index;
                      updatedPoints[idx] = {
                        ...updatedPoints[idx],
                        val: parsedVal,
                        anomaly: undefined
                      };
                      onPointsUpdated(
                        updatedPoints,
                        "Ubah Manual",
                        `Tukar jam ${String(updatedPoints[idx].h).padStart(2, '0')}:00 ke ${parsedVal !== null ? parsedVal + ' cm' : 'N/A'}`
                      );
                      setRightClickedPoint({
                        ...rightClickedPoint,
                        p: updatedPoints[idx],
                        y: getY(parsedVal ?? rightClickedPoint.p.predVal ?? 0)
                      });
                    }
                  }
                }}
                className="w-full text-left px-2 py-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-[10px] text-slate-600 hover:text-slate-800 font-bold transition cursor-pointer"
              >
                ✏️ Ubah Nilai Manual
              </button>

              <button
                onClick={() => {
                  const idx = rightClickedPoint.index;
                  if (idx > 0 && idx < points.length - 1) {
                    const prevVal = points[idx - 1].val ?? points[idx - 1].predVal ?? 0;
                    const nextVal = points[idx + 1].val ?? points[idx + 1].predVal ?? 0;
                    const cleanedVal = Math.round((prevVal + nextVal) / 2);

                    const updatedPoints = [...points];
                    updatedPoints[idx] = {
                      ...updatedPoints[idx],
                      val: cleanedVal,
                      anomaly: undefined
                    };

                    onPointsUpdated(
                      updatedPoints,
                      lang === 'ms' ? "Bersihkan Spike Bersebelahan" : "Clean Adjacent Spike",
                      lang === 'ms'
                        ? `Meratakan jam ${String(updatedPoints[idx].h).padStart(2, '0')}:00 ke ${cleanedVal} cm menggunakan purata data bersebelahan (${prevVal} cm & ${nextVal} cm).`
                        : `Leveled hour ${String(updatedPoints[idx].h).padStart(2, '0')}:00 to ${cleanedVal} cm using adjacent average (${prevVal} cm & ${nextVal} cm).`
                    );

                    setRightClickedPoint({
                      ...rightClickedPoint,
                      p: updatedPoints[idx],
                      y: getY(cleanedVal)
                    });
                  } else {
                    setRightClickedPoint(null);
                  }
                }}
                className="w-full text-left px-2 py-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded text-[10px] text-emerald-700 hover:text-emerald-800 font-bold transition cursor-pointer"
                title="Selesaikan lonjakan ini dengan purata linear titik sebelum & selepas"
              >
                🧹 Bersihkan Spike (Bersebelahan)
              </button>

              {rightClickedPoint.p.predVal !== null && (
                <button
                  onClick={() => {
                    const idx = rightClickedPoint.index;
                    const predWithOffsetVal = rightClickedPoint.p.predVal;
                    if (predWithOffsetVal === null) return;
                    
                    const updatedPoints = [...points];
                    updatedPoints[idx] = {
                      ...updatedPoints[idx],
                      val: predWithOffsetVal,
                      anomaly: undefined
                    };

                    onPointsUpdated(
                      updatedPoints,
                      lang === 'ms' ? "Ikut Ramalan (+Offset)" : "Follow Prediction (+Offset)",
                      lang === 'ms'
                        ? `Menyamakan jam ${String(updatedPoints[idx].h).padStart(2, '0')}:00 dengan data ramalan + offset (${predWithOffsetVal} cm).`
                        : `Aligned hour ${String(updatedPoints[idx].h).padStart(2, '0')}:00 to prediction + offset (${predWithOffsetVal} cm).`
                    );

                    setRightClickedPoint({
                      ...rightClickedPoint,
                      p: updatedPoints[idx],
                      y: getY(predWithOffsetVal)
                    });
                  }}
                  className="w-full text-left px-2 py-1 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded text-[10px] text-blue-700 hover:text-blue-800 font-bold transition cursor-pointer"
                  title={lang === 'ms' ? "Laraskan nilai cerapan (OBS) mengikut nilai ramalan (PRD) berserta anjakan offset semasa" : "Adjust observation value (OBS) to match prediction value (PRD) with the current offset"}
                >
                  🎯 Ikut Ramalan (+Offset)
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Panel Tindakan Pilihan Banyak (Multi-Select Action Panel) */}
      {selectMode && (
        <div className="mt-3 bg-amber-50/70 border border-amber-200/80 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 bg-amber-500 rounded-full animate-pulse"></div>
            <div>
              <p className="text-xs font-bold text-amber-800">
                {lang === 'ms' ? 'Mod Pilih Banyak Aktif' : 'Multi-Select Mode Active'}
              </p>
              <p className="text-[10px] text-amber-600 font-mono">
                {selectedIndices.length === 0
                  ? (lang === 'ms' ? 'Klik & seret pada graf untuk memilih julat titik data' : 'Click & drag across the graph to select a range of data points')
                  : (lang === 'ms' ? `${selectedIndices.length} titik dipilih` : `${selectedIndices.length} points selected`)}
              </p>
            </div>
          </div>

          {selectedIndices.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleSelectionSnap}
                className="px-2.5 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-xs"
                title={lang === 'ms' ? "Seleraskan semua titik pilihan dengan ramalan astronomi (+ offset)" : "Align all selected points with astronomical prediction (+ offset)"}
              >
                🎯 {lang === 'ms' ? 'Ikut Ramalan' : 'Follow Prediction'}
              </button>
              
              <button
                onClick={handleSelectionInterpolate}
                className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-xs"
                title={lang === 'ms' ? "Ratakan data terpilih menggunakan interpolasi linear" : "Smooth selected data using linear interpolation"}
              >
                🧹 {lang === 'ms' ? 'Ratakan Data' : 'Interpolate / Smooth'}
              </button>

              <button
                onClick={handleSelectionZero}
                className="px-2.5 py-1.5 bg-slate-600 hover:bg-slate-700 text-white rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer shadow-xs"
                title={lang === 'ms' ? "Setkan data cerapan terpilih kepada nilai 0" : "Set selected observation data to 0"}
              >
                ❌ {lang === 'ms' ? 'Sifarkan' : 'Zero Out'}
              </button>

              <div className="flex items-center bg-white border border-amber-200 rounded p-0.5">
                <button
                  onClick={() => handleSelectionShift(10)}
                  className="px-1.5 py-0.5 hover:bg-slate-100 text-[10px] font-bold text-amber-800 font-mono rounded cursor-pointer transition"
                  title="+10 cm"
                >
                  +10
                </button>
                <button
                  onClick={() => handleSelectionShift(-10)}
                  className="px-1.5 py-0.5 hover:bg-slate-100 text-[10px] font-bold text-amber-800 font-mono rounded cursor-pointer transition"
                  title="-10 cm"
                >
                  -10
                </button>
                <span className="text-[9px] text-amber-600 font-mono px-1">cm</span>
              </div>

              <button
                onClick={() => setSelectedIndices([])}
                className="px-2.5 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 rounded text-xs transition cursor-pointer"
              >
                {lang === 'ms' ? 'Batal' : 'Clear'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Manual Pan Scrollbar shown only when Zoomed */}
      {zoomLevel > 1 && (
        <div className="mt-2.5 flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded border border-slate-200">
          <span className="text-[10px] text-slate-500 font-mono">Skrol Graf:</span>
          <input
            type="range"
            min="0"
            max={Math.max(0, (chartWidth - paddingLeft - paddingRight) * (zoomLevel - 1))}
            value={panOffset}
            onChange={(e) => setPanOffset(parseFloat(e.target.value))}
            className="flex-grow accent-blue-600 h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      )}

      {/* Guide Legend footer with interactive toggles */}
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 items-center justify-center text-xs font-mono text-slate-500 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => handleSetDisplayMode(activeDisplayMode === 'obs' ? 'all' : 'obs')}
          className={`flex items-center gap-2 px-3 py-1 rounded-lg transition-all cursor-pointer border ${
            activeDisplayMode === 'obs'
              ? 'bg-blue-50 border-blue-300 text-blue-700 font-bold shadow-2xs'
              : activeDisplayMode === 'all'
                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-blue-50/50 hover:border-blue-200'
                : 'bg-transparent border-transparent text-slate-400 opacity-60 hover:opacity-100'
          }`}
          title="Klik untuk papar graf cerapan sahaja / semua"
        >
          <span className="w-3.5 h-1 bg-blue-600 rounded-full inline-block"></span>
          <span>{t.observ} (OBS)</span>
          {activeDisplayMode === 'obs' && (
            <span className="text-[9px] bg-blue-600 text-white px-1.5 py-0.2 rounded font-bold">Aktif Sahaja</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => handleSetDisplayMode(activeDisplayMode === 'pred' ? 'all' : 'pred')}
          className={`flex items-center gap-2 px-3 py-1 rounded-lg transition-all cursor-pointer border ${
            activeDisplayMode === 'pred'
              ? 'bg-orange-50 border-orange-300 text-orange-700 font-bold shadow-2xs'
              : activeDisplayMode === 'all'
                ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-orange-50/50 hover:border-orange-200'
                : 'bg-transparent border-transparent text-slate-400 opacity-60 hover:opacity-100'
          }`}
          title="Klik untuk papar graf ramalan sahaja / semua"
        >
          <span className="w-3.5 h-0.5 border-t-2 border-dashed border-[#f97316] inline-block"></span>
          <span>{t.predict} (PRE)</span>
          {activeDisplayMode === 'pred' && (
            <span className="text-[9px] bg-orange-600 text-white px-1.5 py-0.2 rounded font-bold">Aktif Sahaja</span>
          )}
        </button>
      </div>
    </div>
  );
}
