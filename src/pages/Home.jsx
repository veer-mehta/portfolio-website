import Hero from '../components/Hero';
import Projects from '../components/Projects';
import Experience from '../components/Experience';
import Skills from '../components/Skills';
import ContactForm from '../components/ContactForm';
import Seo from '../components/Seo';

export default function Home() {
  return (
    <main>
      <Seo
        title="Veer Mehta | Developer Portfolio"
        description="Veer Mehta is a software developer in Ahmedabad building games, backend systems, and Linux infrastructure — with the projects and experience to show for it."
        path="/"
      />
      <Hero />
      <Projects />
      <Experience />
      <Skills />
      <ContactForm />
    </main>
  );
}
