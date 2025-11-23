import React, { useState, useEffect, useRef, useCallback } from 'react';
import { supabase, isSupabaseConfigured, base64ToBlob } from './services/supabaseClient';
import { generateLandingPage, generateReviews, generateActionImages, translateLandingPage } from './services/geminiService';
import LandingPage, { ThankYouPage } from './components/LandingPage';
import { ProductDetails, GeneratedContent, PageTone, UserSession, LandingPageRow, TemplateId, FormFieldConfig, TypographyConfig, UiTranslation, SiteConfig, Testimonial } from './types';
import { Loader2, LogOut, Sparkles, ChevronLeft, Save, ShoppingBag, ArrowRight, Trash2, Eye, UserPlus, LogIn, LayoutDashboard, Check, Image as ImageIcon, X, MonitorPlay, RefreshCcw, ArrowLeft, Settings, CreditCard, Link as LinkIcon, ListChecks, Pencil, Smartphone, Tablet, Monitor, Plus, MessageSquare, Images, Upload, Type, Truck, Flame, Zap, Globe, Banknote, MousePointerClick, Palette, Users, Copy, Target, MessageCircle, Code, Mail, Lock } from 'lucide-react';

const TEMPLATES: { id: TemplateId; name: string; desc: string; color: string }[] = [
    { id: 'gadget-cod', name: 'Gadget COD', desc: 'Stile "Offerte-On". Perfetto per prodotti fisici e pagamento alla consegna.', color: 'bg-blue-600 text-white border-blue-800' },
];

const BUTTON_GRADIENTS = [
    { label: 'Orange Sunset', class: 'bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white border-orange-400' },
    { label: 'Emerald Green', class: 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white border-emerald-400' },
    { label: 'Ocean Blue', class: 'bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white border-blue-400' },
    { label: 'Royal Purple', class: 'bg-gradient-to-r from-purple-500 to-violet-600 hover:from-purple-600 hover:to-violet-700 text-white border-purple-400' },
    { label: 'Solid Black', class: 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700' },
    { label: 'Solid Red', class: 'bg-red-600 hover:bg-red-700 text-white border-red-500' },
];

const SUPPORTED_LANGUAGES = [
    { code: 'Italiano', label: 'Italiano' },
    { code: 'Inglese', label: 'Inglese' },
    { code: 'Francese', label: 'Francese' },
    { code: 'Tedesco', label: 'Tedesco' },
    { code: 'Austriaco', label: 'Tedesco (Austria)' },
    { code: 'Spagnolo', label: 'Spagnolo' },
    { code: 'Portoghese', label: 'Portoghese' },
    { code: 'Olandese', label: 'Olandese' },
    { code: 'Polacco', label: 'Polacco' },
    { code: 'Rumeno', label: 'Rumeno' },
    { code: 'Svedese', label: 'Svedese' },
    { code: 'Bulgaro', label: 'Bulgaro' },
    { code: 'Greco', label: 'Greco' },
    { code: 'Ungherese', label: 'Ungherese' },
    { code: 'Croato', label: 'Croato' },
    { code: 'Serbo', label: 'Serbo' }
];

const TY_SUFFIXES: Record<string, string> = {
    'Italiano': '-grazie',
    'Inglese': '-thanks',
    'Francese': '-merci',
    'Tedesco': '-danke',
    'Austriaco': '-danke',
    'Spagnolo': '-gracias',
    'Portoghese': '-obrigado',
    'Olandese': '-bedankt',
    'Polacco': '-dziekuje',
    'Rumeno': '-multumesc',
    'Svedese': '-tack',
    'Bulgaro': '-blagodarya',
    'Greco': '-efcharisto',
    'Ungherese': '-koszonom',
    'Croato': '-hvala',
    'Serbo': '-hvala'
};

const getThankYouSuffix = (lang: string) => TY_SUFFIXES[lang] || '-thanks';

const SUPPORTED_CURRENCIES = [
    { symbol: '€', label: 'Euro (€)' },
    { symbol: '$', label: 'Dollaro ($)' },
    { symbol: '£', label: 'Sterlina (£)' },
    { symbol: 'lei', label: 'Leu Rumeno (lei)' },
    { symbol: 'zł', label: 'Złoty Polacco (zł)' },
    { symbol: 'kr', label: 'Corona Svedese (kr)' },
    { symbol: 'лв', label: 'Lev Bulgaro (лв)' },
    { symbol: 'Ft', label: 'Fiorino Ungherese (Ft)' },
    { symbol: 'din', label: 'Dinaro Serbo (din)' }
];

const DEFAULT_FORM_CONFIG: FormFieldConfig[] = [
    { id: 'name', label: 'Nome e Cognome', enabled: true, required: true, type: 'text' },
    { id: 'phone', label: 'Telefono', enabled: true, required: true, type: 'tel' },
    { id: 'address', label: 'Indirizzo e Civico', enabled: true, required: true, type: 'text' },
    { id: 'city', label: 'Città', enabled: true, required: true, type: 'text' },
    { id: 'cap', label: 'CAP', enabled: true, required: false, type: 'text' },
    { id: 'email', label: 'Email', enabled: false, required: false, type: 'email' },
    { id: 'notes', label: 'Note per il corriere', enabled: true, required: false, type: 'textarea' },
];

const PageCard = React.memo(({ page, onView, onEdit, onDuplicate, onDelete }: { 
    page: LandingPageRow, 
    onView: (p: LandingPageRow) => void,
    onEdit?: (p: LandingPageRow) => void, 
    onDuplicate?: (p: LandingPageRow) => void,
    onDelete?: (id: string) => void
}) => {
    return (
        <div 
            className="group bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-100 overflow-hidden transition-all duration-300 cursor-pointer hover:-translate-y-1 relative"
            onClick={() => onView(page)}
        >
             <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 bg-slate-900/80 rounded-bl-xl backdrop-blur z-20" onClick={(e) => e.stopPropagation()}>
                {onDuplicate && <button onClick={() => onDuplicate(page)} className="p-1.5 hover:bg-purple-600 rounded text-white" title="Duplica & Traduci"><Copy className="w-4 h-4"/></button>}
                {onEdit && <button onClick={() => onEdit(page)} className="p-1.5 hover:bg-blue-600 rounded text-white" title="Modifica"><Pencil className="w-4 h-4"/></button>}
                {onDelete && <button onClick={() => onDelete(page.id)} className="p-1.5 hover:bg-red-600 rounded text-white" title="Elimina"><Trash2 className="w-4 h-4"/></button>}
            </div>

            <div className="aspect-video bg-slate-200 relative overflow-hidden">
                <img 
                    src={page.content.heroImageBase64 || (page.content.generatedImages?.[0] || `https://picsum.photos/seed/${page.product_name.replace(/\s/g,'')}/800/600`)}
                    alt={page.product_name}
                    className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                />
                <div className="absolute top-3 left-3 bg-white/90 backdrop-blur px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-slate-900 z-10">
                    {page.niche}
                </div>
            </div>
            <div className="p-6">
                <h3 className="text-xl font-bold text-slate-900 mb-2 group-hover:text-blue-600 transition-colors truncate">{page.product_name}</h3>
                <p className="text-slate-500 text-sm line-clamp-2 mb-4">{page.content.subheadline}</p>
                <div className="flex items-center justify-between mt-auto">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                        {page.slug ? `/${page.slug}` : 'Offerta Limitata'}
                    </span>
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <ArrowRight className="w-4 h-4" />
                    </div>
                </div>
            </div>
        </div>
    );
});

const App: React.FC = () => {
  const [view, setView] = useState<'home' | 'product_view' | 'thank_you_view' | 'admin' | 'preview'>('home');
  const [adminSection, setAdminSection] = useState<'pages' | 'settings'>('pages');
  const [publicPages, setPublicPages] = useState<LandingPageRow[]>([]);
  const [selectedPublicPage, setSelectedPublicPage] = useState<GeneratedContent | null>(null);
  const [currentThankYouSlug, setCurrentThankYouSlug] = useState<string | undefined>(undefined);
  const [session, setSession] = useState<UserSession | null>(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false); 
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('gadget-cod');
  const [orderData, setOrderData] = useState<{name?: string, phone?: string, price?: string} | undefined>(undefined);
  
  const [slug, setSlug] = useState<string>('');
  const [tySlug, setTySlug] = useState<string>(''); // New State for explicit TY editing

  const [product, setProduct] = useState<ProductDetails>({
    name: '',
    niche: '',
    description: '',
    targetAudience: '',
    tone: PageTone.PROFESSIONAL,
    language: 'Italiano', 
    image: undefined,
    images: [],
    featureCount: 3
  });
  const [imageGenerationCount, setImageGenerationCount] = useState<number>(1);
  const [genTechImages, setGenTechImages] = useState(false);
  const [genBeforeAfter, setGenBeforeAfter] = useState(false);
  const [reviewCount, setReviewCount] = useState<number>(10);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);
  const [editingPageId, setEditingPageId] = useState<string | null>(null); 
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingReviews, setIsGeneratingReviews] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const [previewMode, setPreviewMode] = useState<'landing' | 'thankyou'>('landing'); // New State for preview mode
  const [stealthCount, setStealthCount] = useState(0);
  const [lastClickTime, setLastClickTime] = useState(0);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>({
    siteName: 'BESTOFFERS',
    footerText: `© ${new Date().getFullYear()} Tutti i diritti riservati.`
  });
  const [duplicationTarget, setDuplicationTarget] = useState<LandingPageRow | null>(null);
  const [duplicationLang, setDuplicationLang] = useState<string>('Inglese');
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isLoadingPages, setIsLoadingPages] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
        if (isSupabaseConfigured() && supabase) {
            const { data, error } = await supabase.from('site_settings').select('config').eq('id', 1).maybeSingle();
            if (!error && data && data.config) {
                setSiteConfig(data.config);
            }
        } else {
            const savedConfig = localStorage.getItem('site_config');
            if(savedConfig) {
                try { setSiteConfig(JSON.parse(savedConfig)); } catch(e){ console.error("Error parsing site config", e); }
            }
        }
    };
    fetchSettings();

    let authSubscription: { unsubscribe: () => void } | null = null;

    if (isSupabaseConfigured() && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
            setSession({ id: session.user.id, email: session.user.email || '' });
        }
      });
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
            setSession({ id: session.user.id, email: session.user.email || '' });
        } else {
            setSession(null);
            setView('home');
        }
      });
      authSubscription = data.subscription;
    } else {
        setIsLoadingPages(false);
        // Fallback Mock Data
        setPublicPages([
            {
                id: '1',
                created_at: new Date().toISOString(),
                product_name: 'CryptoBot 3000',
                niche: 'Finanza',
                is_published: true,
                slug: 'cryptobot-3000',
                thank_you_slug: 'cryptobot-3000-grazie',
                content: {
                    templateId: 'classic',
                    language: 'Italiano',
                    headline: "Sblocca i tuoi guadagni",
                    subheadline: "Il bot di trading automatico n.1",
                    heroImagePrompt: "trading",
                    benefits: ["Sicuro", "Veloce"],
                    features: [],
                    testimonial: { name: "Test", role: "User", text: "Wow" },
                    testimonials: [{ name: "Test", role: "User", text: "Wow" }],
                    ctaText: "Compra Ora",
                    ctaSubtext: "Garanzia",
                    colorScheme: "blue",
                    niche: "Finanza",
                    price: "49.00",
                    currency: "€",
                    originalPrice: "99.00",
                    showDiscount: true,
                    announcementBarText: "SPEDIZIONE GRATUITA + PAGAMENTO ALLA CONSEGNA",
                    formConfiguration: DEFAULT_FORM_CONFIG,
                    showSocialProofBadge: true,
                    socialProofConfig: { enabled: true, intervalSeconds: 10, maxShows: 4 },
                    shippingCost: "0",
                    enableShippingCost: false
                }
            }
        ]);
    }
    
    // --- ROUTING HANDLING ---
    const handleRouting = async () => {
         const params = new URLSearchParams(window.location.search);
         const pageId = params.get('p');
         const pageSlug = params.get('s');

         if (pageId || pageSlug) {
             setIsLoadingPages(true);
             
             if (isSupabaseConfigured() && supabase) {
                 let query = supabase.from('landing_pages').select('*');
                 const { data: allPages, error } = await query;
                 
                 if (!error && allPages) {
                     let matchedPage = allPages.find(p => p.id === pageId || p.slug === pageSlug);
                     
                     if (matchedPage) {
                         // Merge separate columns back into content for display
                         const contentWithScripts = {
                             ...matchedPage.content,
                             customHeadHtml: matchedPage.custom_head_html || matchedPage.content.customHeadHtml,
                             customThankYouHtml: matchedPage.custom_thankyou_html || matchedPage.content.customThankYouHtml
                         };
                         setSelectedPublicPage(contentWithScripts);
                         setCurrentThankYouSlug(matchedPage.thank_you_slug);
                         setView('product_view');
                     } else {
                         // --- SMART ROUTING FOR THANK YOU PAGE ---
                         // 1. Try direct match on thank_you_slug column
                         let tyPage = allPages.find(p => p.thank_you_slug === pageSlug);
                         
                         // 2. If not found, try to guess the parent by stripping known suffixes
                         // This handles cases where 'thank_you_slug' column is NULL in the DB
                         if (!tyPage && pageSlug) {
                             const suffixes = Object.values(TY_SUFFIXES);
                             for (const suffix of suffixes) {
                                 if (pageSlug.endsWith(suffix)) {
                                     const originalSlug = pageSlug.slice(0, -suffix.length);
                                     tyPage = allPages.find(p => p.slug === originalSlug);
                                     if (tyPage) break;
                                 }
                             }
                         }

                         if (tyPage) {
                             const contentWithScripts = {
                                 ...tyPage.content,
                                 customHeadHtml: tyPage.custom_head_html || tyPage.content.customHeadHtml,
                                 customThankYouHtml: tyPage.custom_thankyou_html || tyPage.content.customThankYouHtml
                             };
                             setSelectedPublicPage(contentWithScripts);
                             setView('thank_you_view');
                         } else {
                            setView('home');
                            window.history.replaceState({}, '', window.location.pathname);
                         }
                     }
                 } else {
                     setView('home');
                 }
             } else {
                 setView('home');
             }
             setIsLoadingPages(false);
         } else {
             if (!window.location.search.includes('p=') && !window.location.search.includes('s=')) {
                if (!session) {
                    setView('home');
                    setSelectedPublicPage(null);
                }
             }
         }
    };

    window.addEventListener('popstate', handleRouting);
    handleRouting();

    if (isSupabaseConfigured()) {
        fetchPublicPages();
    }

    return () => {
        if (authSubscription) authSubscription.unsubscribe();
        window.removeEventListener('popstate', handleRouting);
    };
  }, []);

  const formatSlug = (text: string) => {
      return text.toLowerCase()
        .replace(/[^\w\s-]/g, '') 
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
  };

  const saveSiteSettings = async () => {
      if (isSupabaseConfigured() && supabase && session) {
          const { error } = await supabase.from('site_settings').upsert({ id: 1, config: siteConfig });
          if (error) {
              console.error("Settings save error:", error);
              alert("Errore salvataggio impostazioni: " + error.message);
          } else {
              alert("Impostazioni del sito salvate nel database!");
          }
      } else {
        localStorage.setItem('site_config', JSON.stringify(siteConfig));
        alert("Impostazioni del sito salvate (Locale)!");
      }
  };

  const fetchPublicPages = async () => {
    if (!supabase) return;
    const params = new URLSearchParams(window.location.search);
    if(!params.get('p') && !params.get('s')) {
        setIsLoadingPages(true);
    }
    
    const { data, error } = await supabase
        .from('landing_pages')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false })
        .limit(20); 
    
    if (!error && data) {
        // Transform data to merge independent columns back into content object for the frontend
        const transformedData = data.map((page: any) => ({
            ...page,
            content: {
                ...page.content,
                customHeadHtml: page.custom_head_html || page.content.customHeadHtml,
                customThankYouHtml: page.custom_thankyou_html || page.content.customThankYouHtml
            }
        }));
        setPublicPages(transformedData as LandingPageRow[]);
    }
    setIsLoadingPages(false);
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAuthError('');
    setAuthSuccess('');

    const isLocalOverride = false; 

    if (isLocalOverride) {
        await new Promise(resolve => setTimeout(resolve, 800));
        setSession({ id: 'admin-local', email: email || 'admin@local.com' });
        setIsLoginOpen(false);
        setView('admin');
        setLoading(false);
        return;
    }

    if (isSupabaseConfigured() && supabase) {
      if (isRegistering) {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) setAuthError(error.message);
        else if (data.session) {
            setSession({ id: data.session.user.id, email: data.session.user.email || '' });
            setIsLoginOpen(false);
            setView('admin');
        } else {
            setAuthSuccess("Registrazione avvenuta! Controlla la posta.");
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setAuthError(error.message);
        else if (data.session?.user) {
            setSession({ id: data.session.user.id, email: data.session.user.email || '' });
            setIsLoginOpen(false);
            setView('admin');
        }
      }
    } else {
        setAuthError("Supabase non configurato. Controlla services/supabaseClient.ts");
    }
    setLoading(false);
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured() && supabase) {
        await supabase.auth.signOut();
    }
    setSession(null);
    setView('home');
  };

  const handleStealthClick = () => {
    const now = Date.now();
    if (now - lastClickTime < 1000) {
      const newCount = stealthCount + 1;
      setStealthCount(newCount);
      if (newCount >= 3) { 
        setIsLoginOpen(true);
        setStealthCount(0);
      }
    } else {
      setStealthCount(1);
    }
    setLastClickTime(now);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      const newImages: string[] = [];
      const fileList = Array.from(files) as File[];

      for (const file of fileList) {
        if (file.size > 4 * 1024 * 1024) {
          alert(`Immagine ${file.name} troppo grande (max 4MB). Saltata.`);
          continue;
        }
        await new Promise<void>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                if (reader.result) newImages.push(reader.result as string);
                resolve();
            };
            reader.readAsDataURL(file);
        });
      }

      setProduct(prev => ({ 
          ...prev, 
          images: [...(prev.images || []), ...newImages],
          image: (prev.images || []).length === 0 && newImages.length > 0 ? newImages[0] : prev.image 
      }));
    }
  };

  const handleGalleryUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!generatedContent) return;
      const files = e.target.files;
      if (files && files.length > 0) {
          const fileList = Array.from(files) as File[];
          fileList.forEach(file => {
              if (file.size > 4 * 1024 * 1024) return; 
              const reader = new FileReader();
              reader.onloadend = () => {
                  if (reader.result) {
                      setGeneratedContent(prev => {
                          if (!prev) return null;
                          const existing = prev.generatedImages || [];
                          if (!existing.includes(reader.result as string)) {
                              return { ...prev, generatedImages: [...existing, reader.result as string] };
                          }
                          return prev;
                      });
                  }
              };
              reader.readAsDataURL(file);
          });
      }
      if (galleryInputRef.current) galleryInputRef.current.value = '';
  };

  const removeImage = (indexToRemove: number) => {
    setProduct(prev => {
        const newImages = (prev.images || []).filter((_, i) => i !== indexToRemove);
        return {
            ...prev,
            images: newImages,
            image: newImages.length > 0 ? newImages[0] : undefined
        };
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeGalleryImage = (imgToRemove: string) => {
      if (!generatedContent) return;
      const newImages = (generatedContent.generatedImages || []).filter(img => img !== imgToRemove);
      setGeneratedContent({ 
          ...generatedContent, 
          generatedImages: newImages,
          heroImageBase64: generatedContent.heroImageBase64 === imgToRemove ? (newImages[0] || undefined) : generatedContent.heroImageBase64
      });
  }

  const handleGenerate = async () => {
    if (!product.name || !product.description) {
      alert("Inserisci almeno il nome e una descrizione.");
      return;
    }
    setIsGenerating(true);
    setEditingPageId(null); 
    
    if (!slug) {
        setSlug(formatSlug(product.name));
    }

    try {
      const result = await generateLandingPage(product, reviewCount);
      
      let testimonials = result.testimonials || [];
      if (testimonials.length === 0 && result.testimonial) {
          testimonials = [result.testimonial];
      }

      const initialGallery = [...(product.images || [])];

      let resultWithTemplate: GeneratedContent = { 
          ...result, 
          testimonials, 
          templateId: selectedTemplate,
          heroImageBase64: initialGallery.length > 0 ? initialGallery[0] : undefined,
          generatedImages: initialGallery,
      };

      setGeneratedContent(resultWithTemplate);
      
      // Auto-set initial slugs for editing
      const lang = result.language || 'Italiano';
      setTySlug(formatSlug(product.name) + getThankYouSuffix(lang));

      if (product.images && product.images.length > 0) {
          setIsGeneratingImage(true);
          const styles: string[] = [];
          if (genTechImages) styles.push('technical');
          if (genBeforeAfter) styles.push('before_after');

          generateActionImages(product, imageGenerationCount, styles).then(generatedImages => {
              if (generatedImages && generatedImages.length > 0) {
                  setGeneratedContent(prev => {
                      if (!prev) return null;
                      const newGallery = [...generatedImages, ...(prev.generatedImages || [])];
                      return { 
                          ...prev, 
                          heroImageBase64: generatedImages[0],
                          generatedImages: newGallery
                      };
                  });
              }
              setIsGeneratingImage(false);
          }).catch(err => {
              console.error("Background image gen failed", err);
              setIsGeneratingImage(false);
          });
      }

    } catch (error) {
      console.error(error);
      alert("Errore generazione. Controlla la console o l'API KEY.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerateMoreReviews = async () => {
      if(!generatedContent) return;
      setIsGeneratingReviews(true);
      try {
          const lang = generatedContent.language || 'Italiano';
          const newReviews = await generateReviews(product.name || generatedContent.headline, generatedContent.niche, lang);
          if(newReviews.length > 0) {
              setGeneratedContent(prev => {
                  if(!prev) return null;
                  return {
                      ...prev,
                      testimonials: [...(prev.testimonials || []), ...newReviews]
                  }
              })
          }
      } catch(err) {
          alert("Errore generazione recensioni.");
      } finally {
          setIsGeneratingReviews(false);
      }
  };

  const handleDuplicateAndTranslate = async () => {
      if (!duplicationTarget) return;
      setIsDuplicating(true);
      try {
          const translatedContent = await translateLandingPage(duplicationTarget.content, duplicationLang);
          setGeneratedContent(translatedContent);
          setProduct({
              name: duplicationTarget.product_name,
              niche: duplicationTarget.niche,
              description: "Pagina Tradotta",
              targetAudience: "N/A",
              tone: PageTone.PROFESSIONAL,
              language: duplicationLang,
              featureCount: translatedContent.features.length
          });
          
          const newSlug = formatSlug(duplicationTarget.product_name + "-" + duplicationLang);
          setSlug(newSlug);
          setTySlug(newSlug + getThankYouSuffix(duplicationLang));

          setEditingPageId(null);
          setDuplicationTarget(null); 
      } catch (error) {
          console.error(error);
          alert("Errore durante la duplicazione e traduzione.");
      } finally {
          setIsDuplicating(false);
      }
  };

  const handleEditPage = (page: LandingPageRow) => {
      setEditingPageId(page.id);
      setSlug(page.slug || formatSlug(page.product_name)); 
      // Set the Thank You Slug state for editing
      setTySlug(page.thank_you_slug || (page.slug + getThankYouSuffix(page.content.language || 'Italiano')));

      let testimonials = page.content.testimonials || [];
      if (testimonials.length === 0 && page.content.testimonial) {
          testimonials = [page.content.testimonial];
      }

      const contentWithDefaults = {
          ...page.content,
          testimonials,
          formConfiguration: page.content.formConfiguration || DEFAULT_FORM_CONFIG,
          price: page.content.price || "49.90",
          currency: page.content.currency || "€",
          originalPrice: page.content.originalPrice || "99.90",
          generatedImages: page.content.generatedImages || (page.content.heroImageBase64 ? [page.content.heroImageBase64] : []),
          typography: page.content.typography || { fontFamily: 'sans', h1Size: 'lg', h2Size: 'md', bodySize: 'md' },
          stockConfig: page.content.stockConfig || { enabled: false, quantity: 13 },
          showFeatureIcons: page.content.showFeatureIcons || false,
          language: page.content.language || 'Italiano',
          showSocialProofBadge: page.content.showSocialProofBadge !== false,
          socialProofConfig: page.content.socialProofConfig || { enabled: true, intervalSeconds: 10, maxShows: 4 },
          shippingCost: page.content.shippingCost || "0",
          enableShippingCost: page.content.enableShippingCost || false,
          customTypography: page.content.customTypography || {},
          priceStyles: page.content.priceStyles || {},
          
          // Prioritize dedicated columns if they exist, otherwise fall back to JSON content
          customHeadHtml: page.custom_head_html || page.content.customHeadHtml || '',
          customThankYouHtml: page.custom_thankyou_html || page.content.customThankYouHtml || '',
          
          metaLandingHtml: page.content.metaLandingHtml || '',
          tiktokLandingHtml: page.content.tiktokLandingHtml || '',
          metaThankYouHtml: page.content.metaThankYouHtml || '',
          tiktokThankYouHtml: page.content.tiktokThankYouHtml || '',
          
          extraLandingHtml: page.content.extraLandingHtml || '',
          extraThankYouHtml: page.content.extraThankYouHtml || '',
          
          customThankYouUrl: page.content.customThankYouUrl || ''
      };
      setGeneratedContent(contentWithDefaults as GeneratedContent);
      setProduct({
          name: page.product_name,
          niche: page.niche,
          description: "Caricato da pagina esistente",
          targetAudience: "N/A",
          tone: PageTone.PROFESSIONAL,
          language: contentWithDefaults.language,
          featureCount: contentWithDefaults.features?.length || 3
      });
      if (page.content.templateId) {
          setSelectedTemplate(page.content.templateId);
      }
  };

  // Helper to upload an image string to Supabase Storage
  const uploadImageToStorage = async (imageString: string): Promise<string> => {
      if (!supabase || !imageString.startsWith('data:')) return imageString;

      try {
          const blob = base64ToBlob(imageString);
          if (!blob) return imageString;

          const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.png`;
          // Assuming 'landing-images' is the bucket name as per prompt
          const { data, error } = await supabase.storage
              .from('landing-images')
              .upload(fileName, blob, {
                  contentType: blob.type || 'image/png',
                  upsert: false
              });

          if (error) {
              console.error("Upload error:", error);
              return imageString; // Fallback to base64 if upload fails
          }

          const { data: publicData } = supabase.storage
              .from('landing-images')
              .getPublicUrl(fileName);

          return publicData.publicUrl;
      } catch (e) {
          console.error("Exception uploading image:", e);
          return imageString;
      }
  };

  const handleSaveToDb = async () => {
    if (!generatedContent) return;
    
    if (!session) {
        alert("Devi essere loggato per salvare.");
        return;
    }

    setIsSaving(true);
    
    try {
        // DEEP CLONE CONTENT TO AVOID MUTATING STATE DURING UPLOAD
        const contentToSave = JSON.parse(JSON.stringify(generatedContent));
        
        if (isSupabaseConfigured() && supabase) {
            // 1. Upload Hero Image
            if (contentToSave.heroImageBase64) {
                contentToSave.heroImageBase64 = await uploadImageToStorage(contentToSave.heroImageBase64);
            }
            
            // 2. Upload Gallery Images
            if (contentToSave.generatedImages && contentToSave.generatedImages.length > 0) {
                contentToSave.generatedImages = await Promise.all(
                    contentToSave.generatedImages.map((img: string) => uploadImageToStorage(img))
                );
            }

            // 3. Upload Feature Images
            if (contentToSave.features) {
                for (let i = 0; i < contentToSave.features.length; i++) {
                    if (contentToSave.features[i].image) {
                        contentToSave.features[i].image = await uploadImageToStorage(contentToSave.features[i].image);
                    }
                }
            }
        }

        const finalSlug = slug || formatSlug(product.name);
        const lang = generatedContent.language || 'Italiano';
        const finalTySlug = tySlug || (finalSlug + getThankYouSuffix(lang));

        // Extract scripts to separate variables and remove from JSON content if desired, 
        // or keep in both. To fulfill "separate column" requirement clean separation is preferred.
        const customHeadScript = contentToSave.customHeadHtml || '';
        const customThankYouScript = contentToSave.customThankYouHtml || '';
        
        // Optional: Remove from JSON payload to avoid duplication, but keeping them ensures full backward compatibility
        // delete contentToSave.customHeadHtml;
        // delete contentToSave.customThankYouHtml;

        const contentPayload = {
            ...contentToSave,
            templateId: selectedTemplate,
            thankYouConfig: {
                enabled: true,
                slugSuffix: getThankYouSuffix(lang) 
            }
        };

        if (isSupabaseConfigured() && supabase && session.id !== 'admin-local') {
            let error;
            
            if (editingPageId) {
                const { error: updateError } = await supabase
                    .from('landing_pages')
                    .update({
                        product_name: product.name, 
                        slug: finalSlug,
                        thank_you_slug: finalTySlug, 
                        niche: product.niche,
                        content: contentPayload,
                        // SAVE TO NEW COLUMNS
                        custom_head_html: customHeadScript,
                        custom_thankyou_html: customThankYouScript
                    })
                    .eq('id', editingPageId);
                error = updateError;
            } else {
                const { error: insertError } = await supabase
                    .from('landing_pages')
                    .insert({
                        product_name: product.name,
                        slug: finalSlug,
                        thank_you_slug: finalTySlug, 
                        niche: product.niche,
                        content: contentPayload,
                        is_published: true,
                        // SAVE TO NEW COLUMNS
                        custom_head_html: customHeadScript,
                        custom_thankyou_html: customThankYouScript
                    });
                error = insertError;
            }

            if (error) {
                console.error("Supabase save error:", error);
                alert("Errore salvataggio database: " + error.message);
            } else {
                alert(editingPageId ? "Pagina aggiornata con successo!" : "Pagina pubblicata con successo!");
                fetchPublicPages();
                handleCloseEditor();
            }
        } else {
            // LOCAL MOCK SAVE
            if (editingPageId) {
                setPublicPages(prev => prev.map(p => p.id === editingPageId ? { 
                    ...p, 
                    product_name: product.name, 
                    slug: finalSlug, 
                    thank_you_slug: finalTySlug, 
                    content: contentPayload,
                    custom_head_html: customHeadScript,
                    custom_thankyou_html: customThankYouScript
                } : p));
                alert("Modalità Demo: Pagina aggiornata (Immagini non caricate su storage reale).");
            } else {
                const newPage: LandingPageRow = {
                    id: Date.now().toString(),
                    created_at: new Date().toISOString(),
                    product_name: product.name,
                    slug: finalSlug,
                    thank_you_slug: finalTySlug,
                    niche: product.niche,
                    content: contentPayload,
                    is_published: true,
                    custom_head_html: customHeadScript,
                    custom_thankyou_html: customThankYouScript
                };
                setPublicPages(prev => [newPage, ...prev]);
                alert("Modalità Demo: Pagina pubblicata (Immagini non caricate su storage reale).");
            }
            handleCloseEditor();
        }
    } catch (err) {
        console.error("Unexpected error saving:", err);
        alert("Errore imprevisto durante il salvataggio.");
    } finally {
        setIsSaving(false);
    }
  };

  const handleCloseEditor = () => {
      setGeneratedContent(null);
      setEditingPageId(null);
      setSlug('');
      setTySlug('');
      setProduct({ 
          name: '', niche: '', description: '', 
          targetAudience: '', tone: PageTone.PROFESSIONAL, language: 'Italiano', image: undefined, images: [], featureCount: 3 
      });
      setSelectedTemplate('gadget-cod');
      setImageGenerationCount(1);
      setReviewCount(10);
      setGenTechImages(false);
      setGenBeforeAfter(false);
      setPreviewMode('landing');
  }

  const handleDiscard = () => {
    if(confirm("Sei sicuro? Le modifiche non salvate andranno perse.")) {
        handleCloseEditor();
    }
  }

  const handleDeletePage = useCallback(async (id: string) => {
      if(!confirm("Sei sicuro di voler eliminare questa pagina?")) return;
      if (isSupabaseConfigured() && supabase && session?.id !== 'admin-local') {
          await supabase.from('landing_pages').delete().eq('id', id);
          fetchPublicPages();
      } else {
        setPublicPages(prev => prev.filter(p => p.id !== id));
      }
  }, [session]);

  const updateContentField = (field: keyof GeneratedContent, value: any) => {
      if (!generatedContent) return;
      setGeneratedContent({ ...generatedContent, [field]: value });
  };

  const updateFeature = (index: number, key: 'title' | 'description' | 'image' | 'showCta', value: any) => {
      if (!generatedContent) return;
      const newFeatures = [...generatedContent.features];
      newFeatures[index] = { ...newFeatures[index], [key]: value };
      setGeneratedContent({ ...generatedContent, features: newFeatures });
  };

  const updateBenefit = (index: number, value: string) => {
      if (!generatedContent) return;
      const newBenefits = [...generatedContent.benefits];
      newBenefits[index] = value;
      setGeneratedContent({ ...generatedContent, benefits: newBenefits });
  };

  const updateTypography = (field: keyof TypographyConfig, value: string) => {
      if (!generatedContent) return;
      const currentTypo = generatedContent.typography || { fontFamily: 'sans', h1Size: 'lg', h2Size: 'md', bodySize: 'md' };
      setGeneratedContent({ 
          ...generatedContent, 
          typography: { ...currentTypo, [field]: value } 
      });
  };
  
  const updateCustomTypography = (field: 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'cta', value: string) => {
      if (!generatedContent) return;
      const currentCustom = generatedContent.customTypography || {};
      setGeneratedContent({ 
          ...generatedContent, 
          customTypography: { ...currentCustom, [field]: value }
      });
  };

  const updatePriceStyles = (field: 'color' | 'fontSize', value: string) => {
      if (!generatedContent) return;
      const currentStyles = generatedContent.priceStyles || {};
      setGeneratedContent({
          ...generatedContent,
          priceStyles: { ...currentStyles, [field]: value }
      });
  };
  
  const updateStockConfig = (key: 'enabled' | 'quantity' | 'textOverride', value: any) => {
      if (!generatedContent) return;
      const currentConfig = generatedContent.stockConfig || { enabled: false, quantity: 13 };
      setGeneratedContent({
          ...generatedContent,
          stockConfig: { ...currentConfig, [key]: value }
      });
  };

  const updateSocialProofConfig = (key: 'enabled' | 'intervalSeconds' | 'maxShows', value: any) => {
      if (!generatedContent) return;
      const currentConfig = generatedContent.socialProofConfig || { enabled: true, intervalSeconds: 10, maxShows: 4 };
      setGeneratedContent({
          ...generatedContent,
          socialProofConfig: { ...currentConfig, [key]: value }
      });
  };

  const updateTestimonial = (index: number, key: keyof Testimonial, value: string) => {
      if(!generatedContent || !generatedContent.testimonials) return;
      const newTestimonials = [...generatedContent.testimonials];
      newTestimonials[index] = { ...newTestimonials[index], [key]: value };
      
      setGeneratedContent({ 
          ...generatedContent, 
          testimonials: newTestimonials,
          testimonial: index === 0 ? newTestimonials[0] : generatedContent.testimonial
      });
  };

  const addTestimonial = () => {
      if(!generatedContent) return;
      const newT: Testimonial = { name: "Nuovo Cliente", role: "Acquisto Verificato", text: "...", date: new Date().toLocaleDateString('it-IT') };
      setGeneratedContent({
          ...generatedContent,
          testimonials: [...(generatedContent.testimonials || []), newT]
      });
  };

  const removeTestimonial = (index: number) => {
      if(!generatedContent || !generatedContent.testimonials) return;
      const newTestimonials = generatedContent.testimonials.filter((_, i) => i !== index);
      setGeneratedContent({
          ...generatedContent,
          testimonials: newTestimonials,
          testimonial: index === 0 && newTestimonials.length > 0 ? newTestimonials[0] : generatedContent.testimonial
      });
  };

  const updateFormConfig = (index: number, field: keyof FormFieldConfig, value: any) => {
      if (!generatedContent || !generatedContent.formConfiguration) return;
      const newConfig = [...generatedContent.formConfiguration];
      newConfig[index] = { ...newConfig[index], [field]: value };
      if (field === 'enabled' && value === false) {
          newConfig[index].required = false;
      }
      setGeneratedContent({ ...generatedContent, formConfiguration: newConfig });
  };

  const updateUiTranslation = (key: keyof UiTranslation, value: string) => {
      if (!generatedContent || !generatedContent.uiTranslation) return;
      setGeneratedContent({
          ...generatedContent,
          uiTranslation: { ...generatedContent.uiTranslation, [key]: value }
      });
  };
  
  const handleViewPage = useCallback((page: LandingPageRow) => {
        // Hydrate content with scripts from dedicated columns if present
        const contentWithScripts = {
            ...page.content,
            customHeadHtml: page.custom_head_html || page.content.customHeadHtml,
            customThankYouHtml: page.custom_thankyou_html || page.content.customThankYouHtml
        };
        setSelectedPublicPage(contentWithScripts);
        
        // ROBUSTNESS FIX: Calculate Thank You Slug if missing in DB (fallback for legacy data)
        // If thank_you_slug exists, use it. Otherwise try to construct it from page.slug. 
        // If both missing, it will be undefined and OrderPopup will handle via headline fallback.
        const tySlug = page.thank_you_slug || (page.slug ? `${page.slug}${getThankYouSuffix(page.content.language || 'Italiano')}` : undefined);
        setCurrentThankYouSlug(tySlug);
        
        setView('product_view');
        const param = page.slug ? `s=${page.slug}` : `p=${page.id}`;
        window.history.pushState({}, '', `?${param}`);
  }, []);

  // --- RENDER VIEWS ---

  if (view === 'product_view' && selectedPublicPage) {
      return (
        <div className="relative">
            <div className="fixed top-3 left-3 z-[100] md:left-3 left-auto right-3 md:right-auto">
                <button 
                    onClick={() => {
                        setView('home');
                        window.history.pushState({}, '', window.location.pathname);
                    }}
                    className="hidden md:flex bg-white/80 backdrop-blur-md text-slate-800 p-2 md:px-4 md:py-2 rounded-full shadow-sm border border-slate-200/50 hover:bg-white hover:shadow-md transition-all items-center gap-2 group"
                    title="Torna allo Shop"
                >
                    <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" /> 
                    <span className="hidden md:inline font-bold text-sm">Torna allo Shop</span>
                </button>
            </div>
            {session && (
              <div className="fixed top-3 right-3 z-[100]">
                 <button 
                    onClick={() => setView('admin')}
                    className="bg-emerald-600/90 backdrop-blur text-white p-2 md:px-4 md:py-2 rounded-full shadow-lg hover:bg-emerald-600 transition flex items-center gap-2 font-bold"
                    title="Dashboard Admin"
                >
                    <LayoutDashboard className="w-5 h-5" /> 
                    <span className="hidden md:inline">Dashboard Admin</span>
                </button>
              </div>
            )}
            <LandingPage 
                content={selectedPublicPage} 
                thankYouSlug={currentThankYouSlug}
                onRedirect={(data) => {
                    // Manual redirection handler to bypass pushState in blob/strict environments
                    // and support SEAMLESS SPA TRANSITION without page reload

                    // 1. UPDATE STATE FIRST (Ensure view changes even if URL fails)
                    setOrderData(data);
                    setView('thank_you_view');
                    window.scrollTo(0,0);

                    // 2. ATTEMPT URL UPDATE (Wrapped in try-catch for blob environments)
                    try {
                        const lang = selectedPublicPage?.language || 'Italiano';
                        const suffix = getThankYouSuffix(lang);
                        let targetSlug = currentThankYouSlug; 
                        if (!targetSlug && selectedPublicPage) {
                             const currentSlugParam = new URLSearchParams(window.location.search).get('s');
                             targetSlug = (currentSlugParam || formatSlug(selectedPublicPage.headline)) + suffix;
                        }

                        // Update URL silently
                        const nextUrl = new URL(window.location.href);
                        nextUrl.search = ''; 
                        if (targetSlug) nextUrl.searchParams.set('s', targetSlug.replace(/^\//, '')); 
                        
                        // Removed parameter appending as requested to keep URL clean
                        
                        window.history.pushState({}, '', nextUrl.toString());
                    } catch (e) {
                        console.warn("Navigation/Redirect failed (benign in preview):", e);
                    }
                }}
            />
        </div>
      );
  }

  // RENDER THANK YOU PAGE
  if (view === 'thank_you_view' && selectedPublicPage) {
      return (
          <div className="relative">
               {session && (
                  <div className="fixed top-3 right-3 z-[100]">
                     <button onClick={() => setView('admin')} className="bg-emerald-600 text-white p-2 rounded-full shadow"><LayoutDashboard className="w-4 h-4"/></button>
                  </div>
               )}
               <ThankYouPage content={selectedPublicPage} initialData={orderData} />
          </div>
      )
  }

  if (view === 'admin' && session) {
    return (
      <div className="min-h-screen bg-slate-900 text-slate-200 font-sans">
        <nav className="border-b border-slate-800 bg-slate-950 p-4 sticky top-0 z-40">
          <div className="container mx-auto flex justify-between items-center">
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xl">
                    <Sparkles className="w-6 h-6" />
                    <span>AffiliateAI Admin</span>
                </div>
                
                <div className="hidden md:flex gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                    <button 
                        onClick={() => setAdminSection('pages')}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition ${adminSection === 'pages' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    >
                        Generatore
                    </button>
                    <button 
                        onClick={() => setAdminSection('settings')}
                        className={`px-3 py-1.5 rounded text-xs font-bold transition ${adminSection === 'settings' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    >
                        Impostazioni Sito
                    </button>
                </div>
            </div>

            <div className="flex items-center gap-4">
              <button onClick={() => setView('home')} className="text-sm text-slate-400 hover:text-white mr-4">
                Vedi Sito Pubblico
              </button>
              <span className="text-xs bg-slate-800 px-2 py-1 rounded text-slate-500 hidden sm:block">{session.email}</span>
              <button 
                onClick={handleLogout}
                className="p-2 hover:bg-slate-800 rounded-lg transition text-slate-400 hover:text-white"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </nav>

        <main className="container mx-auto px-4 py-12">
            {adminSection === 'settings' ? (
                <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="bg-slate-800 p-3 rounded-xl">
                            <Settings className="w-8 h-8 text-emerald-400" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white">Impostazioni Globali Sito</h1>
                            <p className="text-slate-400">Personalizza il nome del sito e i testi del footer.</p>
                        </div>
                    </div>

                    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-8 shadow-2xl space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-slate-300 mb-2">Nome del Sito</label>
                            <input 
                                type="text" 
                                value={siteConfig.siteName}
                                onChange={(e) => setSiteConfig({...siteConfig, siteName: e.target.value})}
                                className="w-full bg-slate-900 border border-slate-600 rounded-xl p-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none text-lg font-bold"
                                placeholder="es. BESTOFFERS"
                            />
                            <p className="text-xs text-slate-500 mt-2">Appare nell'header e nel footer.</p>
                        </div>
                        
                        <div>
                            <label className="block text-sm font-bold text-slate-300 mb-2">Testo Footer</label>
                            <input 
                                type="text" 
                                value={siteConfig.footerText}
                                onChange={(e) => setSiteConfig({...siteConfig, footerText: e.target.value})}
                                className="w-full bg-slate-900 border border-slate-600 rounded-xl p-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                placeholder="es. © 2025 Tutti i diritti riservati."
                            />
                            <p className="text-xs text-slate-500 mt-2">Appare in fondo a tutte le pagine.</p>
                        </div>

                        <div className="pt-4 border-t border-slate-700 flex justify-end">
                            <button 
                                onClick={saveSiteSettings}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded-xl shadow-lg transition flex items-center gap-2"
                            >
                                <Save className="w-5 h-5" /> Salva Impostazioni
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5 xl:col-span-4 h-fit sticky top-24">
                        {!generatedContent ? (
                            <>
                                <div className="mb-6">
                                    <h1 className="text-2xl font-bold text-white mb-1">Crea Nuova Landing</h1>
                                    <p className="text-slate-400 text-sm">Compila i dati e genera la tua pagina.</p>
                                </div>

                                <div className="bg-slate-800 rounded-2xl p-6 shadow-2xl border border-slate-700 max-h-[calc(100vh-200px)] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-600">
                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-3">Step 1: Design</label>
                                            <div className="grid grid-cols-3 gap-2">
                                                {TEMPLATES.map((t) => (
                                                    <div 
                                                        key={t.id}
                                                        onClick={() => setSelectedTemplate(t.id)}
                                                        className={`cursor-pointer relative p-2 rounded-lg border-2 transition-all text-center ${selectedTemplate === t.id ? 'border-emerald-500 bg-slate-700' : 'border-slate-700 hover:bg-slate-750'}`}
                                                    >
                                                        <div className={`h-8 mb-1 rounded w-full ${t.color}`}></div>
                                                        <p className="text-[10px] font-bold text-white leading-tight">{t.name}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-6">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-3">Step 2: Dettagli</label>
                                            
                                            <div className="space-y-4">
                                                <div>
                                                <label className="block text-xs font-medium text-slate-400 mb-1">Nome Prodotto</label>
                                                <input 
                                                    type="text" 
                                                    value={product.name}
                                                    onChange={(e) => setProduct({...product, name: e.target.value})}
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                                    placeholder="es. Integratore FocusPro"
                                                />
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-xs font-medium text-slate-400 mb-1">Nicchia</label>
                                                        <input 
                                                        type="text" 
                                                        value={product.niche}
                                                        onChange={(e) => setProduct({...product, niche: e.target.value})}
                                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                                        placeholder="es. Salute"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs font-medium text-slate-400 mb-1">Target</label>
                                                        <input 
                                                        type="text" 
                                                        value={product.targetAudience}
                                                        onChange={(e) => setProduct({...product, targetAudience: e.target.value})}
                                                        className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                                        placeholder="es. Studenti"
                                                        />
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-medium text-slate-400 mb-1">Foto (Carica più immagini)</label>
                                                    <div className="flex flex-col gap-2">
                                                        <div 
                                                            className="w-full border border-dashed border-slate-600 hover:border-emerald-500 rounded-lg p-3 text-center cursor-pointer transition bg-slate-900/50 flex flex-col items-center justify-center gap-1 group"
                                                            onClick={() => fileInputRef.current?.click()}
                                                        >
                                                            <Images className="w-5 h-5 text-slate-500 group-hover:text-emerald-400" />
                                                            <span className="text-[10px] text-slate-400">Carica Foto Prodotto</span>
                                                            <input type="file" ref={fileInputRef} className="hidden" multiple accept="image/*" onChange={handleImageUpload} />
                                                        </div>
                                                        
                                                        {product.images && product.images.length > 0 && (
                                                            <div className="grid grid-cols-4 gap-2 mt-2">
                                                                {product.images.map((img, idx) => (
                                                                    <div key={idx} className="relative aspect-square rounded border border-slate-600 overflow-hidden group">
                                                                        <img src={img} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                                                                        <button 
                                                                            onClick={(e) => { e.stopPropagation(); removeImage(idx); }} 
                                                                            className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition text-white"
                                                                        >
                                                                            <X className="w-4 h-4" />
                                                                        </button>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                    
                                                    {product.images && product.images.length > 0 && (
                                                        <div className="bg-slate-900 p-2 rounded-lg border border-slate-700 mt-2 space-y-2">
                                                            <div className="flex items-center justify-between">
                                                                <span className="text-[10px] text-slate-400">Genera altre varianti AI?</span>
                                                                <div className="flex items-center gap-2">
                                                                    <span className="text-xs font-bold text-emerald-400">{imageGenerationCount}</span>
                                                                    <input 
                                                                        type="range" 
                                                                        min="0" 
                                                                        max="5" 
                                                                        value={imageGenerationCount} 
                                                                        onChange={(e) => setImageGenerationCount(parseInt(e.target.value))}
                                                                        className="w-20 accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                                                    />
                                                                </div>
                                                            </div>
                                                            
                                                            <div className="flex items-center gap-3 pt-1 border-t border-slate-800">
                                                                <label className="flex items-center gap-1.5 cursor-pointer">
                                                                    <input type="checkbox" checked={genTechImages} onChange={(e) => setGenTechImages(e.target.checked)} className="w-3 h-3 accent-emerald-500 rounded"/>
                                                                    <span className="text-[10px] text-slate-300">Tecniche/Esploso</span>
                                                                </label>
                                                                <label className="flex items-center gap-1.5 cursor-pointer">
                                                                    <input type="checkbox" checked={genBeforeAfter} onChange={(e) => setGenBeforeAfter(e.target.checked)} className="w-3 h-3 accent-emerald-500 rounded"/>
                                                                    <span className="text-[10px] text-slate-300">Prima/Dopo</span>
                                                                </label>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div>
                                                <label className="block text-xs font-medium text-slate-400 mb-1">Descrizione</label>
                                                <textarea 
                                                    value={product.description}
                                                    onChange={(e) => setProduct({...product, description: e.target.value})}
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none h-24"
                                                    placeholder="Punti di forza..."
                                                />
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-xs font-medium text-slate-400 mb-1">Tono</label>
                                                        <select 
                                                            value={product.tone}
                                                            onChange={(e) => setProduct({...product, tone: e.target.value as PageTone})}
                                                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                                        >
                                                            {Object.values(PageTone).map((t) => (
                                                            <option key={t} value={t}>{t}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    
                                                    <div>
                                                        <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1"><Globe className="w-3 h-3"/> Lingua Landing</label>
                                                        <select 
                                                            value={product.language}
                                                            onChange={(e) => setProduct({...product, language: e.target.value})}
                                                            className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                                        >
                                                            {SUPPORTED_LANGUAGES.map((l) => (
                                                                <option key={l.code} value={l.code}>{l.label}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="block text-xs font-medium text-slate-400 mb-1">Numero Paragrafi/Features</label>
                                                    <div className="flex items-center gap-2 h-10 bg-slate-900 border border-slate-700 rounded-lg px-2">
                                                        <input 
                                                            type="range" 
                                                            min="1" 
                                                            max="6" 
                                                            value={product.featureCount || 3} 
                                                            onChange={(e) => setProduct({...product, featureCount: parseInt(e.target.value)})}
                                                            className="flex-1 accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                                        />
                                                        <span className="text-xs font-bold text-white w-5 text-center">{product.featureCount || 3}</span>
                                                    </div>
                                                </div>
                                                
                                                <div>
                                                    <label className="block text-xs font-medium text-slate-400 mb-1">Num. Recensioni</label>
                                                    <div className="flex items-center gap-2 h-10 bg-slate-900 border border-slate-700 rounded-lg px-2">
                                                        <input 
                                                            type="range" 
                                                            min="1" 
                                                            max="20" 
                                                            value={reviewCount} 
                                                            onChange={(e) => setReviewCount(parseInt(e.target.value))}
                                                            className="flex-1 accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
                                                        />
                                                        <span className="text-xs font-bold text-white w-5 text-center">{reviewCount}</span>
                                                    </div>
                                                </div>

                                                <button 
                                                onClick={handleGenerate}
                                                disabled={isGenerating}
                                                className="w-full py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold rounded-lg shadow-lg hover:shadow-emerald-500/20 transform hover:-translate-y-0.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
                                                >
                                                {isGenerating ? (
                                                    <><Loader2 className="w-4 h-4 animate-spin" /> Generando...</>
                                                ) : (
                                                    <><Sparkles className="w-4 h-4" /> Genera Anteprima</>
                                                )}
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="animate-in fade-in slide-in-from-left-4 duration-300">
                                <div className="flex items-center gap-2 mb-6">
                                    <button onClick={handleDiscard} className="p-2 hover:bg-slate-800 rounded-full transition">
                                        <ArrowLeft className="w-5 h-5 text-slate-400" />
                                    </button>
                                    <div>
                                        <h1 className="text-2xl font-bold text-white mb-0.5">Modifica Contenuti</h1>
                                        <p className="text-slate-400 text-xs">{editingPageId ? "Modifica pagina esistente" : "Rifinisci prima di pubblicare"}</p>
                                    </div>
                                </div>

                                <div className="bg-slate-800 rounded-2xl p-6 shadow-2xl border border-slate-700 max-h-[calc(100vh-140px)] overflow-y-auto scrollbar-thin scrollbar-thumb-emerald-600">
                                    <div className="space-y-8">
                                        <div className="border-b border-slate-700 pb-4">
                                            <div className="flex items-center gap-2 mb-3">
                                                <LinkIcon className="w-4 h-4 text-emerald-400" />
                                                <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide">URL & Link</label>
                                            </div>
                                            <div className="space-y-3">
                                                <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                                                    <label className="block text-[10px] font-medium text-slate-400 mb-1">Landing Page Slug</label>
                                                    <div className="flex items-center">
                                                        <span className="text-xs text-slate-500 bg-slate-800 px-2 py-2 rounded-l border-y border-l border-slate-700">/s/</span>
                                                        <input 
                                                            type="text" 
                                                            value={slug} 
                                                            onChange={(e) => setSlug(formatSlug(e.target.value))}
                                                            className="w-full bg-slate-900 border border-slate-700 rounded-r p-2 text-sm text-white focus:border-emerald-500 outline-none font-mono"
                                                            placeholder="nome-prodotto"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">1. Design</label>
                                            <div className="grid grid-cols-3 gap-2 mb-4">
                                                {TEMPLATES.map((t) => (
                                                    <div 
                                                        key={t.id}
                                                        onClick={() => setSelectedTemplate(t.id)}
                                                        className={`cursor-pointer p-1.5 rounded border-2 transition-all text-center ${selectedTemplate === t.id ? 'border-emerald-500 bg-slate-700' : 'border-slate-700 hover:bg-slate-750'}`}
                                                    >
                                                        <p className="text-[9px] font-bold text-white truncate">{t.name}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">2. Prezzo & Offerta</label>
                                            <div className="space-y-3">
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="text-[10px] text-slate-400">Prezzo</label>
                                                        <input type="text" value={generatedContent.price} onChange={(e) => updateContentField('price', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                    </div>
                                                    <div>
                                                        <label className="text-[10px] text-slate-400">Prezzo Originale</label>
                                                        <input type="text" value={generatedContent.originalPrice} onChange={(e) => updateContentField('originalPrice', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                    </div>
                                                </div>
                                                
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="text-[10px] text-slate-400">Valuta</label>
                                                        <select value={generatedContent.currency} onChange={(e) => updateContentField('currency', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white">
                                                            {SUPPORTED_CURRENCIES.map(c => <option key={c.symbol} value={c.symbol}>{c.label}</option>)}
                                                        </select>
                                                    </div>
                                                    <div>
                                                         <label className="text-[10px] text-slate-400">Costo Spedizione</label>
                                                         <input type="text" value={generatedContent.shippingCost} onChange={(e) => updateContentField('shippingCost', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                    </div>
                                                </div>
                                                
                                                <div className="flex items-center gap-2">
                                                    <input type="checkbox" checked={generatedContent.enableShippingCost || false} onChange={(e) => updateContentField('enableShippingCost', e.target.checked)} className="w-4 h-4 accent-emerald-500"/>
                                                    <span className="text-xs text-slate-300">Mostra Costo Spedizione nel carrello</span>
                                                </div>

                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="text-[10px] text-slate-400">Quantità Stock</label>
                                                        <input type="number" value={generatedContent.stockConfig?.quantity || 13} onChange={(e) => updateStockConfig('quantity', parseInt(e.target.value))} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                    </div>
                                                    <div className="flex items-end pb-2">
                                                        <label className="flex items-center gap-2 cursor-pointer">
                                                            <input type="checkbox" checked={generatedContent.stockConfig?.enabled || false} onChange={(e) => updateStockConfig('enabled', e.target.checked)} className="w-4 h-4 accent-emerald-500 rounded"/>
                                                            <span className="text-xs text-slate-300">Mostra Scarsità</span>
                                                        </label>
                                                    </div>
                                                </div>
                                                {generatedContent.stockConfig?.enabled && (
                                                    <div className="mt-2 animate-in fade-in slide-in-from-top-1">
                                                        <label className="text-[10px] text-slate-400">Testo Personalizzato (Usa <strong>{'{x}'}</strong> per il numero)</label>
                                                        <input 
                                                            type="text" 
                                                            placeholder="Es: Affrettati! Solo {x} pezzi rimasti!"
                                                            value={generatedContent.stockConfig?.textOverride || ''} 
                                                            onChange={(e) => updateStockConfig('textOverride', e.target.value)} 
                                                            className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white placeholder-slate-600"
                                                        />
                                                    </div>
                                                )}

                                                <div className="bg-slate-900 p-3 rounded-lg">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <label className="text-xs font-bold text-slate-300">Notifiche Social Proof</label>
                                                        <input type="checkbox" checked={generatedContent.socialProofConfig?.enabled !== false} onChange={(e) => updateSocialProofConfig('enabled', e.target.checked)} className="w-4 h-4 accent-emerald-500 rounded"/>
                                                    </div>
                                                    {generatedContent.socialProofConfig?.enabled !== false && (
                                                        <div className="grid grid-cols-2 gap-2">
                                                            <div>
                                                                <label className="text-[10px] text-slate-500">Intervallo (sec)</label>
                                                                <input type="number" value={generatedContent.socialProofConfig?.intervalSeconds || 10} onChange={(e) => updateSocialProofConfig('intervalSeconds', parseInt(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                            </div>
                                                            <div>
                                                                <label className="text-[10px] text-slate-500">Max Mostre</label>
                                                                <input type="number" value={generatedContent.socialProofConfig?.maxShows || 4} onChange={(e) => updateSocialProofConfig('maxShows', parseInt(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">3. Contenuti</label>
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="text-[10px] text-slate-400">Headline (H1)</label>
                                                    <textarea value={generatedContent.headline} onChange={(e) => updateContentField('headline', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white h-16"/>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] text-slate-400">Subheadline (H2)</label>
                                                    <textarea value={generatedContent.subheadline} onChange={(e) => updateContentField('subheadline', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white h-12"/>
                                                </div>
                                                
                                                <div>
                                                    <label className="text-[10px] text-slate-400 mb-1 block">Benefici (Lista puntata)</label>
                                                    {generatedContent.benefits.map((b, i) => (
                                                        <input key={i} type="text" value={b} onChange={(e) => updateBenefit(i, e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white mb-1"/>
                                                    ))}
                                                </div>

                                                <div className="mt-4">
                                                    <label className="text-xs font-bold text-slate-300 mb-2 block">Features / Paragrafi</label>
                                                    {generatedContent.features.map((f, i) => (
                                                        <div key={i} className="bg-slate-900 p-3 rounded-lg border border-slate-700 mb-2">
                                                            <div className="flex justify-between mb-1"><span className="text-[10px] text-emerald-500 font-bold">Feature {i+1}</span></div>
                                                            <input type="text" value={f.title} onChange={(e) => updateFeature(i, 'title', e.target.value)} className="w-full bg-slate-800 border-none rounded p-1 text-sm text-white mb-1 font-bold placeholder-slate-600" placeholder="Titolo"/>
                                                            <textarea value={f.description} onChange={(e) => updateFeature(i, 'description', e.target.value)} className="w-full bg-slate-800 border-none rounded p-1 text-xs text-slate-300 h-16 placeholder-slate-600" placeholder="Descrizione"/>
                                                            
                                                            <div className="mt-2">
                                                                <label className="text-[10px] text-slate-400 mb-1 block">Seleziona Immagine</label>
                                                                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                                                    <div 
                                                                        onClick={() => updateFeature(i, 'image', undefined)}
                                                                        className={`w-10 h-10 flex-shrink-0 border cursor-pointer flex items-center justify-center bg-slate-800 rounded ${!f.image ? 'border-emerald-500' : 'border-slate-600'}`}
                                                                        title="Nessuna immagine specifica (usa automatica)"
                                                                    >
                                                                        <span className="text-[8px] text-slate-400">Auto</span>
                                                                    </div>
                                                                    {(generatedContent.generatedImages || []).map((img, imgIdx) => (
                                                                        <img 
                                                                            key={imgIdx} 
                                                                            src={img} 
                                                                            onClick={() => updateFeature(i, 'image', img)}
                                                                            className={`w-10 h-10 object-cover rounded cursor-pointer border-2 flex-shrink-0 ${f.image === img ? 'border-emerald-500 ring-1 ring-emerald-500' : 'border-transparent opacity-60 hover:opacity-100'}`}
                                                                            alt={`Option ${imgIdx}`}
                                                                        />
                                                                    ))}
                                                                </div>
                                                            </div>

                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">4. Immagini</label>
                                            <div className="grid grid-cols-3 gap-2 mb-2">
                                                {(generatedContent.generatedImages || []).map((img, idx) => (
                                                    <div key={idx} className="relative group aspect-square rounded overflow-hidden border border-slate-600">
                                                        <img src={img} className="w-full h-full object-cover"/>
                                                        <button onClick={() => removeGalleryImage(img)} className="absolute top-1 right-1 bg-red-500 p-1 rounded-full opacity-0 group-hover:opacity-100 transition"><X className="w-3 h-3 text-white"/></button>
                                                        {generatedContent.heroImageBase64 === img && <div className="absolute bottom-0 left-0 right-0 bg-emerald-500 text-[8px] text-white text-center font-bold">HERO</div>}
                                                        {generatedContent.heroImageBase64 !== img && (
                                                            <button onClick={() => updateContentField('heroImageBase64', img)} className="absolute bottom-1 left-1 bg-slate-800/80 text-[8px] text-white px-1 rounded opacity-0 group-hover:opacity-100">Set Hero</button>
                                                        )}
                                                    </div>
                                                ))}
                                                <div onClick={() => galleryInputRef.current?.click()} className="aspect-square rounded border border-dashed border-slate-600 flex flex-col items-center justify-center cursor-pointer hover:bg-slate-700 hover:border-emerald-500 transition text-slate-500 hover:text-emerald-400">
                                                    <Plus className="w-6 h-6"/>
                                                    <span className="text-[8px]">Add</span>
                                                </div>
                                                <input type="file" ref={galleryInputRef} className="hidden" multiple accept="image/*" onChange={handleGalleryUpload} />
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <div className="flex justify-between items-center mb-2">
                                                <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide">5. Recensioni</label>
                                                <button onClick={addTestimonial} className="text-[10px] bg-slate-700 px-2 py-1 rounded hover:bg-slate-600 text-white">+ Aggiungi</button>
                                            </div>
                                            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                                                {(generatedContent.testimonials || []).map((t, i) => (
                                                    <div key={i} className="bg-slate-900 p-2 rounded border border-slate-700 relative group">
                                                        <button onClick={() => removeTestimonial(i)} className="absolute top-2 right-2 text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100"><X className="w-3 h-3"/></button>
                                                        <input type="text" value={t.name} onChange={(e) => updateTestimonial(i, 'name', e.target.value)} className="bg-transparent border-b border-slate-800 w-full text-xs font-bold text-white mb-1 focus:border-emerald-500 outline-none"/>
                                                        <textarea value={t.text} onChange={(e) => updateTestimonial(i, 'text', e.target.value)} className="w-full bg-slate-800 text-[10px] text-slate-300 rounded p-1 h-12 border-none resize-none"/>
                                                    </div>
                                                ))}
                                            </div>
                                            <button 
                                                onClick={handleGenerateMoreReviews} 
                                                disabled={isGeneratingReviews}
                                                className="w-full mt-2 py-1.5 bg-slate-800 text-xs text-emerald-400 border border-emerald-500/30 rounded hover:bg-slate-700 flex items-center justify-center gap-1"
                                            >
                                                {isGeneratingReviews ? <Loader2 className="w-3 h-3 animate-spin"/> : <Sparkles className="w-3 h-3"/>} Genera Altre con AI
                                            </button>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">6. Form & CTA</label>
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="text-[10px] text-slate-400 flex items-center gap-1"><LinkIcon className="w-3 h-3"/> Webhook URL (Make/Zapier)</label>
                                                    <input type="text" value={generatedContent.webhookUrl || ''} onChange={(e) => updateContentField('webhookUrl', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white font-mono placeholder-slate-600" placeholder="https://..."/>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] text-slate-400">Testo Bottone (CTA)</label>
                                                    <input type="text" value={generatedContent.ctaText} onChange={(e) => updateContentField('ctaText', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] text-slate-400">Sottotitolo Bottone</label>
                                                    <input type="text" value={generatedContent.ctaSubtext} onChange={(e) => updateContentField('ctaSubtext', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] text-slate-400">Top Bar Text</label>
                                                    <input type="text" value={generatedContent.announcementBarText} onChange={(e) => updateContentField('announcementBarText', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white"/>
                                                </div>
                                                <div className="mt-2">
                                                    <label className="text-[10px] text-slate-400 mb-1 block">Campi Modulo</label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {(generatedContent.formConfiguration || []).map((f, i) => (
                                                            <label key={f.id} className={`flex items-center justify-between p-2 rounded border ${f.enabled ? 'bg-emerald-900/20 border-emerald-500/50' : 'bg-slate-900 border-slate-700'} cursor-pointer`}>
                                                                <span className="text-[10px] text-slate-300">{f.label}</span>
                                                                <input type="checkbox" checked={f.enabled} onChange={(e) => updateFormConfig(i, 'enabled', e.target.checked)} className="w-3 h-3 accent-emerald-500"/>
                                                            </label>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">7. Stili & UI</label>
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="text-[10px] text-slate-400 block mb-1">Colori Bottone</label>
                                                    <div className="flex flex-wrap gap-2">
                                                        {BUTTON_GRADIENTS.map((btn, i) => (
                                                            <button 
                                                                key={i} 
                                                                onClick={() => updateContentField('buttonColor', btn.class)}
                                                                className={`w-6 h-6 rounded-full border-2 ${btn.class.split(' ')[0]} ${generatedContent.buttonColor === btn.class ? 'border-white shadow-lg scale-110' : 'border-transparent opacity-70'}`} 
                                                                title={btn.label}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div>
                                                        <label className="text-[10px] text-slate-400">Font Family</label>
                                                        <select value={generatedContent.typography?.fontFamily} onChange={(e) => updateTypography('fontFamily', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white">
                                                            <option value="sans">Sans Serif</option>
                                                            <option value="serif">Serif</option>
                                                            <option value="mono">Mono</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-700">
                                                    <label className="text-[10px] font-bold text-emerald-400 mb-2 block flex items-center gap-1"><Type className="w-3 h-3" /> Dimensioni Personalizzate (PX)</label>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <div>
                                                            <label className="text-[9px] text-slate-500 block">Titolo (H1)</label>
                                                            <input type="number" placeholder="es. 48" value={generatedContent.customTypography?.h1 || ''} onChange={(e) => updateCustomTypography('h1', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                        </div>
                                                        <div>
                                                            <label className="text-[9px] text-slate-500 block">Sottotitolo (H2)</label>
                                                            <input type="number" placeholder="es. 32" value={generatedContent.customTypography?.h2 || ''} onChange={(e) => updateCustomTypography('h2', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                        </div>
                                                        <div>
                                                            <label className="text-[9px] text-slate-500 block">Features (H3)</label>
                                                            <input type="number" placeholder="es. 24" value={generatedContent.customTypography?.h3 || ''} onChange={(e) => updateCustomTypography('h3', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                        </div>
                                                        <div>
                                                            <label className="text-[9px] text-slate-500 block">Corpo Testo</label>
                                                            <input type="number" placeholder="es. 16" value={generatedContent.customTypography?.body || ''} onChange={(e) => updateCustomTypography('body', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                        </div>
                                                        <div>
                                                            <label className="text-[9px] text-slate-500 block">Testi Piccoli</label>
                                                            <input type="number" placeholder="es. 12" value={generatedContent.customTypography?.small || ''} onChange={(e) => updateCustomTypography('small', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                        </div>
                                                        <div>
                                                            <label className="text-[9px] text-slate-500 block">Bottone (CTA)</label>
                                                            <input type="number" placeholder="es. 18" value={generatedContent.customTypography?.cta || ''} onChange={(e) => updateCustomTypography('cta', e.target.value)} className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-xs text-white"/>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] text-slate-400 mb-1 block">Traduzioni UI (Labels)</label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {['orderReceived', 'offer', 'reviews', 'certified', 'cod', 'shippingInfo'].map(key => (
                                                            <div key={key}>
                                                                <input 
                                                                    type="text" 
                                                                    placeholder={key}
                                                                    value={(generatedContent.uiTranslation as any)?.[key] || ''} 
                                                                    onChange={(e) => updateUiTranslation(key as keyof UiTranslation, e.target.value)} 
                                                                    className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-[10px] text-slate-300"
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="border-t border-slate-700 pt-4">
                                            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide mb-2">8. Script Personalizzati & Link</label>
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="text-[10px] text-blue-400 block mb-1 flex items-center gap-1">
                                                        <Code className="w-3 h-3"/> Script Landing Page (Head/Body)
                                                    </label>
                                                    <textarea 
                                                        value={generatedContent.customHeadHtml || ''} 
                                                        onChange={(e) => updateContentField('customHeadHtml', e.target.value)} 
                                                        className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-[10px] text-slate-300 font-mono h-24 placeholder-slate-600" 
                                                        placeholder="<script>...Pixel Code...</script>"
                                                    />
                                                    <p className="text-[9px] text-slate-500 mt-1">Inserisci qui i tuoi pixel (Facebook, TikTok, GTM) per la pagina principale.</p>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] text-blue-400 block mb-1 flex items-center gap-1">
                                                        <Code className="w-3 h-3"/> HTML Personalizzato Landing Page (Body)
                                                    </label>
                                                    <textarea 
                                                        value={generatedContent.extraLandingHtml || ''} 
                                                        onChange={(e) => updateContentField('extraLandingHtml', e.target.value)} 
                                                        className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-[10px] text-slate-300 font-mono h-24 placeholder-slate-600" 
                                                        placeholder="<div>...Extra Content...</div>"
                                                    />
                                                    <p className="text-[9px] text-slate-500 mt-1">Questo HTML verrà inserito in fondo alla pagina principale.</p>
                                                </div>
                                                
                                                <div>
                                                    <label className="text-[10px] text-green-400 block mb-1 flex items-center gap-1">
                                                        <Code className="w-3 h-3"/> Script Thank You Page (Head/Body)
                                                    </label>
                                                    <textarea 
                                                        value={generatedContent.customThankYouHtml || ''} 
                                                        onChange={(e) => updateContentField('customThankYouHtml', e.target.value)} 
                                                        className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-[10px] text-slate-300 font-mono h-24 placeholder-slate-600" 
                                                        placeholder="<script>...Purchase Event...</script>"
                                                    />
                                                    <p className="text-[9px] text-slate-500 mt-1">Inserisci qui i pixel di conversione (Purchase) per la pagina di ringraziamento.</p>
                                                </div>

                                                <div>
                                                    <label className="text-[10px] text-green-400 block mb-1 flex items-center gap-1">
                                                        <Code className="w-3 h-3"/> HTML Personalizzato Thank You Page (Body)
                                                    </label>
                                                    <textarea 
                                                        value={generatedContent.extraThankYouHtml || ''} 
                                                        onChange={(e) => updateContentField('extraThankYouHtml', e.target.value)} 
                                                        className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-[10px] text-slate-300 font-mono h-24 placeholder-slate-600" 
                                                        placeholder="<div>...Extra Content...</div>"
                                                    />
                                                    <p className="text-[9px] text-slate-500 mt-1">Questo HTML verrà inserito in fondo alla pagina di ringraziamento.</p>
                                                </div>

                                                <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                                                    <label className="block text-[10px] font-medium text-purple-400 mb-1 flex items-center gap-1"><LinkIcon className="w-3 h-3"/> Slug Thank You Page Personalizzato</label>
                                                    <div className="flex items-center mb-2">
                                                        <span className="text-xs text-slate-500 bg-slate-800 px-2 py-2 rounded-l border-y border-l border-slate-700">/s/</span>
                                                        <input 
                                                            type="text" 
                                                            value={tySlug} 
                                                            onChange={(e) => setTySlug(formatSlug(e.target.value))}
                                                            className="w-full bg-slate-900 border border-slate-700 rounded-r p-2 text-sm text-white focus:border-emerald-500 outline-none font-mono"
                                                            placeholder="nome-prodotto-grazie"
                                                        />
                                                    </div>
                                                    
                                                    <label className="text-[10px] text-purple-400 block mb-1 flex items-center gap-1 border-t border-slate-700 pt-2 mt-2">
                                                        <LinkIcon className="w-3 h-3"/> Redirect URL Esterno (Opzionale)
                                                    </label>
                                                    <input 
                                                        type="text" 
                                                        value={generatedContent.customThankYouUrl || ''} 
                                                        onChange={(e) => updateContentField('customThankYouUrl', e.target.value)} 
                                                        className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-white font-mono placeholder-slate-600" 
                                                        placeholder="https://example.com/custom-thank-you"
                                                    />
                                                    <p className="text-[9px] text-slate-500 mt-1">Se inserito, reindirizza qui invece della Thank You Page generata.</p>
                                                </div>
                                            </div>
                                        </div>
                                        
                                        <div className="flex justify-end pt-4">
                                             <button onClick={handleSaveToDb} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center gap-2">
                                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4" />} Salva
                                             </button>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        )}

                    </div>

                    <div className="lg:col-span-7 xl:col-span-8">
                        {generatedContent ? (
                            <div className="h-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="flex items-center justify-between mb-4 bg-slate-800 p-4 rounded-xl border border-slate-700">
                                    <div className="flex items-center gap-3">
                                        <div className="bg-emerald-500/20 p-2 rounded-lg text-emerald-400">
                                            <MonitorPlay className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h2 className="font-bold text-white">Anteprima Live</h2>
                                            <p className="text-xs text-slate-400">
                                                {editingPageId ? "Modifica in corso..." : "Ecco come apparirà il tuo sito."}
                                            </p>
                                        </div>
                                    </div>
                                    
                                    <div className="hidden md:flex items-center">
                                         <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700 mr-2">
                                            <button 
                                                onClick={() => setPreviewMode('landing')} 
                                                className={`px-3 py-1.5 rounded text-xs font-bold transition ${previewMode === 'landing' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                                            >
                                                Landing
                                            </button>
                                            <button 
                                                onClick={() => setPreviewMode('thankyou')} 
                                                className={`px-3 py-1.5 rounded text-xs font-bold transition ${previewMode === 'thankyou' ? 'bg-slate-700 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                                            >
                                                Thank You
                                            </button>
                                        </div>

                                        <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-700">
                                            <button onClick={() => setPreviewDevice('mobile')} className={`p-2 rounded transition ${previewDevice === 'mobile' ? 'bg-slate-700 text-emerald-400' : 'text-slate-500 hover:text-white'}`}><Smartphone className="w-4 h-4" /></button>
                                            <button onClick={() => setPreviewDevice('tablet')} className={`p-2 rounded transition ${previewDevice === 'tablet' ? 'bg-slate-700 text-emerald-400' : 'text-slate-500 hover:text-white'}`}><Tablet className="w-4 h-4" /></button>
                                            <button onClick={() => setPreviewDevice('desktop')} className={`p-2 rounded transition ${previewDevice === 'desktop' ? 'bg-slate-700 text-emerald-400' : 'text-slate-500 hover:text-white'}`}><Monitor className="w-4 h-4" /></button>
                                        </div>
                                    </div>

                                    <div className="flex gap-3">
                                        <button onClick={handleDiscard} className="px-4 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition text-sm font-medium flex items-center gap-2"><RefreshCcw className="w-4 h-4" /> Scarta</button>
                                        <button onClick={handleSaveToDb} disabled={isSaving} className="px-6 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-lg transition text-sm font-bold flex items-center gap-2">{isSaving ? <Loader2 className="w-4 h-4 animate-spin"/> : <Save className="w-4 h-4" />} {editingPageId ? "Salva Modifiche" : "Pubblica Ora"}</button>
                                    </div>
                                </div>

                                <div className="flex-grow bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl relative min-h-[600px] flex items-center justify-center overflow-hidden p-4">
                                    <div className={`bg-white h-full flex flex-col shadow-2xl overflow-hidden transition-all duration-500 ease-in-out relative ${previewDevice === 'mobile' ? 'w-[375px] rounded-[30px] border-[8px] border-slate-800' : ''} ${previewDevice === 'tablet' ? 'w-[768px] rounded-[20px] border-[8px] border-slate-800' : ''} ${previewDevice === 'desktop' ? 'w-full rounded-xl border-0' : ''}`}>
                                        <div className={`bg-slate-100 py-2 px-4 flex items-center gap-2 border-b border-slate-200 flex-shrink-0 ${previewDevice !== 'desktop' ? 'bg-slate-900 text-slate-500' : ''}`}>
                                            <div className="flex gap-1.5"><div className="w-2.5 h-2.5 rounded-full bg-red-500"></div><div className="w-2.5 h-2.5 rounded-full bg-yellow-500"></div><div className="w-2.5 h-2.5 rounded-full bg-green-500"></div></div>
                                            <div className={`bg-white flex-1 mx-4 rounded h-5 text-[10px] flex items-center px-2 text-slate-400 ${previewDevice !== 'desktop' ? 'bg-slate-800 border-none text-slate-600' : 'border border-slate-200'}`}>
                                                {previewMode === 'landing' 
                                                    ? `https://${siteConfig.siteName.toLowerCase().replace(/\s/g,'')}.com/${slug ? `s/${slug}` : `p/${product.name.toLowerCase().replace(/\s/g,'-')}`}`
                                                    : `https://${siteConfig.siteName.toLowerCase().replace(/\s/g,'')}.com/${tySlug ? `s/${tySlug}` : `s/${product.name.toLowerCase().replace(/\s/g,'-')}-thanks`}`
                                                }
                                            </div>
                                        </div>
                                        <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-slate-50 bg-white w-full">
                                            {previewMode === 'landing' ? (
                                                <LandingPage 
                                                    content={{...generatedContent, templateId: selectedTemplate}} 
                                                    thankYouSlug={tySlug}
                                                    onRedirect={(data) => {
                                                        // Update preview mode state
                                                        setPreviewMode('thankyou');
                                                        // If data exists (which it does from OrderPopup), we could theoretically use it here for preview accuracy,
                                                        // but preview mode relies on generatedContent state mostly.
                                                    }}
                                                />
                                            ) : (
                                                <ThankYouPage content={generatedContent} />
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="h-full">
                                <div className="flex items-center justify-between mb-6">
                                    <h2 className="text-xl font-bold text-white">Le tue Landing Pages</h2>
                                    <span className="bg-slate-800 px-3 py-1 rounded-full text-xs text-emerald-400 font-mono border border-emerald-500/20">{publicPages.length} attive</span>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {publicPages.length === 0 ? (
                                        <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-800 rounded-2xl">
                                            <Sparkles className="w-12 h-12 text-slate-700 mx-auto mb-4" />
                                            <p className="text-slate-500 text-lg">Nessuna pagina creata.</p>
                                            <p className="text-slate-600 text-sm">Usa il pannello a sinistra per iniziare.</p>
                                        </div>
                                    ) : (
                                        publicPages.map((page) => (
                                            <PageCard key={page.id} page={page} onView={handleViewPage} onEdit={handleEditPage} onDuplicate={setDuplicationTarget} onDelete={handleDeletePage} />
                                        ))
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </main>

        {/* DUPLICATION MODAL */}
        {duplicationTarget && (
            <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div className="bg-slate-900 p-6 rounded-2xl w-full max-w-md border border-slate-700 shadow-2xl animate-in fade-in zoom-in duration-200">
                    <h3 className="text-lg font-bold text-white mb-4">Duplica & Traduci</h3>
                    <p className="text-slate-400 text-sm mb-6">Stai duplicando <strong>{duplicationTarget.product_name}</strong>. Scegli la nuova lingua target.</p>
                    <div className="mb-6">
                        <label className="block text-xs font-medium text-slate-400 mb-1 flex items-center gap-1"><Globe className="w-3 h-3"/> Nuova Lingua</label>
                        <select value={duplicationLang} onChange={(e) => setDuplicationLang(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-sm text-white focus:ring-2 focus:ring-emerald-500 outline-none">
                            {SUPPORTED_LANGUAGES.map((l) => (<option key={l.code} value={l.code}>{l.label}</option>))}
                        </select>
                    </div>
                    <div className="flex gap-3">
                        <button onClick={() => setDuplicationTarget(null)} className="flex-1 py-3 bg-slate-800 text-slate-300 font-bold rounded-lg hover:bg-slate-700 transition">Annulla</button>
                        <button onClick={handleDuplicateAndTranslate} disabled={isDuplicating} className="flex-1 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold rounded-lg shadow-lg hover:shadow-purple-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50">{isDuplicating ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4" />} Traduci Ora</button>
                    </div>
                </div>
            </div>
        )}
      </div>
    );
  }

  // DEFAULT VIEW: HOME (LOGIN/PUBLIC)
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
       <nav className="bg-white border-b border-slate-200 p-4 sticky top-0 z-40">
           <div className="container mx-auto flex justify-between items-center">
               <div className="flex items-center gap-2 font-bold text-xl cursor-pointer select-none" onClick={handleStealthClick}>
                   <Sparkles className="w-6 h-6 text-emerald-600" />
                   <span>{siteConfig.siteName}</span>
               </div>
               {!session && (
                   <button 
                       onClick={() => setIsLoginOpen(true)} 
                       className="text-sm font-bold text-slate-600 hover:text-emerald-600 transition flex items-center gap-2"
                   >
                       <LogIn className="w-4 h-4"/> Login
                   </button>
               )}
               {session && (
                    <button 
                       onClick={() => setView('admin')} 
                       className="text-sm font-bold text-white bg-slate-900 px-4 py-2 rounded-lg hover:bg-slate-800 transition flex items-center gap-2"
                   >
                       <LayoutDashboard className="w-4 h-4"/> Dashboard
                   </button>
               )}
           </div>
       </nav>

       <div className="container mx-auto px-4 py-12">
            <div className="text-center mb-12">
                <h1 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 tracking-tight">Le Migliori Offerte del Momento</h1>
                <p className="text-xl text-slate-500 max-w-2xl mx-auto">Scopri i prodotti più richiesti, verificati e disponibili con pagamento alla consegna.</p>
            </div>

            {isLoadingPages ? (
                 <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-emerald-500" /></div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                     {publicPages.map((page) => (
                          <PageCard key={page.id} page={page} onView={handleViewPage} />
                     ))}
                     {publicPages.length === 0 && (
                         <div className="col-span-full text-center py-20 text-slate-400">
                             Nessuna offerta attiva al momento. Torna a trovarci presto!
                         </div>
                     )}
                </div>
            )}
       </div>

       <footer className="bg-slate-900 text-slate-400 py-12 mt-12">
            <div className="container mx-auto px-4 text-center">
                <p>{siteConfig.footerText}</p>
            </div>
       </footer>

       {/* LOGIN MODAL */}
       {isLoginOpen && (
           <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
               <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm animate-in zoom-in fade-in duration-300 relative">
                   <button onClick={() => setIsLoginOpen(false)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"><X className="w-5 h-5"/></button>
                   <div className="text-center mb-6">
                       <h2 className="text-2xl font-bold text-slate-900">{isRegistering ? 'Registrati' : 'Admin Login'}</h2>
                       <p className="text-slate-500 text-sm">Accesso riservato agli amministratori.</p>
                   </div>
                   
                   {authError && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">{authError}</div>}
                   {authSuccess && <div className="bg-green-50 text-green-600 p-3 rounded-lg text-sm mb-4">{authSuccess}</div>}

                   <form onSubmit={handleAuth} className="space-y-4">
                       <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Email</label>
                           <div className="relative">
                               <Mail className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                               <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition" required placeholder="admin@example.com" />
                           </div>
                       </div>
                       <div>
                           <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Password</label>
                           <div className="relative">
                               <Lock className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                               <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none transition" required placeholder="••••••••" />
                           </div>
                       </div>
                       <button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 rounded-lg shadow-lg transition flex items-center justify-center gap-2">
                           {loading ? <Loader2 className="w-4 h-4 animate-spin"/> : <LogIn className="w-4 h-4" />} {isRegistering ? 'Crea Account' : 'Accedi'}
                       </button>
                   </form>
                   <div className="mt-4 text-center">
                       <button onClick={() => setIsRegistering(!isRegistering)} className="text-xs text-slate-500 hover:text-emerald-600 underline">
                           {isRegistering ? 'Hai già un account? Accedi' : 'Non hai un account? Registrati'}
                       </button>
                   </div>
               </div>
           </div>
       )}
    </div>
  );
};

export default App;