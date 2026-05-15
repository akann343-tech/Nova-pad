import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bot, Send, X, Mic, MicOff, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { Note } from '../types';

interface AIAssistantProps {
  assistantName: string;
  notes: Note[];
  theme?: string;
  isOpen: boolean;
  onClose: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function AIAssistant({ assistantName, notes, theme, isOpen, onClose }: AIAssistantProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `Hi! I'm ${assistantName}. How can I help you with your notes today?` }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle Speech Recognition setup
  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          handleSend(transcript);
        }
        setIsListening(false);
      };
      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.onerror = () => setIsListening(false);
    }
  }, []);

  const speak = (text: string) => {
    if ('speechSynthesis' in window && isVoiceMode) {
      // Cancel any current speech
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      
      if (theme === 'cartoon') {
        utterance.pitch = 1.6; // High pitch for cartoon
        utterance.rate = 1.2;  // Slightly faster for high energy
      }

      // Pick a slightly better voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(v => v.name.includes('Google') || v.name.includes('Female'));
      if (preferred) utterance.voice = preferred;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (forcedText?: string) => {
    const textToSend = forcedText || input.trim();
    if (!textToSend || isLoading) return;

    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: textToSend }]);
    setIsLoading(true);

    try {
      const context = notes.slice(0, 8).map(n => `[${n.title}]: ${n.content}`).join('\n');
      
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          assistantName,
          noteContext: context,
          theme
        })
      });

      const data = await response.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.reply }]);
      
      if (isVoiceMode) {
        speak(data.reply);
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I'm having trouble connecting right now." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoiceMode = () => {
    if (isVoiceMode) {
      window.speechSynthesis.cancel();
      if (isListening) recognitionRef.current?.stop();
    }
    setIsVoiceMode(!isVoiceMode);
  };

  const startListening = () => {
    if (!recognitionRef.current || isListening) return;
    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch (e) {
      console.error('Speech recognition failed to start', e);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: 100, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 100, scale: 0.9 }}
          className="fixed bottom-28 left-8 w-full max-w-[350px] h-[500px] bg-white rounded-3xl shadow-2xl flex flex-col z-50 border border-black/5 overflow-hidden"
        >
          {/* Header */}
          <div className="p-4 bg-blue-600 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-all",
                isLoading || isListening ? "bg-white/40 animate-pulse" : "bg-white/20"
              )}>
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm">{assistantName}</h3>
                <div className="flex items-center space-x-1">
                  <span className="text-[10px] opacity-80">AI Assistant</span>
                  {isVoiceMode && (
                    <span className="text-[10px] bg-white/20 px-1 rounded flex items-center">
                      <Volume2 className="w-2 h-2 mr-1" /> VOICE ON
                    </span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <button 
                onClick={toggleVoiceMode} 
                className={cn(
                  "p-2 rounded-full transition-colors",
                  isVoiceMode ? "bg-white/20 text-white" : "hover:bg-white/10 text-white/60"
                )}
                title={isVoiceMode ? "Disable Voice Mode" : "Enable Voice Mode"}
              >
                {isVoiceMode ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-grow p-4 overflow-y-auto space-y-4 bg-gray-50/50">
            {messages.map((m, i) => (
              <div
                key={i}
                className={cn(
                  "max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed",
                  m.role === 'user' 
                    ? "bg-blue-600 text-white ml-auto rounded-tr-none shadow-md" 
                    : "bg-white border border-gray-100 text-gray-800 mr-auto rounded-tl-none shadow-sm"
                )}
              >
                {m.content}
              </div>
            ))}
            {isLoading && (
              <div className="bg-white border border-gray-100 text-gray-800 mr-auto rounded-2xl rounded-tl-none shadow-sm p-3 flex space-x-1">
                <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce" />
                <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0.2s]" />
                <div className="w-1.5 h-1.5 bg-gray-300 rounded-full animate-bounce [animation-delay:0.4s]" />
              </div>
            )}
          </div>

          {/* Input */}
          <div className="p-4 bg-white border-t border-gray-100">
            <div className="relative flex items-center space-x-2">
              <div className="relative flex-grow">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder={isListening ? "Listening..." : "Ask me anything..."}
                  className={cn(
                    "w-full bg-gray-100 pl-4 pr-10 py-3 rounded-2xl text-sm border-none focus:ring-2 focus:ring-blue-600/20 transition-all",
                    isListening && "placeholder:text-blue-500 animate-pulse"
                  )}
                />
                {isVoiceMode && (
                  <button
                    onClick={startListening}
                    className={cn(
                      "absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors",
                      isListening ? "text-blue-600 bg-blue-50" : "text-gray-400 hover:bg-gray-200"
                    )}
                  >
                    <Mic className={cn("w-4 h-4", isListening && "animate-pulse")} />
                  </button>
                )}
              </div>
              <button
                onClick={() => handleSend()}
                disabled={isLoading || (!input.trim() && !isListening)}
                className="p-3 bg-blue-600 text-white rounded-2xl disabled:opacity-50 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-blue-600/20"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
            {isVoiceMode && !isListening && !input && (
              <p className="text-[10px] text-gray-400 mt-2 text-center">
                Click the microphone to speak, or type away!
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
