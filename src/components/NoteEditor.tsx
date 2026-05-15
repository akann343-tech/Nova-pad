import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Sparkles, Trash2, Check, Plus, ListTodo, Type, Mic, MicOff, Volume2, Play, Square, Headphones } from 'lucide-react';
import { cn } from '../lib/utils';
import { Note, ChecklistItem } from '../types';

interface NoteEditorProps {
  note: Note | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (note: Partial<Note>) => void;
  onDelete?: (id: string) => void;
}

const COLORS = [
  'bg-white',
  'bg-red-50',
  'bg-orange-50',
  'bg-yellow-50',
  'bg-green-50',
  'bg-blue-50',
  'bg-purple-50',
  'bg-pink-50',
];

export function NoteEditor({ note, isOpen, onClose, onSave, onDelete }: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('');
  const [color, setColor] = useState('bg-white');
  const [type, setType] = useState<'text' | 'checklist' | 'audio'>('text');
  const [checklistItems, setChecklistItems] = useState<ChecklistItem[]>([]);
  const [audioData, setAudioData] = useState<string | null>(null);
  const [isCategorizing, setIsCategorizing] = useState(false);

  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [recognition, setRecognition] = useState<any>(null);
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setCategory(note.category || '');
      setColor(note.color || 'bg-white');
      setType(note.type || 'text');
      setChecklistItems(note.checklistItems || []);
      setAudioData(note.audioData || null);
    } else {
      setTitle('');
      setContent('');
      setCategory('');
      setColor('bg-white');
      setType('text');
      setChecklistItems([]);
      setAudioData(null);
    }
  }, [note, isOpen]);

  // Initialize Speech Recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition;
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            transcript += event.results[i][0].transcript;
          }
        }
        if (transcript) setContent(prev => prev + ' ' + transcript);
      };
      setRecognition(rec);
    }
  }, []);

  const handleCategorize = async () => {
    if (!title && !content) return;
    setIsCategorizing(true);
    try {
      const response = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, content }),
      });
      const data = await response.json();
      setCategory(data.category);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCategorizing(false);
    }
  };

  const handleSave = () => {
    onSave({
      title,
      content: type === 'audio' ? (content || 'Audio Note') : content,
      type,
      checklistItems: type === 'checklist' ? checklistItems : [],
      audioData: type === 'audio' ? audioData : null,
      category,
      color,
    });
    onClose();
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.readAsDataURL(blob);
        reader.onloadend = () => {
          setAudioData(reader.result as string);
          setType('audio');
        };
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const toggleSpeechRecognition = () => {
    if (!recognition) return;
    if (isListening) {
      recognition.stop();
      setIsListening(false);
    } else {
      recognition.start();
      setIsListening(true);
    }
  };

  const speak = () => {
    if ('speechSynthesis' in window) {
      const utterText = type === 'checklist' 
        ? checklistItems.map(i => i.text).join('. ') 
        : content;
      const utterance = new SpeechSynthesisUtterance(utterText || 'No content to read');
      window.speechSynthesis.speak(utterance);
    }
  };

  const addChecklistItem = () => {
    setChecklistItems([...checklistItems, { text: '', checked: false }]);
  };

  const updateChecklistItem = (index: number, updates: Partial<ChecklistItem>) => {
    const newItems = [...checklistItems];
    newItems[index] = { ...newItems[index], ...updates };
    setChecklistItems(newItems);
  };

  const removeChecklistItem = (index: number) => {
    setChecklistItems(checklistItems.filter((_, i) => i !== index));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className={cn(
              "relative w-full max-w-2xl h-[80vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden border border-white/20",
              color
            )}
          >
            {/* Header */}
            <div className="p-4 flex items-center justify-between border-b border-black/5">
              <button onClick={onClose} className="p-2 hover:bg-black/5 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-600" />
              </button>
              <div className="flex items-center space-x-1 sm:space-x-2">
                <button
                  onClick={handleCategorize}
                  disabled={isCategorizing}
                  className="flex items-center space-x-2 px-3 py-2 hover:bg-black/5 rounded-full text-blue-600 text-sm font-medium transition-colors disabled:opacity-50"
                >
                  <Sparkles className={cn("w-4 h-4", isCategorizing && "animate-spin")} />
                  <span className="hidden sm:inline">{isCategorizing ? "Categorizing..." : "AI Tag"}</span>
                </button>

                <button
                  onClick={toggleSpeechRecognition}
                  className={cn(
                    "p-2 rounded-full transition-colors",
                    isListening ? "bg-red-100 text-red-600" : "hover:bg-black/5 text-gray-600"
                  )}
                  title="Speech to Text"
                >
                  {isListening ? <Mic className="w-5 h-5 animate-pulse" /> : <Mic className="w-5 h-5" />}
                </button>

                <button
                  onClick={speak}
                  className="p-2 hover:bg-black/5 rounded-full text-gray-600 transition-colors"
                  title="Speak Text"
                >
                  <Volume2 className="w-5 h-5" />
                </button>

                <button 
                  onClick={handleSave}
                  className="p-2 bg-blue-600 hover:bg-blue-700 text-white rounded-full transition-colors ml-2"
                >
                  <Check className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-grow p-6 overflow-y-auto space-y-4">
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title"
                className="w-full text-2xl font-semibold bg-transparent border-none focus:ring-0 placeholder:text-gray-400"
              />
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setType(type === 'text' ? 'checklist' : 'text')}
                  className="p-1 hover:bg-black/5 rounded text-gray-500"
                  title="Switch note type"
                >
                  {type === 'text' ? <ListTodo className="w-4 h-4" /> : <Type className="w-4 h-4" />}
                </button>
                <input
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Category"
                  className="text-xs uppercase tracking-wider font-bold bg-black/5 px-3 py-1 rounded-full text-gray-600 border-none focus:ring-0 w-32"
                />
              </div>

              {type === 'audio' && audioData && (
                <div className="bg-white/50 p-4 rounded-2xl flex items-center space-x-4 border border-black/5">
                  <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center text-white">
                    <Headphones className="w-6 h-6" />
                  </div>
                  <audio src={audioData} controls className="flex-grow h-10" />
                  <button onClick={() => { setAudioData(null); setType('text'); }} className="text-gray-400 hover:text-red-500">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {type === 'checklist' ? (
                <div className="space-y-2">
                  {checklistItems.map((item, index) => (
                    <div key={index} className="flex items-center space-x-2 group">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => updateChecklistItem(index, { checked: e.target.checked })}
                        className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-600 transition-all"
                      />
                      <input
                        value={item.text}
                        onChange={(e) => updateChecklistItem(index, { text: e.target.value })}
                        placeholder="List item"
                        autoFocus={index === checklistItems.length - 1 && item.text === ''}
                        className={cn(
                          "flex-grow bg-transparent border-none focus:ring-0 text-gray-700",
                          item.checked && "line-through text-gray-400"
                        )}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') addChecklistItem();
                          if (e.key === 'Backspace' && item.text === '') removeChecklistItem(index);
                        }}
                      />
                      <button
                        onClick={() => removeChecklistItem(index)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-red-500 transition-opacity"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addChecklistItem}
                    className="flex items-center space-x-2 text-gray-400 hover:text-blue-600 transition-colors py-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span className="text-sm">Add item</span>
                  </button>
                </div>
              ) : (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Note content..."
                  className="w-full h-[300px] bg-transparent border-none focus:ring-0 resize-none text-gray-700 leading-relaxed placeholder:text-gray-400"
                />
              )}
            </div>

            {/* Footer */}
            <div className="p-4 bg-white/50 backdrop-blur-md flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex space-x-1">
                  {COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className={cn(
                        "w-6 h-6 sm:w-8 sm:h-8 rounded-full border-2 transition-transform hover:scale-110",
                        c,
                        color === c ? "border-blue-600" : "border-transparent"
                      )}
                    />
                  ))}
                </div>
                
                <div className="w-px h-6 bg-black/10 mx-2" />

                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={cn(
                    "flex items-center space-x-2 px-4 py-2 rounded-full font-medium transition-all text-xs",
                    isRecording 
                      ? "bg-red-500 text-white animate-pulse" 
                      : "bg-blue-50 text-blue-600 hover:bg-blue-100"
                  )}
                >
                  {isRecording ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span className="hidden sm:inline">{isRecording ? "Stop Recording" : "Voice Note"}</span>
                </button>
              </div>
              {note?.id && (
                <button
                  onClick={() => {
                    if (onDelete) onDelete(note.id!);
                    onClose();
                  }}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-full transition-colors"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
