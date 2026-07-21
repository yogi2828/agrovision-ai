import Link from 'next/link';
import Image from 'next/image';
import { Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-emerald-500/10 bg-background/50 backdrop-blur-md">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt="AgroVision AI"
              width={28}
              height={28}
              className="rounded-lg shadow-sm border border-emerald-500/20"
            />
            <span className="font-extrabold text-lg bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent font-headline">
              AgroVision AI
            </span>
          </div>
          
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            <Link href="/about" className="hover:text-emerald-500 transition-colors duration-300">
              About Us
            </Link>
            <Link href="/#features" className="hover:text-emerald-500 transition-colors duration-300">
              Features
            </Link>
            <div className="flex items-center gap-2 text-emerald-500 font-medium hover:opacity-90 transition-opacity">
              <Phone className="h-4 w-4" />
              <a href="tel:9325516590">Helpline: 9325516590</a>
            </div>
          </nav>
          
          <div className="text-center md:text-right">
            <p className="text-sm text-muted-foreground">
              &copy; {new Date().getFullYear()} AgroVision AI. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
