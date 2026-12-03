"use client";
import Link from "next/link";
import { CameraAlt, PhotoLibrary, QrCodeScanner } from "@mui/icons-material";

export default function PhotoboothHub() {
  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <span className="inline-block px-3.5 py-1 rounded-full border border-black/10 dark:border-white/15 bg-white/60 dark:bg-[#141414] text-xs font-medium text-black/60 dark:text-white/60 mb-3">
            TechSprint Photobooth
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-black dark:text-white">
            Photobooth
          </h1>
          <p className="text-sm md:text-base text-black/60 dark:text-white/60 mt-1">
            Browse captured photos or scan a participant&apos;s QR code to capture and print.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link
            href="/photobooth/gallery"
            className="group rounded-3xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#202020] p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#4285F4]/15 text-[#4285F4] flex items-center justify-center mb-4">
              <PhotoLibrary />
            </div>
            <h2 className="text-xl font-bold text-black dark:text-white group-hover:text-[#2563eb] transition-colors">
              Photo Gallery
            </h2>
            <p className="text-sm text-black/60 dark:text-white/60 mt-1">
              View all captured and printed photobooth photos.
            </p>
          </Link>

          <Link
            href="/staff/scanner"
            className="group rounded-3xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#202020] p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#34A853]/15 text-[#34A853] flex items-center justify-center mb-4">
              <QrCodeScanner />
            </div>
            <h2 className="text-xl font-bold text-black dark:text-white group-hover:text-[#2563eb] transition-colors">
              Scan Participant QR
            </h2>
            <p className="text-sm text-black/60 dark:text-white/60 mt-1">
              Open the staff scanner in Photobooth mode to capture or select photos for a participant.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
