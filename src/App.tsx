import type { ReactNode } from "react";
import { Fragment } from "react";
import { About } from "./components/About";
import { Contact } from "./components/Contact";
import { Credentials } from "./components/Credentials";
import { CustomSection } from "./components/CustomSection";
import { Experience } from "./components/Experience";
import { Footer } from "./components/Footer";
import { Hero } from "./components/Hero";
import { Nav } from "./components/Nav";
import { Projects } from "./components/Projects";
import { Skills } from "./components/Skills";
import { ScrollProgress } from "./components/ui/ScrollProgress";
import { content, page } from "./data/content";

const baseSections: Record<string, ReactNode> = {
  home: <Hero />,
  about: <About />,
  experience: <Experience />,
  projects: <Projects />,
  skills: <Skills />,
  credentials: <Credentials />,
  contact: <Contact />,
};

export default function App() {
  return (
    <>
      <a href="#main" className="skip-link">
        {content.site.skipToContent}
      </a>
      <ScrollProgress />
      <Nav />
      <main id="main">
        {page.map((entry) =>
          entry.type === "custom" && entry.extra ? (
            <CustomSection key={entry.id} section={entry.extra} />
          ) : (
            <Fragment key={entry.id}>{baseSections[entry.id]}</Fragment>
          ),
        )}
      </main>
      <Footer />
    </>
  );
}
