import React, { useState, useEffect } from 'react';
import { Lock, KeyRound, ShieldAlert, X, Check, Delete, Eye, EyeOff, Settings } from 'lucide-react';
import { getStoredPin, savePin, verifyPin } from '../utils/storage';

interface PinModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export const PinModal: React.FC<PinModalProps> = ({
  isOpen,
  title,
  description = "Ação de administração protegida por PIN.",
  onClose,
  onSuccess,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isChangingPinMode, setIsChangingPinMode] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmNewPinInput, setConfirmNewPinInput] = useState('');
  const [changeSuccessMsg, setChangeSuccessMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setErrorMsg('');
      setIsChangingPinMode(false);
      setCurrentPinInput('');
      setNewPinInput('');
      setConfirmNewPinInput('');
      setChangeSuccessMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentStoredPin = getStoredPin();

  const handleKeyPress = (num: string) => {
    if (pin.length < 8) {
      setPin((prev) => prev + num);
      setErrorMsg('');
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pin) {
      setErrorMsg('Por favor introduza o PIN.');
      return;
    }

    if (verifyPin(pin)) {
      setPin('');
      setErrorMsg('');
      onSuccess();
      onClose();
    } else {
      setErrorMsg('PIN Incorreto. Tente novamente (Padrão: 1234).');
      setPin('');
    }
  };

  const handleChangePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyPin(currentPinInput)) {
      setErrorMsg('PIN atual incorreto.');
      return;
    }
    if (newPinInput.length < 4) {
      setErrorMsg('O novo PIN deve ter pelo menos 4 dígitos.');
      return;
    }
    if (newPinInput !== confirmNewPinInput) {
      setErrorMsg('Os novos PINs não coincidem.');
      return;
    }

    savePin(newPinInput);
    setChangeSuccessMsg('PIN alterado com sucesso!');
    setErrorMsg('');
    setTimeout(() => {
      setIsChangingPinMode(false);
      setChangeSuccessMsg('');
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white border border-slate-200 rounded-3xl max-w-sm w-full p-6 shadow-2xl space-y-5 relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-all cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {!isChangingPinMode ? (
          <>
            {/* Header Icon */}
            <div className="text-center space-y-2">
              <div className="w-12 h-12 bg-amber-100 border border-amber-200 text-amber-700 rounded-2xl flex items-center justify-center mx-auto shadow-xs">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-black text-slate-900 tracking-tight">{title}</h3>
              <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="relative">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="Introduza o PIN (ex: 1234)"
                  className="w-full text-center text-xl font-mono tracking-widest py-3 px-4 bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-amber-500 focus:bg-white transition-all outline-hidden text-slate-900"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs font-bold text-center flex items-center justify-center gap-1.5 animate-bounce">
                  <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Touch Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleKeyPress(num)}
                    className="py-3 bg-slate-100 hover:bg-amber-100 hover:text-amber-900 font-bold text-lg rounded-xl text-slate-800 transition-all active:scale-95 cursor-pointer shadow-2xs"
                  >
                    {num}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  className="py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
                >
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={() => handleKeyPress('0')}
                  className="py-3 bg-slate-100 hover:bg-amber-100 hover:text-amber-900 font-bold text-lg rounded-xl text-slate-800 transition-all active:scale-95 cursor-pointer shadow-2xs"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="py-3 bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center rounded-xl transition-all cursor-pointer"
                  title="Apagar último carácter"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {/* Confirm Action Button */}
              <button
                type="submit"
                className="w-full py-3 bg-amber-600 hover:bg-amber-500 text-white font-extrabold rounded-2xl text-sm shadow-md hover:shadow-lg active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Check className="w-5 h-5" />
                <span>Confirmar e Executar</span>
              </button>
            </form>

            {/* Footer options */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>PIN Padrão: <strong className="text-slate-600 font-mono">1234</strong></span>
              <button
                type="button"
                onClick={() => {
                  setIsChangingPinMode(true);
                  setErrorMsg('');
                }}
                className="text-amber-700 hover:text-amber-800 font-bold flex items-center gap-1 underline cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Alterar PIN</span>
              </button>
            </div>
          </>
        ) : (
          /* Change PIN Mode */
          <>
            <div className="text-center space-y-1">
              <div className="w-10 h-10 bg-amber-100 text-amber-700 rounded-xl flex items-center justify-center mx-auto">
                <KeyRound className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">Alterar PIN de Segurança</h3>
              <p className="text-xs text-slate-500">Configure um novo PIN para proteger ações sensíveis</p>
            </div>

            <form onSubmit={handleChangePinSubmit} className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">PIN Atual:</label>
                <input
                  type="password"
                  value={currentPinInput}
                  onChange={(e) => setCurrentPinInput(e.target.value)}
                  placeholder="PIN atual (ex: 1234)"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Novo PIN:</label>
                <input
                  type="password"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="Mínimo 4 dígitos"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-600 block mb-1">Confirmar Novo PIN:</label>
                <input
                  type="password"
                  value={confirmNewPinInput}
                  onChange={(e) => setConfirmNewPinInput(e.target.value)}
                  placeholder="Repita o novo PIN"
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono"
                  required
                />
              </div>

              {errorMsg && (
                <div className="p-2 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-bold text-center">
                  {errorMsg}
                </div>
              )}

              {changeSuccessMsg && (
                <div className="p-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-xs font-bold text-center">
                  {changeSuccessMsg}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangingPinMode(false)}
                  className="w-1/2 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs cursor-pointer"
                >
                  Voltar
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl text-xs cursor-pointer"
                >
                  Guardar Novo PIN
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
