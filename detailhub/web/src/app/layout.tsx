import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { SeletorTema } from './Tema';

export const metadata: Metadata = {
  title: 'DetailHub',
  description: 'Gestão completa para estética e proteção automotiva.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#0E1117' };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        {/* Aplica o tema escolhido antes de desenhar a tela, sem piscar */}
        <script dangerouslySetInnerHTML={{ __html: "try{var m=document.cookie.match(/(?:^|; )dh_tema=(light|dark)/);if(m)document.documentElement.setAttribute('data-theme',m[1])}catch(e){}" }} />
      </head>
      <body><SeletorTema />{children}</body>
    </html>
  );
}
