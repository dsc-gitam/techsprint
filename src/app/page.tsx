"use client";
import Navbar from '@/components/Navbar';
import Hero from '@/components/home/Hero';
import About from '@/components/home/About';
// import Timeline from '@/components/Timeline';
import Marquee from 'react-fast-marquee';
import dynamic from "next/dynamic";
import Gallery from '@/components/home/Gallery';
import Partners from '@/components/home/Partners';
import Links from '@/components/Links';
import { MARQUEE_LOGOS, LOGO_GAP } from '@/utils/marquee_logos';
import Timeline from '@/components/home/Timeline';

const Countdown = dynamic(
    () => import("@/components/countdown/Countdown.js").then((mod: any) => mod.default || mod.Countdown),
    { ssr: false }
);

export default function Home() {
    return (
        <main className="min-h-screen bg-(--background)">
            {/* <Navbar /> */}
            <Hero />
            <div className='relative mt-10'>
                <img
                    src="/hackathon.jpg"
                    className="w-full saturate-0 opacity-50 h-[200px] md:h-[300px] object-cover"
                    alt="A picture from an event hosted by WTM Vizag"
                />
                <div className="bg-linear-to-l from-black to-transparent h-full absolute top-0 w-full pl-[60%] md:pl-[75%] pr-[5%] py-4 md:py-10 dark:saturate-0 mx-auto md:my-auto flex items-center">
                    <Countdown />
                </div>
            </div>
            <About />
            <div className='py-8 overflow-hidden bg-(--background) dark:saturate-0'>
                <Marquee>
                    {MARQUEE_LOGOS.map((l) => (
                        <div key={l.id} className="mx-4 md:mx-8 flex items-end [--s:1.5rem] md:[--s:2rem]" style={{ height: 'var(--s)', gap: `calc(var(--s) * ${LOGO_GAP})` }}>
                            {l.mark && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img alt="" src={l.mark} style={{ width: `calc(var(--s) * ${l.markW})`, height: `calc(var(--s) * ${l.markH})`, marginBottom: `calc(var(--s) * ${l.markMb})` }} />
                            )}
                            <picture>
                                {l.wordDark && <source media="(prefers-color-scheme: dark)" srcSet={l.wordDark} />}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img alt={l.id} src={l.word} style={{ maxWidth: 'none', width: `calc(var(--s) * ${l.wordW})`, height: `calc(var(--s) * ${l.wordH})`, marginBottom: `calc(var(--s) * ${l.wordMb})` }} />
                            </picture>
                        </div>
                    ))}
                    <div className="mx-4 md:mx-8 flex items-end [--s:1.5rem] md:[--s:2rem]" style={{ height: 'var(--s)', gap: `calc(var(--s) * ${LOGO_GAP})` }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img alt="" className="rounded-sm" src="https://pbs.twimg.com/profile_images/2037662082771116032/ZQ1T1io3_400x400.png" style={{ width: 'var(--s)', height: 'var(--s)' }} />
                        <span className="text-[#202124] dark:text-[#5E5E5E] whitespace-nowrap leading-none font-bold" style={{ fontSize: 'calc(var(--s) * 0.81)', marginBottom: 'calc(var(--s) * 0.03)', fontWeight: 'bold' }}>Stitch</span>
                    </div>
                </Marquee>
            </div>
            <Timeline />
            <Gallery />
            <Partners />
            {/* <Streams /> */}
            <img
                src="https://pub-43648d99e7f84fa3ac40aed086ce9d23.r2.dev/gallery/9_nrcnyw.webp"
                className="w-full h-[400px] md:h-[700px] object-cover"
                alt="GDG on Campus GITAM event"
            />
            <Links />

            <footer className="bg-black/5 dark:bg-[#121212]/50 text-white py-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <p className="text-black/60 dark:text-white/60">© 2027 Google TechSprint. All rights reserved.</p>
                    <div className="mt-4 flex justify-center space-x-6">
                        <a href="#" className="text-black/40 dark:text-white/40 hover:text-black hover:dark:text-white">Privacy Policy</a>
                        <a href="#" className="text-black/40 dark:text-white/40 hover:text-black hover:dark:text-white">Terms of Service</a>
                        <a href="#" className="text-black/40 dark:text-white/40 hover:text-black hover:dark:text-white">Code of Conduct</a>
                    </div>
                </div>
            </footer>
        </main>
    );
}
