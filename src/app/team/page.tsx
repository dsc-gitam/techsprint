'use client'

import React, { useState, useEffect } from 'react';
import SpeakerSocialMedia from '@/components/SpeakerSocialMedia';
import sessionsJSON from '@/data/sessions.json';
import speakersJSON from '@/data/speakers.json';

type Session = {
    id?: string;
    title: string;
    timeDuration: string;
    speakers: number[];
};

const SpeakerCard = ({ item }: { item: any }) => {
    const [dialog, setDialog] = useState(false);
    const [speakerSessions, setSpeakerSessions] = useState<Session[]>([]);

    const getProfileImage = (img: any) => {
        if (!img || img.length === 0) {
            return '/assets/img/common/avatar.jpg';
        }
        if (img.includes("http")) {
            return img;
        }
        if (img.includes("team_gdg/")) {
            return `/${img}`;
        }
        if (img.includes("team/")) {
            return `/assets/img/team/${img.split("team/")[1]}`;
        }
        return `/assets/img/speakers/${img}`;
    };

    const getSessionsInfo = (spid: any) => {
        const filteredSessions: Session[] = [];
        sessionsJSON.forEach((session) => {
            if ((session.speakers as any[]).includes(parseInt(spid))) {
                filteredSessions.push(session);
            }
        });
        setSpeakerSessions(filteredSessions);
    };

    useEffect(() => {
        if (dialog && item && item.id) {
            getSessionsInfo(item.id);
        }
    }, [dialog, item]);

    return (
        <>
            <div
                role="button"
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDialog(true); } }}
                className="group bg-white dark:bg-[#141414] rounded-xl border border-transparent dark:border-[#202020] hover:border-black/10 dark:hover:border-white/15 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563eb]"
                onClick={() => setDialog(true)}
            >
                <div className="p-4 md:p-5 text-center">
                    <div className="w-20 h-20 md:w-24 md:h-24 mx-auto mb-3 md:mb-4 relative rounded-full overflow-hidden ring-1 ring-black/10 dark:ring-white/15">
                        <img
                            src={getProfileImage(item.image)}
                            alt={item.name}
                            className="w-full h-full object-cover"
                        />
                    </div>
                    <h3 className="text-base md:text-lg font-bold text-black dark:text-white leading-snug">
                        {item.name}
                    </h3>
                    {item.company?.name && (
                        <p className="mt-0.5 text-xs md:text-sm text-black/60 dark:text-white/60 line-clamp-2">
                            {item.company.designation ? `${item.company.designation}, ` : ''}{item.company.name}
                        </p>
                    )}
                </div>
            </div>

            {/* Modal */}
            {dialog && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
                    onClick={() => setDialog(false)}
                >
                    <div
                        className="bg-white dark:bg-[#141414] rounded-3xl border dark:border-2 border-gray-100 dark:border-[#202020] shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="p-6 md:p-8">
                            {/* Header */}
                            <div className="flex items-start gap-6 mb-8">
                                <div className="relative w-20 h-20 md:w-24 md:h-24 shrink-0 rounded-full overflow-hidden ring-1 ring-black/10 dark:ring-white/15">
                                    <img
                                        src={getProfileImage(item.image)}
                                        alt={item.name}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="flex-1">
                                    <h2 className="text-2xl md:text-3xl font-bold text-black dark:text-white mb-2">
                                        {item.name}
                                    </h2>
                                    {item.company?.name && (
                                        <div className="text-black/60 dark:text-white/60">
                                            <p className="font-medium text-black dark:text-white">
                                                {item.company.name}, {item.company.designation}
                                            </p>
                                            <p className="text-sm mt-1 opacity-80 whitespace-pre-line">
                                                {item.community_title}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Bio */}
                            {item.bio && (
                                <div className="mb-8">
                                    <h3 className="text-lg font-bold text-black dark:text-white mb-3">Bio</h3>
                                    <p className="text-black/60 dark:text-white/60 leading-relaxed text-sm md:text-base">
                                        {item.bio}
                                    </p>
                                </div>
                            )}

                            {/* Social Media */}
                            <div className="mb-8">
                                <SpeakerSocialMedia
                                    className="flex gap-4"
                                    item={item.social}
                                />
                            </div>

                            {/* Sessions */}
                            {speakerSessions.length > 0 && (
                                <div className="mb-8">
                                    <h3 className="text-lg font-bold text-black dark:text-white mb-4">
                                        {speakerSessions.length > 1 ? 'Sessions' : 'Session'}
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {speakerSessions.map((session, index) => (
                                            <div
                                                key={index}
                                                className="bg-black/5 dark:bg-[#1b1b1b] p-4 rounded-xl"
                                            >
                                                <h4 className="font-medium text-black dark:text-white mb-2">
                                                    {session.title}
                                                </h4>
                                                <span className="inline-block text-xs px-2.5 py-0.5 rounded-full font-medium text-black/60 dark:text-white/60 border border-black/10 dark:border-white/15">
                                                    {session.timeDuration} min
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Footer */}
                            <div className="flex justify-end pt-4 border-t border-black/10 dark:border-white/10">
                                <button
                                    onClick={() => setDialog(false)}
                                    className="px-6 py-2.5 bg-(--background) text-(--foreground) border border-(--io-border) rounded-full font-medium hover:bg-gray-50 dark:hover:bg-[#1b1b1b] transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default function SpeakerPage() {
    return (
        <div className="min-h-screen bg-(--background) text-(--foreground)">
            <section className="px-4 sm:px-6 lg:px-8 pt-12 md:pt-20 pb-10 md:pb-14">
                <div className="max-w-4xl mx-auto text-center">
                    <span className="inline-block px-3 md:px-4 py-1.5 rounded-full border border-(--io-border) bg-white/50 dark:bg-[#121212]/50 backdrop-blur-sm text-xs md:text-sm font-medium text-gray-600 dark:text-white/50 mb-6">
                        The people behind TechSprint
                    </span>
                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight leading-tight mb-4">
                        Meet the <span className="text-black dark:text-white">Team</span>
                    </h1>
                    <p className="text-base md:text-xl text-black/70 dark:text-white/70 max-w-2xl mx-auto">
                        Before the clock starts ticking, hear from innovators who will help you sharpen your focus and build with confidence.
                    </p>
                </div>
            </section>

            <section className="py-12 md:py-20 bg-black/5 dark:bg-[#101010]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {speakersJSON.length > 0 ? (
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                            {speakersJSON.map((s: any, index: number) => (
                                <SpeakerCard key={index} item={s} />
                            ))}
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-64 bg-white dark:bg-[#141414] rounded-3xl border dark:border-2 border-gray-100 dark:border-[#202020]">
                            <p className="text-lg text-black/60 dark:text-white/60 font-medium">
                                Team yet to be announced. Stay tuned!
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
