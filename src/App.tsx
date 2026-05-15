import { useState, useEffect, useMemo } from 'react';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  serverTimestamp,
  type Unsubscribe 
} from 'firebase/firestore';
import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged,
  type User 
} from 'firebase/auth';
import { db, auth } from './lib/firebase';
import { Note, OperationType, UserSettings } from './types';
import { NoteCard } from './components/NoteCard';
import { NoteEditor } from './components/NoteEditor';
import { Settings } from './components/Settings';
import { AIAssistant } from './components/AIAssistant';
import { Search, Plus, LogOut, LayoutGrid, List as ListIcon, User as UserIcon, Settings as SettingsIcon, Bot, MessageSquare } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [settings, setSettings] = useState<UserSettings>({ theme: 'default' });
  const [tempAssistantName, setTempAssistantName] = useState('');
  const [isNamingModalOpen, setIsNamingModalOpen] = useState(false);

  // Auth Handling
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (!u) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  // Settings Listener
  useEffect(() => {
    if (!user) return;
    const unsubscribe = onSnapshot(doc(db, 'settings', user.uid), (snapshot) => {
      if (snapshot.exists()) {
        const s = snapshot.data() as UserSettings;
        setSettings(s);
        if (!s.assistantName) {
          setIsNamingModalOpen(true);
        }
      } else {
        setIsNamingModalOpen(true);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, [user]);

  // Firestore Error Handler wrapper
  const handleFirestoreError = (error: unknown, operation: OperationType, path: string) => {
    const info = {
      error: error instanceof Error ? error.message : String(error),
      operationType: operation,
      path,
      authInfo: {
        userId: auth.currentUser?.uid,
        email: auth.currentUser?.email,
        emailVerified: auth.currentUser?.emailVerified,
        isAnonymous: auth.currentUser?.isAnonymous,
      }
    };
    console.error('Firestore Error:', JSON.stringify(info));
  };

  // Notes Real-time Listener
  useEffect(() => {
    if (!user) {
      setNotes([]);
      return;
    }

    const q = query(
      collection(db, 'notes'),
      where('userId', '==', user.uid),
      orderBy('updatedAt', 'desc')
    );

    const unsubscribe: Unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Note));
      setNotes(docs);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'notes');
    });

    return () => unsubscribe();
  }, [user]);

  const login = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error('Login failed', err);
    }
  };

  const logout = () => auth.signOut();

  const updateSettings = async (newSettings: Partial<UserSettings>) => {
    if (!user) return;
    try {
      await updateDoc(doc(db, 'settings', user.uid), newSettings).catch(async () => {
        // Doc might not exist yet
        await setDoc(doc(db, 'settings', user.uid), { ...settings, ...newSettings });
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings');
    }
  };

  const saveNote = async (data: Partial<Note>) => {
    if (!user) return;

    try {
      if (selectedNote?.id) {
        // Update
        const noteRef = doc(db, 'notes', selectedNote.id);
        await updateDoc(noteRef, {
          ...data,
          updatedAt: serverTimestamp(),
        });
      } else {
        // Create
        await addDoc(collection(db, 'notes'), {
          ...data,
          userId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          color: data.color || 'bg-white',
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'notes');
    }
  };

  const deleteNote = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'notes', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'notes');
    }
  };

  const filteredNotes = useMemo(() => {
    return notes.filter(n => 
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.content.toLowerCase().includes(search.toLowerCase()) ||
      n.category?.toLowerCase().includes(search.toLowerCase())
    );
  }, [notes, search]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f8f9fa] flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white p-8 rounded-[40px] shadow-sm max-w-md w-full text-center space-y-6"
        >
          <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto">
            <LayoutGrid className="w-10 h-10 text-blue-600" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">Nova Pad</h1>
            <p className="text-gray-500">Organize your thoughts with Material elegance and AI wisdom.</p>
          </div>
          <button
            onClick={login}
            className="w-full flex items-center justify-center space-x-2 bg-[#1f1f1f] text-white py-4 rounded-full font-medium hover:bg-black transition-colors"
          >
            <UserIcon className="w-5 h-5" />
            <span>Continue with Google</span>
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className={cn(
      "min-h-screen transition-all duration-700 font-sans selection:bg-blue-100 pb-24 relative overflow-x-hidden",
      settings.theme === 'default' && "bg-[#f8f9fa] text-[#1f1f1f]",
      settings.theme === 'doodle' && "bg-amber-50 text-gray-800",
      settings.theme === 'anime' && "bg-blue-900 text-white",
      settings.theme === 'cartoon' && "bg-indigo-900 text-white"
    )}>
      {/* Dynamic Background Layer */}
      <AnimatePresence>
        {(settings.theme === 'anime' || settings.theme === 'cartoon') && settings.backgroundImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-0"
          >
            <div className="absolute inset-0 bg-black/40 z-10" />
            <img 
              src={settings.backgroundImage} 
              className="w-full h-full object-cover" 
              alt="Theme Background" 
              referrerPolicy="no-referrer"
            />
          </motion.div>
        )}
        {settings.theme === 'doodle' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: settings.doodleIntensity || 0.5 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-0 pointer-events-none"
            style={{
              backgroundImage: `url('${settings.backgroundImage || 'https://www.transparenttextures.com/patterns/notebook.png'}')`,
              backgroundRepeat: 'repeat',
            }}
          />
        )}
      </AnimatePresence>

      <div className="relative z-10">
        {/* Header */}
        <header className={cn(
          "sticky top-0 z-30 transition-colors backdrop-blur-md px-4 py-4 max-w-6xl mx-auto flex items-center space-x-4",
          settings.theme === 'anime' ? "bg-black/10" : "bg-[#f8f9fa]/80"
        )}>
          <div className="flex-grow relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your notes"
              className={cn(
                "w-full pl-12 pr-4 py-3 rounded-full border-none shadow-sm focus:ring-2 transition-all",
                settings.theme === 'anime' 
                  ? "bg-white/10 text-white placeholder:text-gray-400 focus:ring-blue-400/30" 
                  : "bg-white text-gray-700 focus:ring-blue-600/20"
              )}
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <button 
              onClick={() => setViewMode(viewMode === 'grid' ? 'list' : 'grid')}
              className="p-3 hover:bg-black/5 rounded-full transition-colors"
            >
              {viewMode === 'grid' ? <ListIcon className="w-5 h-5" /> : <LayoutGrid className="w-5 h-5" />}
            </button>

            <button 
              onClick={() => setIsSettingsOpen(true)}
              className="p-3 hover:bg-black/5 rounded-full transition-colors"
            >
              <SettingsIcon className="w-5 h-5" />
            </button>
          
          <div className="relative group/user">
            <button className="w-10 h-10 rounded-full overflow-hidden border border-gray-200">
              <img src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} alt={user.displayName || 'User'} />
            </button>
            <div className="absolute right-0 top-full mt-2 hidden group-hover/user:block">
              <button 
                onClick={logout}
                className="bg-white shadow-xl rounded-2xl py-3 px-6 flex items-center space-x-2 text-red-500 hover:bg-red-50 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-6xl mx-auto px-4 mt-4">
        {filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-[50vh] text-gray-400 space-y-4">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center">
              <Plus className="w-12 h-12" />
            </div>
            <p className="text-lg">No notes found. Create your first one!</p>
          </div>
        ) : (
          <motion.div 
            layout
            className={cn(
              "grid gap-4",
              viewMode === 'grid' 
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" 
                : "grid-cols-1"
            )}
          >
            <AnimatePresence mode="popLayout">
              {filteredNotes.map((note) => (
                <NoteCard 
                  key={note.id} 
                  note={note} 
                  onClick={() => {
                    setSelectedNote(note);
                    setIsEditorOpen(true);
                  }} 
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {/* Floating Action Button */}
      <motion.button
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => {
          setSelectedNote(null);
          setIsEditorOpen(true);
        }}
        className="fixed bottom-8 right-8 w-16 h-16 bg-[#c2e7ff] text-[#001d35] rounded-2xl shadow-xl flex items-center justify-center hover:bg-[#b0dbf8] transition-colors z-40"
      >
        <Plus className="w-8 h-8" />
      </motion.button>

      {/* Editor Modal */}
      <NoteEditor
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        note={selectedNote}
        onSave={saveNote}
        onDelete={deleteNote}
      />

      {/* Assistant Toggle */}
      {settings.assistantName && (
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => setIsAssistantOpen(!isAssistantOpen)}
          className={cn(
            "fixed bottom-8 left-8 w-14 h-14 rounded-2xl shadow-xl flex items-center justify-center transition-all z-40",
            isAssistantOpen ? "bg-[#1f1f1f] text-white" : "bg-white text-blue-600 border border-black/5"
          )}
        >
          {isAssistantOpen ? <Bot className="w-7 h-7" /> : <MessageSquare className="w-7 h-7" />}
        </motion.button>
      )}

      {/* Assistant Panel */}
      {settings.assistantName && (
        <AIAssistant
          assistantName={settings.assistantName}
          notes={notes}
          theme={settings.theme}
          isOpen={isAssistantOpen}
          onClose={() => setIsAssistantOpen(false)}
        />
      )}

      {/* Settings Panel */}
      <Settings
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdate={updateSettings}
      />

      {/* First Time Naming Modal */}
      <AnimatePresence>
        {isNamingModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-[40px] shadow-2xl p-8 max-w-sm w-full space-y-6 text-center"
            >
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto text-blue-600">
                <Bot className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-gray-900">Your New Sidekick</h2>
                <p className="text-sm text-gray-500">Every brilliant mind needs a companion. What shall we call your AI assistant?</p>
              </div>
              <div className="space-y-4">
                <input
                  value={tempAssistantName}
                  onChange={(e) => setTempAssistantName(e.target.value)}
                  placeholder="e.g., Jarvis, Alfred, Echo..."
                  className="w-full bg-gray-100 px-6 py-4 rounded-2xl border-none focus:ring-2 focus:ring-blue-600/20 text-center text-lg font-medium"
                />
                <button
                  onClick={() => {
                    if (tempAssistantName.trim()) {
                      updateSettings({ assistantName: tempAssistantName.trim() });
                      setIsNamingModalOpen(false);
                    }
                  }}
                  disabled={!tempAssistantName.trim()}
                  className="w-full bg-[#1f1f1f] text-white py-4 rounded-full font-medium hover:bg-black transition-colors disabled:opacity-50"
                >
                  Confirm Name
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
    </div>
  );
}
