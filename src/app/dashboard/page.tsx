'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  Bot,
  Thermometer,
  History,
  ArrowRight,
  UserCheck,
  ShieldCheck,
  TrendingUp,
  LayoutGrid,
  TreePine,
  Sprout,
  Sparkles,
  Camera,
} from 'lucide-react';
import {
  collection,
  query,
  orderBy,
  getDocs,
  Timestamp,
} from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useAppUser } from '@/hooks/use-app-user';
import { formatDistanceToNow } from 'date-fns';
import { supportedLanguages } from '@/lib/languages';

type ActivityItem = {
  id: string;
  type: 'detection' | 'chat';
  content: string;
  thumbnail?: string;
  timestamp: Date;
};

export default function DashboardPage() {
  const { user: appUser, isLoading: isUserLoading } = useAppUser();
  const db = useFirestore();
  const router = useRouter();
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
  const [activityLoading, setActivityLoading] = useState(true);
  const [greeting, setGreeting] = useState('');
  
  // Dashboard stats
  const [stats, setStats] = useState({
    totalScans: 0,
    healthyScans: 0,
    totalChats: 0,
  });
  
  const currentLanguageName = supportedLanguages.find(l => l.code === appUser?.language)?.name || appUser?.language;

  useEffect(() => {
    if (!isUserLoading && !appUser) {
      router.push('/login');
    }
  }, [appUser, isUserLoading, router]);

  useEffect(() => {
    const hours = new Date().getHours();
    if (hours < 12) setGreeting('Good Morning');
    else if (hours < 18) setGreeting('Good Afternoon');
    else setGreeting('Good Evening');
  }, []);

  useEffect(() => {
    if (!isUserLoading && !appUser) {
      router.push('/login');
    }
  }, [appUser, isUserLoading, router]);

  useEffect(() => {
    if (appUser && db) {
      const fetchRecentActivityAndStats = async () => {
        setActivityLoading(true);
        try {
          const detectionQuery = query(
            collection(db, 'users', appUser.uid, 'diseaseHistory'),
            orderBy('timestamp', 'desc')
          );
          const chatQuery = query(
            collection(db, 'users', appUser.uid, 'chatHistory'),
            orderBy('timestamp', 'desc')
          );

          const [detectionSnapshot, chatSnapshot] = await Promise.all([
            getDocs(detectionQuery),
            getDocs(chatQuery),
          ]);

          const activities: ActivityItem[] = [];
          let healthyCount = 0;

          detectionSnapshot.forEach((doc) => {
            const data = doc.data();
            const isHealthy = data.diseaseName?.toLowerCase() === 'healthy';
            if (isHealthy) healthyCount++;
            
            if (activities.filter(a => a.type === 'detection').length < 3) {
              activities.push({
                id: doc.id,
                type: 'detection',
                content: `${data.plantName}: ${data.diseaseName}`,
                thumbnail: data.thumbnail || undefined,
                timestamp: data.timestamp ? (data.timestamp as Timestamp).toDate() : new Date(),
              });
            }
          });

          chatSnapshot.forEach((doc) => {
            const data = doc.data();
            if (activities.filter(a => a.type === 'chat').length < 2) {
              activities.push({
                id: doc.id,
                type: 'chat',
                content: `Asked: "${data.userMessage?.substring(0, 30) || ''}..."`,
                timestamp: data.timestamp ? (data.timestamp as Timestamp).toDate() : new Date(),
              });
            }
          });

          activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
          setRecentActivity(activities.slice(0, 4));

          setStats({
            totalScans: detectionSnapshot.size,
            healthyScans: healthyCount,
            totalChats: chatSnapshot.size,
          });
        } catch (error) {
          console.error('Failed to fetch recent activity:', error);
        } finally {
          setActivityLoading(false);
        }
      };

      fetchRecentActivityAndStats();
    } else if (!appUser) {
      setActivityLoading(false);
    }
  }, [appUser, db]);

  if (isUserLoading || !appUser) {
    return (
      <div className="flex h-screen items-center justify-center bg-background/50">
        <Loader2 className="h-16 w-16 animate-spin text-emerald-500" />
      </div>
    );
  }

  const healthRatio = stats.totalScans > 0 ? Math.round((stats.healthyScans / stats.totalScans) * 100) : 100;

  return (
    <div className="container py-8 md:py-12 space-y-8 px-4 md:px-6 max-w-7xl mx-auto">
      {/* Dynamic Greetings Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 p-8 md:p-10 text-white shadow-2xl">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(16,185,129,0.2),transparent)]" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <UserCheck className="h-3.5 w-3.5" /> AgroVision Dashboard
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold font-headline tracking-tight">
              {greeting}, {appUser.displayName?.split(' ')[0] || 'Farmer'}!
            </h1>
            <p className="text-emerald-100/80 text-sm md:text-base max-w-xl leading-relaxed">
              Your AI tree pathology & crop health center. Scan specimen bark, leaves, or fruit to receive instant diagnostic reports.
            </p>
            {appUser?.language && (
              <p className="text-xs text-emerald-300 font-semibold">
                Selected Advisory Language: <span className="underline">{currentLanguageName}</span>
              </p>
            )}
          </div>

          <Button asChild size="lg" className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 font-extrabold shadow-lg shadow-emerald-500/20 rounded-2xl h-14 px-8 shrink-0">
            <Link href="/detector">
              <Camera className="mr-2 h-5 w-5" /> Start New Scan
            </Link>
          </Button>
        </div>
      </div>

      {/* Analytics Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border border-emerald-500/15 shadow-md rounded-2xl bg-card/40 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Total Pathology Scans</CardTitle>
            <TreePine className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-headline text-foreground">{stats.totalScans}</div>
            <p className="text-xs text-muted-foreground mt-1">Diagnosed tree & crop images</p>
          </CardContent>
        </Card>
        
        <Card className="border border-emerald-500/15 shadow-md rounded-2xl bg-card/40 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Healthy Specimen</CardTitle>
            <ShieldCheck className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-headline text-emerald-400">{stats.healthyScans}</div>
            <p className="text-xs text-muted-foreground mt-1">Found disease-free</p>
          </CardContent>
        </Card>

        <Card className="border border-emerald-500/15 shadow-md rounded-2xl bg-card/40 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Health Index</CardTitle>
            <TrendingUp className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-headline text-teal-400">{healthRatio}%</div>
            <p className="text-xs text-muted-foreground mt-1">Percentage of healthy scans</p>
          </CardContent>
        </Card>

        <Card className="border border-emerald-500/15 shadow-md rounded-2xl bg-card/40 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Advisor Consults</CardTitle>
            <Bot className="h-5 w-5 text-emerald-500" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-extrabold font-headline text-foreground">{stats.totalChats}</div>
            <p className="text-xs text-muted-foreground mt-1">Active AI queries answered</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Quick Actions Panel */}
        <Card className="border border-emerald-500/15 shadow-xl rounded-2xl bg-card/30 backdrop-blur-md lg:col-span-3">
          <CardHeader>
            <CardTitle className="font-headline text-2xl font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-emerald-500" /> AgroVision Core Capabilities
            </CardTitle>
            <CardDescription>Launch AI disease analysis and multilingual advisory tools.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link href="/detector" className="block group">
              <div className="flex items-center justify-between p-5 rounded-2xl border border-emerald-500/15 bg-card/60 hover:bg-emerald-500/10 hover:border-emerald-500/30 transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/10 rounded-xl group-hover:scale-110 transition-transform duration-300 border border-emerald-500/20">
                    <TreePine className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-foreground text-base">Tree & Plant Disease Pathology Engine</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Upload photos of bark, canopy, or leaves for severity scoring and remedies.</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 group-hover:text-emerald-500 transition-all duration-300" />
              </div>
            </Link>

            <Link href="/chatbot" className="block group">
              <div className="flex items-center justify-between p-5 rounded-2xl border border-emerald-500/15 bg-card/60 hover:bg-emerald-500/10 hover:border-emerald-500/30 transition-all duration-300">
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/10 rounded-xl group-hover:scale-110 transition-transform duration-300 border border-emerald-500/20">
                    <Bot className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-foreground text-base">Multilingual AI Chat Advisor</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">Consult on crop rotation, soil nutrients, pesticides, and attach photo context.</p>
                  </div>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 group-hover:text-emerald-500 transition-all duration-300" />
              </div>
            </Link>
          </CardContent>
        </Card>

        {/* Recent Log Panel */}
        <Card className="border border-emerald-500/15 shadow-xl rounded-2xl bg-card/30 backdrop-blur-md lg:col-span-2 flex flex-col justify-between">
          <div>
            <CardHeader>
              <CardTitle className="font-headline text-2xl font-bold flex items-center gap-2">
                <LayoutGrid className="h-5 w-5 text-emerald-500" /> Recent Activity Log
              </CardTitle>
              <CardDescription>Your latest tree scans and advisor chats.</CardDescription>
            </CardHeader>
            <CardContent>
              {activityLoading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                </div>
              ) : recentActivity.length > 0 ? (
                <div className="space-y-4">
                  {recentActivity.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 rounded-xl border border-emerald-500/10 bg-card/50 text-xs">
                      <div className="flex items-center gap-3">
                        {item.thumbnail ? (
                          <div className="relative h-10 w-10 rounded-lg overflow-hidden shrink-0 border border-emerald-500/20">
                            <Image src={item.thumbnail} alt="Scan preview" fill className="object-cover" />
                          </div>
                        ) : (
                          <div className="h-9 w-9 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                            {item.type === 'detection' ? <TreePine className="h-4 w-4 text-emerald-500" /> : <Bot className="h-4 w-4 text-emerald-500" />}
                          </div>
                        )}

                        <div>
                          <p className="font-bold text-foreground truncate max-w-[180px]">{item.content}</p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center text-muted-foreground py-10 space-y-2">
                  <p className="text-sm font-bold text-foreground">No recent activity</p>
                  <p className="text-xs">Your pathology scans and chats will be listed here.</p>
                </div>
              )}
            </CardContent>
          </div>
          <CardContent className="pt-0">
            <Button variant="outline" asChild className="w-full border-emerald-500/20 hover:bg-emerald-500/10 rounded-xl font-bold">
              <Link href="/history">
                <History className="mr-2 h-4 w-4 text-emerald-500" /> View All History
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
