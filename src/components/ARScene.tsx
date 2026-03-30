import { useEffect, useRef, useCallback, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CardData } from "@/lib/storage";

interface ARSceneProps {
  card: CardData;
  onClose: () => void;
}

/**
 * Register a simplified imu-fallback component for holding position during brief target loss.
 */
function registerCustomComponents() {
  const AFRAME = (window as any).AFRAME;
  if (!AFRAME) return;

  if (!AFRAME.components["imu-fallback"]) {
    AFRAME.registerComponent("imu-fallback", {
      schema: {
        graceMs: { type: "number", default: 1500 },
      },
      init() {
        this._tracking = true;
        this._lostAt = 0;
        this._lastPos = { x: 0, y: 0, z: 0 };
        this._lastRot = { x: 0, y: 0, z: 0 };

        this.el.addEventListener("targetFound", () => {
          this._tracking = true;
        });
        this.el.addEventListener("targetLost", () => {
          this._tracking = false;
          this._lostAt = performance.now();
          const p = this.el.object3D.position;
          const r = this.el.object3D.rotation;
          this._lastPos = { x: p.x, y: p.y, z: p.z };
          this._lastRot = { x: r.x, y: r.y, z: r.z };
        });
      },
      tick() {
        if (this._tracking) return;
        const elapsed = performance.now() - this._lostAt;
        if (elapsed > this.data.graceMs) return;

        // Hold last known position during grace period
        const obj = this.el.object3D;
        obj.position.set(this._lastPos.x, this._lastPos.y, this._lastPos.z);
        obj.rotation.set(this._lastRot.x, this._lastRot.y, this._lastRot.z);
      },
    });
  }
}

const ARScene = ({ card, onClose }: ARSceneProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<any>(null);
  const [scanning, setScanning] = useState(true);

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
      if (!(window as any).AFRAME) {
        await loadScript("https://aframe.io/releases/1.5.0/aframe.min.js");
      }
      if (!(window as any).MINDAR?.IMAGE) {
        await loadScript(
          "https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-aframe.prod.js"
        );
      }
      if (cancelled) return;

      registerCustomComponents();
      buildScene();
    };

    const buildScene = () => {
      if (!containerRef.current) return;

      const scene = document.createElement("a-scene");
      scene.setAttribute(
        "mindar-image",
        `imageTargetSrc: ${card.mindFileUrl}; autoStart: true; uiLoading: no; uiError: no; uiScanning: no; filterMinCF: 0.0001; filterBeta: 0.001; missTolerance: 15; warmupTolerance: 8`
      );
      scene.setAttribute("color-space", "sRGB");
      scene.setAttribute("renderer", "colorManagement: true; physicallyCorrectLights: true");
      scene.setAttribute("vr-mode-ui", "enabled: false");
      scene.setAttribute("device-orientation-permission-ui", "enabled: false");

      // Camera
      const camera = document.createElement("a-camera");
      camera.setAttribute("position", "0 0 0");
      camera.setAttribute("look-controls", "enabled: false");
      scene.appendChild(camera);

      // Anchor with IMU fallback only
      const anchor = document.createElement("a-entity");
      anchor.setAttribute("mindar-image-target", "targetIndex: 0");
      anchor.setAttribute("imu-fallback", "graceMs: 1500");

      // Scanning overlay control
      anchor.addEventListener("targetFound", () => setScanning(false));
      anchor.addEventListener("targetLost", () => {
        setTimeout(() => setScanning(true), 1500);
      });

      // --- Video plane ---
      if (card.videoUrl) {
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
        videoPlane.setAttribute("position", "0.35 0.35 0.01");
        videoPlane.setAttribute("width", "0.5");
        videoPlane.setAttribute("height", "0.35");
        videoPlane.setAttribute(
          "material",
          "shader: flat; side: double; transparent: true; opacity: 0.95"
        );
        videoPlane.setAttribute(
          "animation",
          "property: scale; from: 0 0 0; to: 1 1 1; dur: 600; easing: easeOutElastic; startEvents: targetFound"
        );
        anchor.appendChild(videoPlane);
      }

      // --- Bio panel ---
      if (card.bio) {
        const bioPanel = createTextPanel({
          text: `ABOUT US\n${truncate(card.bio, 120)}`,
          position: "0 -0.45 0.01",
          width: "0.65",
          height: "0.3",
          bgColor: "rgba(0, 0, 0, 0.7)",
          textColor: "#ffffff",
          fontSize: "2.5",
        });
        bioPanel.setAttribute(
          "animation",
          "property: position; from: 0 -0.6 0.01; to: 0 -0.45 0.01; dur: 500; easing: easeOutCubic; startEvents: targetFound"
        );
        anchor.appendChild(bioPanel);
      }

      // --- Capabilities panel ---
      if (card.capabilities.length > 0) {
        const capsText = `CAPABILITIES\n${card.capabilities.join("\n")}`;
        const capsPanel = createTextPanel({
          text: capsText,
          position: "0.35 -0.35 0.01",
          width: "0.45",
          height: "0.35",
          bgColor: "rgba(0, 0, 0, 0.7)",
          textColor: "#d4a843",
          fontSize: "2",
        });
        capsPanel.setAttribute(
          "animation",
          "property: position; from: 0.5 -0.35 0.01; to: 0.35 -0.35 0.01; dur: 600; easing: easeOutCubic; startEvents: targetFound; delay: 200"
        );
        anchor.appendChild(capsPanel);
      }

      // --- Name & title ---
      const namePanel = createTextPanel({
        text: `${card.name}\n${card.title}`,
        position: "-0.25 0.4 0.01",
        width: "0.5",
        height: "0.15",
        bgColor: "rgba(0, 0, 0, 0.6)",
        textColor: "#d4a843",
        fontSize: "3",
      });
      namePanel.setAttribute(
        "animation",
        "property: scale; from: 0 0 0; to: 1 1 1; dur: 400; easing: easeOutBack; startEvents: targetFound"
      );
      anchor.appendChild(namePanel);

      scene.appendChild(anchor);
      containerRef.current?.appendChild(scene);
      sceneRef.current = scene;

      // Video play/pause on target events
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
      {scanning && (
        <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
          <div className="text-center text-white/60 animate-pulse">
            <p className="font-heading text-sm tracking-widest">POINT CAMERA AT YOUR CARD</p>
          </div>
        </div>
      )}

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
  bg.setAttribute(
    "material",
    `shader: flat; color: ${opts.bgColor}; opacity: 0.75; transparent: true; side: double`
  );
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
  text.setAttribute(
    "position",
    `${-parseFloat(opts.width) / 2 + 0.03} ${parseFloat(opts.height) / 2 - 0.03} 0.005`
  );
  group.appendChild(text);

  return group;
}

function truncate(str: string, max: number) {
  return str.length > max ? str.slice(0, max) + "..." : str;
}

export default ARScene;
