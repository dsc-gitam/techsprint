"use client";
import { useEffect, useState, useRef } from "react";
import { db } from "@/lib/firebase";
import { useAuthContext } from "@/context/AuthContext";
import { getDoc, doc, updateDoc } from "firebase/firestore";
import { useRouter, useSearchParams } from "next/navigation";
import { CameraAlt, PhotoCamera, Check, Delete, ArrowBack } from "@mui/icons-material";
import type { PhotoboothUserData as UserData } from "@/interfaces/photobooth";

export default function StaffPhotoCapture() {
  const user = useAuthContext();
  const router = useRouter();
  const searchParams = useSearchParams();
  const participantUid = searchParams.get("uid");
  
  const [loading, setLoading] = useState(true);
  const [isStaff, setIsStaff] = useState(false);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (!user || !participantUid) {
      alert("Invalid access");
      router.push("/staff/scanner");
      return;
    }

    getDoc(doc(db, "registrations", user.uid)).then(async (staffDoc) => {
      const staffData = staffDoc.data();
      if (staffData?.role !== "staff" && staffData?.role !== "admin") {
        alert("Access denied. Staff only.");
        router.push("/");
        return;
      }
      
      setIsStaff(true);
      await fetchParticipantData();
      setLoading(false);
    });
  }, [user, participantUid]);

  const fetchParticipantData = async () => {
    if (!participantUid) return;

    const userDoc = await getDoc(doc(db, "registrations", participantUid));
    if (!userDoc.exists()) return;

    const data = userDoc.data();
    let teamName = "No Team";
    let classroom = "Not Assigned";
    
    if (data.teamCode) {
      const teamDoc = await getDoc(doc(db, "teams", data.teamCode));
      if (teamDoc.exists()) {
        const teamData = teamDoc.data();
        teamName = teamData.teamName;
        classroom = teamData.allottedClassroom || "Not Assigned";
      }
    }

    setUserData({
      firstName: data.firstName,
      lastName: data.lastName,
      teamCode: data.teamCode || "",
      teamName,
      classroom,
    });
  };

  const startCamera = async (deviceId?: string) => {
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 4000 },
        height: { ideal: 3000 },
        aspectRatio: { ideal: 4 / 3 },
        ...(typeof deviceId === "string" && deviceId
          ? { deviceId: { exact: deviceId } }
          : { facingMode: "environment" }),
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
      });

      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
      }

      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((d) => d.kind === "videoinput");
      setCameras(videoInputs);
      if (!deviceId && videoInputs.length > 0) {
        const activeTrack = stream.getVideoTracks()[0];
        const activeId = activeTrack?.getSettings()?.deviceId || videoInputs[0].deviceId;
        setSelectedCameraId(activeId);
      }
    } catch (error) {
      console.error("Camera error:", error);
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = fallbackStream;
          streamRef.current = fallbackStream;
          setCameraActive(true);
        }
      } catch (fallbackError) {
        alert("Failed to access camera. Please check permissions.");
      }
    }
  };

  useEffect(() => {
    if (cameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [cameraActive]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext("2d");
    if (!context) return;

    const targetAspect = 4 / 6;
    const videoAspect = video.videoWidth / video.videoHeight;

    let sx = 0;
    let sy = 0;
    let sw = video.videoWidth;
    let sh = video.videoHeight;

    if (videoAspect > targetAspect) {
      sw = video.videoHeight * targetAspect;
      sx = (video.videoWidth - sw) / 2;
    } else {
      sh = video.videoWidth / targetAspect;
      sy = (video.videoHeight - sh) / 2;
    }

    // 4x6 inch portrait at 300 DPI (1200x1800)
    canvas.width = 1200;
    canvas.height = 1800;

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'high';
    context.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

    const photoUrl = canvas.toDataURL("image/jpeg", 0.95);
    setPhotos([...photos, photoUrl]);
  };

  const deletePhoto = (index: number) => {
    setPhotos(photos.filter((_, i) => i !== index));
  };

  const uploadAndContinue = async () => {
    if (photos.length === 0) {
      alert("Please take at least one photo");
      return;
    }

    setUploading(true);

    try {
      const uploadPromises = photos.map(async (photoData, index) => {
        const blob = await (await fetch(photoData)).blob();
        const timestamp = Date.now();
        const formData = new FormData();
        formData.append("file", blob, `${timestamp}_${index}.jpg`);
        formData.append("key", `photobooth/${participantUid}/${timestamp}_${index}.jpg`);
        const uploadUrl = process.env.NEXT_PUBLIC_R2_UPLOAD_URL || "/api/r2";
        const res = await fetch(uploadUrl, { method: "POST", body: formData });
        if (!res.ok) throw new Error("R2 upload failed");
        const data = await res.json();
        return data.url;
      });

      const urls = await Promise.all(uploadPromises);
      if (participantUid) {
        await updateDoc(doc(db, "registrations", participantUid), {
          photoboothPhotos: urls,
        });
      }
      
      stopCamera();
      router.push(`/photobooth/select?uid=${participantUid}`);
      
    } catch (error) {
      console.error("Upload error:", error);
      alert("Upload failed. Please try again.");
      setUploading(false);
    }
  };

  const goBack = () => {
    stopCamera();
    router.push("/staff/scanner");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black/5 dark:bg-[#101010] text-(--foreground)">
        <div className="animate-spin rounded-full h-16 w-16 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]"></div>
      </div>
    );
  }

  if (!isStaff) return null;

  return (
    <div className="min-h-screen bg-black/5 dark:bg-[#101010] text-(--foreground) p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={goBack}
            className="flex items-center gap-2 px-4 py-2 bg-(--background) border border-(--io-border) hover:bg-white dark:hover:bg-[#1b1b1b] text-(--foreground) rounded-full transition-colors"
          >
            <ArrowBack />
            Back
          </button>
          
          <div className="text-center text-black dark:text-white">
            <h1 className="text-3xl font-bold mb-1">Staff Camera</h1>
            <p className="text-lg">
              Taking photos for: {userData?.firstName} {userData?.lastName}
            </p>
            <p className="text-sm text-black/70 dark:text-white/70">
              {userData?.teamName} • {userData?.classroom}
            </p>
          </div>
          
          <div className="w-24"></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 border dark:border-2 border-gray-100 dark:border-[#202020]">
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">Camera</h2>

            {!cameraActive ? (
              <div className="aspect-video bg-black/5 dark:bg-[#1b1b1b] rounded-xl flex items-center justify-center mb-4">
                <button
                  onClick={() => startCamera()}
                  className="flex flex-col items-center gap-3 px-8 py-6 bg-[#2563eb] hover:shadow-lg text-white rounded-full transition-all duration-300"
                >
                  <PhotoCamera style={{ fontSize: "4rem" }} />
                  <span className="text-xl font-bold">Start Camera</span>
                </button>
              </div>
            ) : (
              <div className="relative mb-4 space-y-3">
                {cameras.length > 0 && (
                  <select
                    value={selectedCameraId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedCameraId(nextId);
                      startCamera(nextId);
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#1b1b1b] text-black dark:text-white text-sm"
                  >
                    {cameras.map((cam, idx) => (
                      <option key={cam.deviceId} value={cam.deviceId}>
                        {cam.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                )}
                <div className="relative w-full max-w-sm mx-auto aspect-[4/6] rounded-xl overflow-hidden bg-black">
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  {/* 9.5 x 14.4 cm inner safe-frame guide inside 4x6 in (10.16 x 15.24 cm) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-[3.25%] inset-y-[2.75%] border-2 border-dashed border-white/70 rounded-sm"
                  />
                </div>
              </div>
            )}

            {cameraActive && (
              <button
                onClick={capturePhoto}
                className="w-full py-4 bg-[#2563eb] hover:shadow-lg text-white rounded-full font-bold text-lg transition-all duration-300 flex items-center justify-center gap-2"
              >
                <PhotoCamera />
                Capture Photo
              </button>
            )}

            <canvas ref={canvasRef} className="hidden" />
          </div>

          <div className="bg-white dark:bg-[#141414] rounded-3xl p-6 border dark:border-2 border-gray-100 dark:border-[#202020]">
            <h2 className="text-2xl font-bold text-black dark:text-white mb-4">
              Captured ({photos.length})
            </h2>

            {photos.length === 0 ? (
              <div className="aspect-video bg-black/5 dark:bg-[#1b1b1b] rounded-xl flex items-center justify-center">
                <p className="text-black/50 dark:text-white/50 text-center">
                  No photos yet<br />
                  <span className="text-sm">Take photos using camera</span>
                </p>
              </div>
            ) : (
              <div>
                <div className="grid grid-cols-2 gap-3 mb-4 max-h-96 overflow-y-auto">
                  {photos.map((photo, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={photo}
                        alt={`Photo ${index + 1}`}
                        className="w-full aspect-[9.5/14.4] object-cover rounded-lg"
                      />
                      <button
                        onClick={() => deletePhoto(index)}
                        className="absolute top-2 right-2 p-2 bg-red-500 hover:bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Delete fontSize="small" />
                      </button>
                      <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 text-white text-xs rounded">
                        #{index + 1}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  onClick={uploadAndContinue}
                  disabled={uploading}
                  className="w-full py-4 bg-[#2563eb] hover:shadow-lg disabled:bg-gray-400 disabled:hover:shadow-none text-white rounded-full font-bold text-lg transition-all duration-300 flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <div className="animate-spin rounded-full h-6 w-6 border-2 border-black/10 dark:border-white/15 border-t-[#2563eb]"></div>
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Check />
                      Continue to Selection
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
