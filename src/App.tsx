/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Box, 
  Newspaper, 
  Share2, 
  Image, 
  Loader2, 
  Sparkles,
  ArrowRight,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

interface BrandAsset {
  id: string;
  type: 'hero' | 'billboard' | 'newspaper' | 'social';
  label: string;
  imageUrl: string | null;
  loading: boolean;
  prompt: string;
  icon: React.ElementType;
}

// --- Constants ---

const MEDIUMS = [
  { id: 'hero', label: 'Core Product', icon: Image, prompt: "A high-end, professional studio product shot of [PRODUCT]. Clean background, dramatic lighting, 8k resolution, commercial photography style. No people." },
  { id: 'billboard', label: 'Billboard Ad', icon: Maximize2, prompt: "A massive outdoor billboard in a clean urban environment featuring [PRODUCT]. The ad should be bold and minimalist. No people in the shot." },
  { id: 'newspaper', label: 'Newspaper Ad', icon: Newspaper, prompt: "A full-page black and white newspaper advertisement for [PRODUCT]. Classic typography, high contrast, vintage print feel. No people." },
  { id: 'social', label: 'Social Media Post', icon: Share2, prompt: "A vibrant, modern social media lifestyle flat-lay featuring [PRODUCT]. Trendy aesthetic, soft natural lighting. No people." }
];

// --- App Component ---

export default function App() {
  const [productDescription, setProductDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [assets, setAssets] = useState<BrandAsset[]>([]);
  const [error, setError] = useState<string | null>(null);

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

  const generateImage = async (prompt: string, referenceImage?: string) => {
    const model = ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          ...(referenceImage ? [{
            inlineData: {
              data: referenceImage.split(',')[1],
              mimeType: 'image/png'
            }
          }] : []),
          { text: prompt }
        ]
      }
    });

    const response = await model;
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image generated");
  };

  const handleBuildBrand = async () => {
    if (!productDescription.trim()) return;

    setIsGenerating(true);
    setError(null);
    
    // Initialize assets with loading state
    const initialAssets: BrandAsset[] = MEDIUMS.map(m => ({
      id: m.id,
      type: m.id as any,
      label: m.label,
      imageUrl: null,
      loading: true,
      prompt: m.prompt.replace('[PRODUCT]', productDescription),
      icon: m.icon
    }));
    setAssets(initialAssets);

    try {
      // 1. Generate Hero Image first to maintain consistency
      const heroPrompt = initialAssets.find(a => a.id === 'hero')!.prompt;
      const heroUrl = await generateImage(heroPrompt);
      
      setAssets(prev => prev.map(a => a.id === 'hero' ? { ...a, imageUrl: heroUrl, loading: false } : a));

      // 2. Generate other mediums in parallel using the hero image as reference
      const otherAssets = initialAssets.filter(a => a.id !== 'hero');
      
      await Promise.all(otherAssets.map(async (asset) => {
        try {
          const consistencyPrompt = `${asset.prompt}. Maintain the exact design, color, and features of the product shown in the reference image.`;
          const imageUrl = await generateImage(consistencyPrompt, heroUrl);
          setAssets(prev => prev.map(a => a.id === asset.id ? { ...a, imageUrl, loading: false } : a));
        } catch (err) {
          console.error(`Failed to generate ${asset.label}:`, err);
          setAssets(prev => prev.map(a => a.id === asset.id ? { ...a, loading: false } : a));
        }
      }));

    } catch (err) {
      setError("Failed to generate brand assets. Please try again.");
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#1A1A1A] font-sans selection:bg-[#5A5A40] selection:text-white">
      {/* Header */}
      <header className="border-b border-black/5 bg-white/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#5A5A40] rounded-lg flex items-center justify-center text-white">
              <Sparkles size={18} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">Brand Builder</h1>
          </div>
          <div className="text-xs font-mono text-black/40 uppercase tracking-widest">
            Powered by Nano-Banana
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Hero Section */}
        <section className="mb-16 text-center max-w-2xl mx-auto">
          <h2 className="text-4xl md:text-5xl font-serif italic mb-6">
            Visualize your vision.
          </h2>
          <p className="text-lg text-black/60 mb-8">
            Describe your product and watch it come to life across billboards, newspapers, and social media.
          </p>
          
          <div className="relative group">
            <textarea
              value={productDescription}
              onChange={(e) => setProductDescription(e.target.value)}
              placeholder="e.g., A minimalist glass water bottle with a bamboo cap and subtle matte finish..."
              className="w-full h-32 p-6 rounded-2xl bg-white border border-black/10 shadow-sm focus:ring-2 focus:ring-[#5A5A40] focus:border-transparent transition-all resize-none text-lg"
            />
            <button
              onClick={handleBuildBrand}
              disabled={isGenerating || !productDescription.trim()}
              className="absolute bottom-4 right-4 bg-[#5A5A40] text-white px-6 py-3 rounded-xl font-medium flex items-center gap-2 hover:bg-[#4A4A30] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-lg"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  Building...
                </>
              ) : (
                <>
                  Build Brand
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </div>
          {error && <p className="mt-4 text-red-500 text-sm">{error}</p>}
        </section>

        {/* Results Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <AnimatePresence mode="popLayout">
            {assets.map((asset, index) => (
              <motion.div
                key={asset.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="group relative bg-white rounded-3xl overflow-hidden border border-black/5 shadow-sm hover:shadow-xl transition-all duration-500"
              >
                <div className="aspect-[4/3] bg-[#EBEBE6] relative flex items-center justify-center overflow-hidden">
                  {asset.loading ? (
                    <div className="flex flex-col items-center gap-3 text-black/20">
                      <Loader2 className="animate-spin" size={32} />
                      <span className="text-xs font-mono uppercase tracking-widest">Generating {asset.label}</span>
                    </div>
                  ) : asset.imageUrl ? (
                    <img 
                      src={asset.imageUrl} 
                      alt={asset.label}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="text-black/10">
                      <asset.icon size={64} strokeWidth={1} />
                    </div>
                  )}
                  
                  {/* Overlay Label */}
                  <div className="absolute top-4 left-4">
                    <div className="bg-white/80 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 border border-black/5 shadow-sm">
                      <asset.icon size={14} className="text-[#5A5A40]" />
                      <span className="text-xs font-semibold uppercase tracking-wider">{asset.label}</span>
                    </div>
                  </div>
                </div>
                
                <div className="p-6">
                  <p className="text-sm text-black/50 line-clamp-2 italic font-serif">
                    "{asset.prompt}"
                  </p>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Empty State */}
        {!isGenerating && assets.length === 0 && (
          <div className="py-24 text-center border-2 border-dashed border-black/5 rounded-3xl">
            <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mx-auto mb-4 text-black/20">
              <Box size={32} />
            </div>
            <p className="text-black/40 font-medium">Enter a description to start building your brand assets.</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-black/5 text-center text-black/30 text-xs font-mono uppercase tracking-[0.2em]">
        &copy; {new Date().getFullYear()} Brand Builder AI &bull; No Humans Allowed
      </footer>
    </div>
  );
}
