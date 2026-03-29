import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Trash2, Eye, QrCode, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import GeometricLogo from "@/components/GeometricLogo";
import { CardData, getAllCards, saveCard, deleteCard, generateId, uploadFile } from "@/lib/storage";
import { compileImageTarget } from "@/lib/mindar-compiler";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";

const emptyCard = (): CardData => ({
  id: generateId(),
  name: "",
  title: "",
  email: "",
  phone: "",
  bio: "",
  website: "",
  instagram: "",
  linkedin: "",
  videoUrl: "",
  cardImageUrl: "",
  mindFileUrl: "",
  capabilities: ["Projection Mapping", "3D Animation", "VR / AR", "Immersive Activations"],
  createdAt: new Date().toISOString(),
});

const Dashboard = () => {
  const [cards, setCards] = useState<CardData[]>([]);
  const [editing, setEditing] = useState<CardData | null>(null);
  const [showQr, setShowQr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [videoPreview, setVideoPreview] = useState<string>("");

  const loadCards = async () => {
    try {
      setCards(await getAllCards());
    } catch (err) {
      console.error(err);
      toast.error("Failed to load cards");
    }
  };

  useEffect(() => {
    loadCards();
  }, []);

  const handleNew = () => {
    setEditing(emptyCard());
    setImageFile(null);
    setVideoFile(null);
    setImagePreview("");
    setVideoPreview("");
  };

  const handleSave = async () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Name is required");
      return;
    }
    setSaving(true);
    try {
      let cardToSave = { ...editing };

      if (imageFile) {
        const url = await uploadFile(editing.id, imageFile, "image");
        cardToSave.cardImageUrl = url;

        // Compile .mind file for AR image tracking
        toast.info("Compiling AR target... this may take a moment");
        try {
          const mindBlob = await compileImageTarget(url);
          const mindFile = new File([mindBlob], "target.mind", { type: "application/octet-stream" });
          const ext = "mind";
          const path = `${editing.id}/target.${ext}`;
          const { supabase } = await import("@/integrations/supabase/client");
          const { error: uploadErr } = await supabase.storage.from("card-assets").upload(path, mindFile, { upsert: true });
          if (uploadErr) throw uploadErr;
          const { data: urlData } = supabase.storage.from("card-assets").getPublicUrl(path);
          cardToSave.mindFileUrl = urlData.publicUrl;
          toast.success("AR target compiled!");
        } catch (compileErr) {
          console.error("Mind compilation failed:", compileErr);
          toast.warning("AR target compilation failed — card saved without AR tracking");
        }
      }
      if (videoFile) {
        const url = await uploadFile(editing.id, videoFile, "video");
        cardToSave.videoUrl = url;
      }

      await saveCard(cardToSave);
      await loadCards();
      setEditing(null);
      setImageFile(null);
      setVideoFile(null);
      setImagePreview("");
      setVideoPreview("");
      toast.success("Card saved!");
    } catch (err) {
      console.error(err);
      toast.error("Failed to save card");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCard(id);
      await loadCards();
      toast.success("Card deleted");
    } catch (err) {
      console.error(err);
      toast.error("Failed to delete card");
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
  };

  const viewerUrl = (id: string) => `${window.location.origin}/view/${id}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 glass">
        <div className="container mx-auto flex items-center justify-between py-4 px-6">
          <Link to="/" className="flex items-center gap-3">
            <GeometricLogo size={32} />
            <span className="font-heading text-lg font-semibold tracking-wider text-foreground">ARCARD</span>
          </Link>
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground gap-1">
              <ArrowLeft className="w-4 h-4" /> Home
            </Button>
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="flex items-center justify-between mb-10">
          <h1 className="font-heading text-3xl font-bold">Your AR Cards</h1>
          <Button onClick={handleNew} className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 font-heading">
            <Plus className="w-4 h-4" /> New Card
          </Button>
        </div>

        {/* Card list */}
        {!editing && cards.length === 0 && (
          <motion.div
            className="glass rounded-xl p-16 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            <p className="text-muted-foreground mb-4 font-body">No AR cards yet. Create your first one!</p>
            <Button onClick={handleNew} variant="outline" className="border-primary/30 text-primary hover:bg-primary/10 font-heading">
              <Plus className="w-4 h-4 mr-2" /> Create Card
            </Button>
          </motion.div>
        )}

        {!editing && cards.length > 0 && (
          <div className="grid gap-4">
            {cards.map((card) => (
              <motion.div
                key={card.id}
                className="glass rounded-xl p-6 flex items-center justify-between relative"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className="flex items-center gap-4">
                  {card.cardImageUrl && (
                    <img src={card.cardImageUrl} alt="card" className="w-20 h-12 object-cover rounded-md border border-border" />
                  )}
                  <div>
                    <h3 className="font-heading font-semibold">{card.name}</h3>
                    <p className="text-sm text-muted-foreground">{card.title}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" onClick={() => setShowQr(showQr === card.id ? null : card.id)} className="text-muted-foreground hover:text-primary">
                    <QrCode className="w-4 h-4" />
                  </Button>
                  <Link to={`/view/${card.id}`}>
                    <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="icon" onClick={() => {
                    setEditing(card);
                    setImageFile(null);
                    setVideoFile(null);
                    setImagePreview(card.cardImageUrl);
                    setVideoPreview(card.videoUrl);
                  }} className="text-muted-foreground hover:text-foreground">
                    ✏️
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(card.id)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                {showQr === card.id && (
                  <div className="absolute right-6 top-full mt-2 glass rounded-xl p-6 z-10">
                    <QRCodeSVG value={viewerUrl(card.id)} size={160} bgColor="transparent" fgColor="hsl(38, 80%, 55%)" />
                    <p className="text-xs text-muted-foreground mt-2 text-center max-w-[160px] break-all">{viewerUrl(card.id)}</p>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}

        {/* Editor */}
        {editing && (
          <motion.div
            className="glass rounded-xl p-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h2 className="font-heading text-2xl font-bold mb-8">
              {editing.createdAt === new Date().toISOString() ? "New AR Card" : "Edit Card"}
            </h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* Card Image */}
              <div className="md:col-span-2">
                <Label className="text-muted-foreground mb-2 block font-body">Business Card Image (AR Target)</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/30 transition-colors">
                  {(imagePreview || editing.cardImageUrl) ? (
                    <img src={imagePreview || editing.cardImageUrl} alt="card" className="max-h-40 mx-auto rounded-md" />
                  ) : (
                    <p className="text-muted-foreground font-body">Upload a high-contrast photo of your business card</p>
                  )}
                  <Input type="file" accept="image/*" onChange={handleImageUpload} className="mt-4 max-w-xs mx-auto" />
                </div>
              </div>

              {/* Video */}
              <div className="md:col-span-2">
                <Label className="text-muted-foreground mb-2 block font-body">Showreel Video</Label>
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary/30 transition-colors">
                  {(videoPreview || editing.videoUrl) ? (
                    <video src={videoPreview || editing.videoUrl} className="max-h-40 mx-auto rounded-md" controls muted />
                  ) : (
                    <p className="text-muted-foreground font-body">Upload a short video to overlay on your card</p>
                  )}
                  <Input type="file" accept="video/*" onChange={handleVideoUpload} className="mt-4 max-w-xs mx-auto" />
                </div>
              </div>

              <div>
                <Label className="text-muted-foreground mb-1 block font-body">Full Name</Label>
                <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} placeholder="Edward Yang" className="bg-secondary border-border" />
              </div>
              <div>
                <Label className="text-muted-foreground mb-1 block font-body">Title</Label>
                <Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} placeholder="Creative Director" className="bg-secondary border-border" />
              </div>
              <div>
                <Label className="text-muted-foreground mb-1 block font-body">Email</Label>
                <Input value={editing.email} onChange={(e) => setEditing({ ...editing, email: e.target.value })} placeholder="eddie@example.com" className="bg-secondary border-border" />
              </div>
              <div>
                <Label className="text-muted-foreground mb-1 block font-body">Phone</Label>
                <Input value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} placeholder="612.306.8267" className="bg-secondary border-border" />
              </div>
              <div>
                <Label className="text-muted-foreground mb-1 block font-body">Website</Label>
                <Input value={editing.website} onChange={(e) => setEditing({ ...editing, website: e.target.value })} placeholder="www.example.com" className="bg-secondary border-border" />
              </div>
              <div>
                <Label className="text-muted-foreground mb-1 block font-body">Instagram</Label>
                <Input value={editing.instagram} onChange={(e) => setEditing({ ...editing, instagram: e.target.value })} placeholder="@username" className="bg-secondary border-border" />
              </div>
              <div>
                <Label className="text-muted-foreground mb-1 block font-body">LinkedIn</Label>
                <Input value={editing.linkedin} onChange={(e) => setEditing({ ...editing, linkedin: e.target.value })} placeholder="linkedin.com/in/username" className="bg-secondary border-border" />
              </div>
              <div className="md:col-span-2">
                <Label className="text-muted-foreground mb-1 block font-body">About / Bio</Label>
                <Textarea value={editing.bio} onChange={(e) => setEditing({ ...editing, bio: e.target.value })} placeholder="We are an interactive projection mapping lab..." rows={4} className="bg-secondary border-border" />
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <Button onClick={handleSave} disabled={saving} className="bg-primary text-primary-foreground hover:bg-primary/90 font-heading gap-2">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? "Saving..." : "Save Card"}
              </Button>
              <Button variant="outline" onClick={() => setEditing(null)} className="border-border text-muted-foreground font-heading">
                Cancel
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
