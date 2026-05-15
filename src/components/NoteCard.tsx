import { motion } from 'motion/react';
import { Note } from '../types';
import { format } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { cn } from '../lib/utils';
import { Mic, CheckSquare, FileText } from 'lucide-react';

interface NoteCardProps {
  note: Note;
  onClick: (note: Note) => void;
}

export function NoteCard({ note, onClick }: NoteCardProps) {
  const date = note.createdAt instanceof Timestamp 
    ? note.createdAt.toDate() 
    : note.createdAt instanceof Date 
      ? note.createdAt 
      : new Date();

  const Icon = note.type === 'audio' ? Mic : note.type === 'checklist' ? CheckSquare : FileText;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      onClick={() => onClick(note)}
      className={cn(
        "p-4 rounded-2xl cursor-pointer border border-transparent hover:border-gray-200 transition-all shadow-sm group min-h-[160px] flex flex-col",
        note.color || "bg-white",
        // Soften colors in dark theme
        note.color === 'bg-white' && "bg-white/90 backdrop-blur-sm"
      )}
    >
      <div className="flex flex-col h-full space-y-2">
        <div className="flex justify-between items-start">
          <div className="flex items-center space-x-2 flex-grow overflow-hidden">
            <Icon className="w-4 h-4 text-gray-400 group-hover:text-blue-500 transition-colors shrink-0" />
            <h3 className="font-medium text-lg text-gray-900 line-clamp-1">{note.title || 'Untitled'}</h3>
          </div>
          {note.category && (
            <span className="text-[10px] uppercase tracking-wider font-bold bg-black/5 px-2 py-0.5 rounded-full text-gray-600 shrink-0 ml-2">
              {note.category}
            </span>
          )}
        </div>
        
        {note.type === 'audio' ? (
          <div className="flex-grow flex items-center justify-center py-4">
            <div className="flex items-center space-x-2 animate-pulse">
              <div className="w-1 h-4 bg-blue-400 rounded-full" />
              <div className="w-1 h-8 bg-blue-500 rounded-full" />
              <div className="w-1 h-6 bg-blue-400 rounded-full" />
              <div className="w-1 h-4 bg-blue-500 rounded-full" />
            </div>
            <span className="text-xs text-gray-400 ml-3">Voice Note</span>
          </div>
        ) : note.type === 'checklist' ? (
          <div className="space-y-1 flex-grow overflow-hidden">
            {note.checklistItems?.slice(0, 4).map((item, i) => (
              <div key={i} className="flex items-center space-x-2 text-sm text-gray-600">
                <div className={cn(
                  "w-3 h-3 rounded-sm border border-gray-400 shrink-0",
                  item.checked && "bg-blue-600 border-blue-600"
                )} />
                <span className={cn("line-clamp-1", item.checked && "line-through text-gray-400")}>
                  {item.text || " "}
                </span>
              </div>
            ))}
            {(note.checklistItems?.length || 0) > 4 && (
              <div className="text-[10px] text-gray-400">
                + {note.checklistItems!.length - 4} more items
              </div>
            )}
          </div>
        ) : (
          <p className="text-gray-600 text-sm line-clamp-4 flex-grow overflow-hidden italic">
            {note.content || "Empty note"}
          </p>
        )}
        <div className="text-[10px] text-gray-400 pt-2 border-t border-black/5 mt-auto">
          {format(date, 'MMM d, yyyy')}
        </div>
      </div>
    </motion.div>
  );
}
