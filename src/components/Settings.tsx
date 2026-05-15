import { motion, AnimatePresence } from 'motion/react';
import { X, Palette, Image as ImageIcon, Settings as SettingsIcon, Check } from 'lucide-react';
import { UserSettings } from '../types';
import { cn } from '../lib/utils';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onUpdate: (settings: Partial<UserSettings>) => void;
}

const THEMES = [
  { id: 'default', label: 'Material Clean', preview: 'bg-[#f8f9fa]' },
  { id: 'doodle', label: 'Sketchbook', preview: 'bg-amber-50' },
  { id: 'anime', label: 'Anime Vibes', preview: 'bg-blue-900' },
  { id: 'cartoon', label: 'Cartoon Kingdom', preview: 'bg-indigo-600' },
];

const ANIME_BGS = [
  { id: 'sky', label: 'Sunset Sky', url: 'https://images.unsplash.com/photo-1614850523296-d8c1af93d400?q=80&w=2070' },
  { id: 'forest', label: 'Spirit Forest', url: 'https://images.unsplash.com/photo-1542273917363-3b1817f69a2d?q=80&w=2074' },
  { id: 'city', label: 'Night City', url: 'https://images.unsplash.com/photo-1493246507139-91e8bef99c02?q=80&w=2070' },
  { id: 'garden', label: 'Zen Garden', url: 'https://images.unsplash.com/photo-1558449028-b53a39d100fc?q=80&w=2070' },
  { id: 'cherry', label: 'Cherry Blossom', url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?q=80&w=2070' },
];

const CARTOON_BGS = [
  { id: 'adventure', label: 'Land of Ooo', url: 'https://images.unsplash.com/photo-1541701494587-cb58502866ab?q=80&w=2070' },
  { id: 'gravity', label: 'Deep Woods', url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=2070' },
  { id: 'spongebob', label: 'Bikini Bottom', url: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?q=80&w=2070' },
  { id: 'rick', label: 'Portal World', url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2070' },
  { id: 'steven', label: 'Crystal Gem', url: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?q=80&w=2070' },
  { id: 'pokemon', label: 'Safari Zone', url: 'https://images.unsplash.com/photo-1613771404721-1f92d799e49f?q=80&w=2070' },
  { id: 'avatar', label: 'Fire Nation', url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=2070' },
  { id: 'bluey', label: 'Park Day', url: 'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?q=80&w=2070' },
  { id: 'simpsons', label: 'Springfield', url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2070' },
  { id: 'phineas', label: 'Summer Backyard', url: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=2070' },
];

export function Settings({ isOpen, onClose, settings, onUpdate }: SettingsProps) {
  const currentBgs = settings.theme === 'anime' ? ANIME_BGS : settings.theme === 'cartoon' ? CARTOON_BGS : [];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/20 backdrop-blur-sm"
          />
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-md h-full bg-white shadow-2xl flex flex-col"
          >
            <div className="p-6 flex items-center justify-between border-b border-gray-100">
              <div className="flex items-center space-x-3 text-gray-900">
                <SettingsIcon className="w-6 h-6" />
                <h2 className="text-xl font-bold">Preferences</h2>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto p-6 space-y-8">
              {/* Theme Section */}
              <section className="space-y-4">
                <div className="flex items-center space-x-2 text-gray-600">
                  <Palette className="w-4 h-4" />
                  <h3 className="text-sm font-semibold uppercase tracking-wider">Visual Theme</h3>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => onUpdate({ theme: t.id as any })}
                      className={cn(
                        "flex flex-col space-y-2 p-3 rounded-2xl border-2 transition-all text-left",
                        settings.theme === t.id 
                          ? "border-blue-600 bg-blue-50" 
                          : "border-gray-100 hover:border-gray-200"
                      )}
                    >
                      <div className={cn("w-full h-12 rounded-lg shadow-inner", t.preview)} />
                      <span className="font-medium text-xs text-gray-900">{t.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Background Selection */}
              {currentBgs.length > 0 && (
                <section className="space-y-4">
                  <div className="flex items-center space-x-2 text-gray-600">
                    <ImageIcon className="w-4 h-4" />
                    <h3 className="text-sm font-semibold uppercase tracking-wider">
                      {settings.theme === 'anime' ? "Anime Backgrounds" : "Cartoon Themes"}
                    </h3>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {currentBgs.map((bg) => (
                      <button
                        key={bg.id}
                        onClick={() => onUpdate({ backgroundImage: bg.url })}
                        className={cn(
                          "relative aspect-video rounded-xl overflow-hidden border-2 transition-all group",
                          settings.backgroundImage === bg.url 
                            ? "border-blue-600" 
                            : "border-transparent hover:border-gray-300"
                        )}
                      >
                        <img 
                          src={bg.url} 
                          alt={bg.label} 
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-white text-[10px] font-medium p-1 text-center">{bg.label}</span>
                        </div>
                        {settings.backgroundImage === bg.url && (
                          <div className="absolute top-2 right-2 bg-blue-600 text-white p-1 rounded-full z-10">
                            <Check className="w-3 h-3" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </section>
              )}

              {/* Intensity Slider */}
              {settings.theme === 'doodle' && (
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-gray-600 uppercase tracking-wider">Opacity</h3>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={settings.doodleIntensity || 0.5}
                    onChange={(e) => onUpdate({ doodleIntensity: parseFloat(e.target.value) })}
                    className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                  />
                </section>
              )}
            </div>

            <div className="p-6 bg-gray-50 border-t border-gray-100">
              <p className="text-xs text-gray-400 text-center">
                Your preferences are automatically synced to your account.
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
