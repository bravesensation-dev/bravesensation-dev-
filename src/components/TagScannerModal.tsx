import React, { useState, useRef, useEffect } from 'react';
import { Camera, Upload, X, Check, AlertCircle, RefreshCw, Zap, Sparkles, Volume2 } from 'lucide-react';
import { playScanBeep, playSuccessBeep } from '../utils/audioFeedback';

interface TagScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTagDetected: (tagNumber: string) => void;
  outdoorMode?: boolean;
}

export const TagScannerModal: React.FC<TagScannerModalProps> = ({
  isOpen,
  onClose,
  onTagDetected,
  outdoorMode = false,
}) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ocrResult, setOcrResult] = useState<{ tagNumber: string; confidence: number; notes?: string } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Preset sample tags for quick demonstration
  const samplePresets = [
    { label: "Ovelha PT 04101", tag: "PT 04101" },
    { label: "Ovelha PT 04105", tag: "PT 04105" },
    { label: "Ovelha PT 04108", tag: "PT 04108" },
    { label: "Ovelha PT 04112", tag: "PT 04112" },
  ];

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setSelectedImage(null);
      setOcrResult(null);
      setError(null);
    }
  }, [isOpen]);

  const startCamera = async () => {
    try {
      setError(null);
      setCameraActive(true);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access error:", err);
      setError("Não foi possível aceder à câmara do dispositivo. Utilize o carregamento de ficheiro.");
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      setSelectedImage(dataUrl);
      stopCamera();
      processImageOCR(dataUrl);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setSelectedImage(dataUrl);
        stopCamera();
        processImageOCR(dataUrl);
      };
      reader.readAsDataURL(file);
    }
  };

  const processImageOCR = async (base64Img: string) => {
    setLoading(true);
    setError(null);
    setOcrResult(null);

    try {
      const res = await fetch('/api/ocr-tag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64Img })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erro ao ler a imagem');
      }

      setOcrResult({
        tagNumber: data.tagNumber,
        confidence: data.confidence || 0.9,
        notes: data.notes
      });
      playScanBeep();
    } catch (err: any) {
      setError("Não foi possível extrair o brinco automaticamente. Insira o número manualmente.");
    } finally {
      setLoading(false);
    }
  };

  const confirmResult = (tagToUse?: string) => {
    const finalTag = tagToUse || ocrResult?.tagNumber;
    if (finalTag) {
      playSuccessBeep();
      onTagDetected(finalTag);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className={`w-full max-w-lg rounded-xl shadow-2xl overflow-hidden border ${outdoorMode ? 'bg-amber-950 text-white border-yellow-400' : 'bg-white text-slate-900 border-slate-200'}`}>
        
        {/* Header */}
        <div className={`px-5 py-4 flex items-center justify-between border-b ${outdoorMode ? 'bg-yellow-500 text-black border-yellow-600' : 'bg-emerald-800 border-emerald-900 text-white'}`}>
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-200" />
            <h2 className="text-base font-bold tracking-tight">Digitalizar Brinco da Mãe (OCR)</h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-black/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          
          {/* Camera or Image Viewport */}
          <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-950 border border-slate-300 flex items-center justify-center">
            {cameraActive ? (
              <div className="relative w-full h-full">
                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                {/* Target overlay guide for ear tag */}
                <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-amber-400/80 m-8 rounded-lg flex items-center justify-center">
                  <span className="bg-black/70 text-amber-300 text-xs px-2.5 py-1 rounded font-mono uppercase font-bold">
                    Centralize o Brinco da Ovelha
                  </span>
                </div>
                <button
                  onClick={capturePhoto}
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-full shadow-lg flex items-center gap-2 text-xs active:scale-95"
                >
                  <Camera className="w-4 h-4" />
                  Fotografar Brinco
                </button>
              </div>
            ) : selectedImage ? (
              <div className="relative w-full h-full">
                <img src={selectedImage} alt="Fotografia do Brinco" className="w-full h-full object-contain" />
                <button
                  onClick={() => { setSelectedImage(null); setOcrResult(null); startCamera(); }}
                  className="absolute top-2 right-2 p-2 bg-slate-900/80 hover:bg-slate-900 text-white rounded-lg text-xs flex items-center gap-1 shadow-sm font-bold"
                >
                  <RefreshCw className="w-4 h-4" /> Nova Foto
                </button>
              </div>
            ) : (
              <div className="text-center p-6 space-y-3">
                <div className="w-14 h-14 mx-auto rounded-full bg-slate-800 flex items-center justify-center text-amber-400">
                  <Camera className="w-7 h-7" />
                </div>
                <p className="text-xs text-slate-300 font-medium max-w-xs mx-auto">
                  Fotografe o brinco da ovelha mãe em campo para extração automática do número.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                  <button
                    onClick={startCamera}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-lg text-xs flex items-center gap-2 shadow-sm"
                  >
                    <Camera className="w-4 h-4" />
                    Abrir Câmara
                  </button>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold rounded-lg text-xs flex items-center gap-2 border border-slate-700"
                  >
                    <Upload className="w-4 h-4" />
                    Carregar Foto
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </div>
              </div>
            )}
          </div>

          {/* OCR Processing Loader */}
          {loading && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center gap-3 animate-pulse">
              <Sparkles className="w-5 h-5 text-amber-600 animate-spin" />
              <div>
                <p className="text-xs font-bold text-amber-900">A analisar imagem com Gemini AI OCR...</p>
                <p className="text-[11px] text-amber-800">A detetar dígitos do brinco auricular</p>
              </div>
            </div>
          )}

          {/* OCR Result View */}
          {ocrResult && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-emerald-600" />
                  Brinco Detetado
                </div>
                <span className="text-xs font-mono bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-bold">
                  Confiança: {Math.round(ocrResult.confidence * 100)}%
                </span>
              </div>

              <div className="flex items-center justify-between bg-white p-3 rounded-lg border border-emerald-200 shadow-sm">
                <div className="text-xl font-bold font-mono tracking-wider text-slate-900">
                  {ocrResult.tagNumber}
                </div>
                <button
                  onClick={() => confirmResult()}
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-lg text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="w-4 h-4" /> Usar Este Brinco
                </button>
              </div>
              {ocrResult.notes && (
                <p className="text-xs text-emerald-800 italic">{ocrResult.notes}</p>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          {/* Field Quick Test Presets */}
          <div className="pt-2 border-t border-slate-100">
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 text-amber-500" /> Atalho Rápido de Brincos Frequentes:
            </p>
            <div className="grid grid-cols-2 gap-2">
              {samplePresets.map((item) => (
                <button
                  key={item.tag}
                  onClick={() => confirmResult(item.tag)}
                  className="px-3 py-2 bg-slate-50 hover:bg-slate-100 text-slate-800 font-mono font-bold text-xs rounded-lg border border-slate-200 flex items-center justify-between text-left active:scale-95 transition-all shadow-sm"
                >
                  <span>{item.tag}</span>
                  <span className="text-[10px] text-emerald-700 font-sans">Selecionar</span>
                </button>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">Otimizado para utilização ao ar livre</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-slate-600 hover:text-slate-900 text-xs font-bold"
          >
            Cancelar
          </button>
        </div>

      </div>
    </div>
  );
};
