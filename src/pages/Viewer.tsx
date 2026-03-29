import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Phone, Globe, Instagram, Linkedin, ArrowLeft, Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardData, getCard } from "@/lib/storage";
import GeometricLogo from "@/components/GeometricLogo";

const Viewer = () => {
  const { id } = useParams<{ id: string }>();
  const [card, setCard] = useState<CardData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [arMode, setArMode] = useState(false);
  const [videoRef, setVideoRef] = useState<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!id) return;
    getCard(id).then((c) => {
      if (c) setCard(c);
      else setNotFound(true);
    }).catch(() => setNotFound(true))
    .finally(() => setLoading(false));
  }, [id]);

  const startCamera = async () => {
    setArMode(true);
    if (videoRef) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        videoRef.srcObject = stream;
      } catch {
        // Camera not available
      }
    }
  };

  useEffect(() => {
    if (arMode && videoRef) {
      startCamera();
    }
    return () => {
      if (videoRef?.srcObject) {
        (videoRef.srcObject as MediaStream).getTracks().forEach((t) => t.stop());
      }
    };
  }, [arMode, videoRef]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <GeometricLogo size={64} className="mx-auto mb-6" />
          <h1 className="font-heading text-2xl font-bold mb-2">Card Not Found</h1>
          <p className="text-muted-foreground mb-6 font-body">This AR card doesn't exist or has been removed.</p>
          <Link to="/">
            <Button variant="outline" className="border-primary/30 text-primary">Go Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!card) return null;

  // AR mode - camera with overlay
  if (arMode) {
    return (
      <div className="fixed inset-0 bg-background">
        <video
          ref={setVideoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* AR Overlay content */}
        <div className="absolute inset-0 flex items-center justify-center p-6">
          <div className="relative w-full max-w-sm">
            {/* Video overlay - top right */}
            {card.videoUrl && (
              <motion.div
                className="absolute -top-4 -right-4 w-48 rounded-lg overflow-hidden shadow-2xl border border-border/30"
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.5 }}
              >
                <video src={card.videoUrl} autoPlay loop muted playsInline className="w-full" />
              </motion.div>
            )}

            {/* About panel - bottom */}
            <motion.div
              className="absolute -bottom-8 left-0 right-0 glass rounded-lg p-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 }}
            >
              <h3 className="font-heading text-xs tracking-widest text-muted-foreground mb-1">ABOUT US</h3>
              <p className="text-xs text-foreground/80 font-body leading-relaxed">{card.bio}</p>
            </motion.div>

            {/* Capabilities */}
            <motion.div
              className="absolute -bottom-8 -right-4 glass rounded-lg p-3 w-44"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1 }}
            >
              <h4 className="font-heading text-[10px] tracking-widest text-muted-foreground mb-2">CAPABILITIES</h4>
              {card.capabilities.map((cap) => (
                <p key={cap} className="text-[10px] text-primary font-heading mb-0.5">{cap}</p>
              ))}
            </motion.div>
          </div>
        </div>

        {/* Back button */}
        <button
          onClick={() => setArMode(false)}
          className="absolute top-4 left-4 glass rounded-full p-3 z-50"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
      </div>
    );
  }

  // Pre-AR view - card info page
  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-6 py-12 max-w-lg">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="text-center mb-8">
            <GeometricLogo size={48} className="mx-auto mb-4" />
            <h1 className="font-heading text-2xl font-bold">{card.name}</h1>
            <p className="text-primary font-heading text-sm tracking-wide">{card.title}</p>
          </div>

          {card.cardImageUrl && (
            <div className="mb-8">
              <img src={card.cardImageUrl} alt="Business card" className="w-full rounded-xl border border-border" />
            </div>
          )}

          {/* Launch AR button */}
          <Button
            onClick={() => setArMode(true)}
            size="lg"
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90 glow-primary font-heading tracking-wide gap-2 mb-8"
          >
            <Camera className="w-5 h-5" /> Launch AR Experience
          </Button>

          {/* Contact info */}
          <div className="glass rounded-xl p-6 space-y-4 mb-6">
            <h3 className="font-heading text-sm tracking-widest text-muted-foreground">CONTACT</h3>
            {card.email && (
              <a href={`mailto:${card.email}`} className="flex items-center gap-3 text-foreground hover:text-primary transition-colors font-body">
                <Mail className="w-4 h-4 text-primary" /> {card.email}
              </a>
            )}
            {card.phone && (
              <a href={`tel:${card.phone}`} className="flex items-center gap-3 text-foreground hover:text-primary transition-colors font-body">
                <Phone className="w-4 h-4 text-primary" /> {card.phone}
              </a>
            )}
            {card.website && (
              <a href={card.website.startsWith("http") ? card.website : `https://${card.website}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors font-body">
                <Globe className="w-4 h-4 text-primary" /> {card.website}
              </a>
            )}
            {card.instagram && (
              <a href={`https://instagram.com/${card.instagram.replace("@", "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors font-body">
                <Instagram className="w-4 h-4 text-primary" /> {card.instagram}
              </a>
            )}
            {card.linkedin && (
              <a href={card.linkedin.startsWith("http") ? card.linkedin : `https://${card.linkedin}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-foreground hover:text-primary transition-colors font-body">
                <Linkedin className="w-4 h-4 text-primary" /> LinkedIn
              </a>
            )}
          </div>

          {/* Bio */}
          {card.bio && (
            <div className="glass rounded-xl p-6">
              <h3 className="font-heading text-sm tracking-widest text-muted-foreground mb-3">ABOUT</h3>
              <p className="text-foreground/80 font-body leading-relaxed text-sm">{card.bio}</p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default Viewer;
