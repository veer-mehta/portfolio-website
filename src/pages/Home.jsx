import Hero from '../components/Hero';
import Projects from '../components/Projects';
import Experience from '../components/Experience';
import Skills from '../components/Skills';
import ContactForm from '../components/ContactForm';
import Seo from '../components/Seo';
import { useParams } from 'react-router-dom';
import { PROJECTS, TRACKS } from '../data/projects';

export default function Home() {
  const { projectId } = useParams();
  const project = PROJECTS.find((p) => p.id === projectId);
  const track = TRACKS.find((t) => t.id === projectId);

  return (
    <main>
      {project ? (
        <Seo
          title={`${project.title} | Veer Mehta`}
          description={project.summary}
          path={`/projects/${project.id}`}
          image={`/og/${project.id}.png`}
        />
      ) : track ? (
        <Seo
          title={`${track.title} | Veer Mehta`}
          description={track.summary}
          path={`/projects/${track.id}`}
        />
      ) : (
        <Seo
          title="Veer Mehta | Developer Portfolio"
          description="Veer Mehta is a software developer in Ahmedabad building games, backend systems, and Linux infrastructure."
          path="/"
        />
      )}
      <Hero />
      <Projects />
      <Experience />
      <Skills />
      <ContactForm />
    </main>
  );
}
