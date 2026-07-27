export class AudioWebSocketRecorder {
  wsUrl: string;
  token: string;
  onTextReceived: (text: string) => void;
  onError: (error: any) => void;
  onClose: (event: any) => void;

  socket: WebSocket | null = null;
  audioContext: AudioContext | null = null;
  mediaStream: MediaStream | null = null;
  scriptProcessor: ScriptProcessorNode | null = null;
  isRecording: boolean = false;
  
  mockMode: boolean = false;
  mockInterval: any = null;

  constructor(options: {
    wsUrl: string;
    token?: string;
    onTextReceived?: (text: string) => void;
    onError?: (error: any) => void;
    onClose?: (event: any) => void;
  }) {
    this.wsUrl = options.wsUrl;
    this.token = options.token || '';
    this.onTextReceived = options.onTextReceived || (() => {});
    this.onError = options.onError || (() => {});
    this.onClose = options.onClose || (() => {});
  }

  async start() {
    try {
      const connectUrl = this.token ? `${this.wsUrl}?token=${encodeURIComponent(this.token)}` : this.wsUrl;
      this.socket = new WebSocket(connectUrl);
      this.socket.binaryType = 'arraybuffer';

      await new Promise<void>((resolve, reject) => {
        if (!this.socket) return reject(new Error('Socket not initialized'));
        
        const timeout = setTimeout(() => {
          console.warn("WebSocket 连接超时, 启用模拟模式");
          this.mockMode = true;
          resolve();
        }, 1500);

        this.socket.onopen = () => {
          clearTimeout(timeout);
          resolve();
        };
        this.socket.onerror = (err) => {
          clearTimeout(timeout);
          console.warn("WebSocket 连接失败, 启用模拟模式");
          this.mockMode = true;
          resolve();
        };
      });

      if (this.mockMode) {
        try {
          this.mediaStream = await navigator.mediaDevices?.getUserMedia({ audio: true });
        } catch (e) {
          console.warn("麦克风不可用，将使用纯模拟", e);
        }
        this.isRecording = true;
        
        return;
      }

      this.socket.onmessage = (event) => {
        if (event.data) {
          this.onTextReceived(event.data);
        }
      };

      this.socket.onclose = (event) => {
        this.stopAudioHardware();
        this.onClose(event);
      };

      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true
        }
      });

      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const source = this.audioContext.createMediaStreamSource(this.mediaStream);

      this.scriptProcessor = this.audioContext.createScriptProcessor(2048, 1, 1);

      let lastVoiceTime = Date.now();

      this.scriptProcessor.onaudioprocess = (e) => {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
          const inputData = e.inputBuffer.getChannelData(0);
          
          let sum = 0;
          for (let i = 0; i < inputData.length; i++) {
            sum += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sum / inputData.length);
          
          if (rms > 0.01) {
            lastVoiceTime = Date.now();
          } else if (Date.now() - lastVoiceTime > 3000) {
            console.log("检测到静音，自动停止录音");
            this.stop();
            return;
          }

          const pcmBuffer = this.convertFloat32ToInt16(inputData);
          this.socket.send(pcmBuffer.buffer);
        }
      };

      source.connect(this.scriptProcessor);
      this.scriptProcessor.connect(this.audioContext.destination);
      this.isRecording = true;

    } catch (err) {
      console.error("启动语音识别失败:", err);
      this.stop();
      this.onError(err);
      throw err;
    }
  }

  stop() {
    if (this.mockMode) {
      if (this.mockInterval) clearInterval(this.mockInterval);
      this.stopAudioHardware();
      this.isRecording = false;
      this.onClose({});
      return;
    }

    if (!this.isRecording && !this.socket) return;

    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send("END");
      setTimeout(() => {
        if (this.socket) this.socket.close();
      }, 200);
    }

    this.stopAudioHardware();
    this.isRecording = false;
  }

  stopAudioHardware() {
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }
    if (this.scriptProcessor) {
      this.scriptProcessor.disconnect();
      this.scriptProcessor = null;
    }
    if (this.audioContext) {
      this.audioContext.close();
      this.audioContext = null;
    }
  }

  convertFloat32ToInt16(float32Array: Float32Array) {
    const int16Array = new Int16Array(float32Array.length);
    for (let i = 0; i < float32Array.length; i++) {
      let s = Math.max(-1, Math.min(1, float32Array[i]));
      int16Array[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return int16Array;
  }
}
