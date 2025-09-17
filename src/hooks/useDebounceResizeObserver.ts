import { useRef, useEffect, useState, useCallback } from 'react';

interface DimensionObject {
  width: number;
  height: number;
}

export function useDebounceResizeObserver<T extends HTMLElement = HTMLDivElement>(
  delay: number = 100
): [
  React.RefObject<T>,
  DimensionObject | undefined
] {
  const ref = useRef<T>(null);
  const [dimensions, setDimensions] = useState<DimensionObject>();
  const timeoutRef = useRef<NodeJS.Timeout>();
  
  const debouncedSetDimensions = useCallback((newDimensions: DimensionObject) => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      setDimensions(newDimensions);
    }, delay);
  }, [delay]);
  
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const resizeObserver = new ResizeObserver(entries => {
      if (!entries || entries.length === 0) return;
      
      const entry = entries[0];
      const { width, height } = entry.contentRect;
      
      debouncedSetDimensions({ width, height });
    });

    resizeObserver.observe(element);
    
    return () => {
      resizeObserver.disconnect();
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [debouncedSetDimensions]);

  return [ref, dimensions];
}