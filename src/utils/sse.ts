export function createSSE(url: string, options: any = {}) {
  const { onMessage, onDone, onError, params = {} } = options;
  
  const token = localStorage.getItem('token');
  
  // Build query string
  const queryParams = new URLSearchParams();
  if (token) {
    queryParams.append('token', token);
  }
  
  // Append any extra params passed in options
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      queryParams.append(key, String(value));
    }
  });

  const queryString = queryParams.toString();
  const finalUrl = queryString ? `${url}${url.includes('?') ? '&' : '?'}${queryString}` : url;

  const eventSource = new EventSource(finalUrl);

  eventSource.onmessage = (event) => {
    const data = event.data;
    if (data === '[DONE]') {
      onDone?.();
      eventSource.close();
      return;
    }
    if (data) {
      onMessage?.(data);
    }
  };

  eventSource.onerror = (error) => {
    console.error('EventSource error:', error);
    onError?.(error);
    eventSource.close();
  };

  return () => {
    eventSource.close();
  };
}
