'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Loader2,
  Bot,
  Thermometer,
  Calendar,
  MessageSquare,
  Trash2,
  Search,
  TreePine,
  ShieldCheck,
  Flame,
  AlertTriangle,
  Info,
  CheckCircle,
} from 'lucide-react';
import {
  collection,
  query,
  orderBy,
  getDocs,
  deleteDoc,
  doc,
  type Timestamp,
} from 'firebase/firestore';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useFirestore, useUser } from '@/firebase';
import { format } from 'date-fns';
import { FormattedMarkdown } from '@/components/ui/formatted-markdown';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

type Treatment = {
  productName: string;
  instructions: string;
  link: string;
};

type TreatmentData = {
  organic: Treatment[];
  chemical: Treatment[];
}

type DetectionHistory = {
  id: string;
  plantName: string;
  diseaseName: string;
  confidenceScore?: string;
  severityLevel?: string;
  symptoms: string;
  causes: string;
  treatment: string;
  careTimeline?: string;
  prevention: string;
  thumbnail?: string;
  specimenType?: string;
  language: string;
  timestamp?: Timestamp;
};

type ChatHistory = {
  id: string;
  userMessage: string;
  aiResponse: string;
  language: string;
  timestamp?: Timestamp;
};

const TreatmentDisplay = ({ treatmentJson }: { treatmentJson: string }) => {
  try {
    const data: TreatmentData = JSON.parse(treatmentJson);
    const hasOrganic = data.organic && data.organic.length > 0;
    const hasChemical = data.chemical && data.chemical.length > 0;

    if (!hasOrganic && !hasChemical) return <p className="text-xs text-muted-foreground">No specific treatments recommended.</p>;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {hasOrganic && (
          <div className="bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10">
            <h5 className="font-bold text-xs mb-2 text-emerald-400 uppercase tracking-wide">Organic Remedies</h5>
            <ul className="space-y-2">
              {data.organic.map((t, i) => (
                <li key={i} className="text-xs border-l-2 border-emerald-500 pl-2">
                  <p className="font-bold text-foreground">{t.productName}</p>
                  <p className="text-muted-foreground leading-relaxed mt-0.5">{t.instructions}</p>
                  {t.link && <a href={t.link} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-emerald-500 hover:underline">Find Supplier &rarr;</a>}
                </li>
              ))}
            </ul>
          </div>
        )}
        {hasChemical && (
          <div className="bg-teal-500/5 p-3 rounded-xl border border-teal-500/10">
            <h5 className="font-bold text-xs mb-2 text-teal-400 uppercase tracking-wide">Chemical Remedies</h5>
            <ul className="space-y-2">
              {data.chemical.map((t, i) => (
                <li key={i} className="text-xs border-l-2 border-teal-500 pl-2">
                  <p className="font-bold text-foreground">{t.productName}</p>
                  <p className="text-muted-foreground leading-relaxed mt-0.5">{t.instructions}</p>
                  {t.link && <a href={t.link} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold text-teal-500 hover:underline">Find Supplier &rarr;</a>}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  } catch (e) {
    return <p className="text-xs text-muted-foreground">{treatmentJson}</p>;
  }
};

export default function HistoryPage() {
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [detections, setDetections] = useState<DetectionHistory[]>([]);
  const [chats, setChats] = useState<ChatHistory[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login');
    }
  }, [user, isUserLoading, router]);

  const fetchHistory = useCallback(async () => {
    if (!user || !db) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const detectionQuery = query(
        collection(db, 'users', user.uid, 'diseaseHistory'),
        orderBy('timestamp', 'desc')
      );
      const chatQuery = query(
        collection(db, 'users', user.uid, 'chatHistory'),
        orderBy('timestamp', 'desc')
      );

      const [detectionSnapshot, chatSnapshot] = await Promise.all([
        getDocs(detectionQuery),
        getDocs(chatQuery),
      ]);

      setDetections(
        detectionSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as DetectionHistory)
        )
      );
      setChats(
        chatSnapshot.docs.map(
          (doc) => ({ id: doc.id, ...doc.data() } as ChatHistory)
        )
      );
    } catch (error) {
      console.error('Failed to fetch history:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user, db]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id: string, type: 'detection' | 'chat') => {
    if (!user || !db) return;
    try {
      const path = type === 'detection' ? 'diseaseHistory' : 'chatHistory';
      await deleteDoc(doc(db, 'users', user.uid, path, id));
      toast({
        title: 'Item Deleted',
        description: 'The history record has been removed.',
      });
      fetchHistory();
    } catch (error) {
      console.error('Delete failed:', error);
      toast({
        title: 'Error',
        description: 'Failed to delete item.',
        variant: 'destructive',
      });
    }
  };

  const filteredDetections = useMemo(() => {
    if (!searchQuery.trim()) return detections;
    const q = searchQuery.toLowerCase();
    return detections.filter(
      d => d.plantName.toLowerCase().includes(q) || d.diseaseName.toLowerCase().includes(q) || d.symptoms.toLowerCase().includes(q)
    );
  }, [detections, searchQuery]);

  const filteredChats = useMemo(() => {
    if (!searchQuery.trim()) return chats;
    const q = searchQuery.toLowerCase();
    return chats.filter(
      c => c.userMessage.toLowerCase().includes(q) || c.aiResponse.toLowerCase().includes(q)
    );
  }, [chats, searchQuery]);

  if (isUserLoading || !user) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-16 w-16 animate-spin text-emerald-500" />
      </div>
    );
  }

  const getSeverityBadge = (level?: string) => {
    switch (level) {
      case 'Critical':
        return <Badge variant="destructive" className="bg-red-600 text-white text-[10px] px-2 py-0.5">Critical</Badge>;
      case 'High':
        return <Badge className="bg-amber-600 text-white text-[10px] px-2 py-0.5">High</Badge>;
      case 'Moderate':
        return <Badge className="bg-yellow-500/20 text-yellow-500 border border-yellow-500/30 text-[10px] px-2 py-0.5">Moderate</Badge>;
      default:
        return <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] px-2 py-0.5">Healthy/Low</Badge>;
    }
  };

  return (
    <div className="container py-8 md:py-12 px-4 md:px-6 space-y-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight font-headline bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
          Diagnosis & Chat History
        </h1>
        <p className="text-muted-foreground text-sm md:text-base max-w-xl mx-auto">
          Review your past tree pathology scans, crop health records, and AI advisory logs.
        </p>

        {/* Search Bar */}
        <div className="relative max-w-md mx-auto pt-2">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search records by tree, crop, or disease..."
            className="pl-10 rounded-xl border-emerald-500/20 bg-card/40 focus:border-emerald-500/40"
          />
        </div>
      </div>

      <Tabs defaultValue="detections" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-muted/40 p-1 rounded-xl border border-emerald-500/10 mb-6">
          <TabsTrigger value="detections" className="rounded-lg text-xs md:text-sm font-semibold">
            <Thermometer className="mr-2 h-4 w-4 text-emerald-500" />
            Pathology Detections ({filteredDetections.length})
          </TabsTrigger>
          <TabsTrigger value="chats" className="rounded-lg text-xs md:text-sm font-semibold">
            <Bot className="mr-2 h-4 w-4 text-emerald-500" />
            Advisor Conversations ({filteredChats.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="detections">
          <Card className="border border-emerald-500/15 bg-card/40 backdrop-blur-md rounded-2xl shadow-xl">
            <CardHeader className="border-b border-emerald-500/10 bg-emerald-500/5">
              <CardTitle className="font-headline text-lg flex items-center gap-2">
                <TreePine className="h-5 w-5 text-emerald-500" /> Plant & Tree Pathology Records
              </CardTitle>
              <CardDescription>
                Detailed diagnosis logs including remedies and thumbnails.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
                </div>
              ) : filteredDetections.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground space-y-2">
                  <TreePine className="h-12 w-12 text-emerald-500/40 mx-auto" />
                  <p className="font-bold text-foreground">No Pathology Records Found</p>
                  <p className="text-xs">Diagnosed tree & crop scans will be logged here.</p>
                </div>
              ) : (
                <Accordion type="single" collapsible className="w-full space-y-3">
                  {filteredDetections.map((item) => (
                    <AccordionItem value={item.id} key={item.id} className="border border-emerald-500/10 rounded-xl bg-card/60 px-4 py-1">
                      <div className="flex items-center">
                        <AccordionTrigger className="flex-1 hover:no-underline py-3">
                          <div className="flex items-center justify-between w-full pr-4 gap-4">
                            <div className="flex items-center gap-3">
                              {item.thumbnail ? (
                                <div className="relative h-12 w-12 rounded-lg overflow-hidden shrink-0 border border-emerald-500/20">
                                  <Image src={item.thumbnail} alt={item.plantName} fill className="object-cover" />
                                </div>
                              ) : (
                                <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                                  <TreePine className="h-5 w-5 text-emerald-500" />
                                </div>
                              )}
                              
                              <div className="text-left space-y-0.5">
                                <p className="font-extrabold text-sm text-foreground">{item.plantName}</p>
                                <p className="text-xs text-emerald-400 font-semibold">{item.diseaseName}</p>
                              </div>
                            </div>

                            <div className="flex items-center gap-3">
                              {getSeverityBadge(item.severityLevel)}
                              <span className="text-xs text-muted-foreground hidden sm:flex items-center gap-1">
                                <Calendar className="h-3.5 w-3.5" />
                                {item.timestamp ? format(item.timestamp.toDate(), 'MMM d, yyyy') : 'Recently'}
                              </span>
                            </div>
                          </div>
                        </AccordionTrigger>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg shrink-0">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent className="rounded-2xl border-emerald-500/20">
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Pathology Record?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This will permanently remove the record for {item.diseaseName} on {item.plantName}.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDelete(item.id, 'detection')} className="bg-red-600 hover:bg-red-500 text-white rounded-xl">
                                Delete Record
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>

                      <AccordionContent className="space-y-4 pt-2 border-t border-emerald-500/10 text-xs">
                        <div className="space-y-1">
                          <h4 className="font-bold text-foreground text-xs uppercase tracking-wide">Observed Symptoms</h4>
                          <p className="text-muted-foreground leading-relaxed bg-background/30 p-3 rounded-lg border border-emerald-500/10">{item.symptoms}</p>
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-foreground text-xs uppercase tracking-wide">Causes</h4>
                          <p className="text-muted-foreground leading-relaxed bg-background/30 p-3 rounded-lg border border-emerald-500/10">{item.causes}</p>
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-foreground text-xs uppercase tracking-wide">Recommended Remedies</h4>
                          <TreatmentDisplay treatmentJson={item.treatment} />
                        </div>
                        <div className="space-y-1">
                          <h4 className="font-bold text-foreground text-xs uppercase tracking-wide">Prevention Strategy</h4>
                          <p className="text-muted-foreground leading-relaxed bg-background/30 p-3 rounded-lg border border-emerald-500/10">{item.prevention}</p>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="chats">
          <Card className="border border-emerald-500/15 bg-card/40 backdrop-blur-md rounded-2xl shadow-xl">
            <CardHeader className="border-b border-emerald-500/10 bg-emerald-500/5">
              <CardTitle className="font-headline text-lg flex items-center gap-2">
                <Bot className="h-5 w-5 text-emerald-500" /> AI Advisor Conversation Logs
              </CardTitle>
              <CardDescription>
                History of questions and advice answered by AgroVision AI.
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-6">
              {isLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-10 w-10 animate-spin text-emerald-500" />
                </div>
              ) : filteredChats.length === 0 ? (
                <div className="text-center py-16 text-muted-foreground space-y-2">
                  <MessageSquare className="h-12 w-12 text-emerald-500/40 mx-auto" />
                  <p className="font-bold text-foreground">No Chat History Found</p>
                  <p className="text-xs">Your advisor conversations will be listed here.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredChats.map((chat) => (
                    <div key={chat.id} className="p-4 border border-emerald-500/10 rounded-2xl bg-card/60 space-y-3 relative group">
                      <div className="flex justify-between items-center border-b border-emerald-500/10 pb-2">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Language: <strong className="text-emerald-400">{chat.language}</strong></span>
                        </div>
                        
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5" />
                            {chat.timestamp ? format(chat.timestamp.toDate(), 'MMM d, yyyy') : 'Recently'}
                          </span>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-2xl border-emerald-500/20">
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Conversation?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  This will delete this chat record from your history forever.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(chat.id, 'chat')} className="bg-red-600 hover:bg-red-500 text-white rounded-xl">
                                  Delete Chat
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>

                      <div className="space-y-2 text-xs">
                        <p className="font-bold text-foreground">Question: <span className="font-normal text-muted-foreground">{chat.userMessage}</span></p>
                        <div className="bg-background/40 p-3 rounded-xl border border-emerald-500/10 max-w-none leading-relaxed">
                          <FormattedMarkdown content={chat.aiResponse} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
