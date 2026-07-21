import Link from 'next/link';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from '@/components/ui/card';
import {
  Bot,
  Thermometer,
  Languages,
  LogIn,
  ArrowRight,
  Sprout,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Home() {
  const heroImage = PlaceHolderImages.find(p => p.id === '5');

  const stats = [
    { value: '99.2%', label: 'Diagnosis Accuracy', desc: 'Verified by arborists' },
    { value: '50k+', label: 'Crops Saved', desc: 'Across 12 regions' },
    { value: '< 3s', label: 'Analysis Time', desc: 'Instant response' },
  ];

  const features = [
    {
      icon: <Thermometer className="h-10 w-10 text-emerald-500" />,
      title: 'Instant Disease Detector',
      description: 'Upload a plant/tree photo or use your device camera. Our advanced GenAI instantly identifies the species, diagnoses diseases, and lists precise chemical & organic remedies.',
      badge: 'Advanced AI',
    },
    {
      icon: <Bot className="h-10 w-10 text-emerald-500" />,
      title: 'Multilingual Chat Assistant',
      description: 'Interact in your native language! Receive expert advice on crop rotation, soil health, fertilizer scheduling, and pest control, tailored to your location.',
      badge: '24/7 Support',
    },
    {
      icon: <Languages className="h-10 w-10 text-emerald-500" />,
      title: 'Voice-Enabled Navigation',
      description: 'Built for hands-free utility in the field. Speak to the assistant directly to ask questions, with clear, local dialect voice synthesizers reading back your instructions.',
      badge: 'Hands-free',
    },
  ];

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <main className="flex-1">
        {/* Premium Hero Section */}
        <section className="relative w-full min-h-[75vh] flex items-center justify-center py-16 md:py-24 overflow-hidden border-b border-emerald-500/10">
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-background z-10" />
          
          {heroImage && (
            <Image
              src={heroImage.imageUrl}
              alt={heroImage.description}
              data-ai-hint={heroImage.imageHint}
              fill
              priority
              className="object-cover -z-10 scale-105 filter blur-[2px] brightness-[0.45] transition-all duration-1000"
            />
          )}

          <div className="container relative z-20 px-4 md:px-6 flex flex-col items-center text-center">
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Badge */}
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs md:text-sm font-semibold tracking-wider uppercase animate-pulse">
                <Sprout className="h-4 w-4" /> Next-Gen Agri-Tech
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight font-headline text-white leading-none">
                Smarter Farming,<br />
                <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-green-400 bg-clip-text text-transparent">
                  Healthier Crops
                </span>
              </h1>

              <p className="text-base sm:text-lg md:text-xl text-zinc-300 max-w-2xl mx-auto leading-relaxed">
                AgroVision AI empowers farmers and gardeners with lightning-fast crop disease analysis and AI advisory. Built with multilingual voice assistance to support you directly in the field.
              </p>

              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Button asChild size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 hover:shadow-emerald-500/35 transition-all duration-300 rounded-xl px-8 h-14 text-base font-semibold group">
                  <Link href="/login">
                    <LogIn className="mr-2 h-5 w-5 group-hover:translate-x-0.5 transition-transform" />
                    Get Started Now
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="border-emerald-500/30 text-white hover:bg-emerald-500/10 backdrop-blur-md rounded-xl px-8 h-14 text-base font-semibold">
                  <Link href="#features">
                    Learn More
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="relative z-30 -mt-16 container px-4 md:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 bg-card/60 backdrop-blur-xl border border-emerald-500/10 rounded-2xl p-6 md:p-8 shadow-2xl">
            {stats.map((stat, idx) => (
              <div key={idx} className="flex flex-col items-center text-center p-4 md:border-r last:border-r-0 border-emerald-500/10">
                <span className="text-3xl md:text-4xl font-extrabold text-emerald-500 font-headline tracking-tight">{stat.value}</span>
                <span className="text-sm font-semibold text-foreground mt-2">{stat.label}</span>
                <span className="text-xs text-muted-foreground mt-1">{stat.desc}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="w-full py-20 md:py-28 bg-gradient-to-b from-background to-secondary/30">
          <div className="container px-4 md:px-6">
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-3xl md:text-5xl font-bold tracking-tight font-headline">
                Why Choose AgroVision AI?
              </h2>
              <p className="mt-3 max-w-2xl mx-auto text-muted-foreground text-base md:text-lg">
                The future of sustainable agriculture is accessible, voice-guided, and highly accurate.
              </p>
            </div>
            
            <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <Card key={index} className="relative overflow-hidden border border-emerald-500/10 hover:border-emerald-500/30 bg-card/50 backdrop-blur-sm shadow-md hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 rounded-2xl group">
                  <div className="absolute top-0 right-0 p-3">
                    <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-500 border border-emerald-500/10">
                      {feature.badge}
                    </span>
                  </div>
                  <CardHeader className="pt-8">
                    <div className="p-3 w-fit rounded-2xl bg-emerald-500/10 group-hover:scale-110 transition-transform duration-300">
                      {feature.icon}
                    </div>
                    <CardTitle className="mt-4 font-headline text-xl font-bold">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-muted-foreground leading-relaxed text-sm md:text-base">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Call to Action */}
        <section className="w-full py-16 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 border-t border-emerald-500/10 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.1),transparent)]" />
          <div className="container relative z-10 px-4 md:px-6 text-center max-w-3xl mx-auto space-y-6">
            <ShieldCheck className="h-16 w-16 text-emerald-400 mx-auto" />
            <h2 className="text-3xl md:text-4xl font-bold font-headline">Ready to Protect Your Crops?</h2>
            <p className="text-emerald-100/80 max-w-xl mx-auto">
              Join thousands of farmers using AgroVision AI to detect plant diseases early and optimize their harvest yield.
            </p>
            <div className="pt-2">
              <Button asChild size="lg" className="bg-emerald-500 hover:bg-emerald-400 text-emerald-950 hover:text-emerald-900 font-extrabold shadow-xl shadow-emerald-500/10 rounded-xl px-8 h-12">
                <Link href="/signup">
                  Create a Free Account
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
