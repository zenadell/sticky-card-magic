import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Phone, Globe, Instagram, Linkedin, Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardData, getCard } from "@/lib/storage";
import GeometricLogo from "@/components/GeometricLogo";
import ARScene from "@/components/ARScene";

const Viewer = () => {
  const { id } = useParams<{ id: string }>();
  const [card, setCard] = useState<CardData | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(true);
  const [arMode, setArMode] = useState(false);

  useEffect(() => {
    if (!id) return;
    getCard(id)
      .then((c) => {
        if (c) setCard(c);
        else setNotFound(true);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id]);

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

  // AR mode — MindAR image target tracking
  if (arMode) {
    if (!card.mindFileUrl) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center p-8">
            <GeometricLogo size={48} className="mx-auto mb-4" />
            <h2 className="font-heading text-xl font-bold mb-2">AR Not Available</h2>
            <p className="text-muted-foreground font-body mb-4">
              This card hasn't been compiled for AR tracking yet. The card owner needs to re-upload the card image.
            </p>
            <Button onClick={() => setArMode(false)} variant="outline" className="border-primary/30 text-primary">
              Go Back
            </Button>
          </div>
        </div>
      );
    }
    return <ARScene card={card} onClose={() => setArMode(false)} />;
  }

  // Pre-AR view — card info page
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
