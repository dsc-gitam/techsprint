"use client";
import Link from "next/link";
import { QrCodeScanner, BarChart, CameraAlt } from "@mui/icons-material";

export default function StaffHub() {
  const staffTools = [
    {
      href: "/staff/scanner",
      title: "QR Scanner",
      description: "Check-in, check-out, swag, meals, and photobooth scanning.",
      icon: <QrCodeScanner />,
      color: "#34A853",
    },
    {
      href: "/staff/analytics",
      title: "Analytics",
      description: "View live attendance, check-ins, and event statistics.",
      icon: <BarChart />,
      color: "#A142F4",
    },
    {
      href: "/photobooth",
      title: "Photobooth",
      description: "Browse the photo gallery or scan a participant QR to capture.",
      icon: <CameraAlt />,
      color: "#00ACC1",
    },
  ];

  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <span className="inline-block px-3.5 py-1 rounded-full border border-black/10 dark:border-white/15 bg-white/60 dark:bg-[#141414] text-xs font-medium text-black/60 dark:text-white/60 mb-3">
            Event Operations
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-black dark:text-white">
            Staff Console
          </h1>
          <p className="text-sm md:text-base text-black/60 dark:text-white/60 mt-1">
            Quick access to check-in scanning, analytics, and photobooth tools.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {staffTools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className="group rounded-3xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#202020] p-6 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all"
            >
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center mb-4"
                style={{ backgroundColor: `${tool.color}1A`, color: tool.color }}
              >
                {tool.icon}
              </div>
              <h2 className="text-xl font-bold text-black dark:text-white group-hover:text-[#2563eb] transition-colors">
                {tool.title}
              </h2>
              <p className="text-sm text-black/60 dark:text-white/60 mt-1">
                {tool.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
