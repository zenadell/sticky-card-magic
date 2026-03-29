import { useEffect, useRef, useCallback, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { CardData } from "@/lib/storage";

interface ARSceneProps {
  card: CardData;
  onClose: () => void;
}

/**
 * Register custom A-Frame components for hybrid tracking stability.
 * Called once before building the scene; idempotent.
 */
function registerCustomComponents() {
  const AFRAME = (window as any).AFRAME;
  if (!AFRAME) return;

  /* ── 1. ar-smooth: LERP position & rotation smoothing ── */
  if (!AFRAME.components["ar-smooth"]) {
    AFRAME.registerComponent("ar-smooth", {
      schema: {
        posWeight: { type: "number", default: 0.8 },
        rotWeight: { type: "number", default: 0.8 },
        holdMs: { type: "number", default: 500 },
      },
      init() {
        this._prev = { x: 0, y: 0, z: 0 };
        this._prevRot = { x: 0, y: 0, z: 0 };
        this._tracking = false;
        this._lostAt = 0;
        this._hasFirst = false;

        this.el.addEventListener("targetFound", () => {
          this._tracking = true;
        });
        this.el.addEventListener("targetLost", () => {
          this._tracking = false;
          this._lostAt = performance.now();
        });
      },
      tick() {
        const obj = this.el.object3D;
        if (!obj) return;

        if (this._tracking) {
          if (!this._hasFirst) {
            this._prev = { x: obj.position.x, y: obj.position.y, z: obj.position.z };
            this._prevRot = { x: obj.rotation.x, y: obj.rotation.y, z: obj.rotation.z };
            this._hasFirst = true;
            return;
          }
          const pw = this.data.posWeight;
          const rw = this.data.rotWeight;

          // Store raw target
          const tx = obj.position.x, ty = obj.position.y, tz = obj.position.z;
          const rx = obj.rotation.x, ry = obj.rotation.y, rz = obj.rotation.z;

          // LERP position
          const sx = this._prev.x + (tx - this._prev.x) * pw;
          const sy = this._prev.y + (ty - this._prev.y) * pw;
          const sz = this._prev.z + (tz - this._prev.z) * pw;
          obj.position.set(sx, sy, sz);
          this._prev = { x: sx, y: sy, z: sz };

          // LERP rotation
          const srx = this._prevRot.x + (rx - this._prevRot.x) * rw;
          const sry = this._prevRot.y + (ry - this._prevRot.y) * rw;
          const srz = this._prevRot.z + (rz - this._prevRot.z) * rw;
          obj.rotation.set(srx, sry, srz);
          this._prevRot = { x: srx, y: sry, z: srz };
        } else if (this._hasFirst) {
          // Hold last position during grace period
          const elapsed = performance.now() - this._lostAt;
          if (elapsed < this.data.holdMs) {
            obj.position.set(this._prev.x, this._prev.y, this._prev.z);
            obj.rotation.set(this._prevRot.x, this._prevRot.y, this._prevRot.z);
          }
        }
      },
    });
  }

  /* ── 2. adaptive-scale: inverse distance scaling ── */
  if (!AFRAME.components["adaptive-scale"]) {
    AFRAME.registerComponent("adaptive-scale", {
      schema: {
        baseScale: { type: "number", default: 1.0 },
        minScale: { type: "number", default: 0.5 },
        maxScale: { type: "number", default: 2.0 },
        referenceWorldScale: { type: "number", default: 1.0 },
      },
      init() {
        this._anchor = null;
      },
      tick() {
        if (!this._anchor) {
          // Walk up to find the mindar-image-target ancestor
          let p = this.el.parentNode;
          while (p && !p.getAttribute?.("mindar-image-target")) p = p.parentNode;
          if (p) this._anchor = p;
          else return;
        }
        const anchorScale = this._anchor.object3D.scale.x || 1;
        const ref = this.data.referenceWorldScale || 1;
        const ratio = ref / Math.max(anchorScale, 0.001);
        const clamped = Math.max(this.data.minScale, Math.min(this.data.maxScale, ratio * this.data.baseScale));
        this.el.object3D.scale.set(clamped, clamped, clamped);
      },
    });
  }

  /* ── 3. viewport-clamp: keep panels on-screen ── */
  if (!AFRAME.components["viewport-clamp"]) {
    AFRAME.registerComponent("viewport-clamp", {
      schema: {
        margin: { type: "number", default: 0.85 },
        flipX: { type: "number", default: 0 }, // mirror x offset when clamped
        lerpSpeed: { type: "number", default: 0.1 },
      },
      init() {
        this._origX = null;
        this._flipped = false;
        this._camera = null;
        this._vec = null;
      },
      tick() {
        const THREE = (window as any).THREE || AFRAME.THREE;
        if (!THREE) return;
        if (!this._vec) this._vec = new THREE.Vector3();
        if (!this._camera) {
          const cam = this.el.sceneEl?.camera;
          if (!cam) return;
          this._camera = cam;
        }
        if (this._origX === null) {
          this._origX = this.el.object3D.position.x;
        }

        // Project world position to NDC (-1 to 1)
        this._vec.setFromMatrixPosition(this.el.object3D.matrixWorld);
        this._vec.project(this._camera);

        const margin = this.data.margin;
        const needFlip = Math.abs(this._vec.x) > margin;
        const targetX = needFlip ? -this._origX : this._origX;

        // LERP toward target
        const curX = this.el.object3D.position.x;
        this.el.object3D.position.x = curX + (targetX - curX) * this.data.lerpSpeed;
      },
    });
  }

  /* ── 4. imu-fallback: gyroscope hold during target loss ── */
  if (!AFRAME.components["imu-fallback"]) {
    AFRAME.registerComponent("imu-fallback", {
      schema: {
        graceMs: { type: "number", default: 1000 },
        blendSpeed: { type: "number", default: 0.05 },
      },
      init() {
        this._tracking = true;
        this._lostAt = 0;
        this._lastAlpha = null;
        this._lastBeta = null;
        this._lastGamma = null;
        this._deltaAlpha = 0;
        this._deltaBeta = 0;
        this._deltaGamma = 0;
        this._baseRot = { x: 0, y: 0, z: 0 };

        this._onOrientation = (e: DeviceOrientationEvent) => {
          if (e.alpha == null) return;
          if (this._lastAlpha !== null) {
            this._deltaAlpha = (e.alpha - this._lastAlpha) * (Math.PI / 180);
            this._deltaBeta = ((e.beta || 0) - (this._lastBeta || 0)) * (Math.PI / 180);
            this._deltaGamma = ((e.gamma || 0) - (this._lastGamma || 0)) * (Math.PI / 180);
          }
          this._lastAlpha = e.alpha;
          this._lastBeta = e.beta;
          this._lastGamma = e.gamma;
        };

        window.addEventListener("deviceorientation", this._onOrientation, true);

        this.el.addEventListener("targetFound", () => {
          this._tracking = true;
          // Capture base rotation for blending back
          const r = this.el.object3D.rotation;
          this._baseRot = { x: r.x, y: r.y, z: r.z };
        });
        this.el.addEventListener("targetLost", () => {
          this._tracking = false;
          this._lostAt = performance.now();
          const r = this.el.object3D.rotation;
          this._baseRot = { x: r.x, y: r.y, z: r.z };
        });
      },
      tick() {
        if (this._tracking) return;
        const elapsed = performance.now() - this._lostAt;
        if (elapsed > this.data.graceMs) return;

        // Apply gyro deltas to maintain orientation
        const decay = 1 - elapsed / this.data.graceMs;
        const obj = this.el.object3D;
        obj.rotation.x = this._baseRot.x + this._deltaBeta * decay;
        obj.rotation.y = this._baseRot.y + this._deltaAlpha * decay;
        obj.rotation.z = this._baseRot.z + this._deltaGamma * decay;

        // Reset deltas after applying
        this._deltaAlpha *= 0.9;
        this._deltaBeta *= 0.9;
        this._deltaGamma *= 0.9;
      },
      remove() {
        window.removeEventListener("deviceorientation", this._onOrientation, true);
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
        `imageTargetSrc: ${card.mindFileUrl}; autoStart: true; uiLoading: no; uiError: no; uiScanning: no; filterMinCF: 0.0001; filterBeta: 1000; missTolerance: 10; warmupTolerance: 5`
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

      // Anchor with smoothing + IMU fallback
      const anchor = document.createElement("a-entity");
      anchor.setAttribute("mindar-image-target", "targetIndex: 0");
      anchor.setAttribute("ar-smooth", "posWeight: 0.8; rotWeight: 0.8; holdMs: 500");
      anchor.setAttribute("imu-fallback", "graceMs: 1000");

      // Scanning overlay control
      anchor.addEventListener("targetFound", () => setScanning(false));
      anchor.addEventListener("targetLost", () => {
        setTimeout(() => setScanning(true), 600);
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
        videoPlane.setAttribute("position", "0.55 0.45 0.01");
        videoPlane.setAttribute("width", "0.5");
        videoPlane.setAttribute("height", "0.35");
        videoPlane.setAttribute(
          "material",
          "shader: flat; side: double; transparent: true; opacity: 0.95"
        );
        videoPlane.setAttribute("adaptive-scale", "baseScale: 1; minScale: 0.5; maxScale: 2");
        videoPlane.setAttribute("viewport-clamp", "margin: 0.85; lerpSpeed: 0.1");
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
          position: "-0.15 -0.55 0.01",
          width: "0.65",
          height: "0.3",
          bgColor: "rgba(0, 0, 0, 0.7)",
          textColor: "#ffffff",
          fontSize: "2.5",
        });
        bioPanel.setAttribute("adaptive-scale", "baseScale: 1; minScale: 0.5; maxScale: 2");
        bioPanel.setAttribute("viewport-clamp", "margin: 0.85; lerpSpeed: 0.1");
        bioPanel.setAttribute(
          "animation",
          "property: position; from: -0.15 -0.7 0.01; to: -0.15 -0.55 0.01; dur: 500; easing: easeOutCubic; startEvents: targetFound"
        );
        anchor.appendChild(bioPanel);
      }

      // --- Capabilities panel ---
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
        capsPanel.setAttribute("adaptive-scale", "baseScale: 1; minScale: 0.5; maxScale: 2");
        capsPanel.setAttribute("viewport-clamp", "margin: 0.85; lerpSpeed: 0.1");
        capsPanel.setAttribute(
          "animation",
          "property: position; from: 0.7 -0.45 0.01; to: 0.55 -0.45 0.01; dur: 600; easing: easeOutCubic; startEvents: targetFound; delay: 200"
        );
        anchor.appendChild(capsPanel);
      }

      // --- Name & title ---
      const namePanel = createTextPanel({
        text: `${card.name}\n${card.title}`,
        position: "-0.35 0.5 0.01",
        width: "0.5",
        height: "0.15",
        bgColor: "rgba(0, 0, 0, 0.6)",
        textColor: "#d4a843",
        fontSize: "3",
      });
      namePanel.setAttribute("adaptive-scale", "baseScale: 1; minScale: 0.5; maxScale: 2");
      namePanel.setAttribute("viewport-clamp", "margin: 0.85; lerpSpeed: 0.1");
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
      {/* Scanning overlay */}
      {scanning && (
        <div className="absolute inset-0 pointer-events-none z-10 flex items-center justify-center">
          <div className="text-center text-white/60 animate-pulse">
            <p className="font-heading text-sm tracking-widest">POINT CAMERA AT YOUR CARD</p>
          </div>
        </div>
      )}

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
