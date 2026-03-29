import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Scan, Upload, Share2, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import GeometricLogo from "@/components/GeometricLogo";

const features = [
  {
    icon: Upload,
    title: "Upload Your Card",
    desc: "Upload a photo of your business card as the AR image target.",
  },
  {
    icon: Scan,
    title: "Add Your Content",
    desc: "Attach a showreel video, bio, social links, and contact info.",
  },
  {
    icon: Share2,
    title: "Get Your QR Code",
    desc: "A unique QR code is generated to link directly to your AR experience.",
  },
  {
    icon: Smartphone,
    title: "Scan & Experience",
    desc: "Anyone can scan the QR and see your content float above your card in AR.",
  },
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Nav */}
      <nav className="fixed top-0 w-full z-50 glass">
        <div className="container mx-auto flex items-center justify-between py-4 px-6">
          <Link to="/" className="flex items-center gap-3">
            <GeometricLogo size={36} />
            <span className="font-heading text-lg font-semibold tracking-wider text-foreground">
              ARCARD
            </span>
          </Link>
          <Link to="/dashboard">
            <Button variant="outline" size="sm" className="border-primary/30 text-primary hover:bg-primary/10">
              Dashboard
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative min-h-screen flex items-center justify-center px-6">
        {/* Background effects */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 rounded-full bg-primary/3 blur-[100px]" />
        </div>

        <div className="relative z-10 text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <GeometricLogo size={80} className="mx-auto mb-8" />
          </motion.div>

          <motion.h1
            className="font-heading text-5xl md:text-7xl font-bold tracking-tight mb-6"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            Your Business Card,{" "}
            <span className="text-gradient">Augmented</span>
          </motion.h1>

          <motion.p
            className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mb-10 font-body"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            Turn any physical business card into an immersive AR experience.
            Video, social links, and contact info — all floating above your card.
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row gap-4 justify-center"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <Link to="/dashboard">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary font-heading tracking-wide gap-2">
                Create Your AR Card <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </motion.div>
        </div>

        {/* Geometric lines */}
        <div className="absolute bottom-0 left-0 right-0 geometric-line" />
      </section>

      {/* Features */}
      <section className="py-32 px-6">
        <div className="container mx-auto max-w-5xl">
          <motion.h2
            className="font-heading text-3xl md:text-4xl font-bold text-center mb-4"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
          >
            How It Works
          </motion.h2>
          <div className="geometric-line max-w-32 mx-auto mb-16" />

          <div className="grid md:grid-cols-2 gap-8">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                className="glass rounded-lg p-8 group hover:border-primary/30 transition-colors"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <div className="w-12 h-12 rounded-md bg-primary/10 flex items-center justify-center mb-4 group-hover:glow-primary transition-shadow">
                  <f.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-heading text-xl font-semibold mb-2">{f.title}</h3>
                <p className="text-muted-foreground font-body">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 px-6">
        <div className="container mx-auto max-w-3xl text-center">
          <div className="glass rounded-2xl p-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
            <div className="relative z-10">
              <h2 className="font-heading text-3xl font-bold mb-4">
                Ready to go beyond paper?
              </h2>
              <p className="text-muted-foreground mb-8 font-body">
                Create your first AR business card in minutes — no app download required.
              </p>
              <Link to="/dashboard">
                <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 glow-primary font-heading tracking-wide gap-2">
                  Get Started <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <GeometricLogo size={24} />
            <span className="font-heading text-sm text-muted-foreground tracking-wider">ARCARD</span>
          </div>
          <p className="text-sm text-muted-foreground font-body">
            WebAR Business Card Platform
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
