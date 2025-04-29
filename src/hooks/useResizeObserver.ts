
import { useEffect, useState, useRef, RefObject } from 'react';

interface ResizeObserverEntry {
  target: Element;
  contentRect: DOMRectReadOnly;
}

export function useResizeObserver<T extends HTMLElement>(): [RefObject<T>, DOMRectReadOnly | undefined] {
  const ref = useRef<T>(null);
  const [rect, setRect] = useState<DOMRectReadOnly>();

  useEffect(() => {
    if (!ref.current) return;
    
    const element = ref.current;
    
    const observer = new ResizeObserver((entries: ResizeObserverEntry[]) => {
      if (entries.length > 0) {
        setRect(entries[0].contentRect);
      }
    });
    
    observer.observe(element);
    
    return () => {
      observer.disconnect();
    };
  }, [ref]);

  return [ref, rect];
}
