
import { useRef, useEffect, useState } from 'react';

interface DimensionObject {
  width: number;
  height: number;
}

export function useResizeObserver<T extends HTMLElement = HTMLDivElement>(): [
  React.RefObject<T>,
  DimensionObject | undefined
] {
  const ref = useRef<T>(null);
  const [dimensions, setDimensions] = useState<DimensionObject>();
  
  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const resizeObserver = new ResizeObserver(entries => {
      if (!entries || entries.length === 0) return;
      
      const entry = entries[0];
      const { width, height } = entry.contentRect;
      
      setDimensions({ width, height });
    });

    resizeObserver.observe(element);
    
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  return [ref, dimensions];
}
