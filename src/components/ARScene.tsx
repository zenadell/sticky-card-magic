import { useEffect, useRef, useCallback } from "react";
import { ArrowLeft } from "lucide-react";
import { CardData } from "@/lib/storage";

interface ARSceneProps {
  card: CardData;
  onClose: () => void;
}

/**
 * MindAR + A-Frame based AR scene with image target tracking.
 * Digital content is anchored to the physical card.
 */
const ARScene = ({ card, onClose }: ARSceneProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<any>(null);

  const cleanup = useCallback(() => {
    if (sceneRef.current) {
      try {
        const arSystem = sceneRef.current.systems?.["mindar-image-system"];
        if (arSystem) arSystem.stop();
        sceneRef.current.pause();
        sceneRef.current.remove();
      } catch (e) {
        console.warn("AR cleanup:", e);
      }
      sceneRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!card.mindFileUrl || !containerRef.current) return;

    let cancelled = false;

    const loadAndStart = async () => {
      // Load A-Frame if not already loaded
      if (!(window as any).AFRAME) {
        await loadScript("https://aframe.io/releases/1.5.0/aframe.min.js");
      }
      // Load MindAR image tracking for A-Frame
      if (!(window as any).MINDAR?.IMAGE) {
        await loadScript(
          "https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-aframe.prod.js"
        );
      }

      if (cancelled) return;

      buildScene();
    };

    const buildScene = () => {
      if (!containerRef.current) return;
      const AFRAME = (window as any).AFRAME;
      if (!AFRAME) return;

      // Create <a-scene>
      const scene = document.createElement("a-scene");
      scene.setAttribute("mindar-image", {
        imageTargetSrc: card.mindFileUrl,
        autoStart: true,
        uiLoading: "no",
        uiError: "no",
        uiScanning: "no",
        filterMinCF: 0.0001,
        filterBeta: 1000,
        missTolerance: 5,
        warmupTolerance: 5,
      });
      scene.setAttribute("color-space", "sRGB");
      scene.setAttribute("renderer", "colorManagement: true; physicallyCorrectLights: true");
      scene.setAttribute("vr-mode-ui", "enabled: false");
      scene.setAttribute("device-orientation-permission-ui", "enabled: false");

      // Camera entity
      const camera = document.createElement("a-camera");
      camera.setAttribute("position", "0 0 0");
      camera.setAttribute("look-controls", "enabled: false");
      scene.appendChild(camera);

      // Image target anchor — all content is a child of this
      const anchor = document.createElement("a-entity");
      anchor.setAttribute("mindar-image-target", "targetIndex: 0");

      // --- Video plane (top-right of card) ---
      if (card.videoUrl) {
        // Create video asset
        const assets = document.createElement("a-assets");
        const video = document.createElement("video");
        video.id = "card-video";
        video.src = card.videoUrl;
        video.setAttribute("autoplay", "");
        video.setAttribute("loop", "");
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        video.setAttribute("crossorigin", "anonymous");
        video.muted = true;
        assets.appendChild(video);
        scene.appendChild(assets);

        const videoPlane = document.createElement("a-plane");
        videoPlane.setAttribute("src", "#card-video");
        videoPlane.setAttribute("position", "0.55 0.45 0.01");
        videoPlane.setAttribute("width", "0.5");
        videoPlane.setAttribute("height", "0.35");
        videoPlane.setAttribute("material", "shader: flat; side: double; transparent: true; opacity: 0.95");
        videoPlane.setAttribute("animation", "property: scale; from: 0 0 0; to: 1 1 1; dur: 600; easing: easeOutElastic; startEvents: targetFound");
        anchor.appendChild(videoPlane);
      }

      // --- Bio panel (bottom of card) ---
      if (card.bio) {
        const bioPanel = createTextPanel({
          text: `ABOUT US\n${truncate(card.bio, 120)}`,
          position: "-0.15 -0.55 0.01",
          width: "0.65",
          height: "0.3",
          bgColor: "rgba(0, 0, 0, 0.7)",
          textColor: "#ffffff",
          fontSize: "2.5",
        });
        bioPanel.setAttribute("animation", "property: position; from: -0.15 -0.7 0.01; to: -0.15 -0.55 0.01; dur: 500; easing: easeOutCubic; startEvents: targetFound");
        anchor.appendChild(bioPanel);
      }

      // --- Capabilities panel (bottom-right) ---
      if (card.capabilities.length > 0) {
        const capsText = `CAPABILITIES\n${card.capabilities.join("\n")}`;
        const capsPanel = createTextPanel({
          text: capsText,
          position: "0.55 -0.45 0.01",
          width: "0.45",
          height: "0.35",
          bgColor: "rgba(0, 0, 0, 0.7)",
          textColor: "#d4a843",
          fontSize: "2",
        });
        capsPanel.setAttribute("animation", "property: position; from: 0.7 -0.45 0.01; to: 0.55 -0.45 0.01; dur: 600; easing: easeOutCubic; startEvents: targetFound; delay: 200");
        anchor.appendChild(capsPanel);
      }

      // --- Name & title (top-left) ---
      const namePanel = createTextPanel({
        text: `${card.name}\n${card.title}`,
        position: "-0.35 0.5 0.01",
        width: "0.5",
        height: "0.15",
        bgColor: "rgba(0, 0, 0, 0.6)",
        textColor: "#d4a843",
        fontSize: "3",
      });
      namePanel.setAttribute("animation", "property: scale; from: 0 0 0; to: 1 1 1; dur: 400; easing: easeOutBack; startEvents: targetFound");
      anchor.appendChild(namePanel);

      scene.appendChild(anchor);
      containerRef.current?.appendChild(scene);
      sceneRef.current = scene;

      // Auto-play video when target found
      anchor.addEventListener("targetFound", () => {
        const vid = document.getElementById("card-video") as HTMLVideoElement | null;
        if (vid) vid.play().catch(() => {});
      });
      anchor.addEventListener("targetLost", () => {
        const vid = document.getElementById("card-video") as HTMLVideoElement | null;
        if (vid) vid.pause();
      });
    };

    loadAndStart();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [card, cleanup]);

  return (
    <div className="fixed inset-0 bg-black z-50" ref={containerRef}>
      {/* Scanning overlay */}
      <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
        <div className="text-center text-white/60 animate-pulse">
          <p className="font-heading text-sm tracking-widest">POINT CAMERA AT YOUR CARD</p>
        </div>
      </div>

      {/* Back button */}
      <button
        onClick={() => {
          cleanup();
          onClose();
        }}
        className="absolute top-4 left-4 z-50 bg-black/50 backdrop-blur-md rounded-full p-3 border border-white/10"
      >
        <ArrowLeft className="w-5 h-5 text-white" />
      </button>
    </div>
  );
};

// Helper: load an external script
function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement("script");
    s.src = src;
    s.onload = () => resolve();
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

// Helper: create a text panel entity (plane + text)
function createTextPanel(opts: {
  text: string;
  position: string;
  width: string;
  height: string;
  bgColor: string;
  textColor: string;
  fontSize: string;
}) {
  const group = document.createElement("a-entity");
  group.setAttribute("position", opts.position);

  const bg = document.createElement("a-plane");
  bg.setAttribute("width", opts.width);
  bg.setAttribute("height", opts.height);
  bg.setAttribute("material", `shader: flat; color: ${opts.bgColor}; opacity: 0.75; transparent: true; side: double`);
  bg.setAttribute("position", "0 0 0");
  group.appendChild(bg);

  const text = document.createElement("a-entity");
  text.setAttribute("text", {
    value: opts.text,
    color: opts.textColor,
    width: parseFloat(opts.width) * 1.8,
    wrapCount: 35,
    align: "left",
    font: "roboto",
    letterSpacing: 2,
  } as any);
  text.setAttribute("position", `${-parseFloat(opts.width) / 2 + 0.03} ${parseFloat(opts.height) / 2 - 0.03} 0.005`);
  group.appendChild(text);

  return group;
}

function truncate(str: string, max: number) {
  return str.length > max ? str.slice(0, max) + "..." : str;
}

export default ARScene;
