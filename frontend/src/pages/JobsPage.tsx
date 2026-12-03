import { useEffect, useMemo, useState } from 'react';
import { Alert, Badge, Button, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { ArrowRight, Briefcase, GraduationCap, MapPin, Search, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { jobsApi } from '../api';
import { APP_SLOGAN } from '../components/BrandLogo';
import type { AuthUser, JobPosting } from '../types';

interface JobsPageProps {
  user: AuthUser | null;
}

export default function JobsPage({ user }: JobsPageProps) {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('ALL');

  useEffect(() => {
    document.documentElement.classList.add('jobs-viewport-locked');
    return () => {
      document.documentElement.classList.remove('jobs-viewport-locked');
    };
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await jobsApi.list();
        if (active) setJobs(list);
      } catch {
        if (active) setError('Unable to load available positions right now.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const unique = Array.from(new Set(jobs.map((j) => j.department).filter(Boolean)));
    return ['ALL', ...unique];
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (selectedDept !== 'ALL' && job.department !== selectedDept) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.requiredSkills.toLowerCase().includes(q) ||
        job.description.toLowerCase().includes(q)
      );
    });
  }, [jobs, search, selectedDept]);

  const handleApplyClick = (jobId: number) => {
    if (!user) {
      navigate(`/login?mode=login&redirect=/candidate&jobId=${jobId}`);
      return;
    }
    if (user.role === 'CANDIDATE') {
      navigate(`/candidate?tab=apply&jobId=${jobId}`);
      return;
    }
    navigate(`/dashboard?jobId=${jobId}`);
  };

  return (
    <div className="jobs-page-locked">
      {/* Compact Hero Banner (Pinned) */}
      <section className="job-hero-banner flex-shrink-0">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-2">
          <div className="min-w-0">
            <div className="d-inline-flex align-items-center gap-2 small fw-semibold text-uppercase opacity-75" style={{ fontSize: '0.68rem', letterSpacing: '0.06em' }}>
              <Sparkles size={12} />
              <span>{APP_SLOGAN}</span>
            </div>
            <div className="d-flex flex-column flex-lg-row align-items-lg-baseline gap-lg-3">
              <h4 className="fw-bold mb-0">Available Job Positions</h4>
              <p className="mb-0 small opacity-75" style={{ fontSize: '0.78rem', maxWidth: 640 }}>
                Explore active roles across teams and apply with your PDF resume for instant match screening.
              </p>
            </div>
          </div>
          {!user && (
            <div className="d-flex gap-2 flex-shrink-0">
              <Button
                variant="light"
                size="sm"
                className="fw-semibold py-1 px-2"
                onClick={() => navigate('/login')}
              >
                Sign In to Apply
              </Button>
              <Button
                variant="outline-light"
                size="sm"
                className="py-1 px-2"
                onClick={() => navigate('/login?mode=register')}
              >
                Register Account
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Search & Department Filter Toolbar (Pinned Single Line) */}
      <div className="d-flex flex-column flex-md-row align-items-stretch align-items-md-center justify-content-between gap-2 flex-shrink-0">
        <InputGroup size="sm" style={{ maxWidth: 270, flexShrink: 0 }}>
          <InputGroup.Text className="criteria-box py-1">
            <Search size={13} />
          </InputGroup.Text>
          <Form.Control
            id="jobs-search-input"
            name="search"
            placeholder="Search role, skill, or location..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ fontSize: '0.78rem' }}
          />
        </InputGroup>

        <div className="filter-pill-row">
          {departments.map((dept) => (
            <button
              key={dept}
              type="button"
              className={`filter-pill-btn ${selectedDept === dept ? 'active' : ''}`}
              onClick={() => setSelectedDept(dept)}
            >
              {dept === 'ALL' ? `All (${jobs.length})` : dept}
            </button>
          ))}
        </div>
      </div>

      {error && <Alert variant="danger" className="flex-shrink-0 mb-0 py-2 small">{error}</Alert>}

      <div className="jobs-cards-scroll-region">
        {loading ? (
          <div className="text-center py-5 text-muted">
            <Spinner animation="border" size="sm" className="me-2" />
            Loading available positions...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="criteria-box rounded p-4 text-center text-muted">
            No open positions match your current filter.
          </div>
        ) : (
          <Row className="g-2 m-0">
            {filteredJobs.map((job) => {
              const reqSkills = job.requiredSkills
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              return (
                <Col key={job.id} md={6} lg={4} xl={3} className="px-1">
                  <article className="job-card">
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-1 mb-1">
                      <Badge bg="primary-subtle" text="primary-emphasis" style={{ fontSize: '0.68rem' }}>
                        {job.department}
                      </Badge>
                      <Badge bg="info" text="dark" className="d-inline-flex align-items-center gap-1" style={{ fontSize: '0.68rem' }}>
                        <MapPin size={10} />
                        {job.location}
                      </Badge>
                    </div>
                    <h6 className="fw-bold mb-1" style={{ fontSize: '0.96rem', lineHeight: 1.25 }}>{job.title}</h6>

                    <p className="text-muted mb-2 job-desc-clamp" style={{ fontSize: '0.76rem', lineHeight: 1.38 }}>
                      {job.description}
                    </p>

                    <div className="mb-2">
                      <div className="fw-semibold mb-1" style={{ fontSize: '0.72rem' }}>Required Skills</div>
                      <div className="d-flex flex-wrap gap-1">
                        {reqSkills.slice(0, 5).map((skill) => (
                          <span key={skill} className="skill-chip" style={{ fontSize: '0.65rem', padding: '0.14rem 0.48rem' }}>
                            {skill}
                          </span>
                        ))}
                        {reqSkills.length > 5 && (
                          <span className="skill-chip" style={{ fontSize: '0.65rem', padding: '0.14rem 0.48rem' }}>
                            +{reqSkills.length - 5}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="criteria-box rounded py-1 px-2 mb-2 mt-auto" style={{ fontSize: '0.74rem' }}>
                      <div className="d-flex align-items-center gap-2">
                        <Briefcase size={12} className="text-primary flex-shrink-0" />
                        <span>Min Experience: {job.minExperienceYears} yrs</span>
                      </div>
                      <div className="d-flex align-items-center gap-2">
                        <GraduationCap size={12} className="text-info flex-shrink-0" />
                        <span className="text-truncate">Education: {job.requiredEducation}</span>
                      </div>
                    </div>

                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <Button
                        className="btn-brand w-100 d-inline-flex align-items-center justify-content-center gap-2 py-1"
                        size="sm"
                        onClick={() => handleApplyClick(job.id)}
                      >
                        <span>
                          {user?.role === 'RECRUITER' ? 'View Pipeline' : 'Apply Now'}
                        </span>
                        <ArrowRight size={13} />
                      </Button>
                    </div>
                  </article>
                </Col>
              );
            })}
          </Row>
        )}
      </div>
    </div>
  );
}
