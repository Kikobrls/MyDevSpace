import { Link } from "react-router-dom";
import type {
  PortfolioSection,
  PublicEducation,
  PublicExperience,
  PublicPortfolio,
  PublicProfile,
  PublicProjectCard,
  PublicSkill,
} from "../types";
import { formatDate, formatRange, initials } from "../utils/format";

const SECTION_LABELS: Record<PortfolioSection, string> = {
  profile: "Profil",
  education: "Pendidikan",
  skills: "Keterampilan",
  experience: "Pengalaman",
  projects: "Proyek",
};

const SECTION_ICONS: Record<PortfolioSection, string> = {
  profile: "bi-person-badge",
  education: "bi-mortarboard",
  skills: "bi-lightning-charge",
  experience: "bi-briefcase",
  projects: "bi-kanban",
};

interface PortfolioViewProps {
  data: PublicPortfolio;
  projectBasePath: string | null;
}

export function PortfolioView({ data, projectBasePath }: PortfolioViewProps) {
  const visibleSections = data.sectionOrder.filter((section) => data.sections[section]);
  const profile = data.profile;
  const displayName = profile?.fullName?.trim() || data.title;

  return (
    <div className="portfolio-shell">
      <header className="portfolio-hero">
        <div className="portfolio-container">
          <div className="d-flex flex-wrap align-items-center gap-4">
            {profile ? (
              profile.photoUrl ? (
                <img src={profile.photoUrl} alt={displayName} className="portfolio-avatar" />
              ) : (
                <span className="portfolio-avatar portfolio-avatar-placeholder" aria-hidden="true">
                  {initials(displayName)}
                </span>
              )
            ) : null}
            <div className="flex-grow-1">
              <div className="portfolio-eyebrow mb-2">Portofolio Profesional</div>
              <h1 className="display-5 fw-bold mb-2">{displayName}</h1>
              {profile?.headline || data.headline ? (
                <p className="portfolio-hero-headline mb-3">
                  {profile?.headline || data.headline}
                </p>
              ) : null}
              {profile?.location ? (
                <div className="portfolio-hero-meta">
                  <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                  {profile.location}
                </div>
              ) : null}
              {data.about ? <p className="portfolio-hero-about mt-3 mb-0">{data.about}</p> : null}
            </div>
          </div>
        </div>
      </header>

      {visibleSections.length > 0 ? (
        <nav className="portfolio-nav" aria-label="Bagian portofolio">
          <div className="portfolio-container d-flex flex-wrap gap-2 py-2">
            {visibleSections.map((section) => (
              <a key={section} href={`#section-${section}`} className="portfolio-nav-link">
                <i className={`bi ${SECTION_ICONS[section]} me-1`} aria-hidden="true" />
                {SECTION_LABELS[section]}
              </a>
            ))}
          </div>
        </nav>
      ) : null}

      <main className="portfolio-container portfolio-main">
        {visibleSections.length === 0 ? (
          <div className="portfolio-empty text-center">
            <h2 className="h5 fw-bold">Belum ada bagian yang ditampilkan</h2>
            <p className="text-secondary mb-0">
              Pemilik portofolio belum memilih konten untuk ditampilkan di halaman ini.
            </p>
          </div>
        ) : null}

        {data.sectionOrder.map((section) => {
          if (!data.sections[section]) return null;
          switch (section) {
            case "profile":
              return profile ? (
                <ProfileBlock key={section} profile={profile} headline={data.headline} />
              ) : null;
            case "education":
              return <EducationBlock key={section} items={data.educations} />;
            case "skills":
              return <SkillsBlock key={section} items={data.skills} />;
            case "experience":
              return <ExperienceBlock key={section} items={data.experiences} />;
            case "projects":
              return (
                <ProjectsBlock
                  key={section}
                  items={data.projects}
                  projectBasePath={projectBasePath}
                />
              );
            default:
              return null;
          }
        })}
      </main>

      <footer className="portfolio-footer">
        <div className="portfolio-container d-flex flex-wrap justify-content-between gap-2">
          <span>
            &copy; {new Date().getFullYear()} {displayName}
          </span>
          <span className="text-secondary">Dibangun dengan MyDevSpace</span>
        </div>
      </footer>
    </div>
  );
}

function SectionHeading({
  section,
  title,
  subtitle,
}: {
  section: PortfolioSection;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="portfolio-section-heading">
      <div className="portfolio-section-icon">
        <i className={`bi ${SECTION_ICONS[section]}`} aria-hidden="true" />
      </div>
      <div>
        <h2 className="h3 fw-bold mb-1">{title}</h2>
        {subtitle ? <p className="text-secondary mb-0">{subtitle}</p> : null}
      </div>
    </div>
  );
}

function ProfileBlock({
  profile,
  headline,
}: {
  profile: PublicProfile;
  headline: string | null;
}) {
  const links = [
    { href: profile.githubUrl, label: "GitHub", icon: "bi-github" },
    { href: profile.linkedinUrl, label: "LinkedIn", icon: "bi-linkedin" },
    { href: profile.websiteUrl, label: "Website", icon: "bi-globe" },
  ].filter((item): item is { href: string; label: string; icon: string } => Boolean(item.href));

  return (
    <section id="section-profile" className="portfolio-section">
      <SectionHeading section="profile" title="Tentang Saya" />
      <div className="portfolio-card">
        <div className="row g-4 align-items-start">
          <div className="col-md-3">
            {profile.photoUrl ? (
              <img
                src={profile.photoUrl}
                alt={profile.fullName}
                className="portfolio-profile-photo"
              />
            ) : (
              <span className="portfolio-profile-photo portfolio-avatar-placeholder" aria-hidden="true">
                {initials(profile.fullName || "?")}
              </span>
            )}
          </div>
          <div className="col-md-9">
            <h3 className="h4 fw-bold mb-1">{profile.fullName}</h3>
            {profile.headline || headline ? (
              <div className="text-primary fw-semibold mb-2">
                {profile.headline || headline}
              </div>
            ) : null}
            {profile.location ? (
              <div className="small text-secondary mb-3">
                <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                {profile.location}
              </div>
            ) : null}
            {profile.bio ? (
              <p className="text-secondary pre-line mb-3">{profile.bio}</p>
            ) : (
              <p className="text-secondary mb-3">Belum ada biografi singkat.</p>
            )}
            {links.length > 0 ? (
              <div className="d-flex flex-wrap gap-2">
                {links.map((link) => (
                  <a
                    key={link.label}
                    href={link.href}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-sm btn-outline-primary"
                  >
                    <i className={`bi ${link.icon} me-1`} aria-hidden="true" />
                    {link.label}
                  </a>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function EducationBlock({ items }: { items: PublicEducation[] }) {
  return (
    <section id="section-education" className="portfolio-section">
      <SectionHeading
        section="education"
        title="Pendidikan"
        subtitle="Latar belakang pendidikan formal dan non-formal."
      />
      {items.length === 0 ? (
        <EmptyBlock text="Belum ada data pendidikan yang ditampilkan." />
      ) : (
        <div className="portfolio-timeline">
          {items.map((item, index) => (
            <article key={`${item.institution}-${index}`} className="portfolio-timeline-item">
              <div className="portfolio-timeline-dot" aria-hidden="true" />
              <div className="portfolio-card">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                  <div>
                    <h3 className="h5 fw-bold mb-1">{item.institution}</h3>
                    <div className="text-primary fw-semibold">
                      {item.level}
                      {item.major ? ` · ${item.major}` : ""}
                    </div>
                  </div>
                  <span className="portfolio-chip">{item.status}</span>
                </div>
                <div className="small text-secondary mt-2">
                  <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                  {formatYearRange(item.startYear, item.endYear)}
                </div>
                {item.description ? (
                  <p className="text-secondary pre-line mt-3 mb-0">{item.description}</p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function SkillsBlock({ items }: { items: PublicSkill[] }) {
  const groups = new Map<string, PublicSkill[]>();
  for (const skill of items) {
    const key = skill.category?.trim() || "Lainnya";
    const group = groups.get(key);
    if (group) group.push(skill);
    else groups.set(key, [skill]);
  }

  return (
    <section id="section-skills" className="portfolio-section">
      <SectionHeading
        section="skills"
        title="Keterampilan"
        subtitle="Teknologi dan kemampuan yang dikuasai."
      />
      {items.length === 0 ? (
        <EmptyBlock text="Belum ada keterampilan yang ditampilkan." />
      ) : (
        <div className="row g-3">
          {[...groups.entries()].map(([category, skills]) => (
            <div key={category} className="col-md-6">
              <div className="portfolio-card h-100">
                <h3 className="h6 fw-bold text-uppercase text-secondary letter-spaced mb-3">
                  {category}
                </h3>
                <div className="d-flex flex-wrap gap-2 mb-1">
                  {skills.map((skill) => (
                    <span key={skill.name} className="portfolio-skill-pill">
                      <span className="fw-semibold">{skill.name}</span>
                      <span className="portfolio-skill-level">{skill.level}</span>
                    </span>
                  ))}
                </div>
                {skills.some((skill) => skill.description) ? (
                  <ul className="list-unstyled small text-secondary mt-3 mb-0">
                    {skills
                      .filter((skill) => skill.description)
                      .map((skill) => (
                        <li key={skill.name} className="mb-1">
                          <span className="fw-semibold text-dark">{skill.name}:</span>{" "}
                          {skill.description}
                        </li>
                      ))}
                  </ul>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function ExperienceBlock({ items }: { items: PublicExperience[] }) {
  return (
    <section id="section-experience" className="portfolio-section">
      <SectionHeading
        section="experience"
        title="Pengalaman"
        subtitle="Pengalaman akademik, organisasi, dan profesional."
      />
      {items.length === 0 ? (
        <EmptyBlock text="Belum ada pengalaman yang ditampilkan." />
      ) : (
        <div className="portfolio-timeline">
          {items.map((item, index) => (
            <article key={`${item.organization}-${index}`} className="portfolio-timeline-item">
              <div className="portfolio-timeline-dot" aria-hidden="true" />
              <div className="portfolio-card">
                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
                  <div>
                    <h3 className="h5 fw-bold mb-1">{item.position}</h3>
                    <div className="text-primary fw-semibold">{item.organization}</div>
                  </div>
                  <span className="portfolio-chip">{item.type}</span>
                </div>
                <div className="small text-secondary mt-2">
                  <i className="bi bi-calendar3 me-1" aria-hidden="true" />
                  {formatRange(item.startDate, item.endDate)}
                </div>
                {item.description ? (
                  <p className="text-secondary pre-line mt-3 mb-0">{item.description}</p>
                ) : null}
                {item.achievements ? (
                  <div className="mt-3">
                    <div className="small fw-bold text-uppercase text-secondary letter-spaced mb-1">
                      Pencapaian
                    </div>
                    <p className="text-secondary pre-line mb-0">{item.achievements}</p>
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ProjectsBlock({
  items,
  projectBasePath,
}: {
  items: PublicProjectCard[];
  projectBasePath: string | null;
}) {
  return (
    <section id="section-projects" className="portfolio-section">
      <SectionHeading
        section="projects"
        title="Proyek"
        subtitle="Proyek terpilih yang telah diselesaikan."
      />
      {items.length === 0 ? (
        <EmptyBlock text="Belum ada proyek yang ditampilkan." />
      ) : (
        <div className="row g-3">
          {items.map((project) => (
            <div key={project.id} className="col-md-6">
              <article className="portfolio-card portfolio-project-card h-100">
                <div className="d-flex flex-wrap gap-2 mb-2">
                  <span className="portfolio-chip">{project.projectType}</span>
                  {project.category ? (
                    <span className="portfolio-chip">{project.category}</span>
                  ) : null}
                  {project.difficulty ? (
                    <span className="portfolio-chip">{project.difficulty}</span>
                  ) : null}
                </div>
                <h3 className="h5 fw-bold mb-2">{project.name}</h3>
                <p className="text-secondary pre-line flex-grow-1">
                  {project.description || "Belum ada deskripsi proyek."}
                </p>
                {project.technologies.length > 0 ? (
                  <div className="d-flex flex-wrap gap-1 mb-3">
                    {project.technologies.map((technology) => (
                      <span key={technology} className="portfolio-tech-tag">
                        {technology}
                      </span>
                    ))}
                  </div>
                ) : null}
                {project.completedDate ? (
                  <div className="small text-secondary mb-3">
                    <i className="bi bi-check2-circle me-1" aria-hidden="true" />
                    Selesai {formatDate(project.completedDate)}
                  </div>
                ) : null}
                <div className="d-flex flex-wrap gap-2 mt-auto">
                  {projectBasePath ? (
                    <Link
                      to={`${projectBasePath}/projects/${project.id}`}
                      className="btn btn-sm btn-primary"
                    >
                      Lihat Detail
                      <i className="bi bi-arrow-right ms-1" aria-hidden="true" />
                    </Link>
                  ) : null}
                  {project.repositoryUrl ? (
                    <a
                      href={project.repositoryUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm btn-outline-secondary"
                    >
                      <i className="bi bi-github me-1" aria-hidden="true" />
                      Repository
                    </a>
                  ) : null}
                  {project.demoUrl ? (
                    <a
                      href={project.demoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sm btn-outline-secondary"
                    >
                      <i className="bi bi-box-arrow-up-right me-1" aria-hidden="true" />
                      Demo
                    </a>
                  ) : null}
                </div>
              </article>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function EmptyBlock({ text }: { text: string }) {
  return (
    <div className="portfolio-empty">
      <i className="bi bi-inbox me-2" aria-hidden="true" />
      {text}
    </div>
  );
}

function formatYearRange(start: number | null, end: number | null): string {
  if (start === null && end === null) return "—";
  if (start !== null && end === null) return `${start} – Sekarang`;
  if (start === null && end !== null) return String(end);
  if (start === end) return String(start);
  return `${start} – ${end}`;
}
