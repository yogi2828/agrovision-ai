'use client';

import { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from '@/components/ui/alert';
import {
  Loader2,
  Upload,
  Sparkles,
  Stethoscope,
  Siren,
  FileQuestion,
  X,
  Camera,
  CheckCircle,
  AlertTriangle,
  Info,
  TreePine,
  Sprout,
  Volume2,
  VolumeX,
  Printer,
  Clock,
  Flame,
  ShieldCheck,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  imageBasedPlantDiseaseDetection,
  type ImageBasedPlantDiseaseDetectionOutput,
} from '@/ai/flows/image-based-plant-disease-detection';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useAppUser } from '@/hooks/use-app-user';
import { cn } from '@/lib/utils';
import { supportedLanguages } from '@/lib/languages';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

// Client-side image compression helper
const compressAndResizeImage = (base64Str: string, maxWidth = 800, maxHeight = 800, quality = 0.75): Promise<string> => {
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
      } else {
        if (height > maxHeight) {
          width = Math.round((width * maxHeight) / height);
          height = maxHeight;
        }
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
    img.onerror = () => {
      resolve(base64Str);
    };
  });
};

// Thumbnail generator for history storage
const createThumbnail = (base64Str: string): Promise<string> => {
  return compressAndResizeImage(base64Str, 200, 200, 0.6);
};

export default function DetectorPage() {
  const { user: appUser } = useAppUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [specimenType, setSpecimenType] = useState<'tree' | 'crop'>('tree');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [result, setResult] = useState<ImageBasedPlantDiseaseDetectionOutput | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Voice synthesis state
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Camera state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const currentLanguageCode = appUser?.language || 'en-IN';
  const currentLanguageName = supportedLanguages.find(l => l.code === currentLanguageCode)?.name || currentLanguageCode;

  // Loading status messages
  const loadingSteps = [
    'Initializing Arboriculture & Pathology AI Engine...',
    'Scanning bark, leaves, trunk & specimen structure...',
    'Identifying fungal, bacterial, or pest vectors...',
    'Generating 30-day care timeline & treatment options...',
  ];

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isLoading) {
      setLoadingStep(0);
      interval = setInterval(() => {
        setLoadingStep((prev) => (prev < loadingSteps.length - 1 ? prev + 1 : prev));
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  // Camera handling
  useEffect(() => {
    if (!isCameraOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
      return;
    }

    let isCancelled = false;
    const enableCamera = async () => {
      setHasCameraPermission(null);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        if (isCancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setHasCameraPermission(true);
      } catch (err) {
        if (!isCancelled) {
          console.error("Error accessing camera:", err);
          setHasCameraPermission(false);
          toast({
            title: 'Camera Access Denied',
            description: 'Please grant camera permission in your browser settings.',
            variant: 'destructive',
          });
        }
      }
    };

    enableCamera();

    return () => {
      isCancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    };
  }, [isCameraOpen, toast]);

  const handleCapture = async () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg');
        const compressed = await compressAndResizeImage(dataUrl);
        setImagePreview(compressed);
        setResult(null);
        setIsCameraOpen(false);
      }
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressAndResizeImage(reader.result as string);
        setImagePreview(compressed);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressAndResizeImage(reader.result as string);
        setImagePreview(compressed);
        setResult(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearImage = () => {
    setImagePreview(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    stopSpeaking();
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis && speechSynthesis.speaking) {
      speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const speakDiagnosis = () => {
    if (!result || typeof window === 'undefined' || !window.speechSynthesis) return;
    if (isSpeaking) {
      stopSpeaking();
      return;
    }

    const textToSpeak = `${result.plantName}. Diagnosis: ${result.diseaseName}. ${result.symptoms}. Causes: ${result.causes}. Prevention: ${result.prevention}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    
    const availableVoices = window.speechSynthesis.getVoices();
    let voice = availableVoices.find(v => v.lang === currentLanguageCode);
    if (!voice) {
      voice = availableVoices.find(v => v.lang.startsWith(currentLanguageCode.split('-')[0]));
    }
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (e) => {
      if (e.error !== 'canceled' && e.error !== 'interrupted') {
        console.warn("Speech synthesis notice:", e.error || e);
      }
      setIsSpeaking(false);
    };

    stopSpeaking();
    setTimeout(() => {
      if (window.speechSynthesis) {
        window.speechSynthesis.speak(utterance);
      }
    }, 50);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview) {
      toast({ title: 'Input Required', description: 'Please upload or capture an image to analyze.', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    setResult(null);
    stopSpeaking();

    try {
      const response = await imageBasedPlantDiseaseDetection({
        photoDataUri: imagePreview,
        language: currentLanguageCode,
        specimenType: specimenType,
      });
      setResult(response);

      const thumbnail = await createThumbnail(imagePreview);

      if (appUser && db) {
        await addDoc(collection(db, 'users', appUser.uid, 'diseaseHistory'), {
          plantName: response.plantName,
          diseaseName: response.diseaseName,
          confidenceScore: response.confidenceScore || '95%',
          severityLevel: response.severityLevel || 'Moderate',
          affectedParts: response.affectedParts || [],
          contagionRisk: response.contagionRisk ?? false,
          symptoms: response.symptoms,
          causes: response.causes,
          treatment: JSON.stringify({ organic: response.organicTreatments, chemical: response.chemicalTreatments }),
          careTimeline: JSON.stringify(response.careTimeline || {}),
          prevention: response.prevention,
          thumbnail: thumbnail,
          specimenType: specimenType,
          language: currentLanguageCode,
          timestamp: serverTimestamp(),
        });
      }

      toast({
        title: 'Diagnosis Complete',
        description: `Specimen: ${response.plantName} | Result: ${response.diseaseName}`,
      });
    } catch (error) {
      console.error('Analysis failed:', error);
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Unable to analyze image. Please try another clear photo.';
      toast({
        title: 'Analysis Failed',
        description: message.slice(0, 180),
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getSeverityBadge = (level?: string) => {
    switch (level) {
      case 'Critical':
        return <Badge variant="destructive" className="bg-red-600/90 text-white font-bold px-3 py-1 flex items-center gap-1.5"><Flame className="h-3.5 w-3.5" /> Critical Severity</Badge>;
      case 'High':
        return <Badge className="bg-amber-600 text-white font-bold px-3 py-1 flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" /> High Severity</Badge>;
      case 'Moderate':
        return <Badge className="bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 font-semibold px-3 py-1 flex items-center gap-1.5"><Info className="h-3.5 w-3.5" /> Moderate Severity</Badge>;
      case 'Low':
        return <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold px-3 py-1 flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Low Severity</Badge>;
      default:
        return <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold px-3 py-1 flex items-center gap-1.5"><CheckCircle className="h-3.5 w-3.5" /> Healthy Specimen</Badge>;
    }
  };

  const TreatmentList = ({ treatments, title, isOrganic }: { treatments: { productName: string; instructions: string; link: string; }[], title: string, isOrganic?: boolean }) => (
    <div className="space-y-4">
      <h4 className="font-bold text-base text-foreground border-b border-emerald-500/10 pb-2 flex items-center gap-2">
        {isOrganic ? <Sprout className="h-4 w-4 text-emerald-500" /> : <ShieldCheck className="h-4 w-4 text-teal-500" />}
        {title}
      </h4>
      {treatments && treatments.length > 0 ? (
        <ul className="space-y-3">
          {treatments.map((treatment, index) => (
            <li key={index} className="p-4 rounded-xl border border-emerald-500/10 bg-card/60 hover:bg-emerald-500/5 transition-all shadow-sm">
              <strong className="text-sm text-foreground block font-bold mb-1">{treatment.productName}</strong>
              <p className="text-xs text-muted-foreground leading-relaxed mb-3">{treatment.instructions}</p>
              {treatment.link && (
                <a
                  href={treatment.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-500 hover:text-emerald-400 hover:underline bg-emerald-500/10 px-2.5 py-1 rounded-lg transition-colors no-print"
                >
                  Find & Compare Suppliers <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground bg-muted/30 p-4 rounded-xl text-center">No specific {title.toLowerCase()} required.</p>
      )}
    </div>
  );

  return (
    <div className="container py-8 md:py-12 px-4 md:px-6 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-3 no-print">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
          <TreePine className="h-4 w-4 text-emerald-500" /> Advanced Arboriculture & Crop Pathology
        </div>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight font-headline bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 bg-clip-text text-transparent">
          AI Tree & Plant Disease Analyzer
        </h1>
        <p className="text-muted-foreground text-sm md:text-base max-w-2xl mx-auto">
          Scan bark, leaves, trunk, canopy, or crops. Our Pathology Engine diagnoses diseases, assesses severity, and prescribes actionable 30-day care plans.
        </p>
        <p className="text-xs text-muted-foreground">
          Analysis Language: <span className="font-bold text-emerald-400 underline">{currentLanguageName}</span>
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start no-print">
        {/* Left Column: Image Upload & Mode Selection */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="shadow-xl border border-emerald-500/15 bg-card/50 backdrop-blur-md rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-emerald-500/10 bg-emerald-500/5">
              <CardTitle className="font-headline text-lg flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Camera className="h-5 w-5 text-emerald-500" /> 1. Upload Specimen Photo
                </span>
              </CardTitle>
              <CardDescription>Select a clear picture of the bark, leaf, stem, or fruit.</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {/* Specimen Category Selector */}
              <div className="space-y-2">
                <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Specimen Type</Label>
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant={specimenType === 'tree' ? 'default' : 'outline'}
                    onClick={() => setSpecimenType('tree')}
                    className={cn(
                      "rounded-xl h-11 text-xs font-semibold transition-all",
                      specimenType === 'tree' 
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20" 
                        : "border-emerald-500/20 hover:bg-emerald-500/10"
                    )}
                  >
                    <TreePine className="mr-2 h-4 w-4" /> Tree / Arboriculture
                  </Button>
                  <Button
                    type="button"
                    variant={specimenType === 'crop' ? 'default' : 'outline'}
                    onClick={() => setSpecimenType('crop')}
                    className={cn(
                      "rounded-xl h-11 text-xs font-semibold transition-all",
                      specimenType === 'crop' 
                        ? "bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20" 
                        : "border-emerald-500/20 hover:bg-emerald-500/10"
                    )}
                  >
                    <Sprout className="mr-2 h-4 w-4" /> Field Crop / Plant
                  </Button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "relative border-2 border-dashed border-emerald-500/20 rounded-2xl p-6 text-center hover:bg-emerald-500/5 transition-all duration-300 min-h-64 flex flex-col justify-center items-center overflow-hidden bg-background/30",
                    isDragOver && "border-emerald-500 bg-emerald-500/10",
                    imagePreview && "border-solid p-2"
                  )}
                >
                  <Input
                    id="plant-image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    ref={fileInputRef}
                    className="sr-only"
                  />
                  
                  {imagePreview ? (
                    <div className="relative w-full aspect-video rounded-xl overflow-hidden group shadow-inner">
                      <Image src={imagePreview} alt="Crop preview" fill className="object-contain rounded-xl" />
                      
                      {isLoading && (
                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-emerald-500/30 to-transparent animate-[pulse_1.2s_infinite] pointer-events-none">
                          <div className="h-1 bg-emerald-400 w-full animate-[bounce_1.5s_infinite] shadow-[0_0_15px_#10b981]" />
                        </div>
                      )}

                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute top-2 right-2 h-8 w-8 z-20 shadow-md hover:scale-105 transition-transform rounded-full"
                        onClick={handleClearImage}
                        disabled={isLoading}
                      >
                        <X className="h-4 w-4" />
                        <span className="sr-only">Clear image</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground w-full py-4">
                      <Label htmlFor="plant-image" className="cursor-pointer flex flex-col items-center gap-3 p-4 rounded-xl hover:bg-emerald-500/10 w-full transition-colors">
                        <div className="p-3.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                          <Upload className="h-8 w-8 text-emerald-500" />
                        </div>
                        <span className="font-bold text-foreground text-sm">Drag & drop or browse photos</span>
                        <span className="text-xs text-muted-foreground">Bark, leaf, fruit, or trunk images up to 10MB</span>
                      </Label>
                      <div className="flex items-center gap-2 w-full px-6">
                        <div className="flex-grow border-t border-emerald-500/10"></div>
                        <span className="text-xs uppercase text-muted-foreground font-semibold">Or</span>
                        <div className="flex-grow border-t border-emerald-500/10"></div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full border-emerald-500/20 hover:bg-emerald-500/10 rounded-xl py-5"
                        onClick={() => setIsCameraOpen(true)}
                      >
                        <Camera className="mr-2 h-4 w-4 text-emerald-500" />
                        Capture Live Photo
                      </Button>
                    </div>
                  )}
                </div>
                
                <Button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-lg shadow-emerald-600/20 py-6 font-bold text-base transition-all duration-300"
                  disabled={isLoading || !imagePreview}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Analyzing Pathology...
                    </>
                  ) : (
                    <>
                      <Sparkles className="mr-2 h-5 w-5" /> Run AI Pathology Diagnosis
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: AI Analysis Screen Display */}
        <div className="lg:col-span-7">
          <Card className="shadow-xl border border-emerald-500/15 bg-card/50 backdrop-blur-md rounded-2xl min-h-[520px]">
            <CardHeader className="border-b border-emerald-500/10 bg-emerald-500/5 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="font-headline text-lg flex items-center gap-2">
                  <FileQuestion className="h-5 w-5 text-emerald-500" /> 2. Diagnosis & Treatment Report
                </CardTitle>
                <CardDescription>Comprehensive pathology & 30-day care timeline.</CardDescription>
              </div>

              {result && (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={speakDiagnosis}
                    className="border-emerald-500/20 hover:bg-emerald-500/10 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    {isSpeaking ? (
                      <>
                        <VolumeX className="h-3.5 w-3.5 text-red-500 animate-pulse" /> Stop Voice
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5 text-emerald-500" /> Listen Audio
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handlePrintReport}
                    className="border-emerald-500/20 hover:bg-emerald-500/10 rounded-xl text-xs flex items-center gap-1.5"
                  >
                    <Printer className="h-3.5 w-3.5 text-emerald-500" /> Export PDF
                  </Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="pt-6">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
                  <div className="relative flex items-center justify-center">
                    <Loader2 className="h-16 w-16 animate-spin text-emerald-500" />
                    <div className="absolute inset-0 m-auto h-8 w-8 rounded-full bg-emerald-500/20 animate-ping" />
                  </div>
                  <div className="space-y-2">
                    <p className="font-bold text-lg text-foreground">{loadingSteps[loadingStep]}</p>
                    <p className="text-xs text-muted-foreground">AI processing specimen features and localized remedies...</p>
                  </div>
                </div>
              ) : result ? (
                <div className="space-y-6">
                  {/* Top Specimen Badge */}
                  <div className="p-5 rounded-2xl border border-emerald-500/15 bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent space-y-4">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-2xl font-extrabold font-headline text-foreground leading-tight">{result.plantName}</h2>
                          {result.confidenceScore && (
                            <Badge variant="outline" className="border-emerald-500/30 text-emerald-400 text-xs">
                              {result.confidenceScore} Confidence
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">Diagnosed Specimen Species</p>
                      </div>

                      {getSeverityBadge(result.severityLevel)}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-emerald-500/10 text-xs">
                      <span className="font-bold text-muted-foreground">Affected Specimen Parts:</span>
                      {result.affectedParts && result.affectedParts.length > 0 ? (
                        result.affectedParts.map((part, idx) => (
                          <Badge key={idx} variant="secondary" className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400 text-xs">
                            {part}
                          </Badge>
                        ))
                      ) : (
                        <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400 text-xs">Bark & Foliage</Badge>
                      )}
                    </div>
                  </div>

                  {/* Contagion Warning Alert */}
                  {result.contagionRisk && (
                    <Alert className="bg-red-500/10 border-red-500/30 text-red-400 rounded-xl">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      <AlertTitle className="font-bold text-xs uppercase tracking-wide">Contagious Risk Alert</AlertTitle>
                      <AlertDescription className="text-xs mt-0.5 leading-relaxed">
                        This infection/pest spreads rapidly to adjacent trees and crops. Isolate infected prunings immediately.
                      </AlertDescription>
                    </Alert>
                  )}

                  {/* Interactive Screen Tabs */}
                  <Tabs defaultValue="overview" className="w-full pt-2">
                    <TabsList className="grid grid-cols-4 bg-muted/40 p-1 rounded-xl border border-emerald-500/10 mb-6">
                      <TabsTrigger value="overview" className="rounded-lg text-xs md:text-sm">Overview</TabsTrigger>
                      <TabsTrigger value="timeline" className="rounded-lg text-xs md:text-sm">Care Timeline</TabsTrigger>
                      <TabsTrigger value="remedies" className="rounded-lg text-xs md:text-sm">Remedies</TabsTrigger>
                      <TabsTrigger value="prevention" className="rounded-lg text-xs md:text-sm">Prevention</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="overview" className="space-y-4 outline-none">
                      <div className="space-y-2">
                        <h3 className="font-bold text-base flex items-center gap-2 text-foreground">
                          <Stethoscope className="h-4 w-4 text-emerald-500" /> Primary Symptoms
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed bg-card/40 p-4 rounded-xl border border-emerald-500/10">
                          {result.symptoms}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <h3 className="font-bold text-base flex items-center gap-2 text-foreground">
                          <Siren className="h-4 w-4 text-emerald-500" /> Underlying Causes & Pathology
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed bg-card/40 p-4 rounded-xl border border-emerald-500/10">
                          {result.causes}
                        </p>
                      </div>
                    </TabsContent>

                    <TabsContent value="timeline" className="space-y-4 outline-none">
                      <div className="space-y-4">
                        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
                          <h4 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                            <Clock className="h-4 w-4 text-emerald-500" /> Immediate Action (First 24-48 Hours)
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {result.careTimeline?.immediateAction || "Prune visibly infected branches and disinfect tools immediately."}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl border border-teal-500/20 bg-teal-500/5 space-y-1">
                          <h4 className="font-bold text-sm text-teal-400 flex items-center gap-2">
                            <RefreshCw className="h-4 w-4 text-teal-500" /> Short-Term Routine (Next 1-2 Weeks)
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {result.careTimeline?.shortTermCare || "Apply recommended organic or chemical spray treatment in early morning hours."}
                          </p>
                        </div>

                        <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-1">
                          <h4 className="font-bold text-sm text-emerald-400 flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Long-Term Maintenance
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {result.careTimeline?.longTermPrevention || "Maintain proper canopy airflow and balance soil pH with bio-fertilizers."}
                          </p>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="remedies" className="space-y-6 outline-none">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <TreatmentList treatments={result.organicTreatments} title="Organic Remedies" isOrganic={true} />
                        <TreatmentList treatments={result.chemicalTreatments} title="Chemical Remedies" isOrganic={false} />
                      </div>
                    </TabsContent>

                    <TabsContent value="prevention" className="space-y-4 outline-none">
                      <div className="space-y-2">
                        <h3 className="font-bold text-base flex items-center gap-2 text-foreground">
                          <Sparkles className="h-4 w-4 text-emerald-500" /> Long-Term Prevention Strategy
                        </h3>
                        <p className="text-sm text-muted-foreground leading-relaxed bg-card/40 p-4 rounded-xl border border-emerald-500/10">
                          {result.prevention}
                        </p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-24 text-center text-muted-foreground space-y-4">
                  <div className="p-4 rounded-full bg-emerald-500/5 border border-emerald-500/10">
                    <FileQuestion className="h-12 w-12 text-emerald-500/60" />
                  </div>
                  <div className="space-y-1">
                    <p className="font-bold text-lg text-foreground">Awaiting Specimen Photo</p>
                    <p className="text-sm max-w-sm">Upload or capture an image of tree bark, foliage, or crops to display diagnosis and care plans.</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* FULL PRINTABLE PDF REPORT (100% COMPLETE AI DATA FOR EXPORT & PRINT) */}
      {result && (
        <div className="hidden print:block text-black bg-white p-8 space-y-8 print-container font-sans">
          {/* Certificate Header */}
          <div className="border-b-2 border-emerald-600 pb-4 flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-emerald-800 uppercase tracking-wide">AgroVision AI</h1>
              <h2 className="text-lg font-semibold text-gray-800">Official Arboriculture & Crop Pathology Certificate</h2>
              <p className="text-xs text-gray-500 mt-1">Generated by GenAI Pathology Engine • {new Date().toLocaleDateString()}</p>
            </div>
            <div className="text-right text-xs text-gray-600">
              <p><strong>Specimen Type:</strong> {specimenType === 'tree' ? 'Tree / Arboriculture' : 'Field Crop / Plant'}</p>
              <p><strong>Language:</strong> {currentLanguageName}</p>
            </div>
          </div>

          {/* Diagnostic Summary Grid */}
          <div className="grid grid-cols-2 gap-4 border border-gray-300 p-4 rounded-lg bg-gray-50">
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Identified Specimen</p>
              <p className="text-xl font-bold text-gray-900">{result.plantName}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Diagnosis Result</p>
              <p className="text-xl font-bold text-emerald-700">{result.diseaseName}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Confidence & Severity</p>
              <p className="text-sm font-semibold text-gray-800">{result.confidenceScore || '95%'} Confidence • {result.severityLevel || 'Moderate'} Severity</p>
            </div>
            <div>
              <p className="text-xs text-gray-500 uppercase font-bold">Contagion Status</p>
              <p className="text-sm font-semibold text-gray-800">{result.contagionRisk ? 'High Risk - Contagious Infection' : 'Low Risk - Non-Contagious'}</p>
            </div>
          </div>

          {/* 1. Overview & Primary Symptoms */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-gray-900 border-b border-gray-200 pb-1">1. Primary Symptoms & Visible Condition</h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 p-3 rounded border border-gray-200">{result.symptoms}</p>
          </div>

          {/* 2. Direct Causes & Pathology */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-gray-900 border-b border-gray-200 pb-1">2. Underlying Causes & Pathology</h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 p-3 rounded border border-gray-200">{result.causes}</p>
          </div>

          {/* 3. 30-Day Recovery & Care Timeline */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-gray-900 border-b border-gray-200 pb-1">3. 30-Day Recovery & Care Timeline</h3>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 border border-gray-300 rounded bg-gray-50">
                <p className="font-bold text-emerald-800 mb-1">Immediate (24-48 Hours)</p>
                <p className="text-gray-700">{result.careTimeline?.immediateAction || "Prune infected branches & disinfect tools."}</p>
              </div>
              <div className="p-3 border border-gray-300 rounded bg-gray-50">
                <p className="font-bold text-teal-800 mb-1">Short-Term (1-2 Weeks)</p>
                <p className="text-gray-700">{result.careTimeline?.shortTermCare || "Apply spray treatment in morning hours."}</p>
              </div>
              <div className="p-3 border border-gray-300 rounded bg-gray-50">
                <p className="font-bold text-gray-800 mb-1">Long-Term Maintenance</p>
                <p className="text-gray-700">{result.careTimeline?.longTermPrevention || "Maintain soil pH and bio-fertilizer schedule."}</p>
              </div>
            </div>
          </div>

          {/* 4 & 5. Organic and Chemical Remedies */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-2">
              <h3 className="text-base font-bold text-gray-900 border-b border-gray-200 pb-1">4. Organic Remedies</h3>
              {result.organicTreatments && result.organicTreatments.length > 0 ? (
                <ul className="space-y-2">
                  {result.organicTreatments.map((t, i) => (
                    <li key={i} className="p-2 border border-gray-200 rounded bg-gray-50">
                      <p className="font-bold text-gray-900">{t.productName}</p>
                      <p className="text-gray-600 mt-0.5">{t.instructions}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic">No specific organic remedies required.</p>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-bold text-gray-900 border-b border-gray-200 pb-1">5. Chemical Remedies</h3>
              {result.chemicalTreatments && result.chemicalTreatments.length > 0 ? (
                <ul className="space-y-2">
                  {result.chemicalTreatments.map((t, i) => (
                    <li key={i} className="p-2 border border-gray-200 rounded bg-gray-50">
                      <p className="font-bold text-gray-900">{t.productName}</p>
                      <p className="text-gray-600 mt-0.5">{t.instructions}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 italic">No specific chemical remedies required.</p>
              )}
            </div>
          </div>

          {/* 6. Long-Term Prevention Strategy */}
          <div className="space-y-2">
            <h3 className="text-base font-bold text-gray-900 border-b border-gray-200 pb-1">6. Long-Term Prevention Strategy</h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 p-3 rounded border border-gray-200">{result.prevention}</p>
          </div>

          {/* Report Footer */}
          <div className="border-t border-gray-300 pt-4 text-center text-[10px] text-gray-500">
            <p>AgroVision AI Pathology Certificate • Please cross-verify symptoms with local agronomists before heavy application of remedies.</p>
          </div>
        </div>
      )}

      {/* Live Camera Dialog */}
      <Dialog open={isCameraOpen} onOpenChange={setIsCameraOpen}>
        <DialogContent className="sm:max-w-xl border-emerald-500/20 rounded-2xl bg-background/95 backdrop-blur-md">
          <DialogHeader>
            <DialogTitle className="font-headline text-xl flex items-center gap-2">
              <Camera className="h-5 w-5 text-emerald-500" /> Specimen Camera Capture
            </DialogTitle>
            <DialogDescription>
              Align the leaf, bark, or crop specimen within the viewfinder.
            </DialogDescription>
          </DialogHeader>
          <div className="relative aspect-video bg-muted rounded-xl overflow-hidden border border-emerald-500/10 flex items-center justify-center shadow-inner">
            <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
            
            {hasCameraPermission !== true && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/90 p-4">
                <Alert variant="destructive" className="border-red-500/20 max-w-sm rounded-xl">
                  <Camera className="h-4 w-4 text-red-500" />
                  <AlertTitle className="font-bold text-xs uppercase tracking-wide">Permission Required</AlertTitle>
                  <AlertDescription className="text-xs mt-1">
                    Please authorize camera permissions in your browser.
                  </AlertDescription>
                </Alert>
              </div>
            )}
            
            {hasCameraPermission === true && (
              <div className="absolute inset-0 border-[3px] border-emerald-500/30 rounded-xl pointer-events-none">
                <div className="absolute inset-x-6 top-1/2 -translate-y-1/2 border-t border-emerald-500/40 border-dashed" />
                <div className="absolute inset-y-6 left-1/2 -translate-x-1/2 border-l border-emerald-500/40 border-dashed" />
              </div>
            )}
          </div>
          <DialogFooter className="sm:justify-between gap-4">
            <Button variant="outline" onClick={() => setIsCameraOpen(false)} className="rounded-xl">Cancel</Button>
            <Button
              onClick={handleCapture}
              disabled={hasCameraPermission !== true}
              className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl shadow-md px-6 font-bold"
            >
              <Camera className="mr-2 h-4 w-4" /> Capture Photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
