'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  Mic,
  Send,
  Bot,
  User,
  Volume2,
  VolumeX,
  Keyboard,
  Paperclip,
  X,
  TreePine,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { expandFAQ } from '@/ai/flows/dynamic-faq-expansion';
import { multilingualAIChatbotResponses } from '@/ai/flows/multilingual-ai-chatbot-responses';
import { useFirestore } from '@/firebase';
import { useAppUser } from '@/hooks/use-app-user';
import { useToast } from '@/hooks/use-toast';
import { supportedLanguages } from '@/lib/languages';
import { FormattedMarkdown } from '@/components/ui/formatted-markdown';

type Message = {
  role: 'user' | 'assistant';
  content: string;
  imageUri?: string;
};

const predefinedQuestions = [
  'How to cure Citrus Greening & Rust in trees?',
  'Best organic fertilizer for fruit trees & crops',
  'How to prevent fungal leaf spot & stem blight?',
  'Optimal irrigation schedule for orchard trees',
  'How to control aphids and wood-boring pests organically?',
];

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

const compressAttachedImage = (base64Str: string, maxWidth = 800, maxHeight = 800, quality = 0.75): Promise<string> => {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;
      if (width > height) {
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
      } else if (height > maxHeight) {
        width = Math.round((width * maxHeight) / height);
        height = maxHeight;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
  });
};

const sanitizeForSpeech = (markdownText: string): string => {
  if (!markdownText) return '';
  return markdownText
    .replace(/#+\s/g, '')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/`{1,3}(.*?)`{1,3}/g, '$1')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/^- /gm, '')
    .replace(/\n/g, ' ');
};

export default function ChatbotPage() {
  const { user: appUser } = useAppUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingMessage, setSpeakingMessage] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const recognitionRef = useRef<any>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleSendRef = useRef<(msg: string) => void>(() => {});

  const currentLanguageCode = appUser?.language || 'en-IN';
  const currentLanguageName = supportedLanguages.find(l => l.code === currentLanguageCode)?.name || currentLanguageCode;

  useEffect(() => {
    const loadVoices = () => {
      const availableVoices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
      if (availableVoices.length > 0) {
        setVoices(availableVoices);
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = currentLanguageCode;

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        handleSendRef.current(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, [currentLanguageCode]);
  
  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis && speechSynthesis.speaking) {
      speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeakingMessage(null);
  };

  const speak = useCallback((text: string, lang: string, rate: number) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    stopSpeaking();
    
    let voice = voices.find(v => v.lang === lang);
    if (!voice) {
      voice = voices.find(v => v.lang.startsWith(lang.split('-')[0]));
    }

    const utterance = new SpeechSynthesisUtterance(text);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = lang;
    }
    utterance.rate = rate || 1;

    utterance.onstart = () => {
      setIsSpeaking(true);
      setSpeakingMessage(text);
    };
    utterance.onend = () => {
      setIsSpeaking(false);
      setSpeakingMessage(null);
    };
    utterance.onerror = (e) => {
      // Ignore normal cancellation or interruption events when stopping/switching speech
      if (e.error !== 'canceled' && e.error !== 'interrupted') {
        console.warn("Speech synthesis notice:", e.error || e);
      }
      setIsSpeaking(false);
      setSpeakingMessage(null);
    };

    // Small delay ensures previous cancellation completes cleanly
    setTimeout(() => {
      if (window.speechSynthesis) {
        window.speechSynthesis.speak(utterance);
      }
    }, 50);
  }, [voices]);

  const handleImageAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressAttachedImage(reader.result as string);
        setAttachedImage(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = useCallback(async (messageContent: string) => {
    if (!messageContent.trim() && !attachedImage) return;
    
    const imageToUse = attachedImage;
    const userMessage: Message = { 
      role: 'user', 
      content: messageContent,
      imageUri: imageToUse || undefined 
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);
    setInput('');
    setAttachedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = '';

    try {
      const userLanguage = appUser?.language || 'en-IN';
      let aiResponseMessage: string;

      if (!imageToUse && predefinedQuestions.includes(messageContent)) {
        const response = await expandFAQ({ question: messageContent, language: userLanguage });
        aiResponseMessage = response.expandedAnswer;
      } else {
        const response = await multilingualAIChatbotResponses({
          userMessage: messageContent || "Please analyze the attached specimen image.",
          language: userLanguage,
          photoDataUri: imageToUse || undefined,
        });
        aiResponseMessage = response.aiResponse;
      }
      
      const aiMessage: Message = {
        role: 'assistant',
        content: aiResponseMessage,
      };
      setMessages((prev) => [...prev, aiMessage]);
      
      if (appUser?.voiceEnabled) {
        speak(sanitizeForSpeech(aiResponseMessage), userLanguage, appUser.voiceSpeed);
      }
      
      if (appUser && db) {
        await addDoc(collection(db, 'users', appUser.uid, 'chatHistory'), {
          userMessage: messageContent,
          aiResponse: aiResponseMessage,
          language: userLanguage,
          timestamp: serverTimestamp(),
        });
      }

    } catch (error) {
      console.error('AI response error:', error);
      const errorMessage = 'Sorry, I encountered an error answering your question. Please try again.';
      setMessages((prev) => [...prev, { role: 'assistant', content: errorMessage }]);
      toast({
        title: 'AI Advisory Error',
        description: 'Failed to retrieve response from AI engine.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [appUser, db, toast, speak, attachedImage]);

  useEffect(() => {
    handleSendRef.current = handleSend;
  }, [handleSend]);

  const handleVoiceInput = () => {
    if (!recognitionRef.current) {
      toast({
        title: 'Voice Recognition',
        description: 'Speech recognition is not available in this browser.',
        variant: 'destructive',
      });
      return;
    }
    
    if (isListening) {
      recognitionRef.current.stop();
    } else {
      stopSpeaking();
      recognitionRef.current.lang = appUser?.language || 'en-IN';
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollEl = scrollAreaRef.current.querySelector('div');
      if (scrollEl) {
        scrollEl.scrollTo({
          top: scrollEl.scrollHeight,
          behavior: 'smooth',
        });
      }
    }
  }, [messages]);

  return (
    <div className="container py-8 px-4 md:px-6 flex justify-center max-w-5xl mx-auto">
      <Card className="w-full h-[83vh] flex flex-col shadow-2xl border border-emerald-500/15 bg-card/40 backdrop-blur-md rounded-2xl overflow-hidden">
        {/* Header */}
        <CardHeader className="border-b border-emerald-500/10 py-4 flex flex-row items-center justify-between bg-emerald-500/5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <Bot className="h-6 w-6 text-emerald-500" />
            </div>
            <div>
              <CardTitle className="font-headline text-lg font-bold flex items-center gap-2">
                AgroVision AI Arborist & Advisor
              </CardTitle>
              <CardDescription className="text-xs">
                Language: <span className="font-semibold text-emerald-400">{currentLanguageName}</span>
              </CardDescription>
            </div>
          </div>
          <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-3 py-1 text-xs font-semibold">
            <Sparkles className="mr-1 h-3 w-3" /> Live Multilingual AI
          </Badge>
        </CardHeader>

        {/* Chat Feed */}
        <CardContent className="flex-1 flex flex-col gap-4 overflow-hidden p-4 md:p-6 bg-gradient-to-b from-transparent to-secondary/15">
          <ScrollArea className="flex-1 pr-2" ref={scrollAreaRef}>
            <div className="space-y-6">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
                  <div className="p-4 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                    <TreePine className="h-10 w-10 text-emerald-500" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h3 className="font-bold text-foreground text-base">Ask AgroVision AI Advisor</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Ask about tree pathology, fruit crop care, soil nutrients, pest treatments, or attach a photo for direct visual diagnosis.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((message, index) => (
                  <div key={index} className={cn('flex items-end gap-3', message.role === 'user' ? 'justify-end' : 'justify-start')}>
                    {message.role === 'assistant' && (
                      <Avatar className="h-8 w-8 border border-emerald-500/20"><AvatarFallback className="bg-emerald-500/10 text-emerald-500"><Bot className="h-4 w-4" /></AvatarFallback></Avatar>
                    )}
                    <div className={cn(
                      'max-w-[82%] rounded-2xl px-4 py-3 relative group shadow-sm',
                      message.role === 'user' 
                        ? 'bg-emerald-600 text-white rounded-br-none font-medium' 
                        : 'bg-card border border-emerald-500/10 rounded-bl-none text-foreground'
                    )}>
                      {message.imageUri && (
                        <div className="relative w-48 h-32 mb-2 rounded-lg overflow-hidden border border-white/20">
                          <Image src={message.imageUri} alt="Attached specimen" fill className="object-cover" />
                        </div>
                      )}
                      
                      {message.role === 'user' ? (
                        <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{message.content}</p>
                      ) : (
                        <FormattedMarkdown content={message.content} />
                      )}
                      
                      {message.role === 'assistant' && (
                        <div className="absolute -bottom-3 -right-3 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                          {isSpeaking && speakingMessage === sanitizeForSpeech(message.content) ? (
                            <Button variant="outline" size="icon" onClick={stopSpeaking} className="h-7 w-7 rounded-full shadow bg-background border-red-500/20 hover:bg-red-500/10">
                              <VolumeX className="h-3.5 w-3.5 text-red-500" />
                            </Button>
                          ) : (
                            <Button variant="outline" size="icon" onClick={() => speak(sanitizeForSpeech(message.content), currentLanguageCode, appUser?.voiceSpeed || 1)} className="h-7 w-7 rounded-full shadow bg-background border-emerald-500/20 hover:bg-emerald-500/10">
                              <Volume2 className="h-3.5 w-3.5 text-emerald-500" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                    {message.role === 'user' && (
                      <Avatar className="h-8 w-8 border border-emerald-500/20"><AvatarFallback className="bg-emerald-500/10 text-emerald-500"><User className="h-4 w-4" /></AvatarFallback></Avatar>
                    )}
                  </div>
                ))
              )}
              {isLoading && (
                <div className="flex items-end gap-3 justify-start">
                  <Avatar className="h-8 w-8 border border-emerald-500/20"><AvatarFallback className="bg-emerald-500/10 text-emerald-500"><Bot className="h-4 w-4" /></AvatarFallback></Avatar>
                  <div className="max-w-[78%] rounded-2xl rounded-bl-none px-5 py-3.5 bg-card border border-emerald-500/10 shadow-sm flex items-center gap-1.5">
                    <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 bg-emerald-500 rounded-full animate-bounce" />
                  </div>
                </div>
              )}
            </div>
          </ScrollArea>
          
          {/* Quick FAQ Chips */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-emerald-500/10">
            {predefinedQuestions.map((q) => (
              <Button 
                key={q} 
                variant="outline" 
                size="sm" 
                onClick={() => handleSend(q)} 
                disabled={isLoading}
                className="border-emerald-500/10 hover:border-emerald-500/30 hover:bg-emerald-500/5 rounded-full text-xs"
              >
                {q}
              </Button>
            ))}
          </div>
        </CardContent>

        {/* Input Bar */}
        <CardFooter className="border-t border-emerald-500/10 py-4 px-6 bg-card/60 flex flex-col gap-2">
          {attachedImage && (
            <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-emerald-500/30 self-start group">
              <Image src={attachedImage} alt="Attachment preview" fill className="object-cover" />
              <button
                onClick={() => setAttachedImage(null)}
                className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-0.5 hover:scale-110 transition-transform"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

          <div className="flex w-full items-end gap-3">
            <input
              type="file"
              accept="image/*"
              ref={fileInputRef}
              onChange={handleImageAttach}
              className="hidden"
            />

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="h-12 w-12 rounded-xl border-emerald-500/20 hover:bg-emerald-500/10 text-emerald-500 shrink-0"
              title="Attach Specimen Image"
            >
              <Paperclip className="h-5 w-5" />
            </Button>

            <div className="relative flex-1 flex items-center bg-background rounded-xl border border-emerald-500/15 focus-within:border-emerald-500/40 transition-colors shadow-inner">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isListening ? "Listening... Speak now" : "Ask AgroVision AI about tree diseases, soil, pest remedies..."}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(input);
                  }
                }}
                rows={1}
                className="min-h-0 resize-none max-h-32 w-full py-3.5 pl-4 pr-12 bg-transparent border-0 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/60 text-sm"
                disabled={isLoading}
              />
              
              {isListening && (
                <div className="absolute right-3 flex items-center gap-1.5 pointer-events-none">
                  <span className="h-3 w-0.5 bg-emerald-500 rounded-full animate-[pulse_0.6s_infinite_alternate]" />
                  <span className="h-4.5 w-0.5 bg-emerald-500 rounded-full animate-[pulse_0.4s_infinite_alternate_0.1s]" />
                  <span className="h-3 w-0.5 bg-emerald-500 rounded-full animate-[pulse_0.5s_infinite_alternate_0.2s]" />
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button 
                type="button"
                onClick={handleVoiceInput} 
                disabled={isLoading} 
                size="icon" 
                variant={isListening ? 'destructive' : 'outline'}
                className={cn(
                  "h-12 w-12 rounded-xl shadow border border-emerald-500/20",
                  isListening ? "bg-red-500 hover:bg-red-600 text-white animate-pulse" : "hover:bg-emerald-500/10 text-emerald-500"
                )}
                title="Voice Input"
              >
                {isListening ? <Keyboard className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </Button>
              
              <Button 
                onClick={() => handleSend(input)} 
                disabled={isLoading || (!input.trim() && !attachedImage)} 
                size="icon"
                className="h-12 w-12 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/15"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
